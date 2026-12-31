# tickmark

tickmark 是一个处于**初始脚手架阶段**的仓库：目前仅包含项目文档骨架、开源许可与开发环境忽略配置，尚未加入业务源码、包管理清单、构建脚本或测试。

## 当前状态

- 仓库初始化于 2026 年（`Initial commit`）。
- 尚无 `package.json` 等包配置，也无可执行的构建 / 测试入口。
- `.gitignore` 采用通用的 Node.js 忽略模板，暗示项目计划使用 Node.js 生态工具链，但这一点尚未落实为实际配置。

## 目录结构

```
.
├── README.md                 # 项目说明（本文件）
├── LICENSE                   # MIT 许可证
├── .gitignore                # Node.js 通用忽略规则
├── CLAUDE.md                 # 协作与开发约定
├── docs/
│   ├── architecture/
│   │   └── architecture.md   # 架构与目录说明
│   ├── adr/                  # 架构决策记录（暂无文档）
│   ├── designs/              # 设计文档（暂无文档）
│   ├── research/             # 调研文档（暂无文档）
│   ├── scenarios/            # 场景文档（暂无文档）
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

当前仓库**没有**构建与测试入口：

- 不存在 `package.json`、`Makefile`、`pyproject.toml` 等构建配置；
- 不存在 `src/`、`test/` 等源码或测试目录；
- 无可运行的 lint / typecheck / test 命令。

待引入具体工具链后，请在此处补充实际命令。在加入代码前，不应在文档中虚构这些命令。

## 文档

- [CLAUDE.md](CLAUDE.md) — 协作与开发约定
- [docs/architecture/architecture.md](docs/architecture/architecture.md) — 架构与目录结构说明
- `docs/origins/*.md` — 需求 / 缺陷 / 想法 / 技术债的流转队列

## 许可证

[MIT](LICENSE) © 2026 elvis-liu
