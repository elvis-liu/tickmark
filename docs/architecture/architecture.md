# 架构说明

本文档描述 tickmark 仓库的当前结构与文档组织方式。仓库当前处于**初始脚手架阶段**，尚无业务源码、包配置、构建脚本或测试，因此本文不涉及代码模块划分，仅说明实际存在的目录及其职责。

## 当前结构

```
.
├── README.md                 # 项目简介、目录结构与构建/测试说明
├── CLAUDE.md                 # 协作与开发约定
├── LICENSE                   # MIT 许可证
├── .gitignore                # Node.js 通用忽略规则
├── docs/
│   ├── architecture/         # 架构文档（本文件所在目录）
│   ├── adr/                  # 架构决策记录
│   ├── designs/              # 设计文档
│   ├── research/             # 调研文档
│   ├── scenarios/            # 场景文档
│   └── origins/              # 待办来源队列
│       ├── ideas.md
│       ├── issues.md
│       ├── requests.md
│       ├── future-work.md
│       └── tech-debt.md
└── .cortana/                 # 平台契约基线（只读）
    ├── docs.yaml
    └── origins.yaml
```

## 目录职责

### 根目录

| 路径 | 职责 |
| --- | --- |
| `README.md` | 项目入口说明：简介、目录结构、构建与测试方式 |
| `CLAUDE.md` | 面向协作代理与开发者的开发约定 |
| `LICENSE` | MIT 许可证 |
| `.gitignore` | 通用忽略规则（面向 Node.js 生态的模板，尚未对应实际工具链） |

### `docs/` 文档目录

文档分类路径由 `.cortana/docs.yaml` 声明，属于平台契约的一部分：

| 类别 | 路径 | 用途 | 当前状态 |
| --- | --- | --- | --- |
| `scenarios` | `docs/scenarios` | 场景文档 | 空 |
| `designs` | `docs/designs` | 设计文档（`depth: 1`） | 空 |
| `research` | `docs/research` | 调研文档 | 空 |
| `adr` | `docs/adr` | 架构决策记录 | 空 |
| `architecture` | `docs/architecture` | 架构说明（本文件） | 已建立 |

### `docs/origins/` 待办队列

队列定义由 `.cortana/origins.yaml` 声明：

| 队列 | 文件 | 用途 |
| --- | --- | --- |
| `ideas` | `ideas.md` | 探索性想法，尚不明确是否要做 |
| `issues` | `issues.md` | 已知缺陷与问题 |
| `requests` | `requests.md` | 明确的功能请求 |
| `future-work` | `future-work.md` | 设计文档中「本期不做」的遗留事项，需指回原设计文档 |
| `tech-debt` | `tech-debt.md` | 明知凑合的实现、未完成的技术债治理 |

所有队列当前均为空（内容仅包含格式约定与空队列占位）。

### `.cortana/` 契约基线

- `.cortana/docs.yaml`：声明文档分类及其目录路径。
- `.cortana/origins.yaml`：声明 origins 队列、语言（`zh-CN`）与目录。
- 该目录为只读契约基线，任何任务均不得修改。

## 模块与代码结构

目前**不存在**源码目录、模块划分或依赖配置：

- 无 `src/`、`lib/` 等源码目录；
- 无 `package.json`、`Makefile`、`pyproject.toml` 等构建/包配置；
- 无 `test/`、`tests/` 等测试目录；
- 无 CI 配置。

后续引入代码后，应在此处补充模块划分、依赖关系、数据流与关键入口说明，并同步更新 `README.md` 与 `CLAUDE.md`。
