# 1.15.0 收尾 · 独立评审（P2 收敛、自定义复选框、发布就绪）

> 评审人：skills-reviewer（未参与实现，task-29）· 2026-12-27 11:00–11:30（Asia/Shanghai）
> 对象：`/home/bcat/workspace/dsh-plugins/dsh-skill-mcp-panel`，工作树基线 HEAD `2c90f50`（未 commit）；**最终冻结构建 `lib/client.js` 337,762 B @ 2026-12-27 10:41:46（md5 `6b1ba428…`、sha256 `a31c8d07…b36068`）**；`package.json`/README/CHANGELOG = 1.15.0。
> 方法：增量对比上一评审快照（335,844 B @10:01:29）审查所有源码/测试/发布元数据差异；临时副本跑 `all.mjs`、`build --check`、`version-check`；阅读 QA 既有证据（未并行跑 sandbox/oneshot E2E，遵守 lead 要求）；静态/仓库卫生检查。

## 1. 结论

- **P0：无。** 未发现数据/写入错误、安全漏洞、主流程阻断、旧功能/测试退化。
- **P1：无。** 本轮 P2 修复与自定义复选框实现正确，未发现需阻断交付的缺陷。
- **P2：6 项**（rebase 保留 MIT+NO CLAUDE、1.14.0 既有占位文本确认、QA 最终 337,762 数字回填、390×844 coarse 5 行口径、`:has()`/token 值断言依赖、提交粒度注意）。
- **可交付用户体验：是**（最终构建门禁全绿、复选框与 P2 修复经单测 + QA/PM 证据确认）。
- **可提交：基本具备**——代码/构建/元数据就绪；提交前完成 P2-1（rebase 保留 174043c 并复验）、P2-3（QA 回填最终数字）、P2-2（确认旧占位文本）即可按 5 提交推送。

## 2. 独立验证证据（临时副本，live 未写）

| 验证 | 命令/位置 | 结果 |
|---|---|---|
| 构建一致性 | 临时副本 `/tmp/release-review/panel`：`node scripts/build-client.mjs --check` | **通过，337,762 bytes**；live 与该快照 `lib/client.js` 一致 |
| 版本门禁 | `node test/version-check.mjs` | **21/21 checks passed，exit 0** |
| 全量单测 | `node test/all.mjs`（临时副本，避免 live HMR） | **24 suites，failed=0，blocked=1（f44 环境），skipped=0，exit 0**；`ui-page` **787/787**；`client` 36/36；`selectors` 224/224；`i18n-keys` 18/18；`panel-api` 16/16；`verify` 134/134 |
| 增量范围核对 | `diff -rq` 对比 10:01 快照 | 仅预期文件：chrome 3 组件、ConflictsView、PanelPage、SkillsListView/View、actions、i18n zh/en、client.css、ui-page、client.mjs、e2e chrome/skills-manage/skills-write/subnav、copy-zh-en、docs/design、README、CHANGELOG、package.json；未改后端 `lib/*.js`（快照后除 client.js 外无 lib 变化） |
| QA 证据（只读引用，未重跑 E2E） | `.sandbox/reports/e2e/task28-sandbox-draft-1/summary.json`、`task28-chrome-draft-2`、`task28-final-oneshot` | sandbox draft **6 cases / 650 checks 全 PASS**（chrome 228 pass + 3 note、entries 48、errors 13、skills-manage 156、smoke 74、subnav 133）；chrome 单跑 228 pass；oneshot **7 cases / 331 pass + 1 skip**（既有 skip）；QA 最终 337,762 全量归档待完成（task-28） |
| 仓库/元数据 | git/fs | HEAD `2c90f50` 无新 commit、**staged 0**；未跟踪 116 文件均为预期源码/测试/文档（docs/design 仅 20 md + 9 svg，无 png/log/json/env/key）；仓库内无 `.sandbox`（工作区 `.sandbox` 在仓库外，`.gitignore` 已列 `.sandbox/`）；`origin/master = 174043c`；无凭据模式命中新增文件 |
| 静态 | grep | `client.css` 0 处颜色字面量（复选框用 `color-mix` + `--dsw-alias-*`）；无 `dangerouslySetInnerHTML/innerHTML/eval`；无新依赖（`dependencies` 仍仅 schemastery，esbuild 为 devDependency）；package scripts 增 `build:client`/`check:client`、files 未变 |

## 3. 增量正确性核对（均已读代码/测试并交叉验证）

### 3.1 自定义复选框（核心增量）
- **DOM 与语义**：`SkillsListView.js` 行复选/表头全选与 `SkillsToolBand.js` 390 紧凑全选均在原生 `input[type=checkbox]` 后加 `span.skn_checkBox[aria-hidden]`（`SkillsListView.js:39-40,205-206`、`SkillsToolBand.js:84-85`）；input 仍保留 `type=checkbox`、`data-skn-row-select`/`data-skn-select-all`/`data-skn-select-all-compact-input`、`aria-label`、`aria-checked`（mixed/true/false）、`checked`（受控）、`onChange`、`ref`（selectAll/compact `indeterminate` 设置逻辑不变）；label 包裹保证原生键盘 Space/点击命中。
- **CSS（`client.css:596-643` 附近）**：input 透明覆盖 label（`position:absolute;inset:0;width/height:100%;opacity:0;z-index:1`），`.skn_checkBox` 18×18、圆角 5px、1.5px 边框、`pointer-events:none`；`:checked + .skn_checkBox` / `:indeterminate + .skn_checkBox` 用 `--dsw-alias-brand-primary` 填充、`::after` 勾 / `::before` 横线（`currentColor = --dsw-alias-label-primary-foreground`）；`hover`（`@media (hover:hover)`、排除 disabled/aria-disabled）与 `:focus-visible + .skn_checkBox` 焦点环、`:disabled`/`[aria-disabled=true]` 0.5 透明度；`prefers-reduced-motion` 去过渡；全部颜色为 Host tokens/`color-mix`，0 硬编码。
- **命中/布局**：`.skn_checkHit` 28×28（fine）/44×44（coarse），input 同尺寸透明覆盖；紧凑全选 <640 为 44×44，且 `.skn_compactSelectAll > span:not(.skn_checkBox)` 仅隐藏文字、保留复选框（修正上轮 `> span` 误隐藏风险）。旧 `.skn_rowCheck` 24/26px 等规则已移除，无重复冲突。E2E 实测（QA chrome 228 checks）断言：三处原生 input + 18×18 box、28×28/44×44 命中、焦点环、hover/checked/mixed/clear、Space 切换、亮/暗 token 翻转、1440 行高 `[83,63,63,83,63,83,63,63]` 与表顶 128 未变、390 紧凑 44×44 无文字。
- **只读/锁定**：`disabled` 由 writable/filteredNames 控制；`aria-disabled` 用于 pending 锁，样式降透明、`cursor:not-allowed`，onChange 守卫不变。
- **备注**：`.skn_checkHit:has(input:disabled)` 仅用于 cursor，不影响旧浏览器功能（P2-5）；E2E 对亮/暗品牌色断言硬编码 `rgb(15, 17, 21)` 等（验证 Host token 解析结果，token 升级需同步，见 P2-5）。

### 3.2 P2 修复逐项核对
- **告警 N→0 清理 / 静默刷新**：`actions.js:138-141` `publishState` 计算 `skillAlertItems` 总数，`alertsOpen && alertTotal===0 → alertsOpen=false`；`:85` `recomputeOpenForms` 与 `:995` `shouldQuietRefresh` 的 openForms 都计入 `alertsOpen/filtersOpen`（打开期间不静默刷新）。单测 `ui-page.mjs:2358-2373`（N→0 清状态、恢复 N>0 不自动弹）+ E2E `chrome.mjs:421,472-490`（弹层打开时 `/` 不抢焦点、N→0→N>0 不自动开）。逻辑完整。
- **`/` overlay 避让**：`PanelPage.js:31` `hasOverlay` 增加 `alertsOpen || filtersOpen`，document 快捷处理依赖数组 `:142` 同步加入两状态。单测/E2E 覆盖（见上）。
- **设置初始焦点**：`actions.js:742-751` 无显式 focus 时加 `focusRequest: nextFocus("skn-settings-back")`；显式 `openSettings("health"/"roots"/"duplicatePolicy")` 保持 `settingsFocus`、不加 focusRequest（SettingsView effect 仍聚焦目标）；`closeSettings` 仍回焦 `skn-settings-trigger`。单测 `ui-page.mjs:1239-1242`；E2E 断言 1440/768/390 进入设置首焦 `#skn-settings-back`、返回回 trigger、MCP 进返回 MCP（chrome.mjs）。
- **FilterButton/清除筛选 aria-label**：`SkillsToolBand.js:34`、`FiltersPanel.js:48`、`SkillsListView.js:277` 三处清除筛选按钮加显式 `aria-label`（与可见文字同）；`FilterButton.js` 已有 `aria-label = filters.button / buttonActive(count)`，390 E2E 断言 `筛选，1 项生效` 与清空后 `筛选`。
- **部分失败通知不拼 generic**：`actions.js:445-451` `buildBulkNotice` 当 `firstFailed.detailCode === "generic"` 时省略 `detailCode/detailParams`（保留原始 `detail` 供技术详情）；单测 `ui-page.mjs:948,958-967` 覆盖无 code 与 generic code 两态（不出现 Not saved、保留失败计数与原始详情）。
- **冲突徽章三态**：`ConflictsView.js:58-62` 按 `fix.eligible` / `fix.reasonKey === conflicts.errorPolicyHint` / 其余 映射 可解决(ok) / 需调整策略(muted) / 本插件无法改变(muted)；`conflicts.needsPolicy` zh/en 成对（`page.zh.js:72`、`page.en.js:72`）+ copy-zh-en；单测 `ui-page.mjs:1159-1186`（policy=error 需调整策略、跨 provider/不可解 muted 且不再称可解决）；E2E subnav 断言 policy=error `skn_badge-muted`「需调整策略」、eligible `ok`「可解决」。逻辑与 `conflictQuickFix` 一致。
- **详情「查看冲突」对齐**：`client.css` `.skn_detailConflict{align-items:flex-start}` + `.skn_linkButton{padding-left:0}`；E2E `skills-manage.mjs:284-286` 实测按钮左缘与说明左缘差 ≤1px。
- **代码卫生**：`PanelPage.js:242` 未用 `selecting` 已删除，替换为 `skillsView` 派生；chrome 段重复 `@container`/coarse 规则合并（`client.css` 512-595 现为单组，旧 540-658 重复块删除）；`deriveSkillsView` 由 WorkbenchChrome/ToolBand/FiltersPanel/SkillsListView 各自派生改为 `PanelPage.js:243` 派生一次经 `WorkbenchChrome→ToolBand/SkillsToolBand/FiltersPanel` 与 `SkillsView→SkillsListView` props 复用，子组件保留 `?? deriveSkillsView` 兜底（单测直接渲染子组件不破）；仅在 `currentPage=skills && subnav=skills && !settingsOpen` 派生，context 判定与传递一致，无跨态陈旧（同一次 render 由当前 doc/ui 派生）。冲突/MCP 工具带仍各自选择器（不在 deriveSkillsView 声明范围）。
- **390 coarse 行 padding 10→8**：`client.css` 末尾 `@container skn-page (max-width:520px){@media (pointer:coarse){.skn_skillTable tbody tr.skn_skillRow{padding:8px 4px}}}` 仅 coarse 窄屏生效；E2E 断言 390×900 coarse 6 整行、390×844 coarse 5 行且高度/无溢出不变；fine/桌面规则未动。QA/PM 冻结实测与 CHANGELOG 一致。

## 4. 发布元数据与仓库
- **版本唯一性**：`package.json` version `1.15.0`（1.14.0→1.15.0，另加 build:client/check:client scripts 与 esbuild devDependency）；`version-check.mjs` 21/21 通过（含表/段唯一、首个可引用版本 1.4.0、历史重复行保留说明）。
- **CHANGELOG 1.15.0**：`## [1.15.0] - 2026-12-27` 唯一、位于顶部，历史表新增 1.15.0 行；正文覆盖后端重构（模块拆分/缓存/写队列/revision fence/错误模型/掩码/watcher/perf 数字）、技能管理台（清单/搜索高亮/批量撤销/冲突/来源设置/MCP/只读）、双行顶栏、自定义复选框、P2 收敛（含 N→0、/ 避让、设置初始焦点、aria-label、generic 通知、徽章、详情对齐、代码卫生、coarse 6 行）、已知取舍、兼容性与升级；与代码/测试证据一致，未见夸大；明确旧 `data-skn-health/alert` 锚点移除与语义化 minor 理由。
- **README**：安装示例、注册表行、Versioning 段共 3 处 1.15.0，另含顶栏/复选框/可访问性说明；`docs/copy-zh-en.md` 新键（conflicts.needsPolicy 等）已同步且 i18n 18/18。
- **仓库范围**：修改文件 `.gitignore`/`CHANGELOG.md`/`README.md`/`docs/copy-zh-en.md`/`lib/client.js`/`lib/http.js`/`lib/index.js`/`lib/mcp.js`/`lib/state.js`/`package.json`/`pnpm-lock.yaml`/`test/all.mjs`/`test/client.mjs`/`test/ui-page.mjs`；未跟踪 116 文件为 `lib/` 新模块、`src/`、`scripts/`、`tests`、`test/e2e`、`docs/design`（仅 md/svg）。无 `.sandbox`、凭据、日志、截图入库；staged 为空。
- **5 提交粒度可行**：backend（lib 后端模块+http/index/mcp/state+tests backend-*+all.mjs+package/pnpm-lock 后端无关项）→ client（src/client/**、lib/client.js、scripts/build-client.mjs、package scripts/devDeps、client/ui-page/selectors/i18n/panel-api/build-check 单测）→ e2e（test/e2e/**）→ docs（README、docs/design/**、copy-zh-en、CHANGELOG 若与 release 合并）→ release（package version、CHANGELOG、README 版本行）。注意 `lib/index.js/lib/mcp.js` 同时被 backend 重构与前端无直接改动；`package.json` 版本行应放 release、devDeps/scripts 放 client/backend 首个使用提交（或合并到 release 前一次提交），确保每提交可独立构建。`lib/index.js` 无字面版本号（ng 文档已述）。

## 5. P2（建议/发布前清单，不阻塞代码交付）

### P2-1 rebase 时保留 origin/master 174043c（MIT + NO CLAUDE）——当前工作树仍是旧 MIT
- 现状：HEAD `2c90f50`；`origin/master = 174043c` 领先 1 提交（`LICENSE` 21→40 行 MIT+NO CLAUDE、`package.json` `"license": "SEE LICENSE IN LICENSE"`、README License 段改为 MIT+NO CLAUDE 链接）。当前工作树 `LICENSE` 仍 21 行、`package.json:76` 仍 `"license": "MIT"`、`README.md:967` 仍 `MIT`（均与 HEAD 相同，未被本轮修改，git 3-way 合并应取其上游版本）。
- 风险：我们的工作树大量修改 README/package.json；若用整文件覆盖或手工解决冲突时保留旧值，会丢掉 174043c 许可变更。
- 必做复验（rebase 后、push 前）：`LICENSE` 40 行且首行 MIT+NO CLAUDE；`package.json.license === "SEE LICENSE IN LICENSE"`；README License 段含 MIT + NO CLAUDE 链接；`git log origin/master..master` 包含 5 个逻辑提交且 base 为 174043c；`git diff origin/master -- LICENSE` 为空。

### P2-2 CHANGELOG 1.14.0 既有行含运行环境脱敏占位文本（未改动）
- 第 118 行起的 `## [1.14.0]` 段有一处 token 文案在工具输出中被显示为 `{{SECRET_…}}` 占位；`git diff HEAD -- CHANGELOG.md` 该处无改动（与已发布 HEAD 一致，非同轮引入）；本次扫描新增源码/测试/文档/元数据未发现高熵凭据。
- 建议发布前人工确认原文本只是 CSS/尺寸 token（非真实凭据）；若确为凭据则需单独处理（非本轮回归）。

### P2-3 QA 最终 337,762 数字待回填 test-strategy/release 文档
- `docs/design/release-1.15.0.md` 已记录 337,762/787/224/18/16/36/version-check 21/21 与 PM 复核，并注明 QA task-28 最终门禁进行中；`docs/design/test-strategy.md` 目前尚无 337,762 字样与 chrome 228/650 最终数字（仍待 QA 回填）。发布前将 QA 最终 sandbox（6 cases/650）与 oneshot（7 cases/331+1skip）在最终 337,762 上的 summary 路径/数字补入 `test-strategy.md`/`acceptance-report.md`；并确认 QA draft 的 650 checks 是在 337,762 上跑出。

### P2-4 390×844 coarse 首屏 5 行（口径已披露）
- CHANGELOG 与 release 文档明确 coarse 390×900 6 整行、390×844 5 行；AC-C2 以 fine ≥6 为准。保留跟踪，E2E 已同时断言 900=6/844=5，防退化。

### P2-5 测试/样式实现细节
- `.skn_checkHit:has(input:disabled)` 依赖 `:has()`（现代 Chromium/Safari/Firefox 均支持）；只影响 cursor，无功能风险。
- E2E 对品牌色断言固定 `rgb(15,17,21)`/暗色翻转值，属于 Host token 当前解析值验证；Host token 升级时需同步（合理但需知晓）。
- E2E 移除行核对：chrome.mjs 移除 3 条旧断言，均由更强断言替代（筛选活动计数→aria-label 精确断言；coarse 高度/溢出→900=6 行、844=5 行、44px 7/7、无溢出）；`ui-page.mjs` 0 条删除（仅新增 33 条）；subnav/skills-manage/skills-write 0 条删除；无新增 only/skip（chrome 条件 skip 未触发）；新增断言含真实几何、焦点、Space/方向键、亮暗 token、粗指针 CDP 与 mock，未见假绿或硬编码等待新问题。

## 6. 未覆盖 / 残余风险
- **未重跑 sandbox/oneshot E2E**（按 lead 要求避开 QA 并行占用 3090），引用 QA draft/oneshot 现有证据；最终 337,762 的 QA 全量由 task-28 完成，本评审未独立复跑浏览器复选框/coarse 几何（已用 CSS/DOM 代码 + QA chrome 228 断言 + PM 实测交叉核对）。
- 真屏幕阅读器/axe、Firefox/Safari、多入口同时挂载、>206 技能规模未测（与上一轮一致）。
- rebase/commit/tag/push/npm 发布（task-30/31）不在本评审执行范围；提交前清单见 P2-1/P2-3。

## 7. 交付/提交建议
1. 代码与构建：**可交付**；P0/P1 无，P2 均为发布流程/文档/轻微依赖项。
2. 提交前：完成 P2-1（rebase 保留 174043c 并逐项复验）、P2-3（QA 最终 337,762 证据回填 test-strategy/acceptance-report）、P2-2（人工确认旧占位文本）；其余 P2 可随发布说明记录。
3. 提交粒度按 §4 五段执行（每段可独立跑 `node test/all.mjs` 或在最后联合验证）；**可提交**。
