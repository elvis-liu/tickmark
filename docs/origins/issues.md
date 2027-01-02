# Origins — 队列

已知缺陷与问题，含 issue 摘要与链接

## 格式约定

条目语法、取值规则与 ID 分配规则由项目自行维护；新增条目取全池现存最大 ID + 1。

## 队列

### 在 WeChat DevTools / 真机执行手动验收 M1–M10 并记录结果
- ID: O-006
- Status: open
- Source: docs/designs/2026.12/tickmark-mvp.md §6.3 引流（review GAP-1）
- Summary: 设计文档 §6.3 的十项手动验收（M1–M10）尚未在 WeChat DevTools / 真机执行并记录结果，页面渲染、交互、真机本地持久化与离线路径缺少可重跑的观测证据。需由人工按清单逐项走查并记录通过 / 失败与证据。

### 配置 CORTANA_READ_TOKEN 并确认 Actions 已启用以启用 CI 契约校验
- ID: O-007
- Status: open
- Source: docs/designs/2027.01/ci-origins-docs-contract-validation.md §7 引流（review GAP-1）
- Summary: tickmark 仓库 Actions secrets 为空，contract-validation 工作流在检出平台机制源步骤因缺少 CORTANA_READ_TOKEN 失败，任何推送与 PR 的 contract-validate 检查均为红。需仓库所有者创建只读 elvis-liu/cortana 的 token 写入该 secret，并确认 Actions 已启用。

### 在真实 GitHub 上执行 M1–M7 手动验收并记录结果
- ID: O-008
- Status: open
- Source: docs/designs/2027.01/ci-origins-docs-contract-validation.md §6.3 引流（review GAP-1）
- Summary: 设计文档 §6.3 的七项手动验收（M1–M7，覆盖 AC-1 至 AC-7）尚未在真实 GitHub 仓库执行并记录结果，main 必需检查 contract-validate 也待配置，CI 的通过路径与违规阻断缺少运行观测。需在仓库前置配置完成后按清单逐项验证并回填通过 / 失败与证据。
