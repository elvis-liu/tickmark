# Origins — 队列

明知凑合的实现、remediation 没吃完的部分

## 格式约定

条目语法、取值规则与 ID 分配规则由项目自行维护；新增条目取全池现存最大 ID + 1。

## 队列

### 核对并收敛 .gitignore 中的 Node.js 占位规则
- ID: O-005
- Status: done（design: docs/designs/2027.01/gitignore-nodejs-rules-convergence.md；链分支 chain/6b38d37313f2a9d8a54f26f3 全部 chain-commit 待链尾 PR 入库）
- Source: 仓库现状（README.md / docs/architecture/architecture.md：.gitignore 为通用 Node.js 模板，尚未对应实际工具链）
- Summary: .gitignore 预置了 Node.js 忽略规则而仓库尚无可执行的工具链或构建产物，需在引入实际工具链时核对并收敛规则，避免占位配置与实际工程脱节。
