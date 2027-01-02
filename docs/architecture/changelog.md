# 变更记录

> 链级变更日志：每条 finalize 的链一条记录，只答「改了什么」，append-only、不改写历史。
> 维护者：`scenario-finalize`（每个场景收尾时追加一条）。
> 分工：「为什么这么做」归 `docs/adr/`，方案细节归 design doc / PR，本日志只挂链接不承载论证。

## 条目契约

每条 = 日期 + 链名 + 一句话改了什么 + 链接，**全文上限约 3 行**：

- 必备：scenario / design doc 相对链接、PR 号（链尾 PR 尚未提出时注明「随链尾 PR」）、动了哪一面的一句话摘要；
- 架构级决策附 ADR 链接；「复核确认无漂移」类负结果一句话带过；
- 不入册：实现细节、决策原因、引流清单（origins 条目自带 `Source` 回链）。

## 记录

- **2026-12-31** — tickmark 产品定位与首批场景链结项（origin O-002 → scenario [`tickmark-product-positioning`](../scenarios/tickmark-product-positioning.md) → design [`tickmark-mvp`](../designs/2026.12/tickmark-mvp.md)（P0–P3，本族无 refine）+ [review](../designs/2026.12/tickmark-mvp-review.md)（GAP-2–GAP-6 direct fix 已落地，GAP-1 引流 issues O-006），链分支 `chain/6b3666f992b174dfef95fb08` 全部 chain-commit 待链尾 PR 入库；上游 origin O-002 翻 done）。工程面：原生微信小程序 `miniprogram/`（domain / storage / pages 三层，列表 / 新增 / 详情三页）、`tests/` 单测、`package.json` / ESLint / `scripts/check-project.js` 与门禁脚本。
- 架构同步：**稳态已对齐**——`miniprogram/` 子项目、领域 / 存储 / 页面模块、`tests/`、`scripts/` 已在 `architecture.md`，本次将首段与页面层描述由分阶段历史口径改为稳态表述；本仓未声明架构地图守护与事实表，无 ADR（未触发清单项）。
- 引流 issues O-006（review GAP-1：手动验收 M1–M10 待 WeChat DevTools / 真机执行并记录）；§10 三项 Deferred notes 为条件性备忘，留存设计文档不引流；O-002 翻 done。
- **2027-01-02** — origins 队列与文档契约的 CI 自动校验场景链结项（origin O-004 → scenario [`ci-origins-docs-contract-validation`](../scenarios/ci-origins-docs-contract-validation.md) → design [`ci-origins-docs-contract-validation`](../designs/2027.01/ci-origins-docs-contract-validation.md)（P0–P1，本族无 refine）+ [review](../designs/2027.01/ci-origins-docs-contract-validation-review.md)（GAP-1 引流 issues O-007、O-008，GAP-2 direct fix 已落地，GAP-3 无动作），链分支 `chain/6b38d37e13f2a9d8a54f2703` 全部 chain-commit 待链尾 PR 入库；上游 origin O-004 翻 done）。工程面：新增 `.github/workflows/contract-validation.yml`（`push` / `pull_request` 触发，固定 SHA 检出平台源执行 origins / docs 两条校验）与 `tests/ci/` 静态契约测试，补齐 `docs/research`、`docs/adr` 分类目录（`.gitkeep`）。
- 架构同步：**复核确认无漂移**——CI 工作流、`tests/ci/` 与分类目录已在 `architecture.md` 稳态描述中（P1 落地时同步），本次未改动架构文档；本仓未声明架构地图守护与事实表，无 ADR（未触发清单项）。
- 引流 issues O-007 / O-008（设计 §7 P1 mandatory checklist 两项外部阻塞 / review GAP-1：配置 `CORTANA_READ_TOKEN` 与 `main` 必需检查并执行 §6.3 M1–M7 真机验收）；§10 四项 Deferred notes 为条件性备忘，留存设计文档不引流；O-004 翻 done。
