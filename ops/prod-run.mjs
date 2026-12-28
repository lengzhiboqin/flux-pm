#!/usr/bin/env node
/**
 * flux-pm 生产进程启动包装器（零依赖，Node 24 ESM）。
 *
 * 用法：
 *   node ops/prod-run.mjs --role api|worker|web [--prod-root D:\flux-pm-data\prod] [--app-root D:\flux-pm]
 *
 * 职责：
 *   1. 读取 <appRoot>\.env.local（密钥/数据库连接）和 <prodRoot>\prod.env（非敏感生产覆盖），
 *      按“prod.env 覆盖 .env.local”的优先级构造子进程环境变量；
 *   2. 启动对应真实入口：apps/api/dist/index.js / apps/worker/dist/index.js / ops/prod-server.mjs；
 *   3. 把 stdout/stderr 追加写入 <prodRoot>\logs\<role>.log，超过 10MB 自动轮转为 .1；
 *   4. 不打印任何环境变量值/密钥；子进程退出后包装器以相同退出码结束。
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function parseEnvText(text) {
  const map = {};
  for (const rawLine of text.split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('export ')) line = line.slice(7).trim();
    const index = line.indexOf('=');
    if (index < 1) continue;
    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }
    map[key] = value;
  }
  return map;
}

function readEnvFile(file) {
  try {
    if (!fs.existsSync(file)) return {};
    return parseEnvText(fs.readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

function parseArgs(argv) {
  const args = { role: '', prodRoot: '', appRoot: '' };
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    const next = argv[i + 1];
    if (key === '--role' && next) {
      args.role = next;
      i += 1;
    } else if (key === '--prod-root' && next) {
      args.prodRoot = next;
      i += 1;
    } else if (key === '--app-root' && next) {
      args.appRoot = next;
      i += 1;
    }
  }
  return args;
}

class RotatingLog {
  constructor(file, maxBytes) {
    this.file = file;
    this.maxBytes = maxBytes > 0 ? maxBytes : 10 * 1024 * 1024;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    this.open();
  }

  open() {
    this.fd = fs.openSync(this.file, 'a');
    try {
      this.size = fs.fstatSync(this.fd).size;
    } catch {
      this.size = 0;
    }
  }

  rotateIfNeeded(addBytes) {
    if (this.size === 0 || this.size + addBytes <= this.maxBytes) return;
    try {
      fs.closeSync(this.fd);
    } catch {
      // ignore
    }
    const backup = this.file + '.1';
    try {
      if (fs.existsSync(backup)) fs.unlinkSync(backup);
    } catch {
      // ignore
    }
    try {
      fs.renameSync(this.file, backup);
    } catch {
      // rename 失败则继续向原文件追加
    }
    this.open();
  }

  write(chunk) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8');
    if (buffer.length === 0) return;
    this.rotateIfNeeded(buffer.length);
    try {
      fs.writeSync(this.fd, buffer);
      this.size += buffer.length;
    } catch {
      // 日志写失败不阻塞子进程
    }
  }

  line(text) {
    this.write(`[prod-run ${new Date().toISOString()}] ${text}\n`);
  }

  close() {
    try {
      fs.closeSync(this.fd);
    } catch {
      // ignore
    }
  }
}

function die(message, log) {
  const line = `[prod-run ${new Date().toISOString()}] ERROR ${message}`;
  if (log) log.line(`ERROR ${message}`);
  else console.error(line);
  process.exit(1);
}

const args = parseArgs(process.argv.slice(2));
if (!['api', 'worker', 'web'].includes(args.role)) {
  console.error('用法：node ops/prod-run.mjs --role api|worker|web [--prod-root <dir>] [--app-root <dir>]');
  process.exit(2);
}

const prodRoot = path.resolve(args.prodRoot || process.env.PROD_ROOT || 'D:\\flux-pm-data\\prod');
const prodEnvFile = path.join(prodRoot, 'prod.env');
const prodEnv = readEnvFile(prodEnvFile);

const appRoot = path.resolve(
  args.appRoot ||
    prodEnv.PROD_APP_DIR ||
    process.env.PROD_APP_DIR ||
    'D:\\flux-pm',
);

// 生产环境默认读取 <appRoot>\.env.local；仅隔离测试库 dry-run 可用 prod.env 里的
// PROD_ENV_LOCAL 指到 <prodRoot>\env.local 测试副本，避免连到真实库。
const localEnvPath = prodEnv.PROD_ENV_LOCAL?.trim()
  ? path.resolve(prodRoot, prodEnv.PROD_ENV_LOCAL.trim())
  : path.join(appRoot, '.env.local');
const localEnv = readEnvFile(localEnvPath);

// 优先级：prod.env > .env.local > 当前进程环境（仅填充本包装器自身的控制变量由调用方传入）。
const env = { ...process.env };
for (const [key, value] of Object.entries(localEnv)) env[key] = value;
for (const [key, value] of Object.entries(prodEnv)) env[key] = value;

const logFile = path.join(prodRoot, 'logs', `${args.role}.log`);
const maxBytes = Number.parseInt(process.env.PROD_LOG_MAX_BYTES || '10485760', 10);
let log;
try {
  log = new RotatingLog(logFile, Number.isFinite(maxBytes) ? maxBytes : 10 * 1024 * 1024);
} catch (error) {
  console.error(`无法打开日志文件 ${logFile}：${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

let scriptPath;
let scriptArgs = [];
if (args.role === 'api') {
  scriptPath = path.join(appRoot, 'apps', 'api', 'dist', 'index.js');
} else if (args.role === 'worker') {
  scriptPath = path.join(appRoot, 'apps', 'worker', 'dist', 'index.js');
} else {
  scriptPath = path.join(appRoot, 'ops', 'prod-server.mjs');
}

if (!fs.existsSync(scriptPath)) {
  die(
    `入口文件不存在：${scriptPath}。请先在应用目录执行 pnpm install 与 pnpm build（api/worker/web）。`,
    log,
  );
}

log.line(`START role=${args.role} appRoot=${appRoot} prodRoot=${prodRoot} pid=${process.pid}`);
const child = spawn(process.execPath, [scriptPath, ...scriptArgs], {
  cwd: appRoot,
  env,
  stdio: ['ignore', 'pipe', 'pipe'],
  windowsHide: true,
});

child.stdout.on('data', (chunk) => log.write(chunk));
child.stderr.on('data', (chunk) => log.write(chunk));

let exiting = false;
function forwardSignal(signal) {
  if (exiting) {
    try {
      child.kill();
    } catch {
      // ignore
    }
    return;
  }
  exiting = true;
  log.line(`收到 ${signal}，转发给子进程 pid=${child.pid}`);
  try {
    child.kill();
  } catch {
    // ignore
  }
  setTimeout(() => {
    try {
      child.kill('SIGKILL');
    } catch {
      // ignore
    }
    process.exit(0);
  }, 5000).unref();
}
process.on('SIGINT', () => forwardSignal('SIGINT'));
process.on('SIGTERM', () => forwardSignal('SIGTERM'));

child.on('error', (error) => {
  log.line(`ERROR 启动子进程失败：${error.message}`);
  log.close();
  process.exit(1);
});

child.on('exit', (code, signal) => {
  log.line(`EXIT role=${args.role} pid=${child.pid} code=${code ?? 'null'} signal=${signal ?? 'null'}`);
  log.close();
  process.exit(typeof code === 'number' ? code : 1);
});
