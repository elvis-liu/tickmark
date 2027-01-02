# Origins — 队列

探索性想法——「要是能 X 就好了」类，尚不明确要不要做

## 格式约定

条目语法、取值规则与 ID 分配规则由项目自行维护；新增条目取全池现存最大 ID + 1。

## 队列

### 为 origins 队列与文档契约增加 CI 自动校验
- ID: O-004
- Status: done（design: docs/designs/2027.01/ci-origins-docs-contract-validation.md；链分支 chain/6b38d37e13f2a9d8a54f2703 全部 chain-commit 待链尾 PR 入库）
- Source: 仓库现状（.cortana/origins.yaml 声明五类队列；CLAUDE.md 将 .cortana/ 视为只读契约基线）
- Summary: 在引入 CI 后自动执行 origins validate 与文档分类校验，让新增需求条目格式、ID 唯一性与契约一致性不依赖本地手动检查。
