# tickmark-mvp — design review

> **Review**: 2026-12-31 — post-landing review of [tickmark-mvp.md](tickmark-mvp.md).
> Upstream scenario: [tickmark-product-positioning.md](../../scenarios/tickmark-product-positioning.md) (O-002)
> Status: gaps-found

## 1. Verdict

P0–P3 全部已落地（`tickmark-mvp.md` §7 四阶段均带 `[x]` 完成标记，`sh scripts/gate-full.sh` 通过，68 个 `node --test` 用例全绿，`npm run lint` / `npm run build` 通过）。本次 review 发现 6 条 finding（4 条 should-fix、2 条 nice-to-have），覆盖 4 个维度：读容错只校验外层形状（GAP-3）、写入失败路径未捕获且页面无反馈（GAP-2）、§8.6 决策「关闭 O-001」未在 origins 落地（GAP-4）、手动验收 M1–M10 无执行证据且无运行时行为观测（GAP-1），以及两条小项（GAP-5、GAP-6）。缺口均可直接修复（GAP-1 需人工在 WeChat DevTools / 真机补验，转 origins issues 跟踪），无需 refinement design。

## 2. Dimension summary

| # | Dimension | Result | Findings |
| --- | --- | --- | --- |
| 1 | Design omissions | clean | 0 |
| 2 | Implementation deviations | gaps | 2 |
| 3 | Dangling decisions | gaps | 1 |
| 4 | Leftover deferrals | clean | 0 |
| 5 | Weak tests | clean | 0 |
| 6 | Architecture drift | clean | 0 |
| 7 | Cross-cutting debt | clean | 0 |
| 8 | Implementation quality | gaps | 2 |
| 9 | Runtime effect & operability | gaps | 1 |

维度 7 说明：宿主 `.cortana/origins.yaml` 未声明 `constraints` 列表（已核实文件无 `constraints` 键），按 skill 要求明确记录「宿主未声明横切约束清单」，无逐条判定项。

## 3. Findings

### GAP-1 — 手动验收 M1–M10 无执行证据，运行时行为未被任何可重跑观测覆盖
- **Dimension**: 9 Runtime effect & operability
- **Severity**: should-fix
- **Evidence**: `docs/designs/2026.12/tickmark-mvp.md:268` — P3 完成标记写明「M7–M10 手动验收待 WeChat DevTools / 真机执行」；§6.3（`tickmark-mvp.md:237-248`）的 M1–M10 十项均无执行结果记录；`tests/pages/*.test.js` 全部通过 stub 全局 `Page` / `wx` 加载控制器 JS（`tests/pages/page-harness.js:37-46`），WXML 绑定、picker 交互、`wx.setStorageSync` 真机持久化与离线场景均未被任何测试或脚本触达。
- **Design said**: `tickmark-mvp.md` §7 P1/P2/P3 Validation 分别要求手动验收 M1、M5、M6 / M2、M3、M4 / M7–M10；§6.3 要求按序执行。
- **Reality**: P1–P3 均以自动化单测通过即标记完成，P3 明确承认 M7–M10 未执行；M1–M6 也无执行记录。当前不存在任何对 WXML 渲染或真机存储的可重跑行为观测。
- **Impact**: WXML 绑错事件名、picker 行为差异、真机 `wx.Storage` 持久化失败等只在渲染/真机路径暴露的问题，无法从现有证据排除。
- **Suggestion**: 在 WeChat DevTools / 真机按 §6.3 逐项走查 M1–M10 并记录执行结果（通过/失败与证据），尤其在 P3 删除后重开小程序的持久化路径。
- **Destination**: origins (issues)

### GAP-2 — 存储写入失败未被捕获：保存/删除静默失败或抛出未处理异常
- **Dimension**: 8 Implementation quality
- **Severity**: should-fix
- **Evidence**: `miniprogram/storage/records-repo.js:47-52` — `writeRecords` 直接调用 `storage.set` 无 try/catch（同一文件 `:13-18` 只对 `storage.get` 做了容错）；`miniprogram/pages/add/index.js:113-121` 的 `onSubmit` 直接 `repo.add(input)` 无捕获，异常时不展示任何错误也不清空输入以外地停留在页面；`miniprogram/pages/detail/index.js:50` 的 `repo.remove(this.recordId)` 抛出异常时 `wx.navigateBack()`（`:51`）不会执行。已实测：注入 `set()` 抛 `Error('quota exceeded')` 的适配器后，`repo.add(...)` 直接抛出 `quota exceeded`。另外 `add`/`remove` 在 `readRecords()` 返回的数组上原地 `push`/`splice`（`records-repo.js:70-72`、`:77-82`），当存储适配器返回同一引用时，写入失败后内存中的数组已被修改。
- **Design said**: `tickmark-mvp.md` §5.3 只承诺了读取容错（`:106`），未规定写入失败行为；§9 要求零联网本地存储。
- **Reality**: 写入失败（如存储配额耗尽或平台异常）以未捕获异常形式冒出，用户看到的是「点保存没反应 / 点确认删除没反应」，且没有任何日志或提示可诊断。
- **Impact**: 用户以为已保存/已删除，实际数据未落盘；无错误反馈、无关联日志，无法回答「为什么这次保存没成功」。
- **Suggestion**: 在仓储写入边界 try/catch 并 `console.warn` 记录原因，读取后以副本（`[...readRecords()]`）再修改；页面捕获失败时用既有 `wx.showToast`/字段错误给出「保存失败，请重试」类反馈，删除失败则不返回上一页。
- **Destination**: direct fix

### GAP-3 — 读容错只校验外层形状：`records` 内出现畸形条目时列表页抛出异常或渲染 `NaN`
- **Dimension**: 2 Implementation deviations
- **Severity**: should-fix
- **Evidence**: `miniprogram/storage/records-repo.js:34-44` — 只检查 `parsed.version === STORAGE_VERSION && Array.isArray(parsed.records)`，未校验数组内每条记录的形状；`miniprogram/domain/record.js:134-147` 的 `sortRecords` 直接读取 `a.measuredAt`/`a.createdAt`/`a.id`；`miniprogram/pages/list/index.js:9-19` 的 `toListItem` 直接读取 `record.measuredAt` 等字段。已实测：存储值为 `{version:1, records:[null, {...}]}` 时 `repo.list()` 抛出 `Cannot read properties of null (reading 'measuredAt')`；存储值为 `{version:1, records:[{id:'a'}]}` 时列表页摘要渲染为 `undefined/undefined mmHg · undefined 次/分 · NaN-NaN-NaN NaN:NaN`。
- **Design said**: `tickmark-mvp.md` §5.3（`:106`）— 「存储值缺失、JSON 解析失败或形状不符时按空列表处理（不崩溃、不污染已有键）」。
- **Reality**: 外层形状不符会回落空列表，但 `records` 数组内条目形状不符（缺字段、非对象）不会触发回落，排序或渲染阶段直接崩溃/输出垃圾值。
- **Impact**: 一旦本地键内出现部分写入或旧形状条目，列表页整页崩溃（白屏），违背「损坏数据不崩溃」的明确承诺。
- **Suggestion**: 在 `readRecords` 中对每条记录做最小形状校验（对象、`id` 为字符串、四个数值字段与 `createdAt` 为有限数字、`note` 为字符串）；不合法的条目丢弃并 `console.warn`（或按 §5.3 整体回落 `[]`），并补 `records` 内含畸形条目的单测。
- **Destination**: direct fix

### GAP-4 — §8.6 决策「O-001 视为被 P0 覆盖并关闭」未在 origins 落地
- **Dimension**: 3 Dangling decisions
- **Severity**: should-fix
- **Evidence**: `docs/designs/2026.12/tickmark-mvp.md:297` — 决策为「由本设计 P0 一并交付最小可用工具链，O-001 视为被 P0 覆盖并关闭」；`docs/origins/requests.md:12-13` — O-001 仍为 `Status: open`，未记录关闭与指向本设计的溯源；`docs/origins/requests.md:24-25` 的 O-003（「实现首个可运行的最小功能切片」）同样仍为 `open`，而 P0–P3 已交付该切片。
- **Design said**: §8.6 决策「O-001 视为被 P0 覆盖并关闭」。
- **Reality**: 工具链与 MVP 均已落地，但 origins 队列中的 O-001（及事实已满足的 O-003）状态未更新，池状态与仓库实际不一致。
- **Impact**: 下游 station（finalize / 后续 origin 分析）会把 O-001 / O-003 视为未处理而重复排期或产出重复条目。
- **Suggestion**: 将 `docs/origins/requests.md` 中 O-001 状态改为已关闭并注明由 `docs/designs/2026.12/tickmark-mvp.md` P0 覆盖；顺带核对 O-003 是否同样标记完成（注明由 P0–P3 覆盖）。
- **Destination**: direct fix

### GAP-5 — 备注长度按 UTF-16 码元计数，与设计「字符数」口径不一致
- **Dimension**: 2 Implementation deviations
- **Severity**: nice-to-have
- **Evidence**: `miniprogram/domain/record.js:80-81` — `note.length > NOTE_MAX_LENGTH` 使用 JS `String.length`，按 UTF-16 码元计数；`tests/domain/record.test.js:157-167` 只用 ASCII 字符构造用例。
- **Design said**: `tickmark-mvp.md` §5.2（`:93`）— 「备注长度按去除首尾空白后的字符数计算」。
- **Reality**: 非 BMP 字符（如 emoji）被计为 2 个字符，200 个 emoji 的备注会在 100 个时即被拒绝；BMP 中文不受影响。
- **Impact**: 极小——仅在用户大量输入 emoji 时比文档口径更严格。
- **Suggestion**: 若以「字符数」为准，用 `Array.from(note).length` 计数并补一条 emoji 用例；若接受码元口径，在 §5.2 实施注记中写明。
- **Destination**: direct fix

### GAP-6 — 新增页备注 placeholder 硬编码「200」，未与 `NOTE_MAX_LENGTH` 共用常量
- **Dimension**: 8 Implementation quality
- **Severity**: nice-to-have
- **Evidence**: `miniprogram/pages/add/index.wxml:58` — `placeholder="选填，最多 200 个字符"`，而同一 textarea 的 `maxlength="{{noteMaxLength}}"`（`:55`）绑定 `NOTE_MAX_LENGTH`。
- **Design said**: `tickmark-mvp.md` §5.2 决策 200 字符上限；§5.5 实施注记（`:144`）只承诺 `maxlength` 与校验层共用常量。
- **Reality**: 若上限常量调整，`maxlength` 与校验层会同步，但提示文案仍写 200，UI 与规则相互矛盾。
- **Impact**: 无当前缺陷，仅为常量调整时的维护陷阱。
- **Suggestion**: 改为绑定数据，如 `placeholder="选填，最多 {{noteMaxLength}} 个字符"`。
- **Destination**: direct fix

## 4. Destinations

- **Refinement design** (`tickmark-mvp-refine.md`): 无 —— 无需要设计决策或分阶段落地的事项。
- **Origins pool**: GAP-1 (issues) — 需人工在 WeChat DevTools / 真机执行 M1–M10 并记录结果，不由本链自动化步骤代劳。
- **Direct fix** (no design needed): GAP-2、GAP-3、GAP-4、GAP-5、GAP-6 —— 均为局部小改动（写入容错/页面失败反馈、读容错条目形状校验、origins 状态更新、备注长度口径、placeholder 绑定），可在本 station 的 `direct_fix` 步骤直接落地。
  - GAP-2 — landed 2026-12-31 (direct-fix)
  - GAP-3 — landed 2026-12-31 (direct-fix)
  - GAP-4 — landed 2026-12-31 (direct-fix)
  - GAP-5 — landed 2026-12-31 (direct-fix)
  - GAP-6 — landed 2026-12-31 (direct-fix)
- **No action**: 无。
