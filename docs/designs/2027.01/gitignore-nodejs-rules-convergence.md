# 核对并收敛 .gitignore 中的 Node.js 占位规则 — 设计

> **Reviewed**: 2027-01-02 — see [gitignore-nodejs-rules-convergence-review.md](gitignore-nodejs-rules-convergence-review.md) (design + implementation review pass; do not re-review).
> 上游场景：[核对并收敛 .gitignore 中的 Node.js 占位规则](../../scenarios/gitignore-nodejs-rules-convergence.md)（O-005，来源 `docs/origins/tech-debt.md`）
> 日期：2027-01-02
> 状态：**P0 已落地（2027-01-02）**（§8 待审核决策已于 2027-01-02 全部确认）

## 1. 概述与需求溯源

本设计把场景文档 [gitignore-nodejs-rules-convergence.md](../../scenarios/gitignore-nodejs-rules-convergence.md) 定义的「核对并收敛 `.gitignore` 中的 Node.js 占位规则」落地为可实施的技术方案。场景已经确定了**做什么**：以仓库当前实际工具链（npm、ESLint、`node --test`、`node scripts/check-project.js`、微信开发者工具）为准逐条核对现有 `.gitignore`，只保留有实际依据的规则、补齐缺失的本地产物规则、守住已跟踪文件边界、同步文档描述，并给出 AC-1 至 AC-6 共 6 条验收标准。本设计只回答**怎么做**，不重新讨论范围。

为什么现在做：仓库初始提交带入的通用 Node.js `.gitignore` 模板（157 行）是在没有任何工具链时写入的占位配置，已作为技术债 O-005 记录；随着 tickmark MVP（P0–P3）落地，仓库已有明确的真实工具链——`package.json` 的 `lint`（`eslint .`）/ `test`（`node --test`）/ `build`（`node scripts/check-project.js`）脚本、flat 配置 `eslint.config.js`、微信小程序工程 `project.config.json`（`miniprogramRoot: miniprogram/`）。核对条件已经满足，且通用模板与实际工程的脱节已成为现实问题：绝大多数规则对应的工具本仓库并未使用，而微信开发者工具实际会生成的本地私有配置 `project.private.config.json` 反而没有被忽略。

一句话目标：**让 `.gitignore` 的每条规则都能对应到当前工具链实际会在仓库本地产生的文件或目录，不多不少、可逐条核对**。

### 1.1 横切约束核对

宿主在 `.cortana/origins.yaml` 中**未声明 `constraints` 列表**（与场景 §5 一致），因此本设计无适用横切约束项，无需逐条落地或申请豁免。

## 2. 目标与非目标

### 2.1 目标

- 逐条核对现有 157 行规则，删除全部对应未使用工具或本仓库不会在本地产生文件的占位规则及其分节注释（AC-4、AC-5）。
- 保留 `node_modules/`，并补齐微信开发者工具在仓库根目录生成的本地私有配置 `project.private.config.json` 的忽略规则（AC-1、AC-3）。
- 保证当前全部已跟踪文件（93 个，见 §5.5）不被任何规则匹配，Git 跟踪状态不变（AC-2）。
- 同步 `README.md` 与 `docs/architecture/architecture.md` 中对 `.gitignore` 的描述，使其与实际收敛后的作用一致（AC-6）。

### 2.2 非目标（摘要，详见 §9）

- 改动实际工具链、依赖、ESLint 配置、测试方式、构建脚本或微信小程序工程配置。
- 为未引入的工具预留忽略规则（TypeScript、覆盖率、打包器、前端框架、Monorepo、部署框架等）。
- 添加操作系统或编辑器通用忽略规则（`.DS_Store`、`Thumbs.db`、VS Code 工作区配置等）。
- 忽略或调整 `.cortana/`、`.claude/` 平台与协作契约目录。
- 清理已跟踪文件、改写 Git 历史、为 `.gitignore` 增加 CI / 提交钩子 / 自动化校验。

## 3. 关键设计决策

| # | 决策 | 一句话理由 |
| --- | --- | --- |
| D1 | 以「当前工具链实际会在仓库本地产生的产物」为唯一保留依据，逐条核对并删除其余规则 | AC-4 / AC-5 要求无占位规则；删除后每条规则都能对应到具体工具与产物 |
| D2 | 收敛后的 `.gitignore` 只保留 `node_modules/` 与 `/project.private.config.json` 两条规则 | 分别对应当前唯一会落盘的本地产物：npm 依赖目录与微信开发者工具私有配置（匹配范围按 §8.2 决策为根目录锚定） |
| D3 | 规则用中文注释标明对应工具与产物 | 与仓库 `language: zh-CN` 一致，便于逐条核对依据（AC-5） |
| D4 | 不新增自动化测试、CI 或提交钩子，验证用 `git check-ignore` 命令与手动验收 | 场景 §4 明确排除自动化校验；改动为配置文件与两行文档，现有门禁足以做回归 |
| D5 | 文档只改 `README.md:18` 与 `docs/architecture/architecture.md:12` 两处描述行 | AC-6 只要求描述与实际一致，最小改动避免牵连无关结构说明 |

## 4. 现状与差距

| 维度 | 现状（已核实） | 本设计变更 |
| --- | --- | --- |
| `.gitignore` 规则 | 自初始提交未改动的通用 Node.js 模板，157 行（`.gitignore:1-157`）；逐条核对后仅 `node_modules/`（`.gitignore:41`）对应当前实际产物 | 收敛为 2 条规则及对应中文注释（§5.3），其余规则与分节注释删除 |
| 微信开发者工具本地产物 | `project.private.config.json` 当前不被任何规则匹配（`git check-ignore -v project.private.config.json` 无输出） | 新增 `/project.private.config.json` 规则（AC-3） |
| 已跟踪文件忽略状态 | 全部 92 个已跟踪文件均不被现有规则匹配（`git ls-files -z \| xargs -0 git check-ignore --no-index -v` 无输出） | 收敛后保持无匹配（AC-2） |
| 文档描述 | `README.md:18` 与 `docs/architecture/architecture.md:12` 均标注为「Node.js 通用忽略规则」 | 同步为与实际忽略范围一致的描述（AC-6） |
| 实际工具链（范围外，不变） | `package.json` scripts：`lint: eslint .`、`test: node --test`、`build: node scripts/check-project.js`；`eslint.config.js` 为 flat 配置且未启用 `--cache`；`node --test` 无覆盖率产物；`scripts/check-project.js` 只读校验不落盘；`project.config.json` 声明 `miniprogramRoot: miniprogram/` | 不变 |

## 5. 详细设计

### 5.1 收敛原则

- **唯一保留依据**：规则必须对应「某个当前实际工具链 → 在仓库本地某个路径 → 产生某个文件或目录」。当前工具链为：npm 11.8.0（`npm install`）、ESLint 10（`npm run lint` → `eslint .`，flat 配置 `eslint.config.js`）、Node 25.5.0 内置测试运行器（`npm run test` → `node --test`）、静态结构校验脚本（`npm run build` → `node scripts/check-project.js`）、微信开发者工具（`project.config.json`）。
- **无依据即删除**：对应未使用工具、或当前工具链不会在仓库本地产生产物的规则，连同其分节注释一并删除；带 negation 的规则（如 `!.env.example`、Yarn v3 的 `!.yarn/*`）随所属规则组整体删除。
- **不新增范围外规则**：不为未引入工具预留，不加入 OS / 编辑器通用规则，不忽略平台目录。
- **不改变已跟踪文件集合**：任何保留或新增规则都不得匹配 `git ls-files` 中的现有文件（AC-2）。
- **兜底类规则的判定**：`*.log`、`npm-debug.log*`、Node diagnostic report、`.npm`、`.eslintcache`、`*.tgz` 等虽与 Node 生态相关，但当前流程不会在仓库本地产生它们（npm 11 调试日志写入 npm 缓存目录 `~/.npm/_logs` 而非仓库；`eslint .` 未启用 `--cache`；`package.json` 为 `private: true` 且不执行 `npm pack`），按 AC-5 一并删除（§8.1 已决策：严格最小）。

### 5.2 现有规则逐条核对

对 `.gitignore:1-157` 按分节逐条判定（行号为现行 `.gitignore` 行号）：

| 现行行号 | 分节 / 规则 | 判定 | 依据 |
| --- | --- | --- | --- |
| L1–7 | Logs：`logs`、`*.log`、`npm-debug.log*`、`yarn-debug.log*`、`yarn-error.log*`、`lerna-debug.log*` | 删除 | npm 11 调试日志写于 npm 缓存目录（`~/.npm/_logs`）而非仓库；yarn / lerna 未使用；`logs` 目录与 `*.log` 无实际产物来源 |
| L9–10 | Diagnostic reports：`report.[0-9]*.[0-9]*.[0-9]*.[0-9]*.json` | 删除 | 正常 `lint` / `test` / `build` 流程不产生 Node diagnostic report |
| L12–16 | Runtime data：`pids`、`*.pid`、`*.seed`、`*.pid.lock` | 删除 | 无 daemon / 进程管理工具 |
| L18–19 | jscoverage / JSCover：`lib-cov` | 删除 | 未使用 |
| L21–23 | istanbul 覆盖率：`coverage`、`*.lcov` | 删除 | `node --test` 未启用覆盖率，无覆盖率产物 |
| L25–26 | nyc：`.nyc_output` | 删除 | 未使用 |
| L28–29 | Grunt：`.grunt` | 删除 | 未使用 |
| L31–32 | Bower：`bower_components` | 删除 | 未使用 |
| L34–35 | node-waf：`.lock-wscript` | 删除 | 未使用 |
| L37–38 | 原生编译扩展：`build/Release` | 删除 | 无原生扩展编译 |
| L40–42 | 依赖目录：`node_modules/`、`jspm_packages/` | **保留 `node_modules/`**；删除 `jspm_packages/` | `npm install` 安装 `eslint` / `@eslint/js` 产出 `node_modules/`（AC-1）；未使用 jspm |
| L44–45 | Snowpack：`web_modules/` | 删除 | 未使用 |
| L47–48 | TypeScript：`*.tsbuildinfo` | 删除 | 未使用 TypeScript |
| L50–51 | npm cache：`.npm` | 删除 | npm 默认缓存位于用户目录 `~/.npm`，仓库未配置本地缓存目录，`npm install` 不在仓库产生 `.npm` |
| L53–54 | eslint cache：`.eslintcache` | 删除 | `npm run lint` 为 `eslint .`，未启用 `--cache` |
| L56–57 | stylelint cache：`.stylelintcache` | 删除 | 未使用 stylelint |
| L59–60 | REPL history：`.node_repl_history` | 删除 | 工作流不使用 Node REPL |
| L62–63 | `npm pack` 产物：`*.tgz` | 删除 | `package.json` 为 `private: true`，工作流不执行 `npm pack` |
| L65–66 | Yarn Integrity：`.yarn-integrity` | 删除 | 未使用 Yarn |
| L68–71 | dotenv：`.env`、`.env.*`、`!.env.example` | 删除 | 无 dotenv 加载与 `.env` 环境文件 |
| L73–75 | Parcel：`.cache`、`.parcel-cache` | 删除 | 未使用 |
| L77–79 | Next.js：`.next`、`out` | 删除 | 未使用 |
| L81–84 | Nuxt：`.nuxt`、`dist`、`.output` | 删除 | 未使用；`npm run build` 为静态校验，不产出 `dist` |
| L86–87 | Nitro：`.nitro/` | 删除 | 未使用 |
| L89–93 | Gatsby：`.cache/`（含注释行） | 删除 | 未使用 |
| L95–96 | vuepress：`.vuepress/dist` | 删除 | 未使用 |
| L98–99 | vuepress v2：`.temp` | 删除 | 未使用 |
| L101–102 | SvelteKit：`.svelte-kit/` | 删除 | 未使用 |
| L104–105 | vitepress build：`**/.vitepress/dist` | 删除 | 未使用 |
| L107–108 | vitepress cache：`**/.vitepress/cache` | 删除 | 未使用 |
| L110–111 | Docusaurus：`.docusaurus` | 删除 | 未使用 |
| L113–114 | Serverless：`.serverless/` | 删除 | 未使用 |
| L116–117 | FuseBox：`.fusebox/` | 删除 | 未使用 |
| L119–120 | DynamoDB Local：`.dynamodb/` | 删除 | 未使用 |
| L122–123 | Firebase：`.firebase/` | 删除 | 未使用 |
| L125–126 | TernJS：`.tern-port` | 删除 | 未使用 |
| L128–129 | VS Code 扩展测试：`.vscode-test` | 删除 | 未使用 |
| L131–132 | pnpm：`.pnpm-store` | 删除 | 未使用 |
| L134–141 | Yarn v3：`.pnp.*`、`.yarn/*` 及 5 条 negation | 删除 | 未使用 |
| L143–146 | Vite：`vite.config.js.timestamp-*`、`vite.config.ts.timestamp-*`、`.vite/` | 删除 | 未使用 |
| L148–149 | Astro：`.astro/` | 删除 | 未使用 |
| L151–152 | Turborepo：`.turbo` | 删除 | 未使用 |
| L154–157 | Nx：`.nx/cache`、`.nx/workspace-data`、`.nx/migrate-runs` | 删除 | 未使用 |

核对结论：157 行中仅 `node_modules/`（L41）保留，其余规则与注释全部删除；现行规则没有匹配任何已跟踪文件（§5.5）。

### 5.3 收敛后的 `.gitignore`（目标形态）

```gitignore
# 依赖目录（npm install 产出）
node_modules/

# 微信开发者工具本地私有配置（仓库根目录，不纳入版本控制）
/project.private.config.json
```

保留 / 新增规则的依据表：

| 规则 | 产生工具 / 流程 | 产物位置 | 依据 |
| --- | --- | --- | --- |
| `node_modules/` | `npm install`（README「构建与测试」首次使用步骤） | 仓库根 `node_modules/` | AC-1；`package.json` devDependencies 为 `eslint` 与 `@eslint/js` |
| `/project.private.config.json` | 微信开发者工具打开本仓库工程时生成的本地私有配置 | 仓库根（与受版本控制的 `project.config.json` 同级） | AC-3；`project.config.json` 声明 `miniprogramRoot: miniprogram/` |

- `/project.private.config.json` 采用根目录锚定（§8.2 已决策：根目录锚定）：只匹配仓库根目录下该文件，不会匹配 `project.config.json`，也不会匹配子目录同名文件。
- `miniprogram_npm/`（微信开发者工具「构建 npm」产物）当前不产生，本次不纳入（§8.3 已决策：暂不忽略；见 §10）。

### 5.4 文档描述同步

| 文件:行 | 现状 | 目标 |
| --- | --- | --- |
| `README.md:18` | `├── .gitignore                # Node.js 通用忽略规则` | `├── .gitignore                # 仅忽略实际工具链本地产物（node_modules/、project.private.config.json）` |
| `docs/architecture/architecture.md:12` | `├── .gitignore                # Node.js 通用忽略规则` | `├── .gitignore                # 仅忽略实际工具链本地产物（node_modules/、project.private.config.json）` |

只改上述两处注释文本，不改目录树结构、不改其他章节（AC-6、D5）。

### 5.5 受控文件边界核对

- 当前 `git ls-files` 共 93 个已跟踪文件（设计定稿时 92 个，本设计文档提交后 +1），收敛后两条规则均不匹配其中任何文件：`node_modules/` 是目录模式，仓库中不存在已跟踪的 `node_modules` 路径；`/project.private.config.json` 与受版本控制的 `project.config.json` 文件名不同，精确无交集。
- 场景 §4 列出的受控路径（`miniprogram/`、`tests/`、`scripts/`、`docs/`、`.cortana/`、`.claude/`、`package.json`、`package-lock.json`、`project.config.json`、`eslint.config.js`、`README.md`、`CLAUDE.md` 等）全部保持不被忽略（AC-2）。
- 当前工作树 `git status` 中的未跟踪目录 `.cortana/state/` 是平台运行时生成的状态目录（不在 `git ls-files` 中，不属于仓库工具链产物）；场景 §4 明确不忽略、不调整平台与协作契约目录，本次不为其添加规则，也不删除。收敛后 `git status` 仍可能显示该目录，与 AC-1 / AC-2 无关。

> **P0 实施注记**：落地时 `git ls-files` 为 93 个已跟踪文件（设计定稿时 92 个，本设计文档提交后 +1）；`git ls-files -z | xargs -0 git check-ignore --no-index -v` 仍无输出，AC-2 结论不变，§2.1 与本节计数已同步为 93。

### 5.6 横切约束核对

宿主未声明横切约束清单（见 §1.1），无适用项。

## 6. 测试设计

### 6.1 AC ↔ 验证映射

| AC | 验收点 | 验证命令 / 证据 | 手动验收（§6.3） |
| --- | --- | --- | --- |
| AC-1 | `node_modules/` 被忽略 | `npm install` 后 `git check-ignore -v node_modules/` 命中 `node_modules/`；`git status --porcelain` 不含 `node_modules` | M1 |
| AC-2 | 已跟踪项目文件均不被忽略 | `git ls-files -z \| xargs -0 git check-ignore --no-index -v` 输出为空；`git status` 无已跟踪文件丢失或状态变化 | M2 |
| AC-3 | 微信开发者工具本地产物被忽略 | `git check-ignore -v project.private.config.json` 命中 `/project.private.config.json`；`git check-ignore --no-index -v project.config.json` 无输出且 `git ls-files project.config.json` 有输出 | M3 |
| AC-4 | 未使用工具占位规则已移除 | 审阅 `.gitignore` 仅剩 §5.3 的两条规则与说明注释；未使用工具名称检索无输出（命令见 §6.2） | M4 |
| AC-5 | 保留规则均有实际工具链依据 | 对照 §5.3 规则依据表逐条核对（2 条） | M4 |
| AC-6 | 文档描述与实际一致 | `grep -rn "通用忽略规则" README.md docs/architecture/architecture.md` 无输出；人工查阅两处描述与 §5.4 一致 | M5 |

说明：`git check-ignore` 默认对已跟踪文件不输出匹配（它们已在索引中），因此 AC-2 与 AC-3 中核对「规则是否匹配受控文件」必须加 `--no-index`。`git check-ignore` 在无匹配时退出码为 1，经 `xargs` 包装后整体退出码可能为 123，判定以**输出为空**为准，不以退出码判失败。

### 6.2 自动化测试

- 宿主声明的测试 / 检查入口：`npm run test`（`node --test`，覆盖 `tests/domain/record.test.js`、`tests/storage/records-repo.test.js`、`tests/pages/{list,add,detail}.test.js`）、`npm run lint`（`eslint .`）、`npm run build`（`node scripts/check-project.js`），门禁 `sh scripts/gate-incremental.sh` / `sh scripts/gate-full.sh`。
- **本次不新增测试文件**：场景 §4 明确「不为 `.gitignore` 增加 CI、提交钩子或自动化校验」，因此不向 `tests/` 添加 `.gitignore` 断言用例，也不新增校验脚本。现有测试不覆盖 `.gitignore` 与文档文本，本次仅做回归验证——改动不应影响 `lint` / `test` / `build` 结果，P0 收尾须运行 `sh scripts/gate-full.sh` 全绿。
- 验收验证通过以下 git 底层命令人工执行（在 P0 的 Validation 步骤执行，不落盘为脚本）：

```sh
# AC-1：node_modules 被忽略且不进未跟踪列表
npm install
git check-ignore -v node_modules/
git status --porcelain | grep -E '(^|\s)node_modules(/|$)' || true   # 期望无输出

# AC-2：全部已跟踪文件均不被规则匹配（含 --no-index）
git ls-files -z | xargs -0 git check-ignore --no-index -v           # 期望无输出

# AC-3：私有配置被忽略，受控配置不被忽略
git check-ignore -v project.private.config.json                     # 期望命中 /project.private.config.json
git check-ignore --no-index -v project.config.json                  # 期望无输出
git ls-files project.config.json                                    # 期望有输出

# AC-4：未使用工具名称不应再出现在规则中（注释也不应提及）
grep -nE 'typescript|tsbuildinfo|coverage|nyc|lcov|\.next|nuxt|gatsby|vite|vuepress|svelte|docusaurus|astro|parcel|snowpack|pnpm|yarn|turbo|\.nx|serverless|firebase|dynamodb|grunt|bower|jspm|fusebox' .gitignore || true  # 期望无输出

# AC-5：规则集审阅（逐条对照 §5.3 依据表）
nl -ba .gitignore

# AC-6：文档描述不再出现「通用忽略规则」
grep -rn "通用忽略规则" README.md docs/architecture/architecture.md || true  # 期望无输出

# 回归门禁
sh scripts/gate-full.sh
```

### 6.3 手动验收清单（含 live-stack 验收放置）

宿主当前未声明 live-acceptance workflow；以下检查项仍按放置约定标注验证方式（`manual`）与所需能力，供实施者在终端 / 微信开发者工具按序执行：

| # | 场景 | 步骤摘要 | AC | 验证方式 | 能力 |
| --- | --- | --- | --- | --- | --- |
| M1 | 依赖目录被忽略 | 执行 `npm install` → `git check-ignore -v node_modules/` 命中规则；`git status --porcelain` 不出现 `node_modules` | AC-1 | manual | human |
| M2 | 已跟踪文件不被误忽略 | 执行 `git ls-files -z \| xargs -0 git check-ignore --no-index -v` → 无输出；`git status` 显示已跟踪文件无丢失 | AC-2 | manual | human |
| M3 | 微信开发者工具私有配置被忽略 | 用微信开发者工具打开工程生成 `project.private.config.json`（或以 `touch project.private.config.json` 模拟）→ `git status` 不显示该文件、`git check-ignore -v project.private.config.json` 命中；`project.config.json` 仍被跟踪且 `git check-ignore --no-index -v project.config.json` 无输出；验证后删除模拟文件 | AC-3 | manual | human |
| M4 | 规则集与依据审阅 | 打开 `.gitignore` 确认仅含 `node_modules/` 与 `/project.private.config.json` 两条规则及中文注释，无未使用工具分节；对照 §5.3 依据表逐条核对 | AC-4、AC-5 | manual | human |
| M5 | 文档描述一致 | 查阅 `README.md:18` 与 `docs/architecture/architecture.md:12`，描述与收敛结果一致且不再出现「Node.js 通用忽略规则」 | AC-6 | manual | human |
| M6 | 门禁回归 | 执行 `sh scripts/gate-full.sh` → lint / test / build 全部通过 | 回归 | manual | human |

> **P0 实施注记**：M1–M6 已在终端本地执行并通过（`npm install` 后 `git check-ignore -v node_modules/` 命中 `.gitignore:2`、`git status --porcelain` 无 `node_modules`；全部已跟踪文件 `--no-index` 核对输出为空；`project.private.config.json` 命中 `.gitignore:5`、`project.config.json` 不被忽略且仍被跟踪；未使用工具关键词检索与「通用忽略规则」检索均无输出；`sh scripts/gate-incremental.sh`（与 `gate-full` 等价）全绿，lint / test 74 项 / build 通过）。M3 按 §6.3 允许的方式用 `touch project.private.config.json` 模拟生成并验证后删除，未真实启动微信开发者工具。

## 7. 分阶段实施计划

阶段按序落地；每个阶段一个 PR。完成一个阶段将 `- [ ]` 改为 `- [x]` 并追加完成标记（日期与可选 PR 链接）。

- [x] **P0** ✅ — 将 `.gitignore` 收敛为仅含当前实际工具链依据的两条规则（`node_modules/`、`/project.private.config.json`）及中文注释，并同步更新 `README.md` 与 `docs/architecture/architecture.md` 对 `.gitignore` 的描述。Validation: `git ls-files -z | xargs -0 git check-ignore --no-index -v` 无输出；`git check-ignore -v node_modules/ project.private.config.json` 两条均命中；`git check-ignore --no-index -v project.config.json` 无输出；`git status --porcelain` 不含 `node_modules/` 与 `project.private.config.json`；`sh scripts/gate-full.sh` 通过；手动验收 M1–M6。（**2027-01-02 完成**）
  - Mandatory checklist:
    - [x] Resolve §8.1（收敛口径）— 已决策：严格最小（仅实际产物）（2027-01-02）。
    - [x] Resolve §8.2（`project.private.config.json` 匹配范围）— 已决策：根目录锚定（2027-01-02）。
    - [x] Resolve §8.3（`miniprogram_npm/` 是否纳入）— 已决策：暂不忽略（2027-01-02）。

## 8. 待审核决策

1. **§5.1 收敛口径** — 对没有直接产物依据的兜底规则（`*.log`、`npm-debug.log*`、Node diagnostic report、`.npm`、`.eslintcache`、`*.tgz` 等）如何处理？
   - 倾向：严格最小——只保留当前工具链实际会在仓库本地产生的 `node_modules/` 与 `/project.private.config.json`，其余全部删除。AC-5 要求每条保留规则都能对应实际工具链产生的文件或目录；当前 npm 11.8.0 的调试日志写入 npm 缓存目录（`~/.npm/_logs`）而非仓库，`npm run lint` 为 `eslint .` 未启用 `--cache`。
   - 选项：`严格最小（仅实际产物）`（pros：完全符合 AC-4 / AC-5，规则可逐条核对；cons：未来工具若默认在仓库落日志或缓存需再补规则）/ `仅保留日志兜底`（pros：`*.log`、`npm-debug.log*` 可兜住意外落盘的日志；cons：当前无工具在仓库产日志，仍属无依据占位，且 `*.log` 范围偏宽）/ `保留日志与缓存兜底`（pros：对启用 `--cache` 或本地 npm 缓存配置有一定容忍度；cons：保留多条当前不会产生的规则，与 AC-4 / AC-5 冲突最大）（preferred: `严格最小（仅实际产物）`）
   - 决策：严格最小——仅保留 `node_modules/` 与 `/project.private.config.json`，其余兜底规则全部删除（2027-01-02 用户确认；落地于 §5.2 核对表与 §5.3 目标形态）。
2. **§5.3 `project.private.config.json` 匹配范围** — 规则写成根目录锚定的 `/project.private.config.json`，还是任意层级匹配的 `project.private.config.json`？
   - 倾向：根目录锚定 `/project.private.config.json`。微信开发者工具在 `project.config.json` 同级（仓库根目录）生成本地私有配置；锚定把规则收窄到实际产物位置，避免未来示例或子目录中的同名文件被误忽略。
   - 选项：`根目录锚定`（pros：精确匹配实际产物位置，不误伤同名文件；cons：若工程配置迁到子目录需同步调整）/ `任意层级匹配`（pros：写法更宽松、对位置变化不敏感；cons：可能误忽略子目录同名文件，超出实际产物范围）（preferred: `根目录锚定`）
   - 决策：根目录锚定 `/project.private.config.json`（2027-01-02 用户确认；落地于 §5.3 目标形态）。
3. **§5.3 `miniprogram_npm/` 是否纳入** — 是否一并忽略微信开发者工具「构建 npm」产物 `miniprogram_npm/`？
   - 倾向：暂不忽略。当前小程序运行时零 npm 依赖、未执行微信开发者工具「构建 npm」，该目录当前不会产生；纳入属于为未启用能力预留规则，违反 AC-5。待实际引入 npm 包并执行构建时再补（见 §10 Deferred notes）。
   - 选项：`暂不忽略`（pros：严格符合 AC-5，无占位规则；cons：首次执行「构建 npm」时需再补一条规则）/ `一并忽略 miniprogram_npm/`（pros：一步覆盖开发者工具的 npm 构建产物；cons：当前不产生，属预留规则，与 AC-5 冲突）（preferred: `暂不忽略`）
   - 决策：暂不忽略 `miniprogram_npm/`（2027-01-02 用户确认；落地于 §5.3 说明与 §10 Deferred notes）。

## 9. 非目标（重申）

- **改动实际工具链、依赖或脚本** — 本次只收敛忽略配置与文档描述，不动 `package.json`、`eslint.config.js`、`scripts/`、`project.config.json`；工具链变化另有需求来源。
- **为未引入的工具预留忽略规则** — TypeScript、覆盖率、打包器、前端框架、Monorepo、部署框架等不在当前工具链内，预留规则正是本次要消除的占位。
- **操作系统或编辑器通用忽略规则** — `.DS_Store`、`Thumbs.db`、VS Code 工作区配置不属于 Node.js / 微信小程序工具链产物，是否添加属独立事项。
- **忽略或调整 `.cortana/`、`.claude/` 平台与协作契约目录** — `.cortana/` 为只读契约基线、`.claude/` 技能为受控内容；平台运行时目录（如当前工作树中的 `.cortana/state/`）同样不纳入忽略。
- **清理已跟踪文件、改写 Git 历史或加入自动化校验** — 不删除或取消跟踪任何现有文件、不改写历史、不新增 CI / 钩子 / 校验脚本。

## 10. 未来工作

### Commitments

None.

### Deferred notes

- 若 `npm run lint` 后续启用 `--cache`（`package.json` 的 lint 脚本加入 `--cache`），再补 `.eslintcache` 规则 — 触发条件：lint 命令启用缓存。
- 若引入测试覆盖率工具（如 `node --test --experimental-test-coverage`、c8 或 nyc）并产出 `coverage/` / `.nyc_output/`，再补对应规则 — 触发条件：覆盖率命令进入 `package.json` 或门禁脚本。
- 若小程序开始使用 npm 依赖并在微信开发者工具执行「构建 npm」产出 `miniprogram_npm/`，再补该规则 — 触发条件：`miniprogram/` 出现对 npm 包的引用或项目引入「构建 npm」步骤。
- 若后续引入 TypeScript、打包器、前端框架、Monorepo、Serverless 等工具，按届时实际产物补充忽略规则 — 触发条件：相关工具进入 `package.json` 或构建流程。
- 若未来需要忽略操作系统或编辑器产物（`.DS_Store`、`Thumbs.db`、`.vscode/` 等），作为独立事项评估 — 触发条件：仓库声明跨平台或编辑器协作约定。
- `.cortana/state/` 为平台在当前工作树生成的运行时状态目录（未跟踪），不属于仓库工具链产物，本次不忽略也不处理 — 触发条件：平台契约若明确要求纳入版本控制或忽略，再按平台约定处理。
