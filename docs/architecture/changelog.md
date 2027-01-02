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
- **2027-01-02** — `.gitignore` Node.js 占位规则收敛链结项（origin O-005 → scenario [`gitignore-nodejs-rules-convergence`](../scenarios/gitignore-nodejs-rules-convergence.md) → design [`gitignore-nodejs-rules-convergence`](../designs/2027.01/gitignore-nodejs-rules-convergence.md)（P0，本族无 refine）+ [review](../designs/2027.01/gitignore-nodejs-rules-convergence-review.md)（9 维度 clean，0 finding），链分支 `chain/6b38d37313f2a9d8a54f26f3` 全部 chain-commit 待链尾 PR 入库；上游 origin O-005 翻 done）。配置面：`.gitignore` 由 157 行通用模板收敛为 `node_modules/` 与 `/project.private.config.json` 两条规则，`README.md` 与 `architecture.md` 的 `.gitignore` 描述行改为收敛口径（P0 已同步）。
- 架构同步：**无架构变化（no architecture change）**——仅忽略配置与两处文档描述行，未触及模块、依赖、跨子项目契约、运行时拓扑、门禁边界或事实表；本仓未声明架构地图守护与事实表，无 ADR（未触发决策清单）。
- 引流：**Drain 0 / Merged 0 / Retained 6**——§10 `Commitments` 为空；6 项 `Deferred notes` 为条件性备忘，留存设计文档不引流；O-005 翻 done。
