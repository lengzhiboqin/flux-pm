#!/usr/bin/env node
/**
 * flux-pm v2.0.0 生产 HTTPS 站点 + API 反向代理（零依赖，Node 24 ESM）。
 *
 * 职责：
 *   1. 用内置 TLS（TLS 1.2+）托管 apps/web/dist 静态文件，SPA 回退到 index.html；
 *   2. 把 /api/*（含 GET /api/events SSE）流式反代到本机 API（默认 http://127.0.0.1:8790）；
 *   3. 默认监听 HTTP 端口并 301 跳转到 HTTPS（PROD_HTTP_REDIRECT=0 时同内容 HTTP 直出，用于排障）；
 *   4. 优雅关闭、简洁日志（不记录 Cookie/Authorization/请求体/查询串里的敏感信息）。
 *
 * 环境变量：
 *   PROD_HTTPS_PORT       默认 8443
 *   PROD_HTTP_PORT        默认 8080（0 表示只开 HTTPS，不监听 HTTP）
 *   PROD_HTTP_REDIRECT    默认 1；设为 0 时 HTTP 端口同内容直出（不再跳转）
 *   PROD_CERT_FILE        默认 D:\flux-pm-data\prod\certs\lan.crt
 *   PROD_KEY_FILE         默认 D:\flux-pm-data\prod\certs\lan.key
 *   PROD_WEB_DIST         默认 apps/web/dist（相对当前工作目录；也可写绝对路径）
 *   PROD_API_UPSTREAM     默认 http://127.0.0.1:8790
 *   PROD_BIND_HOST        默认 0.0.0.0
 *   PROD_PROXY_TIMEOUT_MS 普通 API 代理超时，默认 60000（SSE 不设超时）
 *   PROD_LOG_FILE         可选；设置后日志追加到该文件，否则写标准输出/错误
 */

import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import zlib from 'node:zlib';

const MIME_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.htm', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.xml', 'application/xml; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'],
  ['.webp', 'image/webp'],
  ['.avif', 'image/avif'],
  ['.ico', 'image/x-icon'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
  ['.ttf', 'font/ttf'],
  ['.otf', 'font/otf'],
  ['.wasm', 'application/wasm'],
  ['.webmanifest', 'application/manifest+json; charset=utf-8'],
]);

const COMPRESSIBLE_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.txt',
  '.xml',
  '.svg',
]);

const HOP_BY_HOP = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
]);

const SAFE_METHODS = new Set(['GET', 'HEAD']);

function readPort(value, fallback, name, allowZero = true) {
  if (value === undefined || String(value).trim() === '') return fallback;
  const parsed = Number.parseInt(String(value).trim(), 10);
  const min = allowZero ? 0 : 1;
  if (!Number.isFinite(parsed) || parsed < min || parsed > 65535) {
    throw new Error(`环境变量 ${name} 需要是 ${min}–65535 之间的整数，当前值不合法。`);
  }
  return parsed;
}

function readBool(value, fallback) {
  if (value === undefined || String(value).trim() === '') return fallback;
  return !['0', 'false', 'no', 'off'].includes(String(value).trim().toLowerCase());
}

export function loadProdServerConfig(env = process.env, cwd = process.cwd()) {
  const httpsPort = readPort(env.PROD_HTTPS_PORT, 8443, 'PROD_HTTPS_PORT');
  const httpPort = readPort(env.PROD_HTTP_PORT, 8080, 'PROD_HTTP_PORT');
  const certFile = env.PROD_CERT_FILE?.trim() || 'D:\\flux-pm-data\\prod\\certs\\lan.crt';
  const keyFile = env.PROD_KEY_FILE?.trim() || 'D:\\flux-pm-data\\prod\\certs\\lan.key';
  const webDistRaw = env.PROD_WEB_DIST?.trim() || 'apps/web/dist';
  const webDist = path.resolve(cwd, webDistRaw);
  const apiUpstream = env.PROD_API_UPSTREAM?.trim() || 'http://127.0.0.1:8790';
  const bindHost = env.PROD_BIND_HOST?.trim() || '0.0.0.0';
  const httpRedirect = readBool(env.PROD_HTTP_REDIRECT, true);
  const proxyTimeoutMs = readPort(env.PROD_PROXY_TIMEOUT_MS, 60000, 'PROD_PROXY_TIMEOUT_MS');
  const logFile = env.PROD_LOG_FILE?.trim() || '';

  let upstreamUrl;
  try {
    upstreamUrl = new URL(apiUpstream);
  } catch {
    throw new Error(`PROD_API_UPSTREAM 不是合法 URL：${apiUpstream}`);
  }
  if (upstreamUrl.protocol !== 'http:' && upstreamUrl.protocol !== 'https:') {
    throw new Error('PROD_API_UPSTREAM 只支持 http:// 或 https:// 地址。');
  }

  return {
    httpsPort,
    httpPort,
    certFile,
    keyFile,
    webDist,
    apiUpstream: upstreamUrl,
    bindHost,
    httpRedirect,
    proxyTimeoutMs,
    logFile,
  };
}

function createLogger(logFile) {
  if (logFile) {
    try {
      fs.mkdirSync(path.dirname(logFile), { recursive: true });
    } catch {
      // 写日志失败时退回控制台，不阻塞服务启动。
    }
  }
  function write(level, message) {
    const line = `${new Date().toISOString()} [${level}] ${message}\n`;
    if (logFile) {
      try {
        fs.appendFileSync(logFile, line, 'utf8');
        return;
      } catch {
        // 继续写控制台。
      }
    }
    if (level === 'ERROR' || level === 'WARN') {
      process.stderr.write(line);
    } else {
      process.stdout.write(line);
    }
  }
  return {
    info: (message) => write('INFO', message),
    warn: (message) => write('WARN', message),
    error: (message) => write('ERROR', message),
  };
}

function stripHopByHop(headers) {
  const result = {};
  const connectionTokens = new Set();
  const rawConnection = headers.connection;
  if (typeof rawConnection === 'string') {
    for (const token of rawConnection.split(',')) {
      const name = token.trim().toLowerCase();
      if (name) connectionTokens.add(name);
    }
  }
  for (const [key, value] of Object.entries(headers)) {
    if (value === undefined) continue;
    const lower = key.toLowerCase();
    if (HOP_BY_HOP.has(lower) || connectionTokens.has(lower)) continue;
    result[lower] = value;
  }
  return result;
}

function sendJson(res, status, payload, extraHeaders = {}) {
  if (res.headersSent || res.writableEnded) return;
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(body.length),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(body);
}

function buildProxyHandler(config, logger) {
  const upstream = config.apiUpstream;
  const transport = upstream.protocol === 'https:' ? https : http;
  const upstreamPort = upstream.port ? Number.parseInt(upstream.port, 10) : upstream.protocol === 'https:' ? 443 : 80;
  const basePath = upstream.pathname && upstream.pathname !== '/' ? upstream.pathname.replace(/\/$/, '') : '';

  return function proxyRequest(req, res, isTls) {
    const originalUrl = req.url || '/';
    const headers = stripHopByHop(req.headers);
    // 不信任客户端自带 X-Forwarded-For，直接写真实 socket 地址，避免绕过登录限流。
    const remoteAddress = req.socket?.remoteAddress || '';
    headers['x-forwarded-for'] = remoteAddress;
    headers['x-forwarded-proto'] = isTls ? 'https' : 'http';
    headers['x-forwarded-host'] = req.headers.host || '';
    headers.host = upstream.host;

    const isSse = originalUrl === '/api/events' || originalUrl.startsWith('/api/events?');
    const pathForUpstream = `${basePath}${originalUrl}` || '/';

    let responded = false;
    let upstreamResRef = null;
    let clientClosed = false;

    const upstreamReq = transport.request(
      {
        protocol: upstream.protocol,
        hostname: upstream.hostname,
        port: upstreamPort,
        method: req.method,
        path: pathForUpstream,
        headers,
      },
      (upstreamRes) => {
        responded = true;
        upstreamResRef = upstreamRes;
        // 已收到响应头后不再把空闲超时用于响应体流（SSE/大响应由客户端断开控制）。
        upstreamReq.setTimeout(0);
        const responseHeaders = stripHopByHop(upstreamRes.headers);
        const contentType = String(upstreamRes.headers['content-type'] || '').toLowerCase();
        const streaming = isSse || contentType.includes('text/event-stream');

        if (clientClosed) {
          upstreamRes.destroy();
          return;
        }

        res.writeHead(upstreamRes.statusCode || 502, upstreamRes.statusMessage, responseHeaders);

        if (streaming) {
          // SSE：立即冲刷响应头、关闭 Nagle、逐块转发，禁止缓冲。
          res.flushHeaders?.();
          if (req.socket) req.socket.setNoDelay?.(true);
          res.socket?.setNoDelay?.(true);
          upstreamRes.on('data', (chunk) => {
            if (res.writableEnded || res.destroyed) {
              upstreamRes.destroy();
              return;
            }
            if (!res.write(chunk)) {
              upstreamRes.pause();
            }
          });
          res.on('drain', () => {
            if (!upstreamRes.destroyed) upstreamRes.resume();
          });
          upstreamRes.on('end', () => {
            if (!res.writableEnded) res.end();
          });
          upstreamRes.on('aborted', () => {
            if (!res.writableEnded) res.destroy();
          });
          upstreamRes.on('error', (error) => {
            logger.warn(`SSE 上游响应错误 path=/api/events code=${error?.code || 'UNKNOWN'}`);
            if (!res.writableEnded) res.destroy();
          });
          return;
        }

        upstreamRes.pipe(res);
        upstreamRes.on('aborted', () => {
          if (!res.writableEnded) res.destroy();
        });
        upstreamRes.on('error', (error) => {
          logger.warn(`代理响应流错误 path=${safePathForLog(originalUrl)} code=${error?.code || 'UNKNOWN'}`);
          if (!res.writableEnded) res.destroy();
        });
      },
    );

    if (!isSse && config.proxyTimeoutMs > 0) {
      upstreamReq.setTimeout(config.proxyTimeoutMs, () => {
        const error = new Error('upstream timeout');
        error.code = 'UPSTREAM_TIMEOUT';
        upstreamReq.destroy(error);
      });
    }

    upstreamReq.on('error', (error) => {
      const code = error?.code || 'UNKNOWN';
      if (clientClosed) return;
      if (error?.code === 'UPSTREAM_TIMEOUT') {
        logger.error(`代理超时 path=${safePathForLog(originalUrl)} timeoutMs=${config.proxyTimeoutMs}`);
        if (!res.headersSent) {
          sendJson(res, 504, {
            ok: false,
            error: {
              code: 'UPSTREAM_TIMEOUT',
              message: '后端服务响应超时，请稍后重试；如果反复出现，请检查 API 服务状态。',
            },
          });
        } else if (!res.writableEnded) {
          res.destroy();
        }
        return;
      }
      logger.error(`代理错误 path=${safePathForLog(originalUrl)} code=${code}`);
      if (!responded && !res.headersSent) {
        sendJson(res, 502, {
          ok: false,
          error: {
            code: 'UPSTREAM_UNAVAILABLE',
            message: '后端服务暂时不可用（API 可能未启动或正在重启），请稍后刷新重试。',
          },
        });
      } else if (!res.writableEnded) {
        res.destroy();
      }
    });

    req.on('aborted', () => {
      clientClosed = true;
      upstreamReq.destroy();
      upstreamResRef?.destroy?.();
    });
    res.on('close', () => {
      if (!res.writableFinished) {
        clientClosed = true;
        upstreamReq.destroy();
        upstreamResRef?.destroy?.();
      }
    });
    req.on('error', () => {
      clientClosed = true;
      upstreamReq.destroy();
    });

    req.pipe(upstreamReq);
  };
}

function safePathForLog(rawUrl) {
  try {
    const url = new URL(rawUrl, 'http://localhost');
    return url.pathname;
  } catch {
    return '/';
  }
}

function sendText(res, status, message, extraHeaders = {}) {
  if (res.headersSent || res.writableEnded) return;
  const body = Buffer.from(message, 'utf8');
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': String(body.length),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(body);
}

function buildStaticHandler(config) {
  const distRoot = config.webDist;
  const indexFile = path.join(distRoot, 'index.html');

  return function handleStatic(req, res, parsedUrl) {
    const method = (req.method || 'GET').toUpperCase();
    if (!SAFE_METHODS.has(method)) {
      sendText(res, 405, '只支持 GET/HEAD 请求。', { Allow: 'GET, HEAD' });
      return;
    }

    let decoded;
    try {
      decoded = decodeURIComponent(parsedUrl.pathname);
    } catch {
      sendText(res, 400, '请求路径格式不正确。');
      return;
    }

    if (decoded.includes('\0') || decoded.includes('\\')) {
      sendText(res, 403, '禁止访问该路径。');
      return;
    }
    const segments = decoded.split('/').filter(Boolean);
    if (segments.some((segment) => segment === '..' || segment === '.')) {
      sendText(res, 403, '禁止访问该路径。');
      return;
    }
    if (segments.some((segment) => segment.startsWith('.'))) {
      sendText(res, 404, '没有找到这个文件。');
      return;
    }
    if (decoded.toLowerCase().endsWith('.map')) {
      sendText(res, 404, '没有找到这个文件。');
      return;
    }

    const relative = segments.join(path.sep);
    let filePath = path.resolve(distRoot, relative);
    const relCheck = path.relative(distRoot, filePath);
    if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) {
      sendText(res, 403, '禁止访问该路径。');
      return;
    }

    let stat;
    try {
      stat = fs.statSync(filePath);
    } catch {
      stat = null;
    }

    let isSpaFallback = false;
    if (!stat || !stat.isFile()) {
      if (path.extname(relative) === '') {
        // SPA 前端路由（/projects、/projects/:id、/admin 等）回退到 index.html。
        filePath = indexFile;
        isSpaFallback = true;
        try {
          stat = fs.statSync(filePath);
        } catch {
          stat = null;
        }
      } else {
        sendText(res, 404, '没有找到这个文件。');
        return;
      }
    }
    if (!stat || !stat.isFile()) {
      sendText(res, 503, '前端页面还没有构建完成，请先在仓库根目录执行 pnpm build。');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES.get(ext) || 'application/octet-stream';
    const isIndex = path.basename(filePath) === 'index.html';
    const isAsset = !isSpaFallback && filePath.split(path.sep).includes('assets');
    const cacheControl = isIndex
      ? 'no-cache, no-store, must-revalidate'
      : isAsset
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=3600';

    const headers = {
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    };
    if (isIndex) {
      headers.Pragma = 'no-cache';
      headers.Expires = '0';
    }

    const acceptEncoding = String(req.headers['accept-encoding'] || '').toLowerCase();
    const useGzip =
      COMPRESSIBLE_EXTENSIONS.has(ext) && acceptEncoding.includes('gzip') && stat.size >= 1024;
    headers.Vary = 'Accept-Encoding';

    if (useGzip) {
      headers['Content-Encoding'] = 'gzip';
    } else {
      headers['Content-Length'] = String(stat.size);
    }
    headers['Last-Modified'] = new Date(stat.mtimeMs).toUTCString();

    if (method === 'HEAD') {
      res.writeHead(200, headers);
      res.end();
      return;
    }

    res.writeHead(200, headers);
    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.writableEnded) res.destroy();
    });
    if (useGzip) {
      const gzip = zlib.createGzip();
      stream.pipe(gzip).pipe(res);
    } else {
      stream.pipe(res);
    }
  };
}

function buildRedirectHandler(config) {
  const httpsPort = config.httpsPort;
  return function handleRedirect(req, res) {
    if (!SAFE_METHODS.has((req.method || 'GET').toUpperCase())) {
      // 跳转只支持 GET/HEAD；写请求若走 HTTP 直接提示改用 HTTPS，避免 301 后再丢 body。
      sendText(res, 308, '请使用 HTTPS 地址访问本系统。');
      return;
    }
    const hostHeader = req.headers.host || 'localhost';
    let hostname = 'localhost';
    try {
      hostname = new URL(`http://${hostHeader}`).hostname;
    } catch {
      hostname = 'localhost';
    }
    const portPart = httpsPort === 443 ? '' : `:${httpsPort}`;
    const location = `https://${hostname}${portPart}${req.url || '/'}`;
    const body = Buffer.from(`已跳转到 HTTPS：${location}\n`, 'utf8');
    res.writeHead(301, {
      Location: location,
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Length': String(body.length),
      'Cache-Control': 'no-store',
    });
    if ((req.method || 'GET').toUpperCase() === 'HEAD') res.end();
    else res.end(body);
  };
}

export async function startProdServer(config, options = {}) {
  const logger = options.logger || createLogger(config.logFile);

  if (!fs.existsSync(path.join(config.webDist, 'index.html'))) {
    throw new Error(
      `前端构建产物不存在：${path.join(config.webDist, 'index.html')}。请先在仓库根目录执行 pnpm build，或检查 PROD_WEB_DIST。`,
    );
  }
  let key;
  let cert;
  try {
    key = fs.readFileSync(config.keyFile, 'utf8');
    cert = fs.readFileSync(config.certFile, 'utf8');
  } catch (error) {
    throw new Error(
      `读取 HTTPS 证书失败（cert=${config.certFile}, key=${config.keyFile}）：${error?.message || error}。请先运行 ops/generate-cert.ps1 生成自签 LAN 证书。`,
    );
  }

  const proxyHandler = buildProxyHandler(config, logger);
  const staticHandler = buildStaticHandler(config);
  const redirectHandler = buildRedirectHandler(config);

  const makeRequestHandler = (isTls) => (req, res) => {
    let parsedUrl;
    try {
      parsedUrl = new URL(req.url || '/', 'http://localhost');
    } catch {
      sendText(res, 400, '请求地址格式不正确。');
      return;
    }
    if (parsedUrl.pathname === '/api' || parsedUrl.pathname.startsWith('/api/')) {
      proxyHandler(req, res, isTls);
      return;
    }
    staticHandler(req, res, parsedUrl, isTls);
  };

  const httpsServer = https.createServer(
    {
      key,
      cert,
      minVersion: 'TLSv1.2',
    },
    makeRequestHandler(true),
  );
  httpsServer.on('tlsClientError', (error) => {
    logger.warn(`TLS 握手失败 code=${error?.code || 'UNKNOWN'}`);
  });
  httpsServer.on('clientError', (error, socket) => {
    logger.warn(`HTTPS 客户端错误 code=${error?.code || 'UNKNOWN'}`);
    if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
  });

  let httpServer = null;
  if (config.httpPort !== 0) {
    const httpHandler = config.httpRedirect
      ? redirectHandler
      : makeRequestHandler(false);
    httpServer = http.createServer(httpHandler);
    httpServer.on('clientError', (error, socket) => {
      logger.warn(`HTTP 客户端错误 code=${error?.code || 'UNKNOWN'}`);
      if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
    });
  }

  const listen = (server, port) =>
    new Promise((resolve, reject) => {
      const onError = (error) => {
        server.off('listening', onListening);
        reject(error);
      };
      const onListening = () => {
        server.off('error', onError);
        resolve(server.address());
      };
      server.once('error', onError);
      server.once('listening', onListening);
      server.listen(port, config.bindHost);
    });

  let httpsAddress;
  try {
    httpsAddress = await listen(httpsServer, config.httpsPort);
  } catch (error) {
    throw new Error(
      `HTTPS 端口监听失败（${config.bindHost}:${config.httpsPort}）：${error?.code || error?.message || error}`,
    );
  }

  let httpAddress = null;
  if (httpServer) {
    try {
      httpAddress = await listen(httpServer, config.httpPort);
    } catch (error) {
      await new Promise((resolve) => httpsServer.close(resolve));
      throw new Error(
        `HTTP 端口监听失败（${config.bindHost}:${config.httpPort}）：${error?.code || error?.message || error}`,
      );
    }
  }

  const actualHttpsPort = httpsAddress.port;
  const actualHttpPort = httpAddress?.port ?? 0;
  let closing = false;

  logger.info(
    `flux-pm 生产站点已启动：HTTPS=${config.bindHost}:${actualHttpsPort} ` +
      `HTTP=${httpServer ? `${config.bindHost}:${actualHttpPort} ${config.httpRedirect ? '(301 -> HTTPS)' : '(直出)'}` : '关闭'} ` +
      `webDist=${config.webDist} apiUpstream=${config.apiUpstream.origin}${config.apiUpstream.pathname === '/' ? '' : config.apiUpstream.pathname || ''}`,
  );

  async function close(optionsClose = {}) {
    if (closing) return;
    closing = true;
    const forceAfterMs = Number.isFinite(optionsClose.forceAfterMs) ? optionsClose.forceAfterMs : 2000;
    logger.info('正在关闭生产站点...');

    const closeServer = (server) =>
      new Promise((resolve) => {
        if (!server) {
          resolve();
          return;
        }
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          resolve();
        };
        try {
          server.close(finish);
        } catch {
          finish();
          return;
        }
        setTimeout(() => {
          try {
            server.closeAllConnections?.();
          } catch {
            // 忽略
          }
          finish();
        }, forceAfterMs).unref?.();
      });

    await Promise.all([closeServer(httpsServer), closeServer(httpServer)]);
    logger.info('生产站点已停止。');
  }

  return {
    httpsServer,
    httpServer,
    httpsPort: actualHttpsPort,
    httpPort: actualHttpPort,
    config,
    logger,
    close,
  };
}

async function main() {
  let config;
  let logger;
  try {
    config = loadProdServerConfig(process.env);
    logger = createLogger(config.logFile);
  } catch (error) {
    console.error(`生产站点启动失败：${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }

  let running;
  try {
    running = await startProdServer(config, { logger });
  } catch (error) {
    logger.error(error instanceof Error ? error.message : String(error));
    console.error(`生产站点启动失败：${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) {
      process.exit(1);
      return;
    }
    shuttingDown = true;
    logger.info(`收到 ${signal}，准备退出。`);
    try {
      await running.close({ forceAfterMs: 1500 });
      process.exit(0);
    } catch (error) {
      logger.error(`关闭失败：${error instanceof Error ? error.message : String(error)}`);
      process.exit(1);
    }
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  main().catch((error) => {
    console.error(`生产站点异常退出：${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
}

export { fileURLToPath };
