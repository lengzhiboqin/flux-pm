# flux-pm 运行包（Windows 单机 / 局域网部署）

> 版本：**v2.1.0** · 版本更新记录见 [`CHANGELOG.md`](CHANGELOG.md)。

flux-pm 是一个在局域网内使用的项目协作与交付工作台：把一句话想法整理成需求、阶段计划与开发任务，支持多人评论/通知、阶段验收、自动推进、模型通道配置与每日备份。

**本仓库只包含下载后可直接运行的文件**：构建后的 API / Worker / 前端静态文件、数据库迁移 SQL、Windows 运行与运维脚本。这里**不包含**开发源码、测试、开发文档、构建配置或任何密钥/证书/日志/备份；开发代码只保留在私有开发仓库。

---

## 1. 环境要求

| 项目 | 要求 |
|---|---|
| 操作系统 | Windows 10 / 11（PowerShell 5.1+），建议 64 位 |
| Node.js | **24** 或更高版本（`node --version` 确认） |
| PostgreSQL | **16**（本机服务或独立实例均可；下文示例端口为 `5433`，如使用默认 `5432` 请自行替换） |
| OpenSSL（仅生成证书时需要） | 安装 Git for Windows 即自带（脚本自动查找 `C:\Program Files\Git\usr\bin\openssl.exe`）；也可手动准备证书后用 `install-prod.ps1 -NoCert` |
| 磁盘与网络 | 同一局域网/WiFi；主机建议常开，关闭睡眠；**不要把 8443/8080 映射到公网** |

本运行包**不需要**安装 pnpm、TypeScript、Vite、Docker 或联网下载 Node 依赖（API/Worker 已打包为自包含 JS，运行只需要 Node 24 与 PostgreSQL 16）。

---

## 2. 下载与放置

1. 把本仓库下载/解压到本机一个**纯英文路径**，建议：`D:\flux-pm`。
   - 脚本默认应用目录为 `D:\flux-pm`、生产数据目录为 `D:\flux-pm-data\prod`；路径中包含中文时部分 Windows 批处理会解析失败。
   - 如放在其他目录，后续运行安装/运维脚本时加 `-AppRoot <你的目录>`（`install-prod.ps1` 默认取脚本上两级目录）。
2. 目录内容（根目录只有 `README.md`、`CHANGELOG.md` 与运行所需文件夹）：

```text
README.md                         本说明
CHANGELOG.md                      版本更新记录
apps\api\dist\                    自包含 API 与管理员初始化脚本（index.js / seed.js）
apps\worker\dist\                 自包含 Worker（index.js）
apps\web\dist\                    前端静态文件（index.html + assets）
packages\db\dist\                 自包含数据库迁移脚本（migrate-cli.js）
packages\db\drizzle\              数据库迁移 SQL 与 meta
ops\                              生产 HTTPS 站点/反代、启动包装、证书、备份恢复、守护、状态日志、初始化脚本
ops\windows\                      生产配置模板、环境变量模板、启动/安装/切换/守护脚本
ops\runtime-manifest.json         本运行包文件清单（路径/大小/SHA-256/版本/生成时间，不含密钥）
```

> 下载后需要你新建的 `.env.local`、`prod.env`、证书、日志、备份等都不会放在下载包里，而是运行时生成在本机目录（证书/日志/备份默认在 `D:\flux-pm-data\prod\` 与 `D:\flux-pm-data\backups\`）。

---

## 3. 准备数据库

使用 PostgreSQL 16 的 `psql`（路径示例 `C:\PostgreSQL\16\bin\psql.exe`）以管理员账号连接，创建应用专用账号与空库：

```sql
CREATE ROLE flux_pm_app LOGIN PASSWORD '请替换为数据库强密码';
CREATE DATABASE flux_pm OWNER flux_pm_app ENCODING 'UTF8';
```

命令行示例（按提示输入管理员密码；不要把密码写进公开脚本）：

```powershell
& 'C:\PostgreSQL\16\bin\psql.exe' -h 127.0.0.1 -p 5433 -U postgres -d postgres
# 进入 psql 后依次执行上面的 CREATE ROLE / CREATE DATABASE，再 \q
```

- 如果你的 PostgreSQL 监听 `5432`，把上面 `-p 5433` 与下文 `DATABASE_URL` 中的端口改成 `5432` 即可。
- 应用不使用 `postgres` 超级用户连接；请使用 `flux_pm_app`。
- 数据库服务需要先启动（可在“服务”中确认 PostgreSQL 16 已运行，或使用你本机已有的启动方式）。`ops\windows\ensure-prod.ps1` 默认会检查 `127.0.0.1:5433` 并在未监听时尝试调用 `D:\flux-pm-data\start-pg.vbs`；如果你的 PostgreSQL 不在 5433 或没有该脚本，请在 `prod.env` 中设置 `PROD_PG_PORT` 并对启动脚本做相应调整（或在启动服务后再启动守护）。

---

## 4. 配置 `.env.local`（首次运行必做）

运行包根目录的 `ops\windows\runtime.env.example` 是环境配置模板。把它复制为应用根目录下的 `.env.local` 并填写：

```powershell
cd D:\flux-pm
Copy-Item ops\windows\runtime.env.example .env.local
notepad .env.local
```

至少填写以下项（其余保持默认即可）：

| 变量 | 说明 |
|---|---|
| `DATABASE_URL` | 例如 `postgres://flux_pm_app:数据库强密码@127.0.0.1:5433/flux_pm` |
| `SESSION_SECRET` | 会话/CSRF 签名密钥，随机 32 字节 hex（生成：`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`） |
| `MODEL_KEY_SECRET` | 模型通道密钥加密口令，随机 32 字节 base64（生成：`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`） |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `ADMIN_DISPLAY_NAME` | 首个管理员账号/密码（至少 8 位）/显示名；仅在系统没有用户时创建 |

安全提醒：

- `.env.local` 含数据库密码与密钥，**只留本机**，不要提交 Git、发给同事、上传网盘或截图外传。
- 默认安全模式为 `GITEE_ENABLED=false`、`GITEE_CLIENT=fake`、`AGENT_RUNNER=fake`，不会访问真实 Gitee/外网模型；确认需要后再由管理员在系统内配置模型通道，或按 `runtime.env.example` 注释显式开启真实模式。
- 也可以让初始化脚本按参数生成 `.env.local` 并自动执行迁移与建管理员（未传密钥时自动生成随机值；密码不会打印）：

```powershell
powershell -ExecutionPolicy Bypass -File ops\init-runtime.ps1 `
  -DatabaseUrl "postgres://flux_pm_app:数据库强密码@127.0.0.1:5433/flux_pm" `
  -AdminPassword "至少8位的管理员密码"
```

---

## 5. 初始化数据库与管理员

在应用根目录 `D:\flux-pm` 执行（迁移是幂等的，可重复执行；已有用户时初始化管理员会自动跳过）：

```powershell
powershell -ExecutionPolicy Bypass -File ops\init-runtime.ps1
```

脚本会：

1. 检查 `.env.local`（不存在时生成模板并提示先填写）；
2. 用 `node packages\db\dist\migrate-cli.js` 应用 `packages\db\drizzle\*.sql`（记录在 `__flux_migrations` 表）；
3. 用 `node apps\api\dist\seed.js` 在没有任何用户时按 `ADMIN_*` 创建首个管理员。

也可以手动分步执行：

```powershell
cd D:\flux-pm
node packages\db\dist\migrate-cli.js
node apps\api\dist\seed.js
```

> 如提示找不到 Node 模块或 `DATABASE_URL`，请确认：①当前目录是 `D:\flux-pm`；②`.env.local` 已填好且没有多余空格；③PostgreSQL 已启动、库名/账号/密码正确。不要把真实密码发给他人排查。

---

## 6. 生成证书并安装生产环境

在 `D:\flux-pm` 执行：

```powershell
powershell -ExecutionPolicy Bypass -File ops\windows\install-prod.ps1
```

默认会：

- 创建生产根目录 `D:\flux-pm-data\prod`（含 `logs`、`certs`、`run`）；
- 用 `ops\generate-cert.ps1` 生成自签 LAN 证书 `lan.crt` / `lan.key` 到 `D:\flux-pm-data\prod\certs\`（已存在则不覆盖）；
- 生成非敏感覆盖配置 `D:\flux-pm-data\prod\prod.env`（已有则保留；`-Force` 会先备份旧文件再重写）；
- 生成 `run-api-prod.cmd`、`run-worker-prod.cmd`、`run-web-prod.cmd`、`ensure-prod.ps1`、`watchdog-prod.vbs` 到生产根目录；
- 在当前用户“启动”文件夹创建开机自启快捷方式 `FluxPM Prod.lnk`。

**本脚本只安装文件，不启动任何服务。**

常用参数（按需）：

```powershell
# 自定义主机局域网 IP（写入证书 SAN 与访问来源）、端口、生产目录；不创建启动快捷方式
powershell -ExecutionPolicy Bypass -File ops\windows\install-prod.ps1 `
  -LanIp 192.168.1.100 -HttpsPort 8443 -HttpPort 8080 -ApiPort 8790 `
  -ProdRoot D:\flux-pm-data\prod -NoStartup

# 已有现成证书（不自动生成）时：
powershell -ExecutionPolicy Bypass -File ops\windows\install-prod.ps1 -NoCert
# 需提前把 lan.crt / lan.key 放到 D:\flux-pm-data\prod\certs\（或 prod.env 中指定的 PROD_CERT_FILE / PROD_KEY_FILE）
```

- 证书默认 SAN 包含 `192.168.1.51`、`127.0.0.1`、`localhost` 与本机主机名；如你的局域网 IP 不同，请用 `-LanIp <你的IP>` 重新生成/安装，并分发新的 `lan.crt`。
- 只分发 `lan.crt`；**`lan.key` 是私钥，只留本机，绝不外传**。
- 如本机没有 Git/OpenSSL，可用其他机器生成证书后仅拷入 `lan.crt`/`lan.key` 并加 `-NoCert`，或使用已有受信任证书。

---

## 7. 启动与访问

### 推荐：启动生产守护（自动拉起 API/Worker/HTTPS，并每日自动备份）

```powershell
wscript.exe "D:\flux-pm-data\prod\watchdog-prod.vbs"
```

- 开机登录 Windows 后，启动文件夹里的 `FluxPM Prod.lnk` 会自动运行同一个守护；首次也可双击该快捷方式。
- 守护每 30 秒检查一次 PostgreSQL 5433、API（默认 `127.0.0.1:8790`）、Worker、HTTPS 站点（`0.0.0.0:8443`）与 HTTP 跳转（`8080`），不健康会自动拉起；并每天自动备份到 `D:\flux-pm-data\backups`。
- 等待约 30 秒后可检查状态：

```powershell
powershell -ExecutionPolicy Bypass -File D:\flux-pm\ops\status.ps1
```

### 手动启动（排障/不使用守护时）

如需单独启动，可分别运行（保持各自终端/后台运行）：

```powershell
node D:\flux-pm\ops\prod-run.mjs --role api    --prod-root D:\flux-pm-data\prod --app-root D:\flux-pm
node D:\flux-pm\ops\prod-run.mjs --role worker --prod-root D:\flux-pm-data\prod --app-root D:\flux-pm
node D:\flux-pm\ops\prod-run.mjs --role web    --prod-root D:\flux-pm-data\prod --app-root D:\flux-pm
```

> **同一数据库只允许运行 1 个 Worker**；不要同时启动多套 Worker。日志写入 `D:\flux-pm-data\prod\logs\`。

### 访问地址

- 本机：`https://localhost:8443` 或 `https://127.0.0.1:8443`
- 局域网其他电脑/手机：`https://<本机局域网IP>:8443`（默认证书示例为 `https://192.168.1.51:8443`，按你的实际 IP 访问）
- HTTP 地址 `http://<本机IP>:8080` 默认 301 跳转到 HTTPS。

自签证书首次访问会提示不安全：

- 临时访问：浏览器点「高级」→「继续前往…」；
- 推荐信任：把 `lan.crt`（**只分发证书，不要分发 `lan.key`**）发给成员，双击 → 安装证书 → 当前用户 → “受信任的根证书颁发机构”，或管理员/用户执行 `certutil -user -addstore Root lan.crt`，然后完全重开浏览器；
- 手机（Android/iOS）可在系统设置中安装 `lan.crt` 并在“证书信任设置”中启用完全信任；不同系统路径略有差异。

---

## 8. 首次登录与成员注册

1. 打开 `https://<本机IP>:8443`，进入登录页。
2. 用 `.env.local` 中 `ADMIN_USERNAME` / `ADMIN_PASSWORD` 登录管理员账号。
3. 登录后：
- 在「管理员设置」中可开启/关闭新成员自助注册、生成邀请码或直接创建成员账号、启用/停用账号；在「Agent / 模型设置」中可配置系统模型、设置是否开放申请并审批成员的模型使用申请；
- 新成员在登录页点击「注册新账号」，默认可直接自助注册并登录；如管理员关闭自助注册，则使用管理员提供的邀请码注册；
- 每个账号登录后可在「我的模型」中绑定自己的模型（接口地址/Key/模型），也可申请使用管理员开放的系统模型；使用系统模型会消耗管理员配置的该模型额度；
   - 在项目页按用户名添加成员并设置角色（负责人 / 可编辑 / 只读 / 验收人）。
4. 先做一个测试项目验证：创建项目/写想法 → 确认需求 → 查看驾驶舱/任务/通知 → 阶段验收。

---

## 9. 状态、日志、备份与恢复

所有命令在 `D:\flux-pm` 执行（只读自检不会修改数据）：

```powershell
# 只读自检：PG / API / Worker / HTTPS / HTTP / 证书 / 磁盘 / 最近备份 / 版本；有 FAIL 退出码 1
powershell -ExecutionPolicy Bypass -File ops\status.ps1

# 查看日志（api / worker / web / watchdog / backup 等；-Lines 行数，-Pattern 过滤）
powershell -ExecutionPolicy Bypass -File ops\logs.ps1 -Lines 100
powershell -ExecutionPolicy Bypass -File ops\logs.ps1 -Name web -Pattern 'ERROR|WARN' -Lines 200

# 备份（默认备份 .env.local 中的库到 D:\flux-pm-data\backups，保留最近 14 份；zip 内含 .env.local，注意保管）
powershell -ExecutionPolicy Bypass -File ops\backup.ps1

# 恢复演练：用最新备份还原到临时库并核对，结束后自动 DROP（推荐上线/升级前执行）
powershell -ExecutionPolicy Bypass -File ops\drill-restore.ps1

# 恢复：先确认目标库与备份，生产库恢复必须显式 -ConfirmProdRestore，并先停 API/Worker
powershell -ExecutionPolicy Bypass -File ops\restore.ps1 -BackupPath <备份zip路径> -TargetDatabase <目标库>
```

- 日志位置：`D:\flux-pm-data\prod\logs\api.log`、`worker.log`、`web.log`、`watchdog.log`、`cutover.log`；单文件超过 10MB 自动轮转为 `.1`。
- 备份位置：`D:\flux-pm-data\backups\flux-pm-backup-YYYYMMDD-HHMMSS.zip` 与 `.sha256`、`backup.log`、`restore.log`、`restore-drill.log`。
- 备份 zip 含 `config/.env.local`（敏感），只允许本机保存，建议限制目录权限，不要放共享目录或外传。
- **数据库升级前先备份**；数据库回滚使用备份恢复，而不是逆向执行 SQL。
- 停止生产守护（需要重启/维护时）：先结束命令行包含 `prod\watchdog-prod.vbs` 的 `wscript.exe` 进程，再停对应服务；否则 30 秒内会被守护拉起。

---

## 10. 升级与回滚

- 升级前：先执行一次 `ops\backup.ps1` 并确认最新备份与 `.sha256` 存在。
- 升级步骤：
  1. 备份数据库与 `D:\flux-pm\.env.local`、`D:\flux-pm-data\prod\prod.env`、`D:\flux-pm-data\prod\certs\`；
  2. 用新运行包覆盖程序文件（**保留** `.env.local`、`prod.env`、`certs`、`D:\flux-pm-data` 下的数据/备份）；
  3. 如新版本包含数据库迁移：在 `D:\flux-pm` 执行 `powershell -ExecutionPolicy Bypass -File ops\init-runtime.ps1`（幂等迁移；已有用户不会重建管理员）；
  4. 重新执行 `powershell -ExecutionPolicy Bypass -File ops\windows\install-prod.ps1` 更新生成脚本（如手工改过 `prod.env`，检查其中的模型/Gitee/端口开关）；
  5. 停止并重新启动生产守护（或重启 API/Worker/HTTPS 进程）；
  6. 执行 `ops\status.ps1` 并登录验证。
- 回滚：停守护与服务 → 换回上一版程序文件 → 用 `ops\restore.ps1` 恢复升级前备份（先停 API/Worker；生产库需 `-ConfirmProdRestore`）→ 恢复配置 → 启动并 `ops\status.ps1` 验证。
- 版本变化请看 [`CHANGELOG.md`](CHANGELOG.md)。

---

## 11. 安全与使用提醒

- 本系统定位为**内网/局域网工具**：不要把 8443/8080 暴露到公网或做端口映射；自签证书不适合公网。
- 团队电脑与主机需在同一局域网/WiFi；**关闭 VPN**（可能改路由导致访问不到主机）。如其他电脑打不开，请在主机 Windows 防火墙允许入站 TCP `8443`（以及 `8080`，仅跳转用），或只在需要时放行。
- `.env.local`、`lan.key`、备份 zip（含配置）都属于敏感文件：只留本机、不要打印/截图/提交/外传；`.env.local` 不要放进共享文件夹。
- 生产环境默认以 `NODE_ENV=production` 运行，`COOKIE_SECURE=true`；请始终通过 `https://...` 访问。临时排障才考虑修改 `prod.env` 的 `PROD_HTTP_REDIRECT=0` 并同步调整 `COOKIE_SECURE=false`，排障后务必恢复。
- 同一数据库只能运行 **1 个 Worker**；`prod.env` 中 `PROD_ALLOW_COEXIST_WORKER=0` 为生产默认值。
- 管理员密码请使用强密码并妥善保管；成员离岗时在管理后台停用账号。系统初始默认安全模式（Fake Gitee / Fake Agent），不会发起真实外部写操作；开启真实 Gitee/模型前请确认 `.env.local` 与后台模型通道配置并先备份。
- 主机建议关闭睡眠/休眠并保持常开；如使用开机自启快捷方式，需要 Windows 登录桌面后才会拉起守护。

---

## 12. 常见问题

| 现象 | 处理 |
|---|---|
| 初始化提示 `DATABASE_URL` 缺失/占位符 | 检查 `D:\flux-pm\.env.local` 第 4 节配置；注意当前目录需为 `D:\flux-pm` |
| 数据库连不上 / API 返回 503 | 确认 PostgreSQL 16 已启动且端口与 `DATABASE_URL` 一致；用 `psql` 验证账号密码；查看 `ops\status.ps1` 与 `prod\logs\api.log` |
| 页面能开但接口 502 | API 未启动或正在重启；看 `ops\status.ps1`、`ops\logs.ps1 -Name api -Lines 120` |
| 浏览器提示证书不安全 | 自签证书正常提示：点「高级→继续前往」或按第 7 节信任 `lan.crt`（不要分发 `lan.key`） |
| 登录后一直跳回登录页 | 确认用 `https://` 访问（不是 `http://`）；`COOKIE_SECURE=true` 时 HTTP 不保存登录 Cookie；HTTP 8080 应 301 跳转 |
| 其他电脑打不开 | 关闭 VPN；确认同一局域网；Windows 防火墙放行入站 TCP 8443/8080；主机未睡眠 |
| Worker 不工作/任务一直排队 | `ops\status.ps1` 看 Worker 数量；确认没有同时运行多套 Worker；`ops\logs.ps1 -Name worker -Lines 150` |
| 备份失败 | 检查 `backup.log`、PostgreSQL 是否启动、磁盘空间、`C:\PostgreSQL\16\bin\pg_dump.exe` 是否存在 |
| 忘了管理员密码/无用户 | 如系统还没有用户，重新执行 `ops\init-runtime.ps1` 或 `node apps\api\dist\seed.js`；如已有用户请用数据库管理员按运维流程处理，不要直接删表 |
