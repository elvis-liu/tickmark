# origins 队列与文档契约的 CI 自动校验设计

> **Reviewed**: 2027-01-02 — see [ci-origins-docs-contract-validation-review.md](ci-origins-docs-contract-validation-review.md) (design + implementation review pass; do not re-review).
> 上游场景：[origins 队列与文档契约的 CI 自动校验](../../scenarios/ci-origins-docs-contract-validation.md)（O-004）
> 日期：2027-01-02
> 状态：**P0–P1 已落地（2027-01-02）；P1 仓库前置配置与真机 GitHub 验收待仓库所有者完成**（§8 待审核决策已于 2027-01-02 全部确认）

## 1. 概述与需求溯源

本设计把场景文档 [ci-origins-docs-contract-validation.md](../../scenarios/ci-origins-docs-contract-validation.md) 定义的「推送与拉取请求自动执行 origins 队列校验与文档分类契约校验，失败则阻止合并」落地为可实施的工程方案。场景已经确定**做什么**：复用平台既有的两个校验入口（`python3 -m agent_runner.mechanisms.origins validate` 与 `python3 -m agent_runner.mechanisms.docs validate`）的判定规则，在托管 CI 上对每次推送与每个拉取请求自动运行，并在失败时阻断合并；同时先补齐当前缺失的 `docs/research`、`docs/adr` 两个已声明分类目录，使合规基线在 CI 上为绿。本设计只回答**怎么做**，不重新讨论范围。

本设计面对两个来自仓库现状的硬约束：

1. **校验逻辑只有一个真值源——平台机制件。** 两个校验入口随 `agent-runner` Python 包分发（模块 `agent_runner.mechanisms.origins` / `agent_runner.mechanisms.docs`），宿主仓库内不存放机制副本（平台侧设计 `origins-mechanism-delivery` 的「宿主零写入 / 唯一真值」约定）；场景也明确不修改、不放宽判定规则。
2. **本仓库是公开的 GitHub 仓库，而 `agent-runner` 的源码位于私有仓库 `elvis-liu/cortana`（`agent-runner/`）。** 因此 GitHub 托管 runner 上默认没有 `agent_runner` 可导入，CI 必须显式地把平台机制件取到运行环境里；取用方式是本设计的关键决策（§5.1、§8.1）。

产品框架一句话：**合规即绿、违规即红，且判定规则与平台校验入口完全一致。**

### 1.1 横切约束核对

宿主在 `.cortana/origins.yaml` 中**未声明 `constraints` 列表**（已核实该文件无 `constraints` 键，与场景 §5 一致），本设计无适用横切约束项，无需逐条落地或申请豁免。

## 2. 目标与非目标

### 2.1 目标

- 每次推送与每个拉取请求都自动触发 origins 队列校验与文档契约校验（AC-1）。
- 合规变更校验通过且不额外阻断合并（AC-2、AC-7）。
- origins 条目格式违规、ID 重复、文档分类契约违例分别导致校验失败并阻断合并（AC-3、AC-4、AC-5）。
- 补齐 `docs/research`、`docs/adr` 两个已声明分类目录并纳入版本库跟踪，使默认分支基线为绿（AC-6）。
- 判定规则完全复用平台既有校验入口，不在仓库内复制或改写规则。

### 2.2 非目标（摘要，详见 §9）

- 在 CI 中运行 lint / test / build 等其余门禁。
- 修改 `.cortana/` 契约基线或放宽任何校验规则。
- 在 `docs/research`、`docs/adr` 中新增调研或决策内容。
- 新增文档内容类校验规则（场景结构、AC 格式、设计文档章节完整性等）。
- 改造本地门禁脚本（`scripts/gate-full.sh` / `gate-incremental.sh`）或做增量 / 全量分化。

## 3. 关键设计决策

| # | 决策 | 一句话理由 |
| --- | --- | --- |
| D1 | CI 平台取 GitHub Actions，配置文件为 `.github/workflows/contract-validation.yml`，单个 job `contract-validate` | 仓库 `origin` 远端是 `github.com:elvis-liu/tickmark`，且没有其他托管 CI 配置；`tools/pr_merge.py` 也按 GitHub Actions 检查（checks）评估门禁 |
| D2 | 校验入口直接调用平台的 `origins validate` 与 `docs validate`，不在仓库内重写规则 | 场景明确「沿用现有校验入口所判定的一致性规则」；平台机制件唯一真值在 `agent-runner` 包内 |
| D3 | CI 在固定 commit 上检出私有仓 `elvis-liu/cortana` 的 `agent-runner/src/agent_runner`（仓库 secret 提供只读凭据），通过 `PYTHONPATH` 导入并只安装机制件所需的最小 Python 依赖 | 公开仓拿不到平台包，又不允许复制机制代码；固定 SHA 保证判定规则可复现，升级是显式 bump |
| D4 | 校验失败由 job 非零退出体现，合并阻断由 GitHub `main` 分支保护 / 规则集把 `contract-validate` 设为必需检查承载 | 服务端强制才能保证「任何合并路径都不可合并」；只靠链尾 `tools/pr_merge.py` 约束不到人工点 Merge |
| D5 | 基线合规以 `.gitkeep` 占位让 `docs/research`、`docs/adr` 被 git 跟踪 | 空目录无法跟踪；`.gitkeep` 不产生任何文档内容，docs CLI 只统计 `.md`，`doc_count` 保持 0 |
| D6 | 触发事件为 `on: push` + `on: pull_request`，不加路径过滤，配合 `concurrency` 取消同 ref 的旧运行 | 字面满足 AC-1「任一分支推送或发起拉取请求」；单次校验为秒级，重复运行成本可忽略 |
| D7 | 仓库内新增 `tests/ci/` 两个 Node 单测覆盖 workflow 静态契约与分类目录基线，不改本地门禁脚本 | 宿主测试栈是 `node --test`，本地可在不依赖平台机制的情况下防 workflow 配置漂移；`scripts/gate-*.sh` 属范围外不动 |

## 4. 现状与差距

| 维度 | 现状（已核实） | 本设计新增 |
| --- | --- | --- |
| CI 配置 | 仓库无 `.github/` 目录，GitHub 上无任何工作流（`actions/workflows` 返回 `total_count: 0`） | `.github/workflows/contract-validation.yml`（`on: push` + `pull_request`，job `contract-validate`） |
| origins 校验 | `.cortana/origins.yaml` 声明五类队列（`docs/origins/` 五个队列文件，全池 6 条）；本地 `python3 -m agent_runner.mechanisms.origins validate` 通过（`OK: 6 items valid, IDs globally unique`） | 在 CI 上自动执行同一命令；违规时 job 失败 |
| 文档契约校验 | `.cortana/docs.yaml` 声明五类分类目录；本地 `python3 -m agent_runner.mechanisms.docs validate` 失败：`docs/research`、`docs/adr` 目录不存在（退出码 1） | 补齐两个目录并纳入跟踪；在 CI 上自动执行同一命令 |
| 本地门禁 | `scripts/gate-full.sh:13-24` 只检查契约文件与文档骨架存在，`:30-32` 运行 `npm run lint/test/build`；不调用平台的 origins/docs 校验 | 不变（范围外），仅在 README/CLAUDE/架构文档说明与 CI 的分工 |
| 合并门禁 | `tools/pr_merge.py:341-383`（`_ci_workflows_disabled`）在无活动 push/pull_request 工作流时跳过远端检查；`:386-429`（`_wait_ci_ready`）在有工作流时 polling 检查，任一非通过结论即中止合并，空检查集超过 90 秒宽限（`:273`）也失败 | 工作流激活后 `_ci_workflows_disabled` 返回 `False`，链尾合并自动受 CI 检查约束；另在 GitHub 仓库设置中为 `main` 配置必需检查 |
| 文档目录 | `README.md:42,44`、`docs/architecture/architecture.md:92-93`、`CLAUDE.md` 已列出 `docs/adr`、`docs/research`，但目录实际不存在 | 新建并跟踪两个目录；同步补充 CI 说明 |
| 测试 | `tests/` 下仅有 `domain/`、`storage/`、`pages/` 三组 Node 单测 | `tests/ci/workflow-contract.test.js`、`tests/ci/docs-baseline.test.js` |

## 5. 详细设计

### 5.1 CI 平台与校验入口

**平台**：GitHub Actions（`.github/workflows/contract-validation.yml`）。`origin` 远端为 `git@github.com:elvis-liu/tickmark.git`，仓库为公开仓。

**校验入口**：两条平台命令，均在仓库根目录（cwd）执行，CLI 从 cwd 向上发现 `.cortana/origins.yaml` / `.cortana/docs.yaml`：

- `python3 -m agent_runner.mechanisms.origins validate` —— 校验 origins 清单声明、五类队列文件与全池条目格式、ID 全局唯一；通过时打印 `[origins] OK: <n> items valid, IDs globally unique (...)` 并退出 0，违例时向 stderr 打印 `[origins] FAIL: <n> violation(s): ...` 并退出 1。
- `python3 -m agent_runner.mechanisms.docs validate` —— 校验文档分类声明结构 + 每个已声明分类目录存在且是目录；通过时打印 `OK: 5 categories` 并退出 0，违例时打印 `INVALID: <n> violation(s)` 并退出 1。

两者都是「非零退出即失败」，直接作为 workflow 的两个独立 step 运行：任一失败即 job 失败、check 结论为 `FAILURE`。

**平台机制件的获取（§8.1 已决策：固定 SHA 检出平台源）**：在固定 commit 上检出私有仓 `elvis-liu/cortana` 的 `agent-runner/src/agent_runner` 子目录，以 `PYTHONPATH` 注入，仅安装导入机制件实际需要的第三方依赖（实测导入 `agent_runner.mechanisms.origins.cli` 与 `docs.cli` 只用到 `pydantic`、`jsonschema`、`PyYAML` 及其传递依赖；不安装 `claude-agent-sdk` / `fastapi` / `mcp` 等 runner 全量依赖）：

```yaml
- name: Checkout platform mechanism source (pinned)
  uses: actions/checkout@v4
  with:
    repository: elvis-liu/cortana
    ref: f6065a37c0d7f866422296dc1ce92dcf5c8ae8b2          # 40 位 commit SHA，实施时取当时 main 的最新提交并在此处写死
    path: .platform-agent-runner
    sparse-checkout: agent-runner/src/agent_runner
    token: ${{ secrets.CORTANA_READ_TOKEN }}
    persist-credentials: false
```

- 凭据：tickmark 仓库 Actions secret `CORTANA_READ_TOKEN`，需对 `elvis-liu/cortana` 具备只读（`contents: read`）权限；由仓库所有者一次性配置。
- 升级方式：显式修改 `ref` 的 SHA（不跟踪分支），保证任意一次 CI 运行的判定规则可复现。
- 备选方案（仓库内自研等价校验、自托管 runner）及其取舍见 §8.1 的决策记录；已决策采用本节的方案，不再实施其他方案。

### 5.2 基线合规：缺失分类目录

`.cortana/docs.yaml:8-11` 已声明 `research → docs/research` 与 `adr → docs/adr`，但两个目录在仓库中不存在，导致 `docs validate` 失败。按场景 §4「基线合规」：不修改 `.cortana/docs.yaml`（只读契约基线），也不要求写入调研 / 决策内容，只需让目录实际存在并被版本库跟踪。

- 新增 `docs/research/.gitkeep`、`docs/adr/.gitkeep`（空文件）。
- docs CLI 的遍历只把 `.md` 文件计为文档（`agent_runner.mechanisms.docs` 的 `walk_category` 只收集 `.md`），因此 `.gitkeep` 不会出现在 `docs list` 输出，两个分类的 `doc_count` 保持 0、`state` 为 `empty`（合法空分类，仅有 `.md` 文档的分类才为 `ok`）。
- 验收口径：P0 落地后 `python3 -m agent_runner.mechanisms.docs validate` 输出 `OK: 5 categories`（退出码 0）。

占位形式为 `.gitkeep`（§8.3 已决策）。

### 5.3 触发事件、权限与并发

```yaml
on:
  push:
  pull_request:

permissions:
  contents: read

concurrency:
  group: contract-validation-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```

- `push` 不加 `branches` 过滤：任一分支推送（含 `main`）都触发，覆盖 AC-1 与 AC-6。
- `pull_request` 不加分支过滤：任一目标分支的 PR 都触发，覆盖 AC-1。
- 同仓分支开 PR 后，每次推送会同时触发一次 `push` 运行与一次 `pull_request` 运行（两条 `contract-validate` 检查，结论一致）；单次运行仅几步秒级任务，且 `concurrency` 会取消同 ref 的旧运行，成本与噪音可忽略（§8.4 已决策采用全量触发）。
- `permissions: contents: read` 只授予读取源码所需的最小权限；不使用 `pull_request_target`（避免不可信 PR 代码拿到 secret）。
- fork PR 不会获得仓库 secrets：检出私有平台源会失败，check 为红（fail-closed），符合「不合规就不可合并」的保守取向；本仓库为个人公开仓，正常贡献来自同仓分支，该限制记录在 §5.7 风险中。

### 5.4 合并阻断

AC-3 / AC-4 / AC-5 的「无法被合并」与 AC-7 的「通过不额外阻断」由两层面共同保证：

1. **GitHub 仓库设置（服务端强制，主要承载；§8.2 已决策）**：在 `main` 上配置分支保护 / repository ruleset——需要 pull request、要求状态检查 `contract-validate` 通过。check 失败时 GitHub 禁止合并该 PR；check 通过时不拦截（AC-7）。公开仓无需付费计划即可使用分支保护。该配置不在仓库文件内，是仓库所有者的一次性前置动作，验收步骤见 §6.3 M7。
2. **链尾合并工具（已有机制，自动受益）**：工作流带 `push` / `pull_request` 触发后，`tools/pr_merge.py:341-383` 的 `_ci_workflows_disabled()` 判定存在可产生 PR 检查的活动工作流（返回 `False`），远端门禁被启用；`:386-429` 的 `_wait_ci_ready()` 会等待所有检查完成，任一检查结论不在 `{SUCCESS, NEUTRAL, SKIPPED}` 内即中止合并（`:75` `_OK_CONCLUSIONS`），全部通过则继续合并，不额外阻断。

无 activity 工作流时 pr_merge 跳过远端检查的行为因此自动退场，无需改动 `tools/pr_merge.py`。

### 5.5 工作流文件结构与仓库同步

新增 `.github/workflows/contract-validation.yml`（完整骨架，实施时填入固定 SHA 与固定依赖版本）：

```yaml
name: contract-validation

on:
  push:
  pull_request:

permissions:
  contents: read

concurrency:
  group: contract-validation-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  contract-validate:
    name: contract-validate
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: "3.12"

      - name: Checkout platform mechanism source (pinned)
        uses: actions/checkout@v4
        with:
          repository: elvis-liu/cortana
          ref: f6065a37c0d7f866422296dc1ce92dcf5c8ae8b2
          path: .platform-agent-runner
          sparse-checkout: agent-runner/src/agent_runner
          token: ${{ secrets.CORTANA_READ_TOKEN }}
          persist-credentials: false

      - name: Install mechanism dependencies
        run: python3 -m pip install --disable-pip-version-check "pydantic==2.14.4" "PyYAML==6.0.5" "jsonschema==4.26.0"

      - name: Validate origins pool
        env:
          PYTHONPATH: ${{ github.workspace }}/.platform-agent-runner/agent-runner/src
        run: python3 -m agent_runner.mechanisms.origins validate

      - name: Validate docs categories
        env:
          PYTHONPATH: ${{ github.workspace }}/.platform-agent-runner/agent-runner/src
        run: python3 -m agent_runner.mechanisms.docs validate
```

实现约束：

- `ref` 写 40 位 commit SHA，不写分支或 tag；依赖版本在实施时固定为当前可用版本并写死在命令里。2027-01-02 实施时固定 `ref: f6065a37c0d7f866422296dc1ce92dcf5c8ae8b2`（`elvis-liu/cortana` 当时 `main` 最新提交）。
- 两个校验 step 分开，失败时在 Actions 页面能直接区分 origins 失败与 docs 失败。
- 不传 `--base-ref`（平台的 ID 跳号增量规则）：场景只要求条目格式合规与 ID 全局唯一，维持默认 `validate` 的判定面（见 §10 Deferred notes）。

> **P1 实施注记**：机制依赖按本节实施约束固定为精确版本（`pydantic==2.14.4`、`PyYAML==6.0.5`、`jsonschema==4.26.0`），而非原骨架的区间声明（`pydantic>=2.6,<3` 等）；三者均为 2027-01-02 的 PyPI 最新版本，已在干净 venv + 固定 SHA 的平台源下验证两条校验命令通过（`origins` 输出 `OK: 6 items valid`；`docs` 输出 `OK: 5 categories`）。升级依赖与升级平台源 SHA 同为显式改动。

仓库文档同步（P1 内完成，遵循 CLAUDE.md「仓库结构变化时同步更新 README / CLAUDE.md / 架构文档」）：

- `README.md`：目录树加入 `.github/workflows/contract-validation.yml` 与 `tests/ci/`；在「构建与测试」/「文档」附近补充 CI 门禁说明（触发事件、两条校验命令、合并阻断依赖 `main` 必需检查）。
- `CLAUDE.md`：「开发与验证」补充 CI 与本地复现命令（`python3 -m agent_runner.mechanisms.origins validate`、`python3 -m agent_runner.mechanisms.docs validate`，需环境已安装 `agent_runner`），并明确本地门禁脚本不调用平台校验。
- `docs/architecture/architecture.md`：结构树与 `tests/`、`scripts/` 章节补充 `tests/ci/` 与 `.github/workflows/` 的职责说明。

不改动：`.cortana/` 下任何文件、`scripts/gate-*.sh`、`tools/pr_merge.py`。

### 5.6 与既有本地门禁的关系

- `scripts/gate-full.sh` / `gate-incremental.sh` 保持不变（范围外）：本地门禁仍是「契约文件存在性检查 + lint + test + build」，不调用平台的 origins/docs 校验。
- `npm run test` 会自动发现并运行新增的 `tests/ci/*.test.js`，因此本地门禁会自动多跑这两组静态断言（不改脚本本身）。它们只检查「workflow 文件的静态契约」与「已声明分类目录存在」，不复制平台的条目格式 / ID 唯一性 / 文档声明校验规则——规则真值仍只在平台机制件。
- 本地想复现 CI 判定时直接跑两条平台命令（需环境已安装 `agent_runner`，例如 Cortana connector 运行环境）；命令写入 README / CLAUDE.md。

### 5.7 风险与边界

- **私有仓耦合**：CI 依赖 `elvis-liu/cortana` 可读与 secret 有效；仓名变更、权限回收或 secret 过期会让检查变红（fail-closed，不会静默放行）。缓解：SHA 固定、secret 到期由所有者轮换。
- **fork PR 不可通过**：公开仓外部 fork 的 PR 拿不到 secret，检出平台源失败 → check 红 → 不能合并。对当前个人仓可接受；若未来开放外部贡献再评估（§10 Deferred notes）。
- **重复运行**：同仓 PR 的 push 同时触发 `push` 与 `pull_request` 两次运行，见 §5.3 / §8.4。
- **未验证假设**：仓库所有者已授予或能够配置 `CORTANA_READ_TOKEN` 与 `main` 必需检查（本设计无法在仓库内自证，列入 P1 mandatory checklist 与 §6.3 手动验收）。
- **平台机制件依赖漂移**：只安装导入所需的最小依赖（`pydantic` / `PyYAML` / `jsonschema`）；若平台侧未来在机制件导入链上新增第三方依赖，固定 SHA 的 CI 会在升级 bump 时暴露并在同一 PR 补齐依赖。

> **P1 实施注记**：P1 的代码、测试与仓库文档同步已落地（`sh scripts/gate-full.sh` 通过；固定 SHA 平台源 + 精确版本依赖在干净 venv 下运行两条校验命令通过），但两项仓库外部前置未在链内完成：2027-01-02 核实 tickmark 仓库 Actions 已启用（`actions/permissions` 为 `enabled=true`），但 `actions/secrets` 为空——`CORTANA_READ_TOKEN` 需仓库所有者创建只读 `elvis-liu/cortana` 的 token 后写入；`main` 分支保护 / 必需检查 `contract-validate` 与 §6.3 M1–M7 真机验收同样需仓库所有者推送分支 / PR 才能执行。secret 配置前，工作流对任何推送与 PR 都会因检出私有平台源失败而变红（fail-closed），因此需在链尾合并前由仓库所有者完成该项（下方 §7 P1 mandatory checklist 保留相应未勾选项）。

## 6. 测试设计

### 6.1 AC ↔ 测试映射

| AC | 验收点 | 自动化覆盖（仓内） | 真实 GitHub 验收（§6.3） |
| --- | --- | --- | --- |
| AC-1 | 推送与拉取请求自动触发校验 | `tests/ci/workflow-contract.test.js`（触发事件含 `push` 与 `pull_request`；两条 validate 命令存在） | M2 |
| AC-2 | 合规变更校验通过 | `tests/ci/workflow-contract.test.js`（两条命令与退出即失败语义）；P0 后本地复现命令通过 | M3 |
| AC-3 | origins 格式违规失败并阻断合并 | —（判定规则由平台 `origins validate` 承担，不在仓内复制） | M4 |
| AC-4 | origins ID 重复失败并阻断合并 | —（判定规则由平台 `origins validate` 承担） | M5 |
| AC-5 | 文档分类契约违例失败并阻断合并 | `tests/ci/docs-baseline.test.js`（当前基线目录存在，避免误触发） | M6 |
| AC-6 | 基线合规且默认分支校验为绿 | `tests/ci/docs-baseline.test.js`（`.cortana/docs.yaml` 声明的每个路径存在）；P0 后本地 `docs validate` 输出 `OK: 5 categories` | M1 |
| AC-7 | 校验通过不额外阻断合并 | `tests/ci/workflow-contract.test.js`（`permissions: contents: read`、单 job 无额外阻塞步骤） | M7 |

### 6.2 自动化测试

宿主声明 `test: npm run test`（`node --test`，零依赖，自动发现 `tests/` 下 `*.test.js`），新测试沿用该车道与写法（`node:test` + `node:assert/strict`）：

- `tests/ci/workflow-contract.test.js`（新增，11 例，毫秒级）：读取 `.github/workflows/contract-validation.yml` 纯文本做静态断言（不引入 YAML 解析依赖）——
  - 文件存在且非空；
  - `on:` 同时声明 `push` 与 `pull_request`；
  - 包含 `python3 -m agent_runner.mechanisms.origins validate` 与 `python3 -m agent_runner.mechanisms.docs validate` 两条命令；
  - `permissions` 只声明 `contents: read`（不出现 `write`）；
  - 平台源 `repository: elvis-liu/cortana` 的 `ref` 为 40 位十六进制 SHA（禁止分支/tag 引用）；
  - 使用 `secrets.CORTANA_READ_TOKEN` 且 `persist-credentials: false`；
  - 不使用 `pull_request_target`；
  - 配置了 `concurrency` 且 `cancel-in-progress: true`；
  - 两个校验 step 分别存在（失败可归因）；
  - 单个 job 名为 `contract-validate`（与 `main` 必需检查名对应）；机制依赖固定为精确版本。
- `tests/ci/docs-baseline.test.js`（新增，7 例，毫秒级）：
  - 从 `.cortana/docs.yaml` 文本提取每个 `path:`，断言仓库内对应目录存在且为目录（当前修复对象 `docs/research`、`docs/adr` 即由此覆盖）；
  - 断言 `docs/research/.gitkeep` 与 `docs/adr/.gitkeep` 存在（占位文件被跟踪的本地表征）。

不新增 Python 测试（宿主无 Python 测试栈）；judgment 规则的验证以平台命令与真实 CI 为准。

### 6.3 手动验收清单（含 live-stack 验收放置）

宿主当前未声明 live-acceptance workflow；以下检查项按放置约定标注验证方式与所需能力，全部需要在真实 GitHub 仓库上执行（Cortana 会话可由 agent 借助 `gh` 执行 checklist，人工在 GitHub 页面确认分支保护即可）：

| # | 场景 | 步骤摘要 | AC | 验证方式 | 能力 |
| --- | --- | --- | --- | --- | --- |
| M1 | 默认分支基线为绿 | P0、P1 合并后在 `main` 上触发 `contract-validation`：`Validate origins pool` 与 `Validate docs categories` 两步均成功，check 绿 | AC-6 | agent checklist | real-github |
| M2 | 推送与 PR 自动触发 | 推送一个临时分支提交 → Actions 自动出现 `contract-validation` 运行；发起 PR → 该 PR 出现 `contract-validate` 检查 | AC-1 | agent checklist | real-github |
| M3 | 合规变更通过 | 在临时分支做一处合规改动（如新增一条合法 origins 条目），推送/开 PR → 两条校验 step 通过，check 绿 | AC-2 | agent checklist | real-github |
| M4 | origins 格式违规失败并阻断 | 临时分支把某条 origins 条目改坏（如删除 `- Summary:` 行）→ `Validate origins pool` 失败（`[origins] FAIL`），check 红；PR 的 Merge 按钮被 `main` 必需检查禁用 | AC-3 | agent checklist | real-github |
| M5 | origins ID 重复失败并阻断 | 临时分支新增一条 ID 为 `O-004` 的条目 → `Validate origins pool` 报 ID 重复并失败，check 红；PR 不可合并 | AC-4 | agent checklist | real-github |
| M6 | 文档契约违例失败并阻断 | 临时分支删除 `docs/adr`（含 `.gitkeep`）→ `Validate docs categories` 输出 `INVALID: ... category directory does not exist: docs/adr`，check 红；PR 不可合并 | AC-5 | agent checklist | real-github |
| M7 | 通过不额外阻断 | 在 M3 的合规 PR 上：`main` 分支保护要求 `contract-validate` 且该检查为绿 → Merge 可用并成功合并；链尾 `python3 tools/pr_merge.py` 也能通过远端检查并完成合并 | AC-7 | agent checklist + manual | real-github、human |

（M4–M6 的临时分支在验收后删除；分支保护配置本身由仓库所有者在 GitHub 设置页确认。）

## 7. 分阶段实施计划

阶段按序落地，每个阶段一个 PR，独立可合并。完成一个阶段将 `- [ ]` 改为 `- [x]` 并追加完成标记。

- [x] **P0** ✅ — 基线合规：新增 `docs/research/.gitkeep`、`docs/adr/.gitkeep`，使已声明的分类目录实际存在并被版本库跟踪。Validation: `python3 -m agent_runner.mechanisms.docs validate` 输出 `OK: 5 categories`（退出码 0）；`python3 -m agent_runner.mechanisms.origins validate` 仍通过；`sh scripts/gate-full.sh` 通过。（**2027-01-02 完成**）
  - Mandatory checklist:
    - [x] Resolve §8.3（缺失分类目录占位文件形式）— 已决策：`.gitkeep`（2027-01-02）。
- [x] **P1** ✅ (deps: P0) — 托管 CI 校验与文档同步：新增 `.github/workflows/contract-validation.yml`（`push` + `pull_request` 触发，固定 SHA 检出平台机制源，执行 `origins validate` 与 `docs validate`）；新增 `tests/ci/workflow-contract.test.js`、`tests/ci/docs-baseline.test.js`；同步 README.md / CLAUDE.md / docs/architecture/architecture.md。Validation: `sh scripts/gate-full.sh` 通过；推送分支后 GitHub Actions `contract-validation` 运行成功；按 §6.3 M4–M6 在临时分支构造违规验证失败与阻断，M7 验证通过时合并放行。（**2027-01-02 实现完成**；`sh scripts/gate-full.sh` 通过，两条平台校验命令在固定 SHA 平台源 + 精确版本依赖下本地复现通过；真实 GitHub 运行与 M1–M7 验收待下方两项外部前置完成后勾选）
  - Mandatory checklist:
    - [x] Resolve §8.1（CI 获取平台校验入口的方式）— 已决策：固定 SHA 检出平台源（2027-01-02）。
    - [x] Resolve §8.2（合并阻断的承载方式）— 已决策：分支保护/规则集设为必需检查（2027-01-02）；为 `main` 配置必需检查 `contract-validate` 并验证 AC-3 / AC-4 / AC-5 / AC-7 属实施步骤。
    - [x] Resolve §8.4（触发事件范围）— 已决策：全量触发（push + pull_request）（2027-01-02）。
    - [ ] 按 §8.1 决策准备仓库前置配置：在 tickmark 仓库 Actions secrets 配置 `CORTANA_READ_TOKEN`（只读 `elvis-liu/cortana`），确认 Actions 已启用。— **外部阻塞**：2027-01-02 核实 Actions 已启用（`enabled=true`），但 `actions/secrets` 为空，`CORTANA_READ_TOKEN` 需仓库所有者创建只读 token 后写入，链内无此凭据。
    - [ ] 在真实 GitHub 上执行 §6.3 M1–M7 手动验收并记录结果（AC-1 至 AC-7）。— **外部阻塞**：需推送分支 / 建 PR / 在临时分支构造 M4–M6 违规并配置 `main` 必需检查，依赖仓库所有者窗口与上一项 secret。

## 8. 待审核决策

1. **§5.1 CI 获取平台校验入口的方式** — GitHub 托管 runner 上没有 `agent_runner`，CI 通过什么方式拿到并调用平台校验入口？
   - 倾向：方案 A —— 固定 commit 检出私有仓 `elvis-liu/cortana` 的 `agent-runner/src/agent_runner`（仓库 secret `CORTANA_READ_TOKEN` 提供只读凭据），`PYTHONPATH` 导入并只安装 `pydantic` / `PyYAML` / `jsonschema` 最小依赖后调用两条平台命令。保持规则单一真值、与平台判定完全一致且版本可复现，代价是一次性配置只读 secret 与私有仓耦合。
   - 选项（pros/cons）：`固定 SHA 检出平台源` — pros: 不复制规则、与平台校验逐字一致、固定版本可复现；cons: 需一次性配置只读 secret、fork PR 拿不到 secret 会红、需维护最小依赖列表。`仓库内自研等价校验脚本` — pros: 无 secret 与外部依赖、fork PR 可用、任何 runner 可跑；cons: 形成第二份规则实现、易与平台校验漂移、违背平台「宿主不存机制副本」约定、需自行维护与测试。`自托管 runner` — pros: 已装 Cortana connector 的机器可直接跑平台命令、零副本；cons: 需注册并持续保持在线、公开仓自托管 runner 有 fork PR 执行风险。
   - 选项标签：`固定 SHA 检出平台源` / `仓库内自研等价校验脚本` / `自托管 runner`（preferred: `固定 SHA 检出平台源`）
   - 决策：采用「固定 SHA 检出平台源」（2027-01-02 用户确认；落地于 §5.1 与 §5.5 workflow 检出步骤，由 P1 实施）。
2. **§5.4 合并阻断的承载方式** — AC-3 / AC-4 / AC-5 的「无法被合并」由什么机制保证？
   - 倾向：方案 A —— 在 GitHub 仓库为 `main` 配置分支保护或 repository ruleset，将 `contract-validate` 设为必需检查（公开仓免费可用），链尾 `tools/pr_merge.py` 的检查评估自动作为第二道约束。仓库设置是代码之外的一次性前置，需所有者配置并按 §6.3 M7 验证。
   - 选项（pros/cons）：`分支保护/规则集设为必需检查` — pros: 服务端强制、人工合并与自动合并都受约束、直接满足 AC-3/4/5/7；cons: 仓库设置不在仓库文件内，需所有者一次性配置与验证。`仅靠 pr_merge 评估检查` — pros: 零额外设置、工作流激活后自动生效；cons: 只约束走 `tools/pr_merge.py` 的链尾合并，人工在 GitHub 点 Merge 不受约束，不满足「该变更无法被合并」。
   - 选项标签：`分支保护/规则集设为必需检查` / `仅靠 pr_merge 评估检查`（preferred: `分支保护/规则集设为必需检查`）
   - 决策：采用「分支保护/规则集设为必需检查」（2027-01-02 用户确认；落地于 §5.4，由 P1 实施并由仓库所有者配置 `main` 必需检查）。
3. **§5.2 缺失分类目录的占位文件形式** — `docs/research`、`docs/adr` 需要被版本库跟踪，占位用什么文件？
   - 倾向：方案 A `.gitkeep`。零文档内容，docs CLI 只统计 `.md`（`doc_count` 保持 0、`state` 变 `ok`），不触碰「不新增调研 / 决策文档内容」的范围边界；目录职责已由 README 与架构文档说明，无需在目录内重复。
   - 选项（pros/cons）：`.gitkeep` — pros: 零内容、不影响 docs CLI 统计、改动最小；cons: 目录内无自解释文字。`README.md 一句说明` — pros: 目录内自解释；cons: 会被 docs CLI 计为 1 篇文档（`doc_count=1`），易被误认为调研 / 决策文档，且接近范围外「补写缺失文档内容」。
   - 选项标签：`.gitkeep` / `README.md 一句说明`（preferred: `.gitkeep`）
   - 决策：采用 `.gitkeep`（2027-01-02 用户确认；落地于 §5.2，由 P0 实施）。
4. **§5.3 触发事件范围与重复运行** — 触发事件覆盖范围如何取舍？
   - 倾向：方案 A —— `on: push`（全部分支）+ `on: pull_request`（全部 PR），不做路径过滤。字面满足 AC-1「向任一分支推送或发起拉取请求都触发」且状态检查覆盖所有变更；代价是同仓分支开 PR 后每次 push 会同时跑 `push` 与 `pull_request` 两次（两条结论一致的秒级检查，`concurrency` 取消旧运行）。
   - 选项（pros/cons）：`全量触发（push + pull_request）` — pros: 字面满足 AC-1、无遗漏；cons: 同仓 PR 分支每次推送双跑（秒级、结论一致）。`收窄到默认分支（push main + pull_request main）` — pros: 无重复运行、节省用量；cons: 不满足 AC-1 的「任一分支推送」与 PR 触发语义，其他分支推送无自动校验。
   - 选项标签：`全量触发（push + pull_request）` / `收窄到默认分支（push main + pull_request main）`（preferred: `全量触发（push + pull_request）`）
   - 决策：采用「全量触发（push + pull_request）」（2027-01-02 用户确认；落地于 §5.3 与 §5.5 workflow 的 `on:` 配置，由 P1 实施）。

## 9. 非目标（重申）

- **在 CI 中运行 lint / test / build 等其余仓库门禁** — 本需求只做 origins 与文档契约的自动校验；其余门禁由现有本地门禁承担，纳入 CI 是独立需求。
- **修改或放宽校验规则与 `.cortana/` 契约基线** — `.cortana/` 只读；基线合规靠补齐目录而不是放宽 `docs.yaml` 声明。
- **补写缺失的文档内容** — 基线合规只要求目录存在并被跟踪，不要求在 `docs/research`、`docs/adr` 中新增调研或决策文档。
- **新增其他文档内容校验规则** — 场景结构、AC 格式、设计文档章节完整性等不属于「文档分类契约一致」的既有判定范围，属独立需求。
- **改造本地门禁脚本或增量 / 全量分化** — 本次只要求托管 CI 的自动执行与合并阻断；`scripts/gate-full.sh` / `gate-incremental.sh` 保持不变。

## 10. 未来工作

### Commitments

None.

### Deferred notes

- 若平台提供公开可分发的 `agent_runner` 渠道（如公开发布的 wheel / 镜像），用其替换「固定 SHA 检出私有仓 + secret」的获取方式 — 触发条件：平台宣布或落地可公开获取的机制件分发渠道时评估。
- 若公开仓开始接受外部 fork PR 贡献，评估如何让 fork PR 也能跑通校验（例如改用自托管 runner 或提供无 secret 的降级路径） — 触发条件：出现需要合并的外部 fork PR 时。
- 是否在 `pull_request` 触发下启用平台的 ID 跳号增量规则（`origins validate --base-ref "${{ github.event.pull_request.base.sha }}"`） — 触发条件：出现误分配跳号 ID 的事故，或需要把平台增量规则纳入门禁时；当前场景只要求格式合规与 ID 全局唯一，不启用。
- 若后续需要把 lint / test / build 也纳入 CI，另立 origins 条目单独设计 — 触发条件：出现「每次推送都跑全量门禁」的明确需求时（本设计范围外）。
