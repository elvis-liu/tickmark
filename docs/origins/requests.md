# Origins — 队列

明确的功能请求，用户 / 使用方点名要的

## 格式约定

条目语法、取值规则与 ID 分配规则由项目自行维护；新增条目取全池现存最大 ID + 1。

## 队列

### 搭建 Node.js 项目工具链与基础验证入口
- ID: O-001
- Status: done（由 docs/designs/2026.12/tickmark-mvp.md P0 覆盖并交付：package.json、lint/test/build 与门禁脚本）
- Source: 仓库现状（README.md / CLAUDE.md：初始脚手架阶段，无 package.json 与 lint/typecheck/test 入口）
- Summary: 仓库已有 .gitignore 的 Node.js 模板却尚无包配置与可执行脚本，需要引入 package.json 及 lint、typecheck、test 命令，并在 README / CLAUDE.md 同步实际用法。

### 明确 tickmark 产品定位与首批场景、设计文档
- ID: O-002
- Status: done（design: docs/designs/2026.12/tickmark-mvp.md；链分支 chain/6b3666f992b174dfef95fb08 全部 chain-commit 待链尾 PR 入库）
- Source: 仓库现状（README.md 仅描述脚手架状态；docs/scenarios、docs/designs 为空）
- Summary: docs/scenarios 与 docs/designs 目前无任何文档，需要明确 tickmark 要解决的问题、目标用户与首批使用场景，并形成对应设计文档，作为后续需求拆分与实现的依据。

### 实现首个可运行的最小功能切片
- ID: O-003
- Status: done（由 docs/designs/2026.12/tickmark-mvp.md P0–P3 实现并验证）
- Source: 仓库现状（docs/architecture/architecture.md：尚无 src/ 等源码目录及任何业务代码）
- Summary: 在工具链与首批设计文档就绪后，实现 tickmark 的首个最小可运行功能并配套测试，使仓库从纯文档脚手架进入可验证的代码阶段。
