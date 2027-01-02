# 核对并收敛 .gitignore 中的 Node.js 占位规则

> 来源追踪：O-005（docs/origins/tech-debt.md）

## 1. 背景与动机

仓库初始提交（`df8b176`）即带入一份通用 Node.js `.gitignore` 模板（157 行），覆盖数十种 Node.js 生态工具与框架的忽略规则。当时仓库没有任何可执行的工具链或构建产物，无法逐条核对这些规则是否属于本仓库的实际需要，该事项因此作为技术债记录为 O-005，并约定「在引入实际工具链时核对并收敛规则」。

现状已经变化：O-001 的工具链与 tickmark MVP（P0–P3）均已落地，仓库现在拥有明确的真实工具链——npm（`devDependencies` 为 `eslint` 与 `@eslint/js`，运行时零依赖，`package-lock.json` 纳入版本控制）、ESLint（flat 配置 `eslint.config.js`）、Node 内置测试运行器（`npm run test` → `node --test`）、静态结构校验脚本（`npm run build` → `node scripts/check-project.js`）以及微信小程序工程（`project.config.json`，`miniprogramRoot: miniprogram/`）。O-005 的核对条件已经满足。

通用模板与实际工程脱节已成为现实问题：`.gitignore` 中绝大多数规则对应的工具（TypeScript、覆盖率工具、打包器、前端框架、Monorepo 工具、部署框架等）本仓库并未使用；而实际工具链会产生的微信开发者工具本地私有配置（如 `project.private.config.json`）目前没有被忽略。同时 `README.md` 与 `docs/architecture/architecture.md` 仍将其描述为「Node.js 通用忽略规则」。

因此需要以实际工具链为准逐条核对并收敛 `.gitignore`，只保留有实际依据的规则、补上实际工具链缺失的本地产物规则，并同步文档描述，让忽略配置可核对、可维护，不再遗留无依据的占位规则。

## 2. 用户故事

- 作为仓库维护者，我想要 `.gitignore` 只包含与本仓库实际工具链对应的忽略规则，以便忽略配置有据可查、不再随通用模板漂移而误导协作者。
- 作为新加入的开发者或协作代理，我想要忽略规则只隐藏工具实际产生的本地产物，以便 `git status` 中的内容都是需要处理的真实文件，且源码、配置、文档等受控文件不会被误忽略。
- 作为使用微信开发者工具打开项目的开发者，我想要工具生成的本地私有配置不进入版本控制，以便工作区干净且不影响其他开发者。
- 作为阅读仓库文档的协作者，我想要 `README.md` 与架构文档对 `.gitignore` 的描述与实际作用一致，以便文档反映仓库真实状态。

## 3. 现状与差距

当前系统实际行为：

- `.gitignore` 自初始提交起未改动，为通用 Node.js 忽略模板，共 157 行、按数十个分节组织，涵盖 Logs、诊断报告、运行时 pid 文件、jscoverage、istanbul 覆盖率、nyc、Grunt、Bower、node-waf、原生编译扩展、jspm、Snowpack、TypeScript 构建信息、可选 npm / ESLint / stylelint 缓存、REPL 历史、`npm pack` 产物、Yarn / Yarn Berry、pnpm、dotenv 环境文件、Parcel、Next.js、Nuxt、Nitro、Gatsby、VuePress、SvelteKit、VitePress、Docusaurus、Serverless、FuseBox、DynamoDB Local、Firebase、TernJS、VS Code 扩展测试、Vite、Astro、Turborepo、Nx 等工具或生态；唯一被当前实际依赖流程直接用到的是 `node_modules/`。
- 仓库实际工具链：
  - `npm install` 安装 `eslint`、`@eslint/js` 两个开发依赖，产出 `node_modules/`；运行时零 npm 依赖；`package-lock.json` 已纳入版本控制。
  - `npm run lint` 执行 `eslint .`，使用 flat 配置忽略 `node_modules/**`；未启用 `--cache`，未使用 stylelint。
  - `npm run test` 执行 `node --test`，测试位于 `tests/`；不产生覆盖率目录（无 istanbul / nyc / lcov），无测试报告文件。
  - `npm run build` 执行 `node scripts/check-project.js`，只做静态结构校验，不产出 `dist`、`out`、构建目录或压缩包。
  - 微信小程序工程由 `project.config.json` 声明（`miniprogramRoot: miniprogram/`）；微信开发者工具打开工程时会在仓库根目录生成本地私有配置 `project.private.config.json`。
  - 仓库不使用 TypeScript、打包器、前端框架、Monorepo 工具、Serverless / 云函数框架、dotenv 环境文件加载或原生扩展编译。
- 当前忽略行为核验：现有 `.gitignore` 未匹配任何已跟踪文件；仓库工作区没有 `node_modules/` 等生成产物；`project.private.config.json` 目前不被任何规则匹配。
- 文档现状：`README.md` 与 `docs/architecture/architecture.md` 的目录说明均把 `.gitignore` 标注为「Node.js 通用忽略规则」。

差距：

- `.gitignore` 的规则从未按本仓库实际工具链逐条核对，绝大多数规则在本仓库没有对应的实际产物依据。
- 实际工具链会产生的微信开发者工具本地产物（如 `project.private.config.json`）没有被忽略规则覆盖。
- 文档对 `.gitignore` 的描述仍是「通用模板」口径，与实际应具备的收敛结果不一致。

## 4. 范围

### 范围内（In）

- **逐条核对现有规则**：以本仓库实际工具链（npm、ESLint、`node --test`、`node scripts/check-project.js`、微信开发者工具）为准，判定每条现有 `.gitignore` 规则的保留或删除——有实际依据的保留，对应未使用工具或本仓库不会产生的产物的删除，过度宽泛的规则收敛到与实际产物相符。
- **补齐实际工具链缺失的本地产物规则**：覆盖微信开发者工具会在本地生成、当前未被忽略的文件（如仓库根目录的 `project.private.config.json`）。
- **守住受控文件边界**：当前已跟踪的项目文件（`miniprogram/`、`tests/`、`scripts/`、`docs/`、`.cortana/`、`.claude/`、`package.json`、`package-lock.json`、`project.config.json`、`eslint.config.js`、`README.md`、`CLAUDE.md` 等）不得被任何忽略规则匹配。
- **同步文档描述**：更新 `README.md` 与 `docs/architecture/architecture.md` 中对 `.gitignore` 的描述，使其反映收敛后的实际作用与范围。

### 范围外（Out）

- **改动实际工具链、依赖或脚本**：本次只核对与收敛忽略配置及其文档描述，不新增、删除或更换 npm 依赖、ESLint 配置、测试运行方式、构建脚本或微信小程序工程配置。
- **为未引入的工具预留忽略规则**：TypeScript、覆盖率工具、打包器、前端框架、Monorepo 工具、部署 / 云函数框架等目前都不在仓库工具链内，为其预留规则正是本次要消除的「占位」；待相应工具真正引入时再按当时实际产物补充。
- **操作系统或编辑器通用忽略规则**：macOS `.DS_Store`、Windows `Thumbs.db`、VS Code 工作区配置等不属于 Node.js / 微信小程序工具链产物，当前仓库也未声明此类约定，是否添加属独立事项。
- **忽略或调整平台与协作契约目录**：`.cortana/` 是平台只读契约基线，`.claude/` 下的技能文件是仓库受控内容，二者都不应被忽略，也不在本次调整对象内。
- **清理已跟踪文件、改写 Git 历史或加入自动化校验**：本次不删除或取消跟踪任何现有文件，不修改历史提交，也不为 `.gitignore` 增加 CI、提交钩子或自动化校验。

## 5. 横切约束清单

宿主未声明横切约束清单（`.cortana/origins.yaml` 中未配置 `constraints`），无适用项。

## 6. 验收标准

### AC-1 依赖目录被忽略

- Given 开发者按 README 执行 `npm install` 后在仓库根目录生成 `node_modules/` 目录
- When 查看 `git status` 或对 `node_modules/` 及其中的文件执行 `git check-ignore`
- Then `node_modules/` 被 `.gitignore` 忽略，不出现在未跟踪文件列表中

### AC-2 已跟踪项目文件均不被忽略

- Given 仓库当前已跟踪的全部文件（包括 `miniprogram/`、`tests/`、`scripts/`、`docs/`、`.cortana/`、`.claude/`、`package.json`、`package-lock.json`、`project.config.json`、`eslint.config.js`、`README.md`、`CLAUDE.md`）
- When 收敛后对全部已跟踪文件执行 `git check-ignore` 并查看 `git status`
- Then 没有任何已跟踪文件被 `.gitignore` 匹配，Git 的跟踪状态不因规则收敛发生丢失或变化

### AC-3 微信开发者工具本地产物被忽略

- Given 开发者使用微信开发者工具打开本仓库工程，在仓库根目录生成本地私有配置 `project.private.config.json`
- When 查看 `git status` 或对该文件执行 `git check-ignore`
- Then `project.private.config.json` 被 `.gitignore` 忽略且不出现在未跟踪文件列表；受版本控制的 `project.config.json` 仍被跟踪且不被忽略

### AC-4 未使用工具的占位规则已移除

- Given 仓库当前实际工具链为 npm、ESLint、Node 内置测试运行器、静态结构校验脚本与微信小程序工程，未使用 TypeScript、覆盖率工具（istanbul / nyc / lcov）、前端框架或打包器（Next.js、Nuxt、Gatsby、Vite、VuePress、SvelteKit、VitePress、Docusaurus、Astro、Parcel、Snowpack 等）、Monorepo 工具（Lerna、pnpm、Yarn Berry、Turborepo、Nx）、Serverless / 云函数框架（Serverless、Firebase、DynamoDB Local）以及 Grunt、Bower、jspm、FuseBox 等工具
- When 审阅收敛后的 `.gitignore`
- Then 其中不再存在上述未使用工具的专属规则及其对应分节说明

### AC-5 保留规则均有实际工具链依据

- Given 收敛后的 `.gitignore` 规则
- When 逐条核对每条规则对应的工具链与本地产物
- Then 每条保留规则都可说明其对应的是当前实际工具链（npm、ESLint、`node --test`、`node scripts/check-project.js`、微信开发者工具）会在本地产生的文件或目录，不存在仅因通用模板带入、当前工程不会产生的规则

### AC-6 文档描述与实际一致

- Given `README.md` 与 `docs/architecture/architecture.md` 中对 `.gitignore` 的描述
- When 收敛完成后查阅这两处文档
- Then 对 `.gitignore` 的描述与实际收敛后的作用范围一致，不再称其为「Node.js 通用忽略规则」
