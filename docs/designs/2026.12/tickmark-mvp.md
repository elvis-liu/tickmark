# tickmark 血压记录小程序 MVP 设计

> **Reviewed**: 2026-12-31 — see [tickmark-mvp-review.md](tickmark-mvp-review.md) (design + implementation review pass; do not re-review).
> 上游场景：[tickmark 产品定位与首批场景](../../scenarios/tickmark-product-positioning.md)（O-002）
> 日期：2026-12-31
> 状态：**P0–P3 已落地（2026-12-31）**（§8 待审核决策已于 2026-12-31 全部确认）

## 1. 概述与需求溯源

本设计把场景文档 [tickmark 产品定位与首批场景](../../scenarios/tickmark-product-positioning.md) 定义的「面向非技术个人用户的微信小程序血压记录工具」落地为可实施的技术方案。场景已经确定了**做什么**：零账号、零联网、数据仅存本机的增 / 查 / 删最小闭环，包含空状态、录入校验、按测量时间倒序的列表、详情查看、二次确认删除与本地持久化，以及 AC-1 至 AC-14 共 14 条验收标准。本设计只回答**怎么做**，不重新讨论范围。

产品定位是一句话：**打开就能记、记完就在本机、不需要任何账号或网络**。由此推导出全部技术选择——原生微信小程序、纯本地存储、无后端依赖、无登录态、无第三方 SDK（尤其不引入任何会触发网络请求或用户追踪的能力）。

本设计同时承接仓库工具链尚缺的现状：`.cortana/environment.yaml` 已声明 `build` / `test` / `lint` 与 `gate.incremental` / `gate.full` 命令（`npm run build`、`npm run test`、`npm run lint`、`sh scripts/gate-incremental.sh`、`sh scripts/gate-full.sh`），但仓库当前没有 `package.json`（见 `README.md` 与 `docs/architecture/architecture.md`）。P0 会一并建立满足这些声明的工程骨架。

### 1.1 横切约束核对

宿主在 `.cortana/origins.yaml` 中**未声明 `constraints` 列表**（与场景 §5 一致），因此本设计无适用横切约束项，无需逐条落地或申请豁免。

## 2. 目标与非目标

### 2.1 目标

- 交付原生微信小程序，无需注册登录，离线可用（AC-14）。
- 完成血压记录的增、查、删最小闭环：空状态（AC-1）、新增与校验（AC-2 至 AC-8）、倒序列表与详情（AC-9、AC-10）、二次确认删除（AC-11、AC-12）。
- 数据仅保存在本机 `wx.Storage`，关闭重开后内容与顺序不变（AC-13）。
- 建立可验证的工程基础：`npm run lint` / `npm run test` / `npm run build` 与门禁脚本可跑通，领域逻辑可在 Node 下脱离小程序运行时单测。

### 2.2 非目标（摘要，详见 §9）

- 账号、云端同步、多设备共享。
- 数据导出或分享、医疗建议 / 血压分级、测量提醒、统计与趋势图表、编辑已有记录。

## 3. 关键设计决策

| # | 决策 | 一句话理由 |
| --- | --- | --- |
| D1 | 原生微信小程序（WXML / WXSS / JavaScript，CommonJS），不引入 Taro / uni-app 等框架 | 3 个页面、无跨端诉求；原生方案零构建链、包体最小、离线最稳 |
| D2 | 领域逻辑与页面解耦：`miniprogram/domain/` 纯函数 + `miniprogram/storage/` 可注入存储适配器 | 脱离 `wx.*` 运行时用 `node --test` 直接单测校验与排序规则 |
| D3 | 数据存于单个带版本号的本地键 `tickmark:records:v1`，值为 `{version, records}` | 原子读写、便于未来迁移，且不依赖网络 |
| D4 | 测量时间以毫秒时间戳存储、展示到分钟；列表按 `measuredAt` 倒序，同时间按 `createdAt` 倒序 | 排序确定、可单测；同时间记录顺序稳定可预期 |
| D5 | 校验规则集中在 `domain/record.js::validateRecord`，返回结构化字段错误列表 | 页面只负责展示错误，规则单一事实源，AC-4 至 AC-7 可逐条单测 |
| D6 | 删除入口放在详情页底部按钮，经 `wx.showModal` 二次确认后调用仓储删除 | 交互最简单、误触率低，符合非技术用户预期 |
| D7 | 测试用 Node 内置 `node --test`（零测试依赖）；lint 用 ESLint；`build` 为静态结构校验脚本 | 原生小程序无编译步骤，避免为 MVP 引入重型构建链 |

## 4. 现状与差距

| 维度 | 现状（已核实） | 本设计新增 |
| --- | --- | --- |
| 仓库形态 | 仅文档骨架、`LICENSE`、`.gitignore`、`.cortana/`、`scripts/gate-*.sh`、`tools/`（见 `README.md`、`docs/architecture/architecture.md`） | `miniprogram/` 小程序源码、`tests/`、`package.json`、ESLint 配置、`scripts/check-project.js` |
| 工具链 | `.cortana/environment.yaml` 声明了 `npm run build/test/lint`，但仓库无 `package.json`，命令不可执行 | P0 补齐 `package.json` 与三个脚本，并使 `scripts/gate-full.sh` 调用它们 |
| 业务能力 | 无任何源码：不能新增、查看、删除记录（场景 §3） | 领域模型、校验、存储仓储、三个页面完整闭环 |
| 小程序工程配置 | 无 `project.config.json` / `app.json` | `project.config.json`（`miniprogramRoot: "miniprogram/"`）、`app.json` 页面路由 |
| 测试入口 | 无测试文件、无测试框架 | `node --test tests/` 单测套件 + 手动验收清单 |
| 文档 | 场景文档已存在（`docs/scenarios/tickmark-product-positioning.md`） | 本文档；P0 同步 `README.md` / `CLAUDE.md` 中的实际命令 |

## 5. 详细设计

### 5.1 数据模型

单条记录（`miniprogram/domain/record.js`）：

```js
{
  id: string,           // 本地唯一 ID：`${createdAt.toString(36)}-${seq.toString(36)}` 或随机后缀
  systolic: number,     // 收缩压，整数 mmHg
  diastolic: number,    // 舒张压，整数 mmHg
  heartRate: number,    // 心率，整数 次/分
  measuredAt: number,   // 测量时间，毫秒时间戳（本地时间语义）
  note: string,         // 备注，可空字符串；空字符串视为「未填写」
  createdAt: number     // 记录创建时间，毫秒时间戳，用于同 measuredAt 的稳定排序
}
```

- 测量时间输入为「日期 + 时间」两个原生 picker（`mode="date"` 与 `mode="time"`），组合为本地时区的毫秒时间戳；默认填当前时刻。
- 展示格式统一为 `YYYY-MM-DD HH:mm`（本地时间），由 `formatMeasuredAt(ts)` 纯函数生成。
- 备注为空（`""` 或纯空白）时规范化为 `""`，详情页不渲染备注区域（AC-8）。

### 5.2 校验规则

`validateRecord(input)` 接收原始表单字符串，返回 `{ok: boolean, errors: Array<{field, code, message}>}`，不做任何保存副作用：

| 规则 | 判定 | 对应 AC |
| --- | --- | --- |
| 必填 | 收缩压 / 舒张压 / 心率去空白后非空 | AC-4 |
| 正整数 | trim 后必须匹配 `^[1-9]\d*$`（拒绝小数、0、负数、非数字、科学计数法） | AC-5 |
| 合理范围 | 收缩压 50–260、舒张压 30–200、心率 30–220（**包含端点**，即 `50 <= x <= 260` 等；见 §8.1 决策） | AC-6 |
| 舒张压 < 收缩压 | 两项均为合法正整数后比较，`diastolic >= systolic` 报错 | AC-7 |
| 备注 | 可选；**上限 200 字符**（输入框 `maxlength=200`，校验层兜底，见 §8.2 决策） | AC-8 |

- 多条规则可同时触发时返回全部字段错误，页面按字段内联提示；只要有任一错误，不调用保存。
- 错误文案集中在 `domain/record.js` 的 `ERROR_MESSAGES` 常量，页面不硬编码文案。
- 表单输入保持字符串，直到校验通过再由 `createRecord` 转为 number，避免非法值进入存储。
- `code` 取值为 `REQUIRED` / `NOT_POSITIVE_INTEGER` / `OUT_OF_RANGE` / `DIASTOLIC_NOT_LESS_THAN_SYSTOLIC` / `NOTE_TOO_LONG` / `INVALID_MEASURED_AT`；备注长度按去除首尾空白后的字符数计算；`measuredAt` 在非空且无法转为有限数值时报告 `INVALID_MEASURED_AT`。

> **P0 实施注记**：新增了设计未列明的 `measuredAt` 合法性校验（`INVALID_MEASURED_AT`）与固定错误码集合；舒张压与收缩压的比较在两者均为可解析正整数时即执行（即使其中一项同时触发范围错误），以便一次提交暴露全部表单问题。

### 5.3 本地持久化

- 存储键：`tickmark:records:v1`，值形状 `{version: 1, records: Record[]}`，通过 `wx.getStorageSync` / `wx.setStorageSync` 读写（同步 API，单机小数据量足够且实现最简单）。
- 仓储接口（`miniprogram/storage/records-repo.js`）：
  - `createRecordsRepo(storage)`——`storage` 为 `{get(key), set(key, value)}` 适配器；小程序端注入基于 `wx.*StorageSync` 的实现（`createWxStorageAdapter()`），测试注入内存 `Map` 实现。
  - `list()` → 按 §5.4 排序后的记录数组
  - `getById(id)` → 记录或 `null`
  - `add(input)` → 校验通过后生成记录、追加写入、返回 `{ok: true, record}`；校验失败返回 `{ok: false, errors}` 不写入
  - `remove(id)` → 按 id 删除并写回，返回是否删除的布尔值（不存在时幂等返回 `false`）
- 读取容错：存储值缺失、JSON 解析失败或形状不符时按空列表处理（不崩溃、不污染已有键），并在 `console.warn` 输出原因；存储 `get` 抛错同样回落到空列表；无网络、无账号即可工作（AC-14）。
- `createRecord(input, options)` 支持可选 `{now, id}`（`now` 用于 `createdAt` 与缺省 `measuredAt`，`id` 用于测试注入）；缺省时 `createdAt = Date.now()`，`measuredAt` 未提供时取 `now`，`id` 为 `${createdAt.toString(36)}-${递增序号.toString(36)}`。

> **P0 实施注记**：`add` 与 `remove` 的返回形态按页面调用需要明确为 `{ok, record/errors}` 与布尔值（原设计仅写「返回新记录 / 幂等返回」）；读取层额外兼容以 JSON 字符串形式存放的存储值并捕获 `storage.get` 异常，便于测试与异常存储介质。
- 每次 `add` / `remove` 都以整对象 `set` 写回，保证内存与存储一致；重开小程序后从同一键读回，内容与排序不变（AC-13）。

### 5.4 时间与排序口径

- `measuredAt` 以毫秒存储，避免分钟内多次测量无法区分；展示到分钟。
- `sortRecords(records)` 返回新数组：`measuredAt` 降序；相等时 `createdAt` 降序；仍相等时按 `id` 字典序降序，保证全序稳定、跨运行一致。
- 新增页默认测量时间为进入页面时刻；用户修改后以修改值为准参与保存、排序与展示（AC-3）。

### 5.5 页面与交互

三个页面（`miniprogram/pages/`）：

1. **列表页 `pages/list/index`**（首页，`app.json` 首项）
   - `onShow` 读取 `repo.list()`，保证从新增 / 删除返回后刷新。
   - 空列表：展示空状态文案 + 「记录血压」按钮（AC-1）。
   - 非空：列表项展示收缩压 / 舒张压 / 心率 / 测量时间（格式 `120/80 mmHg · 72 次/分 · 2026-12-31 09:30`），点击进入详情（AC-9、AC-10）；底部固定「新增记录」按钮（空状态时复用同一入口或两者任一可触发）。
2. **新增页 `pages/add/index`**
   - 收缩压、舒张压、心率数字输入框（`type="number"`），测量时间日期 + 时间 picker（默认当前时刻），备注 `textarea`（可选，`maxlength=200`）。
   - 提交调用 `repo.add`；`ok=false` 时在对应字段下方展示错误并保留用户输入，不跳转、不保存；成功则 `wx.navigateBack()` 回列表（AC-2 至 AC-8）。
3. **详情页 `pages/detail/index?id=<id>`**
   - 展示全部字段；`note` 非空时展示备注区块，空时不展示（AC-8、AC-10）。
   - 底部「删除记录」按钮 → `wx.showModal({title:'删除记录', content:'删除后无法恢复，确认删除吗？'})`；取消不做事（AC-11），确认调用 `repo.remove(id)` 后返回列表，列表 `onShow` 刷新（AC-12）。

导航全部使用 `wx.navigateTo` / `wx.navigateBack`，不依赖任何网络或登录态。

> **P1 实施注记**：
> - 列表页与详情页的页面控制器（`onShow` 刷新、`onLoad` 读取、点击跳转）通过 Node 下 stub 全局 `Page` / `wx` 覆盖单测（`tests/pages/list.test.js`、`tests/pages/detail.test.js`，共用 `tests/pages/page-harness.js`）；WXML 渲染与视觉交互仍由 §6.3 手动验收 M1、M5、M6 覆盖。
> - 详情页对 `id` 缺失或记录不存在的分支展示「记录不存在」提示（原设计未定义该分支）。
> - 列表页「记录血压 / 新增记录」入口已接 `wx.navigateTo('/pages/add/index')`，新增页及 `app.json` 中的该路由由 P2 落地；P1 期间点击该入口会因目标页未注册而失败（M1 此时仅验证空状态与入口可见）。

> **P2 实施注记**：
> - 新增页控制器（`onLoad` 默认测量时间、日期 + 时间合并、字段错误映射、保存成功 `wx.navigateBack()`）通过 Node stub `Page` / `wx` 单测覆盖（`tests/pages/add.test.js`）；WXML 渲染与视觉交互仍由 §6.3 手动验收 M2、M3、M4 覆盖。
> - 日期 + 时间按数值构造本地时间（`new Date(year, month - 1, day, hour, minute)`）合并为 `measuredAt`，避免字符串解析的时区歧义；任一项为空时合并为 `NaN`，经校验层返回 `INVALID_MEASURED_AT` 并在时间 picker 下方展示（原设计仅说明校验返回该错误码，未定义页面展示位置）。
> - 同一字段可能命中多条校验错误（如舒张压越界且不小于收缩压），页面按 `field` 聚合后将文案以「；」拼接，在该字段下方一次展示。
> - 备注 `textarea` 的 `maxlength` 绑定 `domain/record.js::NOTE_MAX_LENGTH`（页面 data `noteMaxLength`），与校验层共用同一上限常量。

> **P3 实施注记**：
> - 删除按钮（`pages/detail/index.wxml`）仅在 `found` 时渲染，`onTapDelete` 在 `found=false` 时直接返回、不弹确认框（原设计未定义记录不存在分支下的删除行为）。
> - `wx.showModal` 的确认回调只处理 `success` 中的 `confirm` 分支，取消 / 关闭均不调用 `repo.remove` 也不返回；确认后 `repo.remove(recordId)` 再 `wx.navigateBack()`，列表由既有 `onShow` 刷新。
> - 删除流转（弹框文案、取消保留、确认移除并返回、记录不存在不弹框）通过 `tests/pages/detail.test.js` 的页面控制器单测覆盖，`tests/pages/page-harness.js` 的 `wx` stub 增加可配置确认 / 取消结果的 `showModal`；WXML 渲染与真机持久化、离线验收仍由 §6.3 手动验收 M7–M10 覆盖（WeChat DevTools / 真机，未在本次自动化环境中执行）。

### 5.6 模块结构与工程形态

```
miniprogram/
├── app.js / app.json / app.wxss / sitemap.json
├── domain/
│   └── record.js          # validateRecord / createRecord / sortRecords / formatMeasuredAt / 常量
├── storage/
│   └── records-repo.js    # createRecordsRepo(storage) + wx 存储适配器
└── pages/
    ├── list/index.{js,json,wxml,wxss}    # 列表页（P1 落地）
    ├── add/index.{js,json,wxml,wxss}     # 新增页（P2 落地）
    └── detail/index.{js,json,wxml,wxss}  # 详情页（P1 展示，P3 删除）
tests/
├── domain/record.test.js
├── storage/records-repo.test.js
└── pages/
    ├── page-harness.js                   # Page / wx stub 测试工具
    ├── list.test.js
    ├── add.test.js                       # 新增页控制器（P2）
    └── detail.test.js
scripts/
├── check-project.js       # npm run build：校验 app.json 页面存在、JSON 合法、关键文件齐全
├── gate-full.sh           # 契约检查 + npm run lint + npm run test + npm run build
└── gate-incremental.sh    # 起步阶段与 gate-full 等价
project.config.json        # miniprogramRoot: "miniprogram/"
package.json               # scripts: lint / test / build
eslint.config.js           # ESLint 配置（小程序 + Node 环境）
```

- 依赖策略：运行时不依赖任何 npm 包（小程序代码不打包 node_modules）；`devDependencies` 仅 ESLint 及其最小配置（`eslint`、`@eslint/js`），测试用 Node 内置 `node:test` + `node:assert`。
- `npm run build`：原生小程序没有编译步骤，脚本校验 `miniprogram/app.json` 中声明的每个页面四件套存在、JSON 可解析、`project.config.json` 指向正确 → 作为静态完整性门禁。
- P0 同时把 `scripts/gate-full.sh` 从「仅契约检查」演进为「契约检查 + lint + test + build」，符合该脚本头部注释的既定演进说明。
- `CLAUDE.md` 与 `README.md` 中「无构建/测试入口」的现状描述在 P0 同步更新为实际命令。

> **P0 实施注记**：`npm run test` 落为 `node --test`（自动发现 `tests/` 下 `*.test.js`），而非设计稿 §6.2 所写的 `node --test tests/`——当前 Node 25 下把目录作为测试入口会按模块加载报错；新增 `eslint.config.js` 分别声明小程序全局（`wx` / `App` / `Page`）与 Node 全局，`project.config.json` 使用 `appid: "touristappid"`、`libVersion: "3.0.0"`。

### 5.7 横切约束核对

宿主未声明横切约束清单（见 §1.1），无适用项。

## 6. 测试设计

### 6.1 AC ↔ 测试映射

| AC | 验收点 | 自动化覆盖 | 手动验收（§6.3） |
| --- | --- | --- | --- |
| AC-1 | 首次打开空状态与新增入口 | `list.test.js`（空状态 `isEmpty`） | M1 |
| AC-2 | 新增记录保存成功 | `records-repo.test.js`（add / list） | M2 |
| AC-3 | 测量时间默认当前且可改 | `record.test.js`（默认时间 / 自定义时间参与排序） | M2、M3 |
| AC-4 | 必填项校验 | `record.test.js` | — |
| AC-5 | 正整数校验 | `record.test.js` | — |
| AC-6 | 合理范围校验 | `record.test.js` | — |
| AC-7 | 舒张压小于收缩压 | `record.test.js` | — |
| AC-8 | 备注可选与详情展示 | `record.test.js`（空备注规范化）、`records-repo.test.js`、`detail.test.js`（备注显隐） | M4 |
| AC-9 | 列表倒序与四字段展示 | `record.test.js`（排序）、`records-repo.test.js`（list 有序）、`list.test.js`（倒序与展示格式） | M5 |
| AC-10 | 查看记录详情 | `records-repo.test.js`（getById）、`detail.test.js`（字段展示与跳转参数） | M6 |
| AC-11 | 删除取消保留 | `records-repo.test.js`（未调用 remove 即保留）、`detail.test.js`（取消后记录保留不返回） | M7 |
| AC-12 | 删除确认移除且重开不出现 | `records-repo.test.js`（remove 后 list 不含且持久化生效）、`detail.test.js`（确认后移除并返回） | M8 |
| AC-13 | 本地持久化、重开顺序不变 | `records-repo.test.js`（同一底层存储新建仓储实例读回） | M8、M9 |
| AC-14 | 无账号、离线可用 | —（代码无网络调用，可静态审查） | M10 |

### 6.2 自动化测试

宿主声明 `test: npm run test`，本次落为 `node --test`（Node 内置运行器，零依赖，自动发现 `tests/` 下 `*.test.js`）。测试文件与用例规划：

- `tests/domain/record.test.js`（约 30 例）：
  - 校验矩阵：三项必填分别缺失（3）；非正整数分别覆盖小数、0、负数、非数字文本（≥8，含每字段代表值）；范围下界 -1 / 上界 +1 分别越界（6）与端点合法值（6）；舒张压等于 / 大于收缩压（3）；合法组合通过（含 120/80/72，AC-2 输入）。
  - 规范化：备注留空 / 纯空白 → `""`；备注 200 字符通过、201 字符拒绝；测量时间默认值与自定义值；数字字符串转 number。
  - `formatMeasuredAt`：固定时间戳 → `YYYY-MM-DD HH:mm`。
  - `sortRecords`：倒序、同一 `measuredAt` 按 `createdAt` 倒序、全序稳定。
- `tests/storage/records-repo.test.js`（约 12 例）：
  - `add` 合法保存、非法输入不写入；
  - `list` 有序、`getById` 命中与未命中；
  - `remove` 删除后不可见、删除不存在的 id 幂等；
  - 持久化：用同一内存存储实例新建仓储后读回内容与顺序一致；
  - 容错：空存储返回 `[]`、损坏 JSON / 形状不符返回 `[]` 且不抛错。
  - 不标慢用例；全部毫秒级。
- `tests/pages/list.test.js` / `tests/pages/detail.test.js` / `tests/pages/add.test.js`（约 24 例）：stub 全局 `Page` / `wx` 后加载页面模块，覆盖列表 `onShow` 刷新与倒序摘要、空状态标记、点击跳转参数、详情字段与备注显隐、记录不存在分支、删除二次确认（取消保留 / 确认移除并返回），以及新增页默认测量时间、修改时间、四类校验错误的字段内联展示、保存成功跳转（`wx.navigateBack`）。

WXML 渲染与视觉交互不纳入自动化（无 `miniprogram-automator` 工具链），由 §6.3 手动验收覆盖。

### 6.3 手动验收清单（含 live-stack 验收放置）

宿主当前未声明 live-acceptance workflow，以下检查项仍按放置约定标注验证方式与所需能力，供小程序开发者工具（WeChat DevTools）或真机按序执行：

| # | 场景 | 步骤摘要 | AC | 验证方式 | 能力 |
| --- | --- | --- | --- | --- | --- |
| M1 | 首次打开空状态 | 清空小程序存储后打开 → 见空状态提示与可点击的新增入口 | AC-1 | manual | human |
| M2 | 新增保存成功 | 录入 120 / 80 / 72，时间默认，备注留空 → 保存 → 列表出现该记录 | AC-2、AC-3 | manual | human |
| M3 | 修改测量时间 | 新增时把测量时间改为更早时间 → 保存 → 记录按修改后的时间参与排序与展示 | AC-3 | manual | human |
| M4 | 备注展示 | 新增两条记录，一条填备注、一条不填 → 进详情：前者显示备注，后者不显示备注且可正常保存 | AC-8 | manual | human |
| M5 | 列表排序与字段 | 造多条不同测量时间记录 → 列表从新到旧，逐项展示收缩压 / 舒张压 / 心率 / 测量时间 | AC-9 | manual | human |
| M6 | 查看详情 | 点击列表项 → 进入详情看到五项字段（无备注时不显示备注区） | AC-10 | manual | human |
| M7 | 删除取消 | 详情页点删除 → 弹确认框 → 取消 → 返回后记录仍在 | AC-11 | manual | human |
| M8 | 删除确认 | 点删除 → 确认 → 记录从列表消失；关闭重开小程序后不再出现 | AC-12 | manual | human |
| M9 | 本地持久化 | 保存若干记录后关闭并重开小程序 → 记录内容与顺序不变 | AC-13 | manual | real-device |
| M10 | 无账号离线可用 | 真机开启飞行模式，不登录任何账号 → 完成新增、查看列表、详情、删除全流程 | AC-14 | manual | real-device |

（校验类 AC-4 至 AC-7 由 §6.2 单测覆盖；如手测时额外在新增页逐项输入非法值，属加测，不作为独立验收项。）

## 7. 分阶段实施计划

阶段按序落地，每个阶段一个 PR，独立可合并。完成一个阶段将 `- [ ]` 改为 `- [x]` 并追加完成标记。

- [x] **P0** ✅ — 工程脚手架 + 领域/存储内核 + 单测与门禁（含补齐 `package.json`、`npm run lint/test/build`、`scripts/check-project.js`、`miniprogram/` 基础工程与 `domain/record.js`、`storage/records-repo.js`、`tests/`、更新 `scripts/gate-full.sh` 与 `README.md`/`CLAUDE.md` 命令说明；`app.json` 声明 `pages/list/index` 并放置最小占位页）。Validation: `npm run lint`、`npm run test`、`npm run build`、`sh scripts/gate-incremental.sh` 全部通过。（**2026-12-31 完成**）
  - Mandatory checklist:
    - [x] Resolve §8.1（校验端点是否包含）— 已决策：包含端点（2026-12-31）。
    - [x] Resolve §8.2（备注长度上限）— 已决策：200 字符上限（2026-12-31）。
    - [x] Resolve §8.3（时间精度与同时间排序）— 已决策：毫秒存储 + createdAt 倒序（2026-12-31）。
    - [x] Resolve §8.4（技术选型：原生小程序 + JS）— 已决策：原生小程序 JS（2026-12-31）。
    - [x] Resolve §8.5（存储格式与损坏容错）— 已决策：版本化对象 + 回落空列表（2026-12-31）。
    - [x] Resolve §8.6（P0 与 O-001 工具链归属）— 已决策：P0 一并交付并关闭 O-001（2026-12-31）。
- [x] **P1** ✅ (deps: P0) — 列表页与详情页：替换占位列表页为真实列表（空状态 AC-1、倒序展示 AC-9、点击进详情 AC-10），新增详情页展示字段与可选备注（AC-8 展示侧）。Validation: `npm run lint`、`npm run test`、`npm run build` 通过；手动验收 M1、M5、M6。（**2026-12-31 完成**）
- [x] **P2** ✅ (deps: P1) — 新增记录页：表单、默认测量时间与可修改、四类校验错误内联展示、保存并回列表。Validation: `npm run lint`、`npm run test`、`npm run build` 通过；手动验收 M2、M3、M4。（**2026-12-31 完成**）
  - Mandatory checklist:
    - [x] 落地 `pages/add/index` 并在 `miniprogram/app.json` 注册路由，使列表页「记录血压 / 新增记录」入口跳转可用（P1 已接线）— 已于 `miniprogram/pages/add/index.{js,json,wxml,wxss}` 落地并在 `miniprogram/app.json` 注册，`tests/pages/add.test.js` 覆盖。
- [x] **P3** ✅ (deps: P2) — 详情页删除：删除按钮 + `wx.showModal` 二次确认、确认后移除并刷新列表；真机持久化与离线验收。Validation: `npm run lint`、`npm run test`、`npm run build` 通过；手动验收 M7、M8、M9、M10。（**2026-12-31 完成**，M7–M10 手动验收待 WeChat DevTools / 真机执行）
  - Mandatory checklist:
    - [x] Resolve §8.7（删除入口位置）— 已决策：详情页删除按钮（2026-12-31）。

## 8. 待审核决策

1. **§5.2 校验端点是否包含** — 取值范围「50–260 / 30–200 / 30–220」是否包含端点（如收缩压恰为 50 或 260 是否合法）？
   - 倾向：包含端点（`50 <= x <= 260` 等）。医学上极端值仍可能真实出现，且场景措辞「50–260 之间」在中文里常含端点；拒绝真实边界值会让用户无法记录。
   - 选项：`包含端点` / `不包含端点`（preferred: `包含端点`）
   - 决策：包含端点（2026-12-31 用户确认；落地于 §5.2 校验规则）。
2. **§5.2 备注长度上限** — 备注是否需要业务层长度限制及具体上限？
   - 倾向：设 200 字符上限，输入框 `maxlength=200` 并在校验中兜底拒绝超长。既防止本地存储被大文本拖慢，又对个人记录足够宽裕；不设上限则依赖小程序 textarea 默认限制不明确。
   - 选项：`200 字符上限` / `不设业务上限`（preferred: `200 字符上限`）
   - 决策：200 字符上限（2026-12-31 用户确认；落地于 §5.2 校验规则与 §5.5 新增页 textarea）。
3. **§5.4 时间精度与同时间排序** — 测量时间存储与展示精度、以及多条记录测量时间相同时的排序规则？
   - 倾向：毫秒时间戳存储、展示到分钟；同 `measuredAt` 按 `createdAt` 倒序（后录入者排前），再按 `id` 兜底，保证顺序确定。
   - 选项：`毫秒存储+createdAt 倒序` / `分钟精度+按 id 排序`（preferred: `毫秒存储+createdAt 倒序`）
   - 决策：毫秒时间戳存储、展示到分钟；同 `measuredAt` 按 `createdAt` 倒序（2026-12-31 用户确认；落地于 §5.4 时间与排序口径）。
4. **§5.6 技术选型** — 原生微信小程序（JavaScript / CommonJS）还是 Taro / uni-app 等框架？
   - 倾向：原生。仅 3 个页面、无跨端诉求，原生零构建依赖、离线稳定、包体最小；框架会引入额外构建链与依赖维护成本。
   - 选项：`原生小程序 JS` / `Taro/uni-app 框架`（preferred: `原生小程序 JS`）
   - 决策：原生微信小程序（JavaScript / CommonJS）（2026-12-31 用户确认；落地于 §5.6 模块结构与工程形态）。
5. **§5.3 存储格式与损坏容错** — 本地存储采用带版本号的对象还是裸数组；读取到损坏数据时如何处理？
   - 倾向：`{version: 1, records: []}` 带版本号对象；读取失败或形状不符时按空列表回落并 `console.warn`，不崩溃。为未来数据迁移留位置，且不引入恢复机制复杂度。
   - 选项：`版本化对象+回落空列表` / `裸数组+忽略损坏`（preferred: `版本化对象+回落空列表`）
   - 决策：`{version: 1, records: []}` 版本化对象，读取失败或形状不符时回落空列表并 `console.warn`（2026-12-31 用户确认；落地于 §5.3 本地持久化）。
6. **§7 P0 与 O-001 工具链归属** — O-001（搭建 Node.js 项目工具链与基础验证入口）与本设计 P0 范围重叠，由哪条链交付工具链？
   - 倾向：由本设计 P0 一并交付最小可用工具链（`package.json` + lint/test/build + 门禁脚本），O-001 视为被本 P0 覆盖并关闭。否则 P0 需先等待另一条链，拆分只会增加协调成本。
   - 选项：`P0 一并交付并关闭 O-001` / `等待独立 O-001 链先落地`（preferred: `P0 一并交付并关闭 O-001`）
   - 决策：由本设计 P0 一并交付最小可用工具链，O-001 视为被 P0 覆盖并关闭（2026-12-31 用户确认；落地于 §7 P0 范围）。
7. **§5.5 删除入口位置** — 删除操作放在详情页底部按钮，还是列表项滑动删除？
   - 倾向：详情页底部按钮 + 二次确认。非技术用户不易误触滑动操作，且详情页上下文明确；同时满足 AC-11 / AC-12。
   - 选项：`详情页删除按钮` / `列表项滑动删除`（preferred: `详情页删除按钮`）
   - 决策：详情页底部「删除记录」按钮 + `wx.showModal` 二次确认（2026-12-31 用户确认；落地于 §5.5 详情页交互）。

## 9. 非目标（重申）

- **账号登录注册、云端同步、多设备共享** — 会改变「无需登录、数据仅在本地」的产品定位，首批不做。
- **数据导出 / 分享给医生** — 独立价值诉求，不是记录闭环成立的前提。
- **用药建议、医疗诊断、血压分级判定** — 超出「记录工具」定位，tickmark 不承担医疗判断职责。
- **测量提醒通知** — 与「便捷记录」核心诉求无直接关系。
- **统计、平均值、趋势图表** — 依赖历史数据积累，独立需求。
- **编辑已有记录** — 删除后重录即可纠正错误，编辑不是闭环必要条件。
- 此外本设计也不做：登录态 / 用户体系、网络请求、第三方 SDK、多页面框架（Taro/uni-app）、自动化 UI 测试框架。

## 10. 未来工作

### Commitments

None.

### Deferred notes

- 若准备提审发布微信线上版本，需要配置真实 AppID（开发期使用 `touristappid`）与小程序类目、隐私合规声明 — 触发条件：准备提交微信审核发布时评估。
- 若本地记录条数增长到明显影响列表打开速度，再评估分页或索引 — 触发条件：单机记录实测超过约 1000 条且出现可感知卡顿。
- 若后续加入编辑、导出、统计等能力，需要按扩展后的数据模型重新审视存储版本迁移 — 触发条件：任一新增记录字段类需求进入设计阶段。
