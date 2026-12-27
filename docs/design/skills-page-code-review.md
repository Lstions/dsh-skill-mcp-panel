# 技能管理台重构 · 独立代码/测试评审（skills-page-code-review）

> 评审人：skills-reviewer（未参与实现，task-18）· 初评 2026-12-26 18:25–18:50；**修复复验 18:36–18:45**（Asia/Shanghai）
> 对象：`/home/bcat/workspace/dsh-plugins/dsh-skill-mcp-panel`，HEAD `2c90f50`（无 commit）；**最终构建 `lib/client.js` 304,913 B @ 18:36:06（sha256 `a2ef7065…5d9d05`）**。
> 方法：实读 `src/client/**`、`scripts/build-client.mjs`、`lib/state.js`(冲突/健康数据)、`test/ui-page.mjs`、`test/e2e/**`、设计/验收文档；在临时副本跑全量测试；只读沙箱跑 E2E；用真实浏览器（Playwright + 沙箱 cookie）独立复现/复验疑点。不使用实现者/PM 结论作证据。

## 1. 结论（最终）

- **P0：无。** 未发现数据损坏、错误写入、安全漏洞或主流程阻断。
- **P1：2 项，均已修复并由本评审独立复验通过（关闭）。**
  - P1-1 MCP 页 → 设置 → 健康检查「查看冲突 / 查看未生效」导航死按钮：已修（切回 `activePage:'skills'`、未生效同时 `subnav:'skills'` 并聚焦状态 radio、保留 dirty draft 的 kept 提示），真实浏览器 3090 复验通过。
  - P1-2 搜索 `<mark>` 只覆盖描述不覆盖技能名：已修（名称走 `HighlightText`），真实浏览器复验 `xag tita` 名称/描述均有 `<mark>`，E2E 假绿断言已改为只查 `.skn_skillName/.skn_rowDesc`。
- **P2：保留 7 组建议/边界（其中 P2-3 恢复默认清草稿已顺带修复；P2-2、P2-5 部分改善；其余仍为 backlog）。** 见 §4。
- **可交付用户体验：是**——P0 无，P1 关闭；最终构建 304,913 B @18:36:06 通过全量门禁与只读 E2E；剩余 P2 不阻塞交付。
- **可提交：是**——构建/测试门禁全绿、产物与源码一致、无 commit、无新增运行时依赖、无硬编码颜色/无 XSS 原语；提交前建议顺手更新两份过期文档（P2-7，非代码阻断）。

## 2. 最终验证（修复后，证据）

| 验证 | 命令/位置 | 结果 |
|---|---|---|
| 构建一致性 | 临时副本 `/tmp/skills-review3/panel`：`node scripts/build-client.mjs --check` | **通过，304,913 bytes**；临时副本与 live 的 `lib/client.js` sha256 均为 `a2ef7065…5d9d05` |
| 全量单测 | 临时副本：`node test/all.mjs`（避免 live mutation 触发 HMR） | **24 suites，failed=0，blocked=1（f44 环境：~/.agents/skills 非 symlink），skipped=0**；`verify` 134/134；`ui-page` **681/681**；`selectors` 214/214；`i18n-keys` 18/18；`panel-api` 16/16 |
| ui-page 直跑 | 临时副本：`node test/ui-page.mjs` | **681/681 checks，exit 0**；无 skip/only/FOCUSDEBUG 调试输出 |
| 只读沙箱 E2E | `node test/e2e/run.mjs --mode sandbox --out /tmp/skills-review2/e2e-sandbox`（3090，cookie） | **5 cases / 402 checks 全 PASS**（skills-manage 151、smoke 74、subnav 129、entries 36、errors 12）；AC-30 DOM 1341、搜索 21ms；0 fail 0 gap 0 skip |
| 真实浏览器复验 P1-1 | Playwright + 3090 cookie（只读），MCP Tab → 来源与设置 → 健康检查「查看 1 处同名冲突」 | `AFTER tabs=[技能 true, MCP false]`、`skn-page-panel-skills hidden=false`、`conflictViewVisible=true`、`settings=null`、冲突子导航 `aria-current=true` |
| 真实浏览器复验 P1-2 | Playwright + 3090 cookie（只读），搜索 `xag tita` | `xag-tita`：`nameHTML=<mark…>xag</mark>-<mark…>tita</mark>`，`marksInName=2`、`marksInDesc=2`；`xag-weekly-report`：名称仅 `xag` 高亮、描述含 `tita` |
| 仓库/运行环境 | `git log -1`、`git status`、`systemctl show dsh-web` | HEAD 仍 `2c90f50`，无新 commit；改动仅预期源码/测试/产物/docs/design（含本评审文档）；主服务 `dsh-web` active |
| 静态扫描 | grep | `client.css` **0** 处 `#hex/rgb()/hsl()` 颜色字面量；`src/client` 无 `dangerouslySetInnerHTML/innerHTML/eval/new Function/javascript:`、无 `settingsScope` 读取；无新增运行时依赖（esbuild 仅 devDependency） |

说明：E2E oneshot 写/重启类用例未由我重跑（题目只允许只读沙箱），依赖 QA 证据与本轮代码审计/单测；详见 §6。

## 3. P1（已修复并复验关闭）

### P1-1 【已修复】设置模式 →「查看冲突 / 查看未生效」在 MCP 页不切回技能页
- 初评位置（修复前）：`actions.js:726-738` `openConflicts/viewConflicts`、`SettingsView.js:52-53`、`PanelPage.js:272`。初评实测 `AFTER tabs=[技能 false, MCP true]、skills pane hidden、conflictViewVisible=false`。
- **修复内容（18:36 构建）**：
  - `src/client/store/actions.js:731-743` `openConflicts` 增加 `activePage:'skills'`、`subnav:'conflicts'`，并经 `leavingDirtyDraft`（`:726-730`）在离开设置且草稿 dirty 时补 `sources.draftKept` 提示（无 undo）；`actions.js:760-762` `viewConflicts` 亦设 `activePage:'skills'`。
  - `src/client/store/actions.js:745-758` 新增 `openIneffective()`：`settingsOpen:false, activePage:'skills', subnav:'skills', statusFilter:'ineffective'` + `focusRequest:'skn-status-ineffective'` + 同样的 dirty-draft 提示；`SettingsView.js:53` 改调 `actions.openIneffective()`。
  - 单测新增 9 条（`test/ui-page.mjs:1923-1954`：MCP→设置→冲突/未生效、焦点、dirty draft 提示与保留、回到冲突视图）。
- **复验**：真实浏览器 3090 通过（见 §2）；`test/ui-page.mjs` 相关断言全过。
- **残留（P2，不阻断）**：点击健康检查「查看冲突」后 `document.activeElement` 仍为 `BODY`（`openConflicts` 未带 `focusRequest`）；见 P2-2/P2-5。

### P1-2 【已修复】搜索 `<mark>` 高亮不覆盖技能名 + E2E 断言写错作用域
- 初评位置（修复前）：`SkillsListView.js:55` 名称为纯文本、`:59` 仅描述走 `HighlightText`；违反 `docs/design/skills-page-product-spec.md:187` 与 AC-03（`:732`）。初评实测 `marksInName=0、marksInDesc=2`；E2E `skills-manage.mjs:127-131` 的 `nameMark` 实为整行查询导致假绿。
- **修复内容（18:36 构建）**：
  - `src/client/components/skills/SkillsListView.js:55`：`h('span', { className:'skn_skillName' }, h(HighlightText, { text: name, terms: tokens }))`。
  - `test/e2e/cases/skills-manage.mjs:120-157`：断言改为限定 `.skn_skillName` / `.skn_rowDesc`：`tita` 名称只亮 `tita`、xag-weekly-report 名称不亮而描述亮 `tita`；`xag tita` 时名称须含 `xag`+`tita` 两个 mark、描述含 token；单字符 `a` 行内 0 个 mark；并断言行内所有 mark 都等于查询 token（防整行/整名高亮）。
  - 单测新增 3 条（`test/ui-page.mjs:672-676`：`alp` 名称高亮在名称按钮内、描述仍高亮）。
- **复验**：真实浏览器 `xag tita` 结果见 §2；E2E skills-manage 151/151 通过（+6 checks）；单测通过。

## 4. P2（保留建议/边界；不阻塞交付）

### P2-1 批量结果聚合忽略 `unchanged`/缺失结果；启用分支忽略 `ok:false`（未改）
- `src/client/store/actions.js:385-415` `buildBulkNotice` 只统计 `applied` 与 `refused`；`:440-461` `processed` 含 `unchanged` 但通知不计入；`enabled===true` 分支完全忽略 `ok:false`。
- 结果：全部目标 `unchanged` 时通知 `skills.bulk.resultOk`「已关闭 0 个技能」ok tone；启用后仍被近表层遮蔽（applied+ok:false）仍报「已启用 N 个」ok；服务端漏回 target 时该行既保留选中又无失败文案。
- 建议：`unchanged` 单列计数（或并入「已处理」）；启用分支对 `ok:false` 用 warn 文案（对称关闭分支的 `resultIneffective`）；缺失结果按失败处理并保留选中；补单测。

### P2-2 设置进出焦点与退出路径（部分改善）
- 已改善：health「查看未生效」改走 `openIneffective()`（`SettingsView.js:53`），保留 draftKept 提示、切回技能页并聚焦 `skn-status-ineffective`。
- 仍存在：`PanelPage.js:164` 的「来源与设置」按钮 `openSettings()` 不带 focus，按钮随后被卸载（`PanelPage.js:177` 隐藏），焦点掉到 `body`，进入设置无初始焦点（`SettingsView.js:344-355` 只在 `settingsFocus` 存在时移动焦点）；`SettingsView.js:346` 的 `entry` 目标 `#skill-mcp-panel-entry-mode` 是 `div role=radiogroup`（`SettingsView.js:333`）不可聚焦，若调用 `openSettings('entry')` 为空操作；`openConflicts` 未带 focusRequest（实测焦点 BODY）。
- 建议：进入设置聚焦返回按钮或 `h2(tabIndex=-1)`；`entry` 映射到第一个 radio 或给容器加 `tabIndex=-1`；`openConflicts` 给冲突视图/搜索框焦点；补单测。

### P2-3 【已修复】字段「恢复默认」残留无效草稿/错误
- 修复：`SettingsView.js:305` 的「恢复默认」点击时先 `setDraft(undefined); setLocalError(undefined)` 再 `resetConfig`，避免 `config.unset` 成功后输入框仍显示非法草稿/错误。
- 建议：可选补一条 ui-page 用例覆盖「非法草稿 → 恢复默认后草稿/错误清空」。

### P2-4 读响应与写响应之间没有 revision 栅栏（理论竞态，未改）
- `actions.js:130-155` `publishState` 无修订号比较，直接覆盖 doc；`:272-290` `refresh()` 不入写队列；`api/panel-api.js:38,69` 读/写各自更新 revision。
- 场景：写 queued/在途时用户点「刷新」（`PanelPage.js:149-154` 按钮未禁用），若读响应比写响应更晚到达，会用较旧 revision 的 state 覆盖刚发布的新 state。`quietRefresh`（`actions.js:950-976`）在写开始时被 pending 挡住，但无法阻止已发出的读。
- 未真实复现（时序相关）；建议 `publishState` 忽略 `normalized.revision < current.revision` 的读结果，或写成功后作废在途读/把 refresh 也串入写队列后；补延迟读响应的单测。

### P2-5 焦点/锁定细节（部分改善）
- 已改善：`actions.js:452` 在 `nextSelected.length===0 && appliedEntries.length===0`（如全部 `unchanged`）时回退聚焦 `skn-notice`；全部 refused 时失败行按 AC-14 保留选中，实际聚焦返回的 `skn-bulk-disable`（存在且合理），单测已按此断言（`test/ui-page.mjs:1965`）。
- 仍存在：行复选/全选/批量启用/关闭/清除在 `undoPending` 时只用 `aria-disabled`（非原生 disabled），守卫静默 no-op（`SkillsListView.js:293-298,366-379,260,268,275` + `actions.js:368-371`）；技能行详情「查看冲突」（`SkillsListView.js:345`）与健康链接 `openConflicts` 无 focusRequest，焦点掉 `body`。

### P2-6 测试可信度：修复后显著增强，剩 2 个覆盖缺口
- **等价性**：旧 `test/ui-page.mjs`（HEAD，1308 行 / 638 checks）→ 最终（681 checks，+43）；旧覆盖（槽位、N3、两页 tabs、三态措辞、冲突、MCP 列表/开关/错误/409、i18n、字段、只读、加载失败、未知版本、search/filter/root）均有对应断言；无 skip/only/放水；本轮修复新增 20+ 断言（P1-1 路径 9 条、P1-2 名称高亮 3 条、all-refused 焦点 3 条等）且全部通过。
- **已修假绿**：E2E `nameMark` 作用域改为 `.skn_skillName`/`.skn_rowDesc` 并加防整行高亮断言；单字符 0 mark 亦断言。新测试曾一度把「全 refused 焦点」误写为 `skn-notice`（实现正确聚焦 `skn-bulk-disable`），由本评审判定为实现正确、测试期望已改（实现未动），并已删除调试用 `console.log('FOCUSDEBUG')`。
- **缺口 1（仍在）**：旧 `restart-required` 状态 UI 文案断言（HEAD `test/ui-page.mjs:627-642`）未恢复；现仅 `test/selectors.mjs:62` 测 `statusOf({status:'restart-required'}).key`；`NoticeBar/noticeFromResult` 与 `McpPage.statusOfEntry` 的接线无 UI 级断言。建议 ui-page 补一条 `status:'restart-required'` 通知断言（warn 文案、不含 Applied）并覆盖 MCP import 的 restart-required 行。
- **缺口 2（仍在）**：N3 的 inertScope 为记录型 Proxy（非抛错），`scopeReads.length===0` 只在 `ui-page.mjs:603` 断言一次；但 `src/client` 已完全不出现 `settingsScope`，实际风险低。
- 提示：E2E 显式引用 AC-01..06/09..13/16..19/23/25..30；AC-07/08/14/15/20/21/22/24/31/33 行为多由其它标签/单测/E2E 间接覆盖，建议补标签便于追溯。

### P2-7 文档漂移（仍在，非代码阻断）
- `docs/design/skills-page-pm-acceptance.md:85` 仍写「ui-page 638/638」「298,849B」「未改后端」等初验数字（最终 681/681、304,913B、后端已重构）；不过其 AC-03 ✅ 在 P1-2 修复后才真正成立。
- `docs/design/acceptance-report.md`（13:09）早于技能页重构与当前 E2E（写 4 cases/135 checks、oneshot 5 cases/140）；当前实测沙箱 E2E 为 5 cases/402 checks（oneshot 现有 7 个 case 文件，未由我复跑）。建议提交前更新这两份文档。

## 5. 已核对且未发现问题的关键点（正面证据）

- **搜索/筛选/计数**：`selectors/skills.js` AND 匹配、相关度（名称 1000/800/600、来源 300、描述 200）、稳定排序；`counts` 在状态过滤前按 query+category+root 作用域计算（`deriveSkillsView`），三态相加=all；`HighlightText` 仅 React 文本节点渲染 `<mark>`（本次已用于名称+描述，单字符不亮），无 HTML 注入。
- **选择/全选/批量**：全选作用域为 `view.filtered`（含未渲染行）；表头/紧凑全选 `indeterminate` 均绑定；scope 变更清选择、limit/展开不清；关闭确认默认聚焦取消、Esc 取消不写、确认单次 `skill.bulk`；启用无需确认仅选当前关闭项；部分失败保留未处理行，undo 仅回滚 applied；`bulkConfirm` 期间选中/切换被锁。
- **单条切换与撤销**：无乐观更新；失败不写 lastWrite、无撤销；未知结果重读 state；undo 失败保留 token 并提示；下一次写/切页/关通知清除旧撤销。
- **冲突快速修复**：资格校验与 backend 语义一致（`lib/state.js:373-428` 的 `resolvable/losers/policy` + `lib/provider.js:436-460` 同 provider 根顺序决定首条）；仅 eligible loser 显示「改用此文件」；预览/确认/取消/Esc 焦点闭环；确认前重算资格；成功后写 `config.set roots`（目标 root 移 index 0）并可撤销，undo 恢复旧 roots；策略 error/跨 provider/不可解隐藏按钮并解释（单测覆盖）。
- **来源目录草稿**：移动/移除/添加只改草稿（0 请求）；绝对路径/重复（忽略尾斜杠）/空/仅剩 1 个就地校验；保存前再校验；成功清草稿+通知+撤销；失败保留草稿与错误并聚焦错误；服务器变化横幅 Reload/Keep 均不静默覆盖；`beforeunload` 按 `settingsDirty` 挂载并清理；draftKept 通知不带 undo（健康链接退出也已覆盖）。
- **只读/未修改不写**：`writable===false` 时开关/复选/全选/字段/入口/保存均禁用或有守卫，单测逐项断言 0 写；字段以 `JSON.stringify` 比较 + `validateConfigValue` 归一，未改/只空白失焦 0 写，checkbox/select 立即写，number/text blur/Enter 才提交，Escape 回滚；恢复默认清草稿。
- **并发/生命周期**：单写队列串行 apply；pending 按 target 键；单条 pending 重入被拒；409 由 `PanelApi` 重试一次并带 `retried`；shared runtime 在插件 unload dispose、abort controller；`PanelPage` 的 window/document 监听、`beforeunload`、`/` 快捷键均有清理；`createRuntime` 多槽位共享 store（`index.js:59-67`），重复 quiet refresh 被 `refreshing` 去重；`entryStore` 按 `entryMode` 即时挂/卸 sidebar 图标并 unsubscribe。
- **安全**：无新后端接口/新字段；技能/路径/服务器名走 React 文本子节点或 `safeToken` 生成 id；无 `dangerouslySetInnerHTML`/innerHTML；错误原文折叠在 `<details>`；写权限仍由后端 `writable/writeAccess` 判定；CSS 0 硬编码颜色，全部 `--dsw-*` 派生；`scripts/build-client.mjs` 的版本锁定/require 白名单/静态 import 检查保证 bundle 契约（esbuild 0.28.2 精确匹配）。
- **A11y**：表格 caption/thead/th scope、状态 radiogroup roving tabindex + 方向键/Home/End、switch `role=switch` + aria-checked/label、全选 mixed、aria-live/alert 通知、焦点请求 token 化；E2E 断言 390/768/1280/1440 无横向溢出、亮暗主题、Tab 路径、Esc；新增 MCP→设置→冲突/未生效 的键盘/焦点断言。
- **性能**：列表固定 50 行 + 显示更多（每步 +50），行/详情按 name key；206 技能下 E2E 实测 DOM 1341、搜索到渲染 21ms（AC-30）；后端 perf 套件结构指标（热 GET 0 扫描、配置读取≤8、toggle 0 扫描等）全过。
- **回归**：MCP 页面/表单/导入/删除/工具过滤/`lastError` 既有行为由 `ui-page` 与 E2E（mcp-ui/errors-ui 等）覆盖；四入口标题/宽度/无入口卡由 entries/smoke/ui-page 覆盖；无 `settings.plugin.item` 注册。

## 6. 未覆盖 / 残余风险

- **oneshot E2E 未由我重跑**（`skills-write`、`skills-settings` 及 `mcp-ui/errors-ui/api/perf/write`），依赖 QA 报告；写路径的单元级覆盖强，但真实浏览器写/撤销/冲突移动的独立复验缺失。
- **未做**：真屏幕阅读器/axe 全量、Firefox/Safari、真机粗指针、>206 技能规模（500/1000）与多入口同时挂载的浏览器级测试；P2-4 竞态未构造确定性复现。
- **后端大改不在本任务重点**：`lib/state.js` 等后端重构（task-6/task-10）未逐行重审；本轮确认其与前端契约（conflicts/resolvable/roots/errors/config）一致且全量后端套件绿。
- **共享沙箱**：我在沙箱只做只读浏览/搜索/切页/设置打开与导航点击，无 `/apply` 请求；未核验 3090 revision 前后值。

## 7. 交付建议

1. P1-1、P1-2 已修复并复验关闭；实现不再需要改动。
2. 提交前顺手更新 P2-7 两份过期文档（`skills-page-pm-acceptance.md`、`acceptance-report.md`）的数字；其余 P2（P2-1 批量聚合边界、P2-2 设置进入焦点、P2-4 revision 栅栏、P2-5 锁定反馈、P2-6 覆盖缺口）记 backlog。
3. **可交付用户体验；可提交**（HEAD `2c90f50` 未 commit；建议 commit 粒度：后端重构 / 前端技能页 / 测试与证据 / 文档，分开提交；不由本评审 commit）。

## 8. 修复复验记录（最终构建 304,913 B @18:36:06）

- 变更范围核对（对照初评快照）：仅 `src/client/store/actions.js`（+openIneffective/leavingDirtyDraft/activePage/draftKept/焦点回退）、`src/client/components/skills/SkillsListView.js`（名称 HighlightText）、`src/client/components/settings/SettingsView.js`（openIneffective 调用 + reset 清草稿）、`test/ui-page.mjs`（+20 checks）、`test/e2e/cases/skills-manage.mjs`（+6 checks，修假绿）、`lib/client.js`（重建 304,913 B）；未见其它实现/接口/依赖/CSS 改动。
- 复验中发现中间态 1 条新单测失败（`an all-refused bulk result focuses the notice…`，680/681）：根因为测试期望错误（全 refused 保留选中 → 聚焦 `skn-bulk-disable`，实现正确）；已由测试侧修正断言并删除 `FOCUSDEBUG` 调试输出，实现未动；最终 681/681。
- 最终门禁：`build --check` OK；`ui-page` 681/681；`test/all.mjs` 24 suites failed=0 blocked=1（f44）skipped=0；`verify` 134/134；沙箱只读 E2E 5 cases/402 checks 全 PASS；真实浏览器 P1-1/P1-2 均复验通过。
