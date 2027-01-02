# ci-origins-docs-contract-validation — design review

> **Review**: 2027-01-02 — post-landing review of [ci-origins-docs-contract-validation.md](ci-origins-docs-contract-validation.md).
> Upstream scenario: [ci-origins-docs-contract-validation.md](../../scenarios/ci-origins-docs-contract-validation.md) (O-004)
> Status: gaps-found

## 1. Verdict

P0、P1 两个阶段均已带 `[x]` ✅ 完成标记（`ci-origins-docs-contract-validation.md` §7，`:277`、`:280`）；仓内实现面（`.github/workflows/contract-validation.yml`、`tests/ci/workflow-contract.test.js`、`tests/ci/docs-baseline.test.js`、`docs/research/.gitkeep`、`docs/adr/.gitkeep` 及 README / CLAUDE.md / architecture.md 同步）与设计逐项一致；本地验证全部通过：`python3 -m agent_runner.mechanisms.origins validate` 输出 `OK: 6 items valid, IDs globally unique`、`python3 -m agent_runner.mechanisms.docs validate` 输出 `OK: 5 categories`、`npm run test` 92 例全绿、`sh scripts/gate-full.sh` 通过。本次 review 发现 3 条 finding（1 条 should-fix、2 条 nice-to-have）：真实 GitHub 上工作流当前在检出平台源步骤即失败（`CORTANA_READ_TOKEN` 未配置），AC-1～AC-7 的绿路径、违规阻断与 `main` 必需检查均无运行观测（GAP-1，属设计 §7 已记录的外部阻塞，转 origins issues 跟踪）；设计 §5.2 对平台 `categories` 的 `state` 描述与实际不符（GAP-2，直修文档一行）；机制依赖未锁定传递依赖（GAP-3，记录为已知取舍）。无需 refinement design：GAP-1 不需设计裁决（仓库所有者配置 secret / 分支保护并执行 M1–M7），GAP-2 为一行文档更正。

## 2. Dimension summary

| # | Dimension | Result | Findings |
| --- | --- | --- | --- |
| 1 | Design omissions | clean | 0 |
| 2 | Implementation deviations | gaps | 1 |
| 3 | Dangling decisions | clean | 0 |
| 4 | Leftover deferrals | clean | 0 |
| 5 | Weak tests | clean | 0 |
| 6 | Architecture drift | clean | 0 |
| 7 | Cross-cutting debt | clean | 0 |
| 8 | Implementation quality | gaps | 1 |
| 9 | Runtime effect & operability | gaps | 1 |

维度 7 说明：宿主 `.cortana/origins.yaml` 未声明 `constraints` 列表（已核实该文件无 `constraints` 键，与场景 §5 一致），按 skill 要求明确记录「宿主未声明横切约束清单」，无逐条判定项。

## 3. Findings

### GAP-1 — 真实 GitHub 验收未执行：工作流因缺少 `CORTANA_READ_TOKEN` 在检出平台源步骤即失败，AC-1～AC-7 的通过路径与合并阻断无运行观测
- **Dimension**: 9 Runtime effect & operability
- **Severity**: should-fix
- **Evidence**: `.github/workflows/contract-validation.yml:34` — 平台源检出使用 `token: ${{ secrets.CORTANA_READ_TOKEN }}`；`gh run list --repo elvis-liu/tickmark` 显示 run `53292796952`（`push`，head `c37970332bbf98c0d5324cd0f01a501de40e00c9`，2027-01-02T11:45:40Z，`contract-validation`，`conclusion=failure`），`gh run view 53292796952 --log-failed` 显示第 4 步 `Checkout platform mechanism source (pinned)` 报 `##[error]Input required and not supplied: token`，第 5–7 步 `Install mechanism dependencies` / `Validate origins pool` / `Validate docs categories` 均为 `skipped`；设计 §6.3（`ci-origins-docs-contract-validation.md:263-269`）M1–M7 全部无执行结果记录，§7 P1 mandatory checklist 的两项（`:285-286`）仍未勾选；当前凭据下 `gh api repos/elvis-liu/cortana/commits/f6065a37c0d7f866422296dc1ce92dcf5c8ae8b2` 返回 404，固定 SHA 的平台源检出、依赖安装与两条校验命令在 GitHub 托管 runner 上的执行均未被独立验证。本地可重跑观测：两条平台校验命令通过、`sh scripts/gate-full.sh` 通过、`npm run test` 92/92 通过。
- **Design said**: `ci-origins-docs-contract-validation.md` §5.1/§5.5 承诺工作流在 `push` / `pull_request` 上执行两条平台校验命令并区分失败归因；§6.3 定义 M1–M7 真机 GitHub 验收；§7 P1 Validation 要求「推送分支后 GitHub Actions `contract-validation` 运行成功」与 M4–M6 违规阻断、M7 合并放行。
- **Reality**: 工作流已在 GitHub 激活并在本次 P1 推送时触发，但校验命令从未在托管 runner 上执行过（检出步骤因 secret 为空失败）；合规变更应为绿（AC-2/AC-6）、违规应为红并阻断合并（AC-3/AC-4/AC-5）、通过不额外阻断（AC-7，依赖 `main` 必需检查）均无运行证据。该失败为设计已记录的 fail-closed 外部阻塞（`:220` 实施注记）。
- **Impact**: secret 配置前，任何推送与 PR 的 `contract-validate` 检查均为红；一旦为 `main` 启用必需检查，合规 PR 也无法合并，包括本链尾部的合并（`tools/pr_merge.py` 的 `_wait_ci_ready` 会因检查结论 `FAILURE` 中止）。CI 契约的绿路径与阻断行为在生产上仍未证明。
- **Suggestion**: 由仓库所有者创建只读 `elvis-liu/cortana` 的 token 并写入 tickmark 仓库 secret `CORTANA_READ_TOKEN`，为 `main` 配置必需检查 `contract-validate`，随后在真实 GitHub 上按 §6.3 逐项执行 M1–M7 并回填结果（含一次成功运行与一次违规阻断证据）。
- **Destination**: origins (issues)

### GAP-2 — 设计 §5.2 称补齐空分类目录后 `state` 变为 `ok`，实际平台输出为 `empty`
- **Dimension**: 2 Implementation deviations
- **Severity**: nice-to-have
- **Evidence**: `docs/designs/2027.01/ci-origins-docs-contract-validation.md:100` — 「两个分类的 `doc_count` 保持 0、`state` 变为 `ok`」；实际运行 `python3 -m agent_runner.mechanisms.docs categories --json` 返回 `research` 与 `adr` 均为 `{"doc_count": 0, "state": "empty"}`；平台机制件 `agent_runner/mechanisms/docs/cli.py:393` 为 `return CategoryListing("ok" if entries else "empty", entries)`（`empty` 是合法状态，`docs validate` 仍输出 `OK: 5 categories`、退出码 0）。
- **Design said**: §5.2（`:100`）承诺两个空分类的 `state` 变为 `ok`。
- **Reality**: 补齐 `.gitkeep` 后两个分类的 `state` 为 `empty`（目录存在但无 `.md` 文档），只有存在文档的分类才为 `ok`；验收口径 `docs validate` → `OK: 5 categories` 已满足。
- **Impact**: 轻微文档不准确：按 §5.2 去核对 `docs categories` 输出的人会误以为基线仍不合规。
- **Suggestion**: 将 §5.2 该句更正为 `doc_count` 保持 0、`state` 为 `empty`（合法空分类），验收仍以 `docs validate` 输出 `OK: 5 categories` 为准。
- **Destination**: direct fix

### GAP-3 — 机制依赖只固定三个直接依赖，传递依赖每次 CI 现解，与「固定版本可复现」存在小缺口
- **Dimension**: 8 Implementation quality
- **Severity**: nice-to-have
- **Evidence**: `.github/workflows/contract-validation.yml:38` — `python3 -m pip install --disable-pip-version-check "pydantic==2.14.4" "PyYAML==6.0.5" "jsonschema==4.26.0"`，未锁定传递依赖（如 `pydantic-core`、`typing-extensions`、`referencing`、`rpds-py`、`attrs`）；`docs/designs/2027.01/ci-origins-docs-contract-validation.md:196` 的实施注记也只列这三个直接包。
- **Design said**: §5.1 / D3（`:46`、`:92`）以固定 SHA 与固定版本保证判定规则可复现；§5.5 只要求固定这三个机制件直接依赖的精确版本。
- **Reality**: 直接依赖固定，但 pip 每次运行都会重新解析传递依赖到当时最新版本；传递依赖发版可在仓库无任何改动的情况下改变运行环境。
- **Impact**: 低概率的可复现性缺口：平台源 SHA 固定而 Python 依赖树未完全锁定。
- **Suggestion**: 若需严格复现，可增加带 `--require-hashes` 的约束文件（或 `pip freeze` 锁定传递依赖）；否则在 §5.5 实施注记中写明「仅固定直接依赖」为已知取舍。
- **Destination**: no action

## 4. Destinations

- **Refinement design** (`ci-origins-docs-contract-validation-refine.md`): 无 —— 无需要设计裁决或分阶段落地的 blocker / should-fix；GAP-1 是设计 §7 已记录的外部前置（secret、`main` 必需检查与真机验收），不需改设计。
- **Origins pool**: GAP-1 (issues) — 真实 GitHub 验收（M1–M7）与仓库前置配置需仓库所有者完成，不由本链自动化步骤代劳。
- **Direct fix** (no design needed): GAP-2 —— 更正设计 §5.2 中 `state` 的表述为 `empty`（一行文档修改）。— landed 2027-01-02 (direct-fix)
- **No action**: GAP-3 —— 记录为已知的低风险取舍，当前无需改动。
