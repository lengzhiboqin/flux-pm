# flux-pm 版本更新记录

> 本文件随 GitHub 运行包同步，作为运行包的版本更新说明。旧版 v1 工作区历史变更已归档到本地开发仓库 `docs/archive/CHANGELOG-v1.md`（不随运行包同步）。

## v2.1.0（2026-12-28）

### 新增与功能

- **开放注册**：支持新成员自助注册（按部署配置启用/关闭；管理员仍可生成邀请码或直接创建账号），注册后按系统角色与项目角色访问自己参与的项目。
- **每账号个人模型与系统模型申请**：成员可为自己的账号申请/配置个人模型通道；可使用管理员分配的系统模型；管理员在后台统一管理模型通道、密钥（加密保存）与申请。
- **仓库清理与本地/GitHub 分层**：
  - 删除旧版 v1 遗留目录与文件（旧 `server/`、`dashboard/`、`prototype/`、`tools/`、`plan/`、`status/`、`infra/`、根目录旧规划/看板/交接 Markdown 与旧脚本）；旧 v1 文档与模板归档到 `docs/archive/v1/`（仅本地）。
  - 本地开发仓库根目录可见 Markdown 只保留 `README.md` + `CHANGELOG.md`；仅保留 pnpm 开发/构建/测试必需配置（`package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`tsconfig.base.json`、`.npmrc`、`.gitignore`、`.gitattributes`、`.env.example`）。
- **GitHub 运行包发布流程**：
  - 新增 `scripts/publish-github.ps1`：构建后收集运行文件、用 esbuild 将 API/Worker/Seed/迁移脚本打成自包含 ESM bundle（运行时无需 `node_modules`/构建工具链）、生成 `ops/runtime-manifest.json`（文件清单/大小/SHA-256/版本/时间，不含密钥）、创建孤儿提交并可推送 GitHub `main`（替换旧开发镜像历史）。
  - 新增运行包根 `README.md` 模板（`ops/github/README.md`）、首次运行初始化脚本 `ops/init-runtime.ps1` 与环境模板 `ops/windows/runtime.env.example`。
  - 运行包根目录严格只有 `README.md`、`CHANGELOG.md` 与运行所需文件夹 `apps/`、`packages/`、`ops/`；不含源码、测试、开发 docs、开发配置、`.github`、`.env.local`、证书、日志、备份或依赖目录。
  - 新增本地未跟踪垃圾清理脚本 `scripts/cleanup-local.ps1`（默认 dry-run，`-Execute` 才执行；由负责人在主工作树执行）。

### 版本与兼容

- 版本号统一升级为 `2.1.0`：根 `package.json` 与 7 个 workspace 包（`apps/api`、`apps/worker`、`apps/web`、`packages/db`、`packages/gitee-client`、`packages/model-client`、`packages/shared`），`packages/shared/src/constants.ts` 的 `APP_VERSION` 同步为 `2.1.0`。
- 数据库迁移继续位于 `packages/db/drizzle/*.sql`（幂等）；已有 v2.0.0 数据可原地升级，无破坏性表变更（新增迁移随对应功能分支合并）。
- 生产部署仍使用 Windows 原生方案（Node 24 + PostgreSQL 16 + `ops/` 脚本）；`ops/` 既有生产脚本行为保持兼容。

### 验证摘要

- 清理与功能合并后 `pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm test`（259 个用例全部通过）、`pnpm build` 全部通过；测试仅使用 `flux_pm_test`，未写入真实库。
- 发布脚本完成 `-DryRun`、本地临时 staging、临时 bare 仓库推送与内容审计；运行包在干净临时目录按 README 从零建库/迁移/初始化管理员/启动 HTTPS + API + Worker 并登录冒烟通过（不影响生产端口与数据）。
- 详细清单、目录树、验证结果与待办见本地开发仓库 `docs/55-清理与GitHub运行包说明.md`。

## v2.0.0（2026-12-28）

> v2 从零重做后的首个正式发布版本。旧 v1 工作区看板/流程不再使用，数据只读归档。

### 范围

- **账号与权限**：本地账号 + 管理员邀请码/建号；系统角色 `admin/member`，项目角色 `owner/editor/viewer` + 指定需求验收人；服务端会话 Cookie + CSRF 双提交 + 登录限流 + 审计日志。
- **项目与向导**：5 问创建向导、技术方案推荐、初始需求与项目空间准备；项目成员与验收人管理。
- **想法 → 需求 → 计划**：想法收件箱（追问 1–3 题）→ 需求卡确认/修改 → 自动拆阶段/任务；支持规则引擎与模型通道回退。
- **自动推进编排**：Worker 独立进程按项目队列自动推进任务；阶段完成通知验收；退回重跑（带反馈）；暂停/继续；卡住/阻塞提示。
- **多人协同**：评论与 `@` 成员、通知中心与“待我处理”、验收人指派、项目驾驶舱。
- **新想法分流与冲突决策**：开发中新想法先分类（补充/新需求/重复等）；与进行中任务冲突必须由人决定。
- **模型设置与真实 Gitee 适配器**：管理员模型通道（密钥加密存储、连通性测试）、全局/项目/任务三级分配；Gitee 企业 API 适配器；默认 Fake 安全模式；OpenAI 兼容编码 Agent 工具循环。
- **生产运行与运维**：零依赖 `ops/prod-server.mjs`（内置 TLS、HTTPS 静态站点 + `/api` 反代含 SSE、HTTP 301 跳转）；Windows 启动文件夹 + VBS 守护每 30 秒拉起 PG/API/Worker/HTTPS 并每日自动备份；备份/恢复/演练/自检/日志脚本；旧系统数据只读归档；新成员上手指南与无头浏览器首次登录走查。

### 已知限制

- 真实 AI 模型调用需在后台配置可用模型通道并绑定；默认安全模式为 `GITEE_ENABLED=false`、`GITEE_CLIENT=fake`、`AGENT_RUNNER=fake`，不触达真实 Gitee/外网模型。
- 局域网使用自签 HTTPS 证书，首次访问需信任或跳过警告；证书到期前可用 `ops/generate-cert.ps1 -Force` 轮换。
- 未接入企业微信/Slack 等外部通知；监控为 watchdog + `ops/status.ps1` 轻量脚本。
- 面向 3–4 人局域网团队与单机常开 Windows 主机；未使用 Windows 服务/Task Scheduler。
- 旧系统 `.flux-pm` 数据仅只读归档，不迁移、不写回新库。

### 升级与回滚摘要

- 升级：合并 `main` → `pnpm install --frozen-lockfile && pnpm build` → 运行 `ops\windows\install-prod.ps1` → 按运维手册切换/重启守护。
- 回滚：停生产守护与服务 → 部署上一个已知良好版本或运行包 → 用 `ops\restore.ps1` 从备份恢复数据库（生产库需 `-ConfirmProdRestore`）→ 恢复配置 → 启动并运行 `ops\status.ps1`。数据库迁移回滚采用“恢复备份”而非逆向 SQL。备份还原演练约 11 秒，20 张表计数与 manifest 一致。
