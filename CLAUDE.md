# CLAUDE.md

本文件记录在 tickmark 仓库中协作与开发的约定。内容以仓库当前实际状态为准。

## 项目现状

- 当前处于初始脚手架阶段：仅包含文档骨架、`LICENSE`、`.gitignore` 与 `.cortana/` 契约配置，尚无源码、包配置、构建与测试脚本。
- 在引入真实代码与工具链之前，不要假设或编造任何目录、脚本、命令的存在。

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

- 目前仓库没有任何自动化检查或测试命令。引入工具链后，应在此处补充实际的 lint / typecheck / test 命令，并遵循“先跑窄范围测试，再跑受影响范围”的验证方式。
- 当前提交前可用 `git status`、`git diff` 自查变更范围，确保不包含无关改动。

## 变更纪律

- 最小改动：只改必须改的内容，不顺手重构或格式化无关文件。
- 不修改 `.cortana/` 下的任何文件。
- 不凭空新增文档中不存在的目录、脚本或命令。
