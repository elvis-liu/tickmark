# tickmark

tickmark 是一款面向非技术个人用户的微信小程序血压记录工具：零账号、零联网，数据仅保存在本机。

## 当前状态

- 已完成 P0 工程脚手架：原生微信小程序骨架、领域与存储内核、单测与门禁脚本。
- 已完成 P1：列表页（空状态、倒序展示、跳转详情）与详情页（字段与可选备注展示）。
- 已完成 P2：新增记录页（表单、默认可修改测量时间、字段校验错误内联展示、保存后返回列表）。
- 已完成 P3：详情页删除（二次确认、确认后移除并返回列表刷新）；全部阶段已按设计文档 [docs/designs/2026.12/tickmark-mvp.md](docs/designs/2026.12/tickmark-mvp.md) 落地。

## 目录结构

```
.
├── README.md                 # 项目说明（本文件）
├── LICENSE                   # MIT 许可证
├── .gitignore                # Node.js 通用忽略规则
├── CLAUDE.md                 # 协作与开发约定
├── .github/
│   └── workflows/
│       └── contract-validation.yml # CI：origins 与文档契约校验
├── package.json              # lint / test / build 脚本与 ESLint 开发依赖
├── eslint.config.js          # ESLint 配置
├── project.config.json       # 小程序工程配置（miniprogramRoot: miniprogram/）
├── miniprogram/
│   ├── app.js / app.json / app.wxss / sitemap.json
│   ├── domain/record.js      # 校验 / 记录构造 / 排序 / 格式化
│   ├── storage/records-repo.js # 本地存储仓储
│   └── pages/
│       ├── list/             # 列表页
│       ├── add/              # 新增记录页
│       └── detail/           # 详情页
├── tests/
│   ├── ci/                   # CI 静态契约测试（workflow 与文档分类基线）
│   │   ├── workflow-contract.test.js
│   │   └── docs-baseline.test.js
│   ├── domain/record.test.js
│   ├── storage/records-repo.test.js
│   └── pages/                # 页面控制器测试（stub Page / wx）
├── scripts/
│   ├── check-project.js      # npm run build 的静态结构校验
│   ├── gate-full.sh          # 契约检查 + lint + test + build
│   └── gate-incremental.sh   # 当前与 gate-full 等价
├── docs/
│   ├── architecture/
│   │   └── architecture.md   # 架构与目录说明
│   ├── adr/                  # 架构决策记录（暂无文档）
│   ├── designs/              # 设计文档
│   ├── research/             # 调研文档（暂无文档）
│   ├── scenarios/            # 场景文档
│   └── origins/              # 待办来源队列
│       ├── ideas.md          # 探索性想法
│       ├── issues.md         # 已知缺陷与问题
│       ├── requests.md       # 明确的功能请求
│       ├── future-work.md    # 本期不做的遗留事项
│       └── tech-debt.md      # 技术债
└── .cortana/                 # 平台契约基线（只读，勿修改）
    ├── docs.yaml             # 文档分类目录声明
    └── origins.yaml          # Origins 队列声明
```

## 构建与测试

首次使用先安装开发依赖：`npm install`。

- `npm run lint` — ESLint 检查（`eslint .`）
- `npm run test` — Node 内置测试运行器（`node --test`，零测试依赖）
- `npm run build` — 静态结构校验（`node scripts/check-project.js`）
- `sh scripts/gate-incremental.sh` / `sh scripts/gate-full.sh` — 门禁：契约检查 + lint + test + build

### CI 校验

- 工作流 `.github/workflows/contract-validation.yml` 在每次 `push` 与 `pull_request` 时自动运行两条平台校验命令：`python3 -m agent_runner.mechanisms.origins validate` 与 `python3 -m agent_runner.mechanisms.docs validate`（从仓库根目录执行）。
- 工作流固定 SHA 检出平台机制源 `elvis-liu/cortana` 的 `agent-runner/src/agent_runner`，通过 `PYTHONPATH` 导入；校验失败时 job 失败、`contract-validate` 检查变红。
- `main` 分支保护 / 规则集将 `contract-validate` 设为必需检查，检查未通过时无法合并该 PR。
- 本地复现需要环境中已安装 `agent_runner`（如 Cortana connector 运行环境）；本地门禁脚本不调用这两条平台命令。

## 文档

- [CLAUDE.md](CLAUDE.md) — 协作与开发约定
- [docs/architecture/architecture.md](docs/architecture/architecture.md) — 架构与目录结构说明
- `docs/origins/*.md` — 需求 / 缺陷 / 想法 / 技术债的流转队列

## 许可证

[MIT](LICENSE) © 2026 elvis-liu
