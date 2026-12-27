# 独立代码审查与可提交性评估（code-review）

> 审查人：reviewer（独立于实现，未参与任何实现；task-10）  
> 时间：2026-12-26 12:37–13:05（Asia/Shanghai）  
> 对象：`/home/bcat/workspace/dsh-plugins/dsh-skill-mcp-panel`，基线 `1.14.0 @2c90f50`，全部改动未提交  
> 依据：`docs/design/{backend-redesign,frontend-architecture,ui-redesign,test-strategy,ui-review,ui-review-recheck}.md`  
> 说明：本文件是本次审查唯一写入的文件；未修改实现/测试/README/其它文档，未 git commit。

## 1. 审查范围

- 后端：`lib/index.js`（重写为 wiring）、`lib/config.js`、`lib/provider.js`、`lib/watcher.js`、`lib/state.js`、`lib/http.js`、`lib/operations.js`、`lib/mask.js`、`lib/concurrency.js`、`lib/mcp.js`（facade）、`lib/mcp-format.js`、`lib/mcp-import.js`、`lib/mcp-manager.js`、未改动的 `lib/contract.js` / `lib/toggle.js` / `lib/pages*.js` / `lib/bundle.js`。
- 前端：`src/client/**`（index/runtime、api/、store/、components/、i18n/、styles/）、`scripts/build-client.mjs`、构建产物 `lib/client.js` 与源码一致性。
- 测试：`test/all.mjs`、`test/ui-page.mjs` diff（是否削弱既有断言）、新增 `test/backend-*`/`build-check`/`i18n-keys`/`selectors`/`panel-api`/`e2e/**`。
- 发布契约：`package.json`、`pnpm-lock.yaml`、README、`docs/copy-zh-en.md`、`.gitignore`、仓库内产物。
- 运行时环境：主 profile（3080）与沙箱（3090）未被破坏；本地测试全部在 `/tmp/review-KgdbQG` 临时副本执行（node_modules 以 symlink 复用），避免 mutation 用例改写 live `lib/index.js`/`lib/state.js` 触发沙箱 HMR。

## 2. 验证命令与结果

| 验证项 | 命令 | 结果 |
|---|---|---|
| 全量门禁（临时副本） | `cd /tmp/review-KgdbQG && node test/all.mjs` | **24 suites，failed=0，blocked=1，skipped=0**；唯一 blocked 为 `verify:f44`（本机 `~/.agents/skills` 非 `~/.hermes/skills` symlink，环境性、非本轮改动）。`test/ui-page.mjs` 273/273。 |
| mutation 自证 | 同上（all.mjs 内 `tests/verify`） | 通过：F3.6 gate 在变异 provider 下变红、在原始 provider 下为绿；`index.js`/`state.js` 恢复后 md5/size/mtime 逐字节一致；浅掩码变异证明 n4nested 门禁非空洞。 |
| 客户端产物一致性 | `node scripts/build-client.mjs --check`（live 仓库只读） | `lib/client.js is up to date (203230 bytes)`，exit 0。 |
| 后端性能（宽松门禁） | all.mjs 内 `backend-perf` | 139 技能 warm GET P95 **0.51ms**（预算 50ms）、50 MCP P95 **1.83ms**、describe P95 **0.27ms**；结构计数：warm GET 0 次 fs 扫描、config 读取 4（≤8）、0 次 full-config stringify；toggle/bulk 0 扫描；`state.invalidate()` 恰好重扫 139 文件/164 目录一次；describe 枚举 tool registry 恰好 1 次。 |
| 后端性能（严格门禁） | `DSH_PERF_STRICT=1 node test/backend-perf.mjs`（临时副本） | 全 PASS：139 技能 P95 ≤ 2ms、50 MCP P95 **1.21ms**（≤8ms）、describe P95 **0.32ms**（≤5ms）。 |
| 浏览器 E2E（只读沙箱） | `node test/e2e/run.mjs --mode sandbox --out /tmp/review-e2e` | **4 cases / 135 checks 全 PASS**（entries 13、errors 11、smoke 71、subnav 40），37.3s，cookie 鉴权、无写请求；报告在 `/tmp/review-e2e/summary.json`（未污染仓库）。 |
| 沙箱可用性 | `curl http://100.64.0.9:3090/`、`.sandbox/run/state-final.json` | 401（鉴权门正常），state revision=1、3 个 roots（主 skills + fixtures）、4 个 MCP；只读运行未改变 state。 |
| 主实例/主 profile | `curl http://127.0.0.1:3080/`、检查 `~/.dsh/profiles/web/cordis.patch.yml` | 3080 返回 401（健康）；主 patch 内容完好（用户真实 roots `/home/bcat/.agents/skills`、bing-search/playwright、无任何 sandbox 路径/引用）；主 profile 使用的是已发布 `@lstions/dsh-skill-mcp-panel@1.14.0`，未 link 到 live 仓库。**注**：该文件 mtime 为 12:37:54（可能为主实例自身 patchReload/设置写入），内容未见损坏，列为观察项。 |
| git 状态 | `git log --oneline -1` / `git status --porcelain` | HEAD 仍为 `2c90f50`（无新 commit）。改动/新增均为预期源码、测试、文档与 sandbox 报告；**仓库内 `.sandbox/reports/e2e/lead-smoke4/*`（7 个文件，含截图）未被 `.gitignore` 忽略**，属需清理的脏产物（见 P2-4）。 |
| 依赖一致性 | 对照 `package.json` / `pnpm-lock.yaml` / `node_modules` | 仅新增 devDependency `esbuild@0.28.2`；lockfile importer 同步（`devDependencies.esbuild.specifier=0.28.2`、`version=0.28.2`，含各平台 `@esbuild/*` 包）；`node_modules/esbuild` 实装 0.28.2；**无新增运行时依赖**（`dependencies` 未变）；peer 范围与 engines 未变；lockfile 中 `@deepseek-ai/dsh-settings` specifier 从旧 `<0.3.0` 刷新为 package.json 已有的 `<0.5.0-0`（修复 lock 陈旧，非契约变更）。 |
| 客户端契约 | `test/client.mjs`（未改动）+ 静态核对 | `inject=['slots','locale']`；5 个槽位（`plugins.detail.section`、`settings.plugins.tab`、`plugins.tab`、keyed `main`、`sidebar.panellist`）；单一 `<style>`（带 `data-plugin-css`，热更新原地替换）；bundle 无静态 `import`、无相对 `require`、仅 `require('react')`；`id` 等于包名。 |
| 既有测试改动核对 | `git diff test/all.mjs test/ui-page.mjs` | `all.mjs` 仅新增 9 个门禁；`ui-page.mjs` 的改动全部落在 `test-strategy.md §3.1` / `frontend-architecture.md §11.2` 已登记的最小集合内：UI_EN 取键改为 `import src/client/i18n/page.en.js`、假 React 增加 class/ErrorBoundary/`useSyncExternalStore`/cleanup、MCP 行展开文案 `Expand group`→`Show details`、删除改为两步行内确认并**新增**首点不发请求/确认按钮断言；无删除或放宽既有业务断言（多条为加强）。 |
| 安全抽检 | 见 §3.3、§4 | 深掩码（state MCP config 任意深度 env/headers + URL 脱敏）、lastError 脱敏、同源写门禁、loopback、只读、detailCode/detailParams 白名单、publicConfig 白名单均有实现与测试；**发现的 1 条 detail 未脱敏 P1 已修复并复验（§3.4）**。 |
| P1 修复后复验（新临时副本 `/tmp/review2-2nW6P9`） | `node test/all.mjs`、`node test/backend-mcp.mjs`、`node test/backend-perf.mjs`、原 `probe-leak.mjs` | **24 suites / 0 failed / 1 blocked（f44 环境）**；backend-mcp **72 PASS**、backend-perf **42 PASS**；`probe-leak` → `LEAK_IN_DETAIL false` / `LEAK_IN_LASTERROR false`；`build-client --check` 通过（203230B）。 |

## 3. 发现（Findings）

### 3.1 数量

- **P0 阻断：0**
- **P1 应修：1**（P1-1：已由 backend-arch 修复并复验通过，见 §3.4）
- **P2 建议：11**（P2-1…P2-11，见 3.3；不含重复设计文档已记录的 UI 打磨项）；其中 **P2-1（layersForRank 并发）已修复并复验**、**P2-4（.sandbox 脏产物）已清理（.gitignore 仍建议补）**、**P2-11 为修复引入的 detail 括号裁剪（纯文案）**，其余维持建议。

### 3.2 P1

#### P1-1 挂载失败时 `ApplyResult.detail` 未脱敏，可能把 MCP 秘密/URL 凭据回传浏览器

- **位置**：`lib/mcp-manager.js:912`（toggle 启用失败）、`:1023`（reregister）、`:1190`（add）、`:1500`（import）、`:1584`（configure）；根因是 `mount()` 的 `fail()` 直接返回未脱敏的 `describeFailure(error)`/`resolveExecutable`/`normalizeConfig` 文本（`:671-734`，`describeFailure` 见 `lib/mcp-format.js:154-172`），而只有 `sanitizeError`（`:100-123`）+ `recordLastError`（`:125-128`）对 `lastError` 做了脱敏；`detail` 直接把 `mounted.error` 拼进字符串。同类的 `applyInner` 兜底 `:1686` 与 `http.js:200` 的 500 文案同样未经脱敏。
- **原因**：`detail` 路径与 `lastError` 路径共用错误文本，但脱敏只挂在后者；设计 `docs/design/backend-redesign.md:1534` 明确要求“describeFailure 字符串进入日志/detail 前做 URL/userinfo 与模板值脱敏检查”，`:1223` 也要求 mount 失败错误“必须经过掩码/URL 脱敏”。
- **影响**：`POST /skill-mcp-panel/apply` 的 `results[].detail` 会原样返回给浏览器并在 UI notice / 表单错误区原样显示（`PanelPage.js:356`、`McpServerForm.js:74`、`McpImportForm.js:21`），与 README/`lib/http.js:15-22` 声明的“a token never reaches the browser”冲突。触发条件：挂载失败的错误文本中包含配置秘密或带凭据 URL（例如 stdio 命令/args 回显、HTTP 连接错误回显 URL、env 被下游错误带出或被本插件 `normalizeConfig` 回显非法 URL）；`lastError` 此时已脱敏，`detail` 未脱敏，形成不一致。
- **证据/复现**（临时副本 `/tmp/review-KgdbQG/probe-leak.mjs`，与 `test/backend-mcp.mjs:221-235` 同构：插件挂载抛错 `connect failed ghp_SECRET123 https://user:pw-EXAMPLE@host.example/mcp?token=ghp_SECRET123`，config env 含 `API_TOKEN=ghp_SECRET123`）：

```
res = { kind: 'mcp.add', ok: false, status: 'restart-required',
  detail: '"leaky2" was declared but cannot be mounted live (connect failed ghp_SECRET123 https://user:pw-EXAMPLE@host.example/mcp?token=ghp_SECRET123); it takes effect after a restart.',
  detailCode: 'generic', detailParams: { serverName: 'leaky2', name: 'leaky2' } }
LEAK_IN_DETAIL true
res.lastError => 'connect failed •••••• https://host.example/mcp?token=••••••'   // 已脱敏
```

- **既有测试缺口**：`test/backend-mcp.mjs:221-235` 只断言 `describe()`（lastError）不含秘密，未断言 `apply()` 返回的 `detail`；因此该缺陷能通过全部现有门禁。
- **修复建议**（很小）：在 `mount()` 返回前（或各 `detail` 拼接点）用 `sanitizeError(error, config)` 处理 `mounted.error`（保留原始 error 给日志）；`describeFailure` 结果、`normalizeConfig` 的非法 URL 文案（`lib/mcp-format.js:218` 的 `url is not a valid absolute URL: ${url}`）、`resolveExecutable` 的错误同样经过 URL/userinfo/Bearer/秘密键值脱敏；`applyInner`/http 500 错误文本也套同一函数。补 `test/backend-mcp.mjs` 用例：`added.detail`、`toggle.detail` 不含 secret 与 `pw-…`，且 `detailParams` 仍只含白名单（serverName/command/credential/field）。
- **状态**：**已修复并复验通过**（backend-arch 于 12:55 修复 `lib/mcp-manager.js`，12:56 补 `test/backend-mcp.mjs`；详见 §3.4）。

### 3.3 P2（建议，不阻断）

| ID | 位置 | 问题/原因 | 影响 | 建议 |
|---|---|---|---|---|
| P2-1 ✅已修复 | `lib/state.js`（已删 `layersForRank` 共享变量；`:295` 传 `ranks: layers.globalByName`，`:356` `winnerRank({name,path,summary,ranks})`）；`test/backend-perf.mjs:348-402` | `layersForRank` 原为闭包可变量，并发 `build()` 交错时会用另一快照的 layer 表算 rank。backend-arch 已改为按次传参，并新增确定性交错测试（结果 `[11,22]`）。 | 已消除；复验通过（`backend-perf` “overlapping state builds keep per-build winner ranks” PASS）。 | — |
| P2-2 | `src/client/store/actions.js:202-220`、`:230`、`:251-252` | `refresh()`/`load()` 用 `readSeq` 丢弃旧响应，但 `applyOps` 的 `publishState()` 不推进 `readSeq`，也不标记正在进行的读取过期。若 GET 与写并发（刷新按钮/初始 load 与用户点击开关），较旧的 GET 响应会覆盖刚写入的新 state，`api.revision` 也被回退。 | UI 短暂回退到旧状态（开关可能跳回），下一次写会 409→重试一次自愈；无数据丢失。 | `publishState` 时递增 `readSeq`（或让 apply 成功也 bump 一个 `mutationSeq`，读取响应仅在两者都未变化时生效）；`load`/`refresh` 与写队列共享版本水位。 |
| P2-3 | `lib/http.js:118`、`:133-172` | `SerialQueue()` 未设 `maxPending`（设计 `backend-redesign.md` §7.1 建议 64 并 503）；`handleApply` 未校验 `req.method === 'POST'`（设计列为可选加固）。 | 慢挂载（最长 30s/op）可被同源页面并发灌队列，无上限；GET 命中 apply 路由不会立即 405（但仍要求 JSON+ops 才可能写）。 | 给 `writeQueue` 传 `maxPending` 并映射为 503 + refusal；在 `handleApply` 开头拒绝非 POST（合法客户端只发 POST）。 |
| P2-4 ◐部分处理 | 仓库内 `.sandbox/` **已清理**（复验时 `ls .sandbox` 不存在、`git status` 不再出现 `?? .sandbox/`）；`.gitignore` 仍无 `.sandbox/` | E2E `--out .sandbox/...` 相对 cwd 会把报告写进仓库；本次产物已删但无忽略规则，下次还可能复发。 | 已无脏文件；复发风险低。 | 在 `.gitignore` 补 `.sandbox/`（或 README 示例改用工作区根路径/`/tmp`）。 |
| P2-5 | `README.md:645-647`；`scripts/build-client.mjs:15-40` | README 称脚本可从 `PATH` 解析 esbuild，实际只查 `DSH_ESBUILD`、`node_modules`、`DSH_CHECKOUT` 的 pnpm 目录与 `require('esbuild')`（Node 模块解析，非 PATH）。此外 DSH checkout 回退按 `/^esbuild@\d/` 取**最新**版本，若与 pin 的 0.28.2 不同，`--check` 会因生成文本差异误报或改写产物。 | 文档不准确；跨版本回退时 `check:client` 可能抖动。 | README 去掉“or PATH”（或实现 PATH 查找）；回退路径优先匹配 `esbuild@0.28.2` 并加版本断言/提示。 |
| P2-6 | `package.json:51-56` vs `docs/design/test-strategy.md:248` | 设计写明“package.json 增加 `test:e2e` 脚本”，实际未加；README 用 `node test/e2e/run.mjs` 也能跑。 | 设计与实现不一致（低）。 | 加 `"test:e2e": "node test/e2e/run.mjs"`，或在 test-strategy 标注改为不加入（避免双写 `test`）。 |
| P2-7 | `test/all.mjs:179-183`（`process.exit(failed === 0 ? 0 : 1)`） | 注释宣称 blocked 也非零，但实际 blocked>0、failed=0 时 exit 0（本次 `verify:f44` 即 blocked=1 仍 EXIT 0）。为基线既有行为，非本轮引入。 | “未验证需求”在 CI 里读作绿；与注释矛盾。 | 若希望 blocked 成为硬门禁，改为 `failed===0 && blocked===0 ? 0 : 1`；否则修正注释/SUMMARY 明示。 |
| P2-8 | `src/client/components/EntryModeSection.js:5`；`ConfigSection.js:180-183`；`PanelPage.js:304`；`actions.js:251,290`；`McpPage.js:136-143`；`lib/mcp-format.js:349-354` | 死代码/重复/魔法值：`skn_card` 类在 CSS 中不存在（旧设计残留）；`ConfigSection.resolve()` 两分支相同；`writable: skillsPresent ? writable : writable`；`error.body.state?.version === 1` 应为 `STATE_VERSION`；`McpPage.statusOfEntry` 与 `selectors.statusOf` 重复；`mcp-format.maskedConfigOf` 未被引用（manager 自带同名实现）。 | 可维护性/轻微冗余，无功能影响。 | 随手清理，避免后续误改两份。 |
| P2-9 | `lib/mcp-manager.js:1557-1573`（configure） | persist 失败时已先 dispose 旧连接，再尝试 `mount(serverName, previous.config)` 恢复；若恢复 mount 也失败，只返回“was not changed”，不提示旧连接已无法恢复（依赖 lastError/后续 reregister 才可见）。 | 极端写失败下服务器短时掉线且错误信息不完整。 | 恢复 mount 失败时把失败原因并入 detail（或 status 说明），并记录 lastError。 |
| P2-10 | `lib/operations.js:235-258`（`applyConfigUnset`） | 未像 `applyConfigSet` 那样校验 key 是否已知字段（`skills`/`mcpServers` 之外任意 key 会传给 settings provider，由其抛 `not volatile` 后被 `applyOps` catch 成 generic refusal）。 | 仅错误分类不够精确（generic 而非 config-invalid），无写入风险。 | 复用 `applyConfigSet` 的字段白名单校验，未知名返回 `config-invalid`。 |
| P2-11（修复引入，纯文案） | `lib/mcp-manager.js:119-150`（`sanitizeError` 的 URL 正则 `/https?:\/\/[^\s"'<>]+/g`） | URL 匹配会吞掉紧跟其后的 `)`，`redactUrl()` 返回的 URL 不再补回；带括号的 detail 会变成 `...(connect failed •••••• https://host/mcp?token=•••••• it takes effect after a restart.`（缺右括号）。 | 仅影响含 URL 的错误文案排版，不影响安全/逻辑。 | 在替换回调里保留 URL 尾部的 `)`/`]`/`.` 等标点，或改用更窄的 URL 字符集后再脱敏。 |

### 3.4 P1-1 / P2-1 修复复验

**复验时间**：2026-12-26 12:57–12:59；对象为 backend-arch 修复后的工作树；在**全新临时副本** `/tmp/review2-2nW6P9`（排除 node_modules，symlink 复用；不触碰 live 仓库与沙箱）执行。

**实现核对**（`lib/mcp-manager.js`）：
- `mount()` 的 `fail()` 先 `recordLastError(serverName, error, config)` 再返回 `{ ok:false, error: sanitizeError(error, config), code }`（`:687-691`）；`describeFailure(error)`、`resolveExecutable`、`credentialProblem`、超时/abort 文案统一经此路径；
- `sanitizeError`（`:119-150`）现在递归收集配置里所有匹配 `SECRET_KEY_PATTERN` 的字符串值（任意深度，最长优先替换），对 URL 仅在含 userinfo 或秘密 query 参数时 `redactUrl`，并处理 `Bearer`；普通文本原样返回（既有 detail 文案不回归）；
- 新增 `sanitizeOutcome(outcome, context)`（`:1680-1701`）在 `applyInner()`（`:1735-1738`，context = `[op, readDeclaredSafe()]`）对每条 `detail` / `preview.configError` / `detailParams` 字符串做同一脱敏；`apply` 与 `applyBatch` 都经 `applyInner`，`failureParams.command` 也单独脱敏（`:173`）；
- `detailParams` 仍只包含白名单字段（serverName/name/command/credential/field/count），未引入 config/env/URL 原文；
- 新增测试：`test/backend-mcp.mjs` §5 增加 `ApplyResult.detail` 不含 secret / `pw-…` / `token=…` 并保留 `connect failed` 的断言；§5b 覆盖 toggle/configure/import 挂载失败与 template 语法错误（`backend-mcp` 共 **72 PASS / 0 FAIL**）。

**复验命令与结果**：
| 项 | 结果 |
|---|---|
| `cd /tmp/review2-2nW6P9 && node test/all.mjs` | **SUMMARY suites=24 failed=0 blocked=1 skipped=0**（仅 `verify:f44` 环境性 blocked）；verify 13 passed / 0 failed / 1 blocked，134/134 断言；`test/backend-mcp.mjs` 72 PASS、`test/backend-perf.mjs` 42 PASS（含新增交错测试）。 |
| 原 P1 复现脚本 `probe-leak.mjs`（同一 canary：env `API_TOKEN` + 带 userinfo/query 秘密的挂载错误） | `LEAK_IN_DETAIL false`、`LEAK_IN_LASTERROR false`；detail 变为 `connect failed •••••• https://host.example/mcp?token=%E2%80%A2… it takes effect after a restart.`；`detailParams` 仍为 `{serverName, name}`。 |
| `node scripts/build-client.mjs --check`（live 仓库） | `lib/client.js is up to date (203230 bytes)`，exit 0（后端修复未影响前端产物）。 |
| 既有普通 detail 文案 | `backend-mcp` 原断言全部保留并通过（如 `was not added`、`command is not executable`、`timed out after 40ms`、`mount command failure carries command-not-found` 等）。 |
| P2-1 `layersForRank` | 已改为按次传参；`backend-perf` 新增 `overlapping state builds keep per-build winner ranks`（`[11,22]`）PASS；代码审查确认无共享可变量残留。 |
| 仓库状态 | 仓库内 `.sandbox/` 已清理，`git status` 仅预期源码/测试/文档 + `docs/design/code-review.md`；HEAD 仍 `2c90f50`，无新 commit。 |

**复验结论**：P1-1 与 P2-1 均**已关闭**；未发现修复引入的功能回归（仅 P2-11 括号文案小瑕疵与 P2-4 `.gitignore` 建议）。

## 4. 安全 / 性能 / 可靠性结论

### 4.1 安全抽检结果

- **深掩码**：`lib/mask.js` 对任意深度 env/headers 掩码（深度上限 8），`maskedConfigOf` 再叠加 `redactUrl`（userinfo + secret query），`state.sanitiseMcp` 二次 `maskDeep` 纵深防御；mutation 用例证明浅掩码会被 n4nested 抓住。模板引用 `${credential:NAME}` 原样可见；`normalizeConfig` 用 `unmaskDict` 回填掩码值（env/headers），URL 未改时恢复存储值；均已由 `mcp-inventory`/`host-state`/`tests/verify` 覆盖。
- **写门禁**：`isSameOriginWrite`（contract 未改）+ `allowsWrite(loopback)` + `isWritable()` 顺序保持；403/400/409/500 状态码与 refusal 文案与基线一致；`host-http`、`backend-http`、`tests/verify` 通过。
- **detailCode/detailParams**：新增字段为可选增量，参数仅 serverName/name/command/credential/field/count 等白名单，未发现放 config/headers/env/URL 原文；`backend-mcp` 逐项断言。
- **lastError 脱敏**：`sanitizeError` 对配置秘密、URL、Bearer 脱敏，`backend-mcp §5` 用 canary 证明 `describe()` 不含 secret；**唯一缺口是 `ApplyResult.detail`（P1-1）**。
- **state 出口**：`publicConfig` 只导出白名单字段，不含 `skills`/`mcpServers` 原文；`pages` 来自 registry；`errors` 为发现错误文案（路径级，无秘密）。
- **写回秘密不丢失**：掩码回填 per-key、URL 相等短路、模板引用校验均有测试；`expandTemplates` 自动开启与保存前 credentials 预检齐备。

### 4.2 性能声明核验

- 后端声明成立：139 技能 / 50 MCP 的 warm GET 结构计数（0 扫描、≤8 config 读取、0 全量 stringify）与 P95 预算在严格模式下全部通过（P95 0.51ms / 1.21ms / 0.32ms，远低于 2/8/5ms）；bulk 一次写、toggle/bulk 0 扫描；`state.invalidate()` 恰好一次整树扫描。
- 之前的热点（state 构建中 provider.name / JSON.stringify 全配置、按名重扫 layer）已被 `ConfigStore` 字段级缓存、`indexLayerEntries` 按名索引、`toolCatalog` 单次枚举、`awaitTools` 有界轮询消除；未发现新的每请求 O(n²) 路径。
- 前端：bundle 203,230B（未 minify，符合设计 `minify:false`）；无新增运行时依赖；无轮询，focus/visibility 仅在 >10s 且无写/无打开表单时 quiet refresh；工具列表 20+40 渐进、搜索即时。

### 4.3 可靠性与架构简洁性

- 模块拆分方向清晰（config/provider/watcher/state/http/operations/mcp-* 单向依赖，`mcp.js` 为兼容 facade）；`lib/index.js` 从 1400+ 行降为 wiring 376 行；公开导出（`Config`、`SETTINGS_NAMESPACE`、`name`、`inject`、`apply` 返回的 live handles、`mcp` 旧导出）经 `backend-exports` 验证全部保留。
- 串行化：HTTP 单写队列 → 每次写回读 revision（fence）→ build state；MCP manager 内部 `SerialQueue` 串行声明/挂载；mutation 自证 `host-live` 写后回读。
- 生命周期：watcher 的 start/stop/roots 变更、缺失根重试（指数退避）、error 后 re-watch、debounce 尾沿+maxWait；`disposed` 后不再触发；manager `dispose` 幂等并中止 mount（`abortController`），restore 与操作共享 `opQueue`。测试 `backend-watcher`/`backend-mcp` 覆盖。
- 前端数据流：store + `useSyncExternalStore`、无乐观更新（写成功才 publishState）、409 只重试一次、错误归一（PanelError）、写队列 promise 串行、pending per-target 防重入、`AbortController` 取消初始读取；焦点恢复按 `focusRequest.token` 触发；`sessionStorage` 失效降级。整体与设计一致；仅 P2-2 的读/写交错窗口值得后续收口。
- 代码整洁度：整体良好；少量死代码/重复见 P2-8；`lib/state.js` 的共享 `layersForRank`（P2-1）是唯一影响并发正确性的结构点。

## 5. 是否达到可提交状态

- **最终判断：达到可提交状态（无 P0；唯一 P1-1 已修复并复验通过；P2-1 已修复并复验；仓库脏产物已清理；无新 commit）。**
- 已关闭的提交前置项：
  1. ✅ P1-1 修复并复验（`detail` 与 `lastError` 同一 `sanitizeError` 口径；`test/backend-mcp.mjs` §5/§5b 新增 detail 断言，72 PASS；全量 all.mjs 24 suites / 0 failed / 1 blocked（环境 f44））；
  2. ✅ 仓库内 `.sandbox/` 脏产物已清理，`git status` 仅预期源码/测试/文档；
  3. ✅ HEAD 仍为 `2c90f50`，无新 commit；主 profile（3080）健康且未被改动，沙箱（3090）只读验证未改状态。
- 提交前建议顺手完成（非阻断）：
  - `.gitignore` 增加 `.sandbox/`（P2-4 残留）；
  - 清理死代码/重复（P2-8）、补 `test:e2e` 脚本或改设计说明（P2-6）、修正 README PATH 描述与构建回退版本（P2-5）；
  - P2-2（前端读/写交错窗口）、P2-3（写队列上限/POST 限制）、P2-7（blocked 退出码）、P2-9/P2-10/P2-11 可随迭代处理。

## 6. 未覆盖 / 残留风险

- **P2-11（修复引入）**：`sanitizeError` 的 URL 正则吞掉紧跟的 `)`，含 URL 的 detail 文案会缺右括号（纯排版）。
- **`.gitignore` 未含 `.sandbox/`（P2-4 残留）**：仓库内当前已无脏文件，但后续 `--out .sandbox/...` 仍会写入仓库。
- **未运行 E2E `--mode oneshot` 写路径**（write/mcp-ui/api/perf）：需要起独立临时 DSH_HOME/端口并有真实 `mcp.add`/`mcp.remove` 写，时间原因未执行；读取路径的 4 个 sandbox case（含依赖注入 500/网络失败、a11y/响应式/键盘/主题）已实测通过。写 API 由 `host-live`、`backend-http`、`backend-mcp`、`mcp-live`（真实 Cordis + 真实 stdio server）覆盖。
- **真实 `mcp.reregister` / 导入提交 / 120 工具渐进 / 139 技能浏览器性能**：仅单测/QA 既有证据（`ui-review-recheck.md` 已注明限制），本轮未在浏览器手工重放。
- **宿主版本矩阵**：只在当前 DSH 0.4.0-alpha.1（沙箱）与宿主测试桩上验证；更老的 0.1.7/0.3.0 兼容仅由 `compat-check`/`mcp-inventory`/`host-*` 桩覆盖，未起真实旧宿主。
- **主 profile mtime 观察项**：`~/.dsh/profiles/web/cordis.patch.yml` 在 12:37:54 被重写（内容完好、无 sandbox 引用、3080 健康）；未确认写入者是否主实例自身 live patchReload，建议 lead 知悉并在交付前再核对一次主 profile 备份/内容。
- 沙箱 `.sandbox/run` 清理重启期间 E2E 使用新 cookie 成功；未对沙箱做任何写操作。
