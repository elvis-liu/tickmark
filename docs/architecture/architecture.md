# 架构说明

本文档描述 tickmark 仓库的当前结构与文档组织方式。产品定位、场景与设计见 `docs/scenarios/` 与 `docs/designs/`。系统为原生微信小程序（`miniprogram/`）：领域逻辑与本地存储内核、列表页、新增记录页、详情页，配 Node 单测与 lint/test/build 门禁，数据仅保存在本机。

## 当前结构

```
.
├── README.md                 # 项目简介、目录结构与构建/测试说明
├── CLAUDE.md                 # 协作与开发约定
├── .github/
│   └── workflows/
│       └── contract-validation.yml # CI：origins 与文档契约校验
├── LICENSE                   # MIT 许可证
├── .gitignore                # Node.js 通用忽略规则
├── package.json              # lint / test / build 脚本与 ESLint 开发依赖
├── eslint.config.js          # ESLint 配置（小程序 + Node 环境）
├── project.config.json       # 小程序工程配置（miniprogramRoot: miniprogram/）
├── miniprogram/
│   ├── app.js / app.json / app.wxss / sitemap.json
│   ├── domain/record.js      # validateRecord / createRecord / sortRecords / formatMeasuredAt / 常量
│   ├── storage/records-repo.js # createRecordsRepo(storage) + wx 存储适配器
│   └── pages/
│       ├── list/             # 列表页
│       ├── add/              # 新增记录页
│       └── detail/           # 详情页
├── tests/
│   ├── ci/                   # CI 静态契约测试
│   │   ├── workflow-contract.test.js
│   │   └── docs-baseline.test.js
│   ├── domain/record.test.js
│   ├── storage/records-repo.test.js
│   └── pages/                # 页面控制器测试（stub Page / wx）
├── scripts/
│   ├── check-project.js      # npm run build：静态结构校验
│   ├── gate-full.sh          # 契约检查 + lint + test + build
│   └── gate-incremental.sh   # 当前与 gate-full 等价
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
├── tools/
│   └── pr_merge.py           # 平台合并辅助脚本
└── .cortana/                 # 平台契约基线（只读）
```

## 目录职责

### 根目录

| 路径 | 职责 |
| --- | --- |
| `README.md` | 项目入口说明：简介、目录结构、构建与测试方式 |
| `CLAUDE.md` | 面向协作代理与开发者的开发约定 |
| `package.json` | 声明 `lint` / `test` / `build` 脚本；运行时零依赖 |
| `eslint.config.js` | ESLint flat 配置，区分小程序与 Node 全局 |
| `project.config.json` | 小程序工程配置，`miniprogramRoot` 指向 `miniprogram/` |

### `miniprogram/` 小程序源码

| 路径 | 职责 |
| --- | --- |
| `app.js` / `app.json` / `app.wxss` / `sitemap.json` | 小程序入口、页面路由与全局样式 |
| `domain/record.js` | 纯函数领域逻辑：校验、记录构造、排序、时间格式化；不依赖 `wx.*` |
| `storage/records-repo.js` | 本地存储仓储；存储适配器可注入，`wx` 适配器在真机 / 开发者工具使用 |
| `pages/list/` | 列表页：空状态与新增入口、按测量时间倒序的列表、点击进入详情 |
| `pages/add/` | 新增记录页：血压/心率表单、默认可修改的日期时间 picker、字段内联校验错误、保存后返回列表 |
| `pages/detail/` | 详情页：展示记录字段与可选备注、二次确认删除后返回列表 |

### `tests/` 自动化测试

使用 Node 内置 `node --test`，零测试依赖：`tests/domain/record.test.js` 覆盖校验、规范化、排序与格式化；`tests/storage/records-repo.test.js` 覆盖增删查、持久化与损坏容错；`tests/pages/` 通过 stub 全局 `Page` / `wx` 覆盖列表页、新增页与详情页的页面控制器逻辑；`tests/ci/` 静态断言 `contract-validation` workflow 配置契约（触发事件、固定 SHA 检出平台源、两条校验命令、最小权限与并发）及 `.cortana/docs.yaml` 声明的分类目录存在性。

### `scripts/` 门禁与校验

| 路径 | 职责 |
| --- | --- |
| `check-project.js` | `npm run build`：校验 `app.json` 声明的页面四件套、JSON 合法性与关键文件齐全 |
| `gate-full.sh` | 全量门禁：契约基线检查 + `npm run lint` + `npm run test` + `npm run build` |
| `gate-incremental.sh` | 增量门禁，当前与 `gate-full` 等价 |

本地门禁脚本不调用平台的 origins / docs 校验；CI 校验由 `.github/workflows/` 承担。

### `.github/workflows/` CI 校验

| 路径 | 职责 |
| --- | --- |
| `contract-validation.yml` | GitHub Actions 工作流：`push` / `pull_request` 触发，固定 SHA 检出平台机制源 `elvis-liu/cortana`（`agent-runner/src/agent_runner`），注入 `PYTHONPATH` 后执行 `python3 -m agent_runner.mechanisms.origins validate` 与 `python3 -m agent_runner.mechanisms.docs validate`；`main` 分支保护 / 规则集将 `contract-validate` 设为必需检查以阻断违规合并 |

### `docs/` 文档目录

文档分类路径由 `.cortana/docs.yaml` 声明，属于平台契约的一部分：

| 类别 | 路径 | 用途 |
| --- | --- | --- |
| `scenarios` | `docs/scenarios` | 场景文档 |
| `designs` | `docs/designs` | 设计文档（`depth: 1`） |
| `research` | `docs/research` | 调研文档 |
| `adr` | `docs/adr` | 架构决策记录 |
| `architecture` | `docs/architecture` | 架构说明（本文件） |

### `docs/origins/` 待办队列

队列定义由 `.cortana/origins.yaml` 声明：

| 队列 | 文件 | 用途 |
| --- | --- | --- |
| `ideas` | `ideas.md` | 探索性想法，尚不明确是否要做 |
| `issues` | `issues.md` | 已知缺陷与问题 |
| `requests` | `requests.md` | 明确的功能请求 |
| `future-work` | `future-work.md` | 设计文档中「本期不做」的遗留事项，需指回原设计文档 |
| `tech-debt` | `tech-debt.md` | 明知凑合的实现、未完成的技术债治理 |

### `.cortana/` 契约基线

- `.cortana/docs.yaml`：声明文档分类及其目录路径。
- `.cortana/origins.yaml`：声明 origins 队列、语言（`zh-CN`）与目录。
- `.cortana/environment.yaml`：声明 build / test / lint 与门禁命令。
- 该目录为只读契约基线，任何任务均不得修改。

## 模块与代码结构

- 领域层 `miniprogram/domain/record.js` 为纯函数，可脱离小程序运行时在 Node 下单测。
- 存储层 `miniprogram/storage/records-repo.js` 通过注入的 `{get, set}` 适配器读写单个版本化键 `tickmark:records:v1`，值为 `{version: 1, records}`；数据仅在本机，无网络与账号依赖。
- 页面层 `miniprogram/pages/*` 负责交互与展示：列表页、新增页、详情页（展示与删除）。
