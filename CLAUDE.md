# CLAUDE.md

本文件记录在 tickmark 仓库中协作与开发的约定。内容以仓库当前实际状态为准。

## 项目现状

- 已完成 P0 工程脚手架：原生微信小程序（`miniprogram/`，CommonJS）、`miniprogram/domain/record.js` 领域逻辑、`miniprogram/storage/records-repo.js` 存储仓储、`tests/` 单测与 lint/test/build 脚本。
- 已完成 P1：`pages/list/index` 真实列表页与 `pages/detail/index` 详情页。
- 已完成 P2：`pages/add/index` 新增记录页（表单、默认/可修改测量时间、字段校验错误内联展示、保存后返回列表），`app.json` 已注册路由。
- 已完成 P3：`pages/detail/index` 删除（删除按钮 + `wx.showModal` 二次确认、确认后移除并返回列表刷新）；`docs/designs/2026.12/tickmark-mvp.md` 全部阶段已落地。

## 语言与文档约定

- 文档语言以中文为主（`.cortana/origins.yaml` 声明 `language: zh-CN`）。
- 文档分类与存放位置由 `.cortana/docs.yaml` 声明，写作时按下表落位：

  | 类别 | 路径 |
  | --- | --- |
  | scenarios | `docs/scenarios` |
  | designs | `docs/designs`（`depth: 1`） |
  | research | `docs/research` |
  | adr | `docs/adr` |
  | architecture | `docs/architecture` |

- 架构说明写入 `docs/architecture/architecture.md`。
- 文档需反映仓库实际结构；仓库结构变化时同步更新 README / CLAUDE.md / 架构文档。

## Origins 队列

待办事项按性质进入 `docs/origins/` 下的队列文件：

| 队列 | 文件 | 用途 |
| --- | --- | --- |
| ideas | `ideas.md` | 探索性想法，尚不明确是否要做 |
| issues | `issues.md` | 已知缺陷与问题 |
| requests | `requests.md` | 明确的功能请求 |
| future-work | `future-work.md` | 设计文档中「本期不做」的遗留事项 |
| tech-debt | `tech-debt.md` | 明知凑合的实现、未完成的技术债治理 |

条目语法与 ID 分配由项目自行维护；新增条目取全池现存最大 ID + 1。`future-work` 条目需指回原设计文档。

## 契约基线

- `.cortana/` 下的文件是平台契约基线，**只读，不得修改**。
- 文档目录的解析以 `python3 -m agent_runner.mechanisms.docs categories --json` 的输出为准。

## 开发与验证

- 首次使用先安装开发依赖：`npm install`（运行时不依赖任何 npm 包，`devDependencies` 仅 ESLint）。
- 可用命令：`npm run lint`（ESLint）、`npm run test`（`node --test`）、`npm run build`（`node scripts/check-project.js` 静态结构校验）。
- 门禁：`sh scripts/gate-incremental.sh`（增量，当前与全量等价）、`sh scripts/gate-full.sh`（契约检查 + lint + test + build）。
- CI：`.github/workflows/contract-validation.yml` 在每次 `push` 与 `pull_request` 时运行平台校验 `python3 -m agent_runner.mechanisms.origins validate` 与 `python3 -m agent_runner.mechanisms.docs validate`（固定 SHA 检出平台机制源并注入 `PYTHONPATH`）；`main` 必需检查 `contract-validate` 承载合并阻断。
- 本地复现 CI 判定：直接运行上述两条平台命令（需环境已安装 `agent_runner`，例如 Cortana connector 运行环境）；本地门禁脚本不调用这两条平台校验。
- 验证遵循「先跑窄范围测试，再跑受影响范围」：开发时先跑对应测试文件（如 `node --test tests/domain/record.test.js`），收尾再跑完整门禁。
- 提交前用 `git status`、`git diff` 自查变更范围，确保不包含无关改动。

## 变更纪律

- 最小改动：只改必须改的内容，不顺手重构或格式化无关文件。
- 不修改 `.cortana/` 下的任何文件。
- 不凭空新增文档中不存在的目录、脚本或命令。
