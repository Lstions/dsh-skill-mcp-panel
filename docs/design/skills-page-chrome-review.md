# 技能页双行工作台顶栏重构（Chrome）· 独立评审（skills-page-chrome-review）

> 评审人：skills-reviewer（未参与实现，task-23）· 2026-12-27 09:55–10:20（Asia/Shanghai）
> 对象：`/home/bcat/workspace/dsh-plugins/dsh-skill-mcp-panel`，HEAD `2c90f50`（无 commit）；**最终冻结构建 `lib/client.js` 335,844 B @ 2026-12-27 10:01:29（sha256 `332c1c0f…8db648`）**。
> 对象演进：初评构建 335,818 B @09:50:24（本评审初评即基于此，发现 P1-1）→ frontend-arch 修复设置标题 CSS 后重冻 335,844 B @10:01:29（本评审已复验）。
> 方法：实读 `components/chrome/**`、`PanelPage.js`、`actions.js`、`health.js`、`SkillsListView/ConflictsView/McpPage/SettingsView` 变更、`client.css` chrome 段、`ui-page.mjs`、`e2e/cases/chrome.mjs` 与更新用例、`docs/design/skills-page-chrome-{redesign,concepts}.md`、`skills-page-pm-acceptance.md` §9、`test-strategy.md` §12、README、copy-zh-en；临时副本跑全量 + build --check；只读沙箱跑 E2E；真实浏览器 3090 只读抽测多宽度/设置窄屏标题。

## 1. 结论

- **P0：无。** 未发现数据/写入错误、安全漏洞、主流程阻断或旧功能回归。
- **P1：1 项，已修复并复验关闭。** 初评发现：容器 <860 时设置模式 h2「来源与设置」被 sr-only 规则连带隐藏（768/390 设置页顶部只剩返回+刷新）。frontend-arch 已把隐藏规则限定为 `.skn_chrome:not(.skn_chrome-settings) .skn_chromeTitle`（`client.css:537-539`），并加 ui-page 断言；本评审在 335,844 构建上实测 1440/852/768/390 设置 h2 均可见（85×24）、Row1 无重叠/无溢出、panel h1 在 1440 可见且在 852/768/390 仍 sr-only。
- **P2：6 组**（告警 N→0 残留、`/` 快捷键未避让弹层、设置进入初始焦点、390 coarse 首屏 5 行 vs ≥6、代码卫生/渲染重复派生、测试与文档同步缺口）。
- **可交付用户体验：是**——P0 无、P1 关闭；最终 335,844 构建全量门禁与浏览器复验通过；剩余 P2 不阻塞交付。
- **可提交：是**——构建/全量门禁绿、产物与源码一致、无 commit、无新后端接口/依赖、CSS 0 硬编码颜色；提交前同步 PM 验收/test-strategy 的最终数字（P2-6）。

## 2. 最终实测证据（335,844 构建复验）

| 验证 | 命令/位置 | 结果 |
|---|---|---|
| 构建一致性 | 临时副本 `/tmp/chrome-review2/panel`：`node scripts/build-client.mjs --check` | **通过，335,844 bytes**；live 与临时副本 sha256 均为 `332c1c0f…8db648` |
| 全量单测 | 临时副本：`node test/all.mjs`（避免 live mutation 触发 HMR） | **24 suites，failed=0，blocked=1（f44 环境），skipped=0**；`verify` 134/134；`ui-page` **755/755**；`selectors` **224/224**；`i18n-keys` 18/18；`panel-api` 16/16；`client` 30/30 |
| P1 修复差异核对 | `diff` 初评快照 vs 最终 | 仅 `src/client/styles/client.css`（537-539 一行选择器加 `:not(.skn_chrome-settings)`）与 `test/ui-page.mjs`（+1 断言，settings h2 保留 chromeTitle 且非 srOnly）等文档；未改其它实现/接口/文案 |
| 真实浏览器复验 P1（335,844） | Playwright 只读 3090：1440/852/768/390 进设置再返回 | 设置 h2「来源与设置」4 档均 **visible=true、85×24**：1440 back 428–511 / h2 519–604 / actions 1235–1292；852 90–173 / 181–266 / 761–818；768 87–170 / 178–263 / 701–737(36×36)；390 20–103 / 111–196 / 334–370(36×36)；各档 `navSW=clientW`、`rootSW=rootCW`、`docSW=viewport`；List 页 h1 1440 可见（w=132）、852/768/390 为 1px sr-only；样式表含修复选择器（3090 已服务新构建） |
| 只读沙箱 E2E | `node test/e2e/run.mjs --mode sandbox --out /tmp/chrome-review/e2e-sandbox`（3090，cookie；初评 335,818 构建） | **6 cases / 601 checks 全 PASS，0 fail/gap/skip**（chrome 186、entries 48、errors 12、skills-manage 152、smoke 74、subnav 129）；AC-30 DOM 1341 / 搜索 53ms；全程只读（我的会话无 `/apply`）；运行前读 `/state` 正常（revision 1、206 技能、1 冲突）。335,844 为纯 CSS+单测变更，最终全量 E2E 由 QA task-22 在 335,844 上执行（本评审未重复占用 3090） |
| 初评浏览器宽度抽测（335,818，CSS 布局未变） | 1440→600 及 320/360/375/414 | 无文档/根溢出、无 navBand 溢出、无 status/actions 重叠、actions 右缘不越界；320/360/375/414 无溢出、Row1 无重叠、compact/filter 44×44（fine）、Row3 状态 82/122/137/176px 可横滚；700/660 仍单行/网格无溢出 |
| 仓库/运行环境 | `git log -1`、`systemctl` | HEAD 仍 `2c90f50`，无新 commit；`dsh-web` active；未改实现/测试（仅写本评审文档） |
| 静态 | grep | `client.css` **0** 处 `#hex/rgb()/hsl()` 字面量；无 `dangerouslySetInnerHTML/innerHTML/eval`；无新后端路由/字段、无新运行时依赖；chrome.mjs 无 only；1 条条件 `t.skip` 未触发（summary skip=0） |

## 3. P1-1（已修复并复验关闭）

### 容器 <860 时设置模式 h2「来源与设置」被 sr-only 规则连带隐藏
**初评位置/证据**
- `src/client/styles/client.css:537-539`（修复前）：`@container skn-page (max-width:859px){ .skn_chrome .skn_chromeTitle{position:absolute;width:1px;height:1px;...} }` 同时命中 `NavBand.js:29` 的设置 h2 与 `NavBand.js:35` 的 panel h1。
- 规格：`skills-page-chrome-redesign.md:71` 只要求「容器 <860：隐藏 h1」；`:74`/`:296` 与 AC-C13（`:342`）要求设置 Row1 = 返回 + `h2 来源与设置` + 刷新，无窄屏例外；AC-C11（`:340`）要求设置 h2。
- 初评实测（335,818）：390 `{h2:"来源与设置", w:1, h:1, visible:false}`；768 同；1440 正常；`chrome.mjs:437-466` 只在 1440 断言设置 h2，漏检窄屏。

**修复（335,844）**
- `client.css:538` 改为 `.skn_chrome:not(.skn_chrome-settings) .skn_chromeTitle{...}`（只隐藏非设置模式标题；panel h1 在 <860、tab/detail sr-only 保持）。
- `test/ui-page.mjs:1191` 新增：settings h2 保留 `skn_chromeTitle` class 且不含 `skn_srOnly`。

**复验结论（本评审独立执行）**
- 上述浏览器复验：1440/852/768/390 设置 h2 全部可见且 Row1 无溢出/无重叠；panel h1 语义保持正确。**P1-1 关闭。**
- 残留测试建议（P2-6）：`chrome.mjs` 仍无 768/390 设置 h2 可见性 + Row1 无溢出的 E2E 断言；单测只断言 class 不含 srOnly，无法防止 CSS 未来再次误伤；建议补一条窄屏设置 Row1 断言防回归。

## 4. P2（保留建议/边界）

### P2-1 告警数降为 0 时 `ui.alertsOpen` 残留（弹层卸载但状态未清，之后 N>0 会无点击自动弹出）
- `WorkbenchChrome.js:14-16` 仅派生 `alertsOpen = context==="skills" && ui.alertsOpen===true && alertTotal>0`，`ui.alertsOpen` 本身不清；`:44` 据此卸载 popover。`publishState`（`actions.js:132-155`）不清 `alertsOpen/filtersOpen`；`patchUi` 只在 activePage/subnav/settingsOpen 变化时清。
- 场景：popover 打开时静默刷新（focus 后 `quietRefresh`；`shouldQuietRefresh` 的 openForms 未计 alertsOpen，`actions.js:984-996`）使告警清零 → popover/按钮卸载、焦点落 body；之后某次刷新告警重新 >0，popover 未经点击自动展开。E2E N=0 用例（`chrome.mjs:329-341`）只在 popover 已关闭时验证。
- 建议：`publishState` 或 WorkbenchChrome effect 在 `alertTotal===0` 时清 `alertsOpen`（不要对已卸载按钮发 focusRequest）；`shouldQuietRefresh` 把 alertsOpen 视为 openForm；补单测（open→refresh 0→再 refresh>0 不自动开）。

### P2-2 `/` 快捷聚焦未避让告警弹层/筛选面板
- `PanelPage.js:24-31` `hasOverlay(ui)` 不含 `alertsOpen/filtersOpen`；document（`:127`）与 root（`:180`）的 `/` 处理会在 popover 打开时把焦点移到搜索（弹层保持打开），390 筛选面板打开时同理。
- 建议：`hasOverlay` 加入 `ui.alertsOpen || ui.filtersOpen`；补 ui-page 断言。

### P2-3 进入设置模式无初始焦点（上轮 P2-2 遗留）
- `NavBand.js:91-99` 设置按钮 `actions.openSettings()` 不带 focus；`actions.js:736-748` `settingsFocus=null`；触发按钮卸载后焦点落 body；`SettingsView.js:344-355` 仅 `settingsFocus` 存在才聚焦。返回焦点已有断言（`chrome.mjs:473`），进入侧无。
- 建议：`openSettings()` 默认聚焦 `#skn-settings-back` 或给标题 `tabIndex=-1`；补断言。

### P2-4 390 coarse 首屏完整 5 行 < AC-C2 ≥6（已披露取舍，保留跟踪）
- PM 验收（`skills-page-pm-acceptance.md:169/178/210`）与 `test-strategy.md:786` 已记录：coarse 下 44px 命中使 390×900 首屏完整 5 行（6 行相交），fine 7 行；`chrome.mjs:759` 对 coarse 只断言高度 ≤180 与无溢出，未断言行数。
- 建议：在 AC-C2 显式写 coarse ≥5 / fine ≥6，或继续压缩 Row 高度；E2E 保留 coarse 行数实测防退化。

### P2-5 代码卫生与渲染开销
- `PanelPage.js:242` `const selecting = ...` 计算后未使用（死变量）。
- `client.css` chrome 段（`:492-659`）多轮覆盖：`@container 699px`/`639px` 与 coarse 规则重复出现 2–3 次（如 540-567 / 591-617 / 619-658），最终行为依赖层叠顺序，后续改动易失配；建议合并去重。
- 每次渲染 `deriveSkillsView` 被调用三次（`WorkbenchChrome.js:39`、`SkillsToolBand.js:9`、`SkillsListView.js:86`），MCP/冲突工具带也各自再算一次；206 规模实测 DOM 1341/搜索 53ms 无压力，500+ 时建议共享派生或轻量计数 selector。

### P2-6 测试与文档同步缺口
- **窄屏设置标题无 E2E 防线**：`chrome.mjs:437-466` 仅在 1440 断言设置 h2；768/390 段落只测列表页；建议补 768/390 进设置断言 h2 可见 + Row1 无溢出/无重叠（本次 P1 漏检根源）。
- coarse 行数、N→0（popover 打开）、`/` 在弹层打开时、进入设置焦点均未覆盖（对应 P2-1..P2-4）。
- **文档数字尚未同步最终重冻**：`skills-page-pm-acceptance.md` 与 `test-strategy.md` 仍写 335,818 B @09:50:24、ui-page 754；最终为 **335,844 B @10:01:29、ui-page 755**（test-strategy §12 其余数字 6/601、chrome 186、oneshot 7/329+1skip、24 suites 0 failed/1 blocked、selectors 224、i18n 18 与我的实测一致）；README 顶栏结构与 copy-zh-en 新键（alerts.*/filters.*）已更新且 i18n-keys 18/18 通过。

### 已核对通过的关键点（正面证据）
- **语义结构**：主机 pages 驱动 2 个 `role=tab`（roving/aria-controls/方向键 Home/End）、子导航独立 `<nav aria-label>` + `aria-current`（不嵌进 tablist）；状态 radiogroup 4 项单 Tab 停靠/方向键/aria-label 沿用；tool band 按 context 切换（skills/conflicts/mcp），设置/未知页无 Row2；`pages=[]` 仍渲染 NavBand（标题+设置/刷新）且无 tabs，内容空态。
- **告警聚合 `skillAlertItems`**（`health.js:29-39`）：skipped-skill（unreadableFiles 含 more 计数）、other-discovery（不含 MCP inventory）、逐条 missing-root、ineffective；**不含 conflicts**（由子导航 badge + 冲突工具带「共 N 处」承载）；N=0 不渲染 AlertButton；跳转 health→设置健康面板、roots→聚焦来源添加输入、ineffective→切 skills/清单/未生效并聚焦状态 radio；popover `role=menu` + `aria-haspopup/expanded/aria-controls` 仅打开时设置、Esc/外点/选中关闭与焦点恢复；`max-height:340;overflow:auto` 可滚动。
- **生命周期**：`openAlerts/closeAlerts/toggleAlerts/openFilters/closeFilters/toggleFilters` 幂等；`patchUi` 在 activePage/subnav/settingsOpen 变化时清 `alertsOpen/filtersOpen`；WorkbenchChrome 的 document mousedown/keydown 监听按 `[alertsOpen, filtersOpen]` 装卸并清理；FiltersPanel Esc stopPropagation + PanelPage root Esc（preventDefault 后 document 监听忽略 defaultPrevented）；清除筛选后焦点落 `#skn-filters-done`，Done/Esc 回焦 `#skn-filters-button`；紧凑全选 indeterminate/mixed 已绑定（上轮 R2 保持）。
- **响应式/视觉**：1440 表顶 ≤130、首屏 ≥10（批量 ≥9）；768 ≤140/≥8；390 fine ≤180/7 行、紧凑全选 44×44 icon-only（span 隐藏、aria-label/title 保留全称）、Row3 状态可视 152/140；coarse 新控件 ≥44×44；窄屏网格 Row1/Row2/Row3；320–414 抽测无溢出/无重叠；H1 在 1440/1280 完整可见（17px、scrollW≤clientW）、<860 sr-only；副标题 sr-only 且 root `aria-describedby="skn-page-subtitle"` 在 ready/loading/error/settings/pages=[] 均渲染非空目标；bulk bar 位置/表格行/撤销等回归通过。
- **安全/性能**：无新后端接口；渲染全为 React 文本节点/安全 id；无硬编码颜色；告警条目数有界（聚合项 + 缺失根条数），popover 可滚动；DOM 1341（206 技能首屏 50 行），搜索 53ms；构建契约（5 槽位/inject/单 style/仅 require react/build --check）通过。
- **测试可信度**：ui-page 681→755 为等价增强（旧槽位/两页/三态/批量/撤销/冲突/来源草稿/字段/只读/加载失败/页目录断言保留，新增 chrome 结构、告警聚合/弹层、筛选面板、context bands、键盘/Esc、settings h2 class）；旧 E2E 适配后覆盖保持/增强（entries 48、smoke 74、subnav 129、skills-manage 152、errors 12）；`chrome.mjs` 186 checks 为真实几何/焦点/ARIA/coarse(CDP touch)/mock 断言（Row1 44px/表顶高度/首屏行数/宽利用率/无重叠/44px 命中/告警 N=0、跳转、Esc、外点、aria-controls 闭合），非形同虚设；1 条条件 skip（主题截图）未触发；无假绿/放水/硬编码等待假证。

## 5. 未覆盖 / 残余风险

- **oneshot 写/重启类 E2E（7 cases）未由我重跑**（题目限定只读沙箱；QA 正在 335,844 上跑最终全量）；写路径沿用 QA 证据与单测覆盖。
- **最终 335,844 上的只读 E2E 全量未由我重跑**（仅 CSS 一行 + ui-page 断言差异；QA 最终全量执行中）；我的 6 cases/601 checks 与 chrome 186 跑在 335,818，差异由差异核对 + 755/755 单测 + 浏览器复验覆盖。
- 真屏幕阅读器/axe 全量、Firefox/Safari、真机粗指针、>206 技能规模未测；多入口同时挂载时 `skn-page-subtitle` 等 DOM id 重复的理论风险未验证（旧 tabs id 亦同模式）。
- 320–414 仅抽测技能清单；未抽测该宽度下冲突/MCP/设置页头部与筛选面板打开态；coarse 首屏行数沿用 PM 实测（5 行）。
- 后端未改（本轮仅 `src/client/**`、`lib/client.js`、测试、docs）；`lib/state.js` 等既有后端重构不在本轮范围。

## 6. 交付建议

1. P1-1 已修复并复验关闭；实现无需再改。
2. 提交/交付前：同步 `skills-page-pm-acceptance.md` 与 `test-strategy.md` 的最终数字（335,844 B @10:01:29、ui-page 755）；QA 在 335,844 上完成最终 6 cases/601 checks 与 oneshot 后归档。
3. 可选同批：P2-1（N→0 清 alertsOpen）、P2-2（`/` 避让弹层）、P2-3（设置进入焦点）与 `chrome.mjs` 补 768/390 设置 h2 断言；其余 P2 记 backlog。
4. **可交付用户体验：是；可提交：是**（HEAD `2c90f50` 无 commit；建议 commit 粒度：后端重构 / 前端技能页+chrome / 测试与证据 / 文档，分开提交；不由本评审 commit）。
