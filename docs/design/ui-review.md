# 新前端 UI/UX 真实页面体验审核（ui-review）

> **复验结果（2026-12-26 12:38，最终构建 12:33 / 203,230B）已追加至 `docs/design/ui-review-recheck.md`：4 项 P1 全部关闭、无回归；仅剩 P2 打磨项。**

> 审核人：ui-designer（task-9）· 日期：2026-12-26 · 对象：沙箱 `http://100.64.0.9:3090/` 上已部署的新前端（task-7）
> 依据：`docs/design/ui-redesign.md` §12 验收清单、§8 交互决策、§9 文案；QA 门禁：24 套件全绿、E2E sandbox 135/135、oneshot 140/140。
> 范围：只做审核，不改实现代码/测试；证据写入 `.sandbox/reports/ui-review/`。

## 1. 结论摘要

- **审核结论：有条件通过（无 P0）。** 新 UI 的核心体验质量显著高于重构前：信息架构清晰（页面主 tab + Skills 子导航）、全页布局在 1440/1280/1024/768/390 无裁切无横向溢出、亮暗主题正常、MCP 失败原因与操作可直接看到、写失败/拒绝/409/未知结果/restart-required/只读等异常反馈基本符合设计；核心主流程（搜索筛选、技能开关、冲突/配置、MCP 展开/工具/复制、添加被拒保留、两步行内删除、重载持久化）实测可用。
- **问题计数：P0 = 0，P1 = 4，P2 = 14。** P1 全部为键盘/焦点/可发现性/验收项缺口，非数据损坏或主流程阻断；建议修复 P1 后进入用户体验终验/交付。P2 记入待办。
- **必须修（P1）**：① 批量菜单键盘/焦点（打开不进菜单、方向键无效、Esc 不关闭菜单）；② 删除确认 Esc 不取消，且确认/编辑/添加取消后焦点丢失到 body；③ 设计验收项要求的 `/` 聚焦搜索与 Ctrl/Cmd+Enter 提交未实现；④ 分组/行 chevron 方向与展开状态相反（折叠显示 ▾，展开显示 ▴）。
- **验证范围说明**：实时沙箱为 34 技能 / 5 分组 / 1 冲突 / 4 个 MCP server（无 120+ 工具实例，无未生效真实行），因此未生效/只读/加载失败/刷新失败/409/restart-required/网络未知结果/pages=[]/仅 mcp/未知页 通过 Playwright 路由注入真实状态验证；120 工具渐进展示、导入表单、重新注册、ErrorBoundary、粗指针、139 技能性能由单测/QA E2E 覆盖，本轮未逐项手动重放（见 §5）。审核中唯一真实写操作是对 fixture 技能 `sandbox-only-a` 的关→开，已复原；未执行删除/添加成功/配置写入。

## 2. 证据索引（本审核产出）

- 截图（38 张）：`.sandbox/reports/ui-review/shots/`，关键：`01-panel-skills-1440.png`、`02-group-open.png`、`03-row-expanded.png`、`06-bulk-menu.png`、`07-conflicts.png`、`08-config.png`、`09-mcp.png`、`10-mcp-expanded-bing.png`、`11-mcp-expanded-broken.png`、`12-add-form.png`、`14-add-refused.png`、`15-edit-form.png`、`16-delete-confirm.png`、`sim-ineffective.png`、`sim-readonly.png`、`sim-readonly-mcp.png`、`sim-load-error.png`、`sim-refresh-fail.png`、`sim-pages-empty.png`、`sim-pages-mcpOnly.png`、`sim-pages-unknown-selected.png`、`sim-write-409.png`、`sim-write-restart.png`、`sim-write-network.png`、`dark-skills-open.png`、`dark-mcp.png`、`res-768-*.png`、`res-390-*.png`、`entry-plugins-tab.png`。
- 数据：`review-main.json`（主流程 DOM/交互实测）、`review-sim.json`（键盘/持久化/模拟态）、`review-sim2.json`（只读/未生效/错误/页面目录）、`review-visual.json`（暗色/响应式/入口/尺寸）。
- QA 参照：`.sandbox/reports/e2e/full-sandbox-1/summary.json`（4 cases 135 checks 全过）、`.sandbox/reports/e2e/full-sandbox-1/entries/screenshots/entry-03-plugin-detail.png` 等。

## 3. 问题清单

### 3.1 P0（阻断）

无。未发现数据丢失、误删、主流程不可用或只读/严重安全回归。

### 3.2 P1（必须修，建议本轮内修复并复验）

| ID | 问题 | 证据（期望 vs 实际） | 建议修复 |
|---|---|---|---|
| P1-1 | **分组批量菜单不可键盘操作，Esc 不能关闭** | 期望（§8.6/§10/§12-39）：打开菜单焦点进入首项，↑↓/Home/End 移动，Enter 触发，Esc 关闭并回焦触发按钮，点击外部关闭。实际（`review-sim.json`：`menuOpen.active='批量…'`、`activeRole=null`；`menuAfterArrowEnter.menu=false` 且无请求，即 Enter 又把菜单关了；`menuAfterEsc.menu=true`）；源码 `src/client/components/SkillsPage.js:135-140` 仅在菜单容器 `onKeyDown` 处理 Esc，未聚焦菜单项、无方向键、无外部点击关闭。鼠标点击菜单项功能正常（发出 1 次 `skill.bulk`，10 个 names，`enabled=false`，提示「成功 10 个，失败 0 个」）。 | 打开时 `useEffect`/回调聚焦首个 `role=menuitem`；菜单加 ↑↓/Home/End/Escape 键处理；document 级点击外部关闭；关闭后焦点回 `.skn_bulkTrigger`；Enter 仅作用于菜单项（不要落到 trigger 上）。 |
| P1-2 | **删除确认 Esc 不取消；关闭表单/确认后焦点丢到 body** | 期望（§5.6/§8.7/§12-24/41）：确认条默认焦点 Cancel；Esc 取消并回焦该行「删除」；取消/退出编辑/添加后焦点回到触发按钮。实际：`review-sim.json` `deleteConfirm1.active='取消：playwright'`（正确）；按 Esc 后 `deleteConfirmEsc.confirm=true`；点取消后 `deleteCancelFocus.tag='BODY'`；编辑取消 `editCancelFocus.tag='BODY'`；添加取消后 `addCancel.active` 为 body 文本；批量菜单项点击后焦点也落 body。源码 `McpServerRow.js` 确认条无 Escape 处理（仅在行内渲染，无全局 keydown）；表单关闭后未恢复焦点。 | 在确认条/行 or 页面级 `keydown`：`confirmRemove` 存在时 Esc → 取消确认并聚焦该行 Remove 按钮（用 ref 或 id）；取消 Add/Edit/Import 时 `ref.focus()` 回触发按钮；菜单关闭/批量完成后焦点回 trigger 或下一行；Esc 优先级按 §8.6。 |
| P1-3 | **`/` 聚焦搜索与 Ctrl/Cmd+Enter 提交未实现**（验收项缺口） | 期望（§8.6、§12-41）：非输入态按 `/` 聚焦当前 tab 搜索框；表单内 Ctrl/Cmd+Enter 提交。实际：点标题后按 `/`，`activeElement` 仍为 BODY（`review-sim.json: slashAfterTitleClick`）；全源码无 `/` 或 ctrlKey/metaKey 处理（grep 仅见 ConfigSection 的 Escape 与 PanelPage tab 方向键）。说明：搜索框内原生 Esc 可清空（Chromium type=search 行为），tab 方向键/Home/End 已验证可用（←→ 切换 + roving tabindex）。 | 页面级 keydown：忽略 `event.target` 为 input/textarea/select/contenteditable 及带修饰键；`/` 聚焦当前 page 的搜索框并 preventDefault；表单容器内 Ctrl/Cmd+Enter 调提交（校验失败聚焦错误）。若本轮明确 descope，请在 ui-redesign §12 标注并降级 P2。 |
| P1-4 | **折叠/展开 chevron 方向相反** | 期望：折叠=向右/向下（收起态），展开=向下/向上；至少满足「折叠态不呈现为已展开」。实际：分组与行默认 `aria-expanded=false` 时显示 `▾`（向下），展开后 `.skn_chevronOpen` 旋转 180° 变成 `▴`（向上）（`review-main.json: initial.firstGroup`、`groupOpen.transform=matrix(-1,0,0,-1,0,0)`；截图 `01` vs `02`、`02` 中行 chevron）。视觉符号与 `aria-expanded` 语义相反，首屏易误读为已展开。 | 换成 `▸`/`›` 起点或默认 `▾` 但展开不旋转（即折叠向右/展开向下）；推荐统一用折叠向右 chevron、展开 90° 向下（分组与行、MCP「展开详情」不需要箭头保持文字）。 |

### 3.3 P2（记入待办，不阻断交付）

| ID | 问题 | 证据 / 期望 vs 实际 | 建议 |
|---|---|---|---|
| P2-1 | 配置布尔项文案重复显示两次 | `08-config.png`：行标签「包含隐藏目录」下，复选框自身又显示「包含隐藏目录」；「包含根目录下的平铺文件」同样重复；读屏名称/可见文本冗余。 | 复选框旁不再重复同一文案，或去掉上方重复标签，保留单一 label 关联。 |
| P2-2 | 添加表单一打开就显示「命令 不能为空。」红错 | `12-add-form.png`：未交互、未提交即红框 + 错误；用户首次看到即被报错。 | 仅在 blur/尝试提交后显示字段错误（pristine 不报错）；Add 按钮已能通过 disabled 表达不可提交。 |
| P2-3 | 批量菜单项顺序与状态无关 | `06-bulk-menu.png`：全启用的组菜单总是「启用该分组全部技能」在前（无操作意义），「关闭…」在后。 | 根据分组当前启/关主导状态排序或隐藏 no-op 项；默认全启用时把「关闭该分组全部技能」置前。 |
| P2-4 | 加载失败未把焦点移到错误卡/重试 | `sim-load-error.png` + `review-sim2.json: loadError.active` 仍为侧边栏「技能与 MCP」按钮；错误卡有 `tabIndex=-1` 但未 focus。role=alert 会播报，视觉也无问题。 | 首次加载失败后聚焦错误卡或「重试」按钮（与 §8.7 一致）。 |
| P2-5 | 未知页面 id 的 tab 显示原始键 `page.foo` | `sim-pages-unknown-selected.png`：tab 文字为 `page.foo` 而非 `foo`/「未知页面」；点开后空态「该页面组件没有提供界面（foo）。」+ 返回「技能」正常。 | 字典查不到 labelKey 时回退 `id` 或新增 `page.unknownLabel`；空态已可。 |
| P2-6 | 空态图标 `▢` 像未勾选复选框/tofu | `sim-pages-empty.png` 等：空态图标为空心方块，易被误认为可点击控件。 | 用语义化小型 SVG（文档/服务器/搜索）或省略图标。 |
| P2-7 | 子导航冲突徽章文案冗长 | 每屏子导航显示「冲突 1 处同名冲突」（label+full count 句拼接）；视觉与读屏重复。 | 徽章只显示数字 `1`（aria-label 用 `conflicts.count`），或合并为「冲突 (1)」。 |
| P2-8 | 冲突卡片 copy 图标换行孤立 | `07-conflicts.png`：生效/被覆盖行的 provider 与复制图标被挤到第二行，复制图标单独落到第三行；路径行不齐。 | 路径独占一行；provider+复制按钮作为同一内联组，避免孤行（flex-wrap + 不拆组）。 |
| P2-9 | MCP 展开事实显示空的可选行；失败行 facts 状态与徽章不一致 | `10-mcp-expanded-bing.png`：显示空的「工作目录」；`11-mcp-expanded-broken.png`：徽章「连接失败」但事实里「状态 未运行」。 | 空值行（cwd/env/headers/args）不渲染；facts 的「状态」使用与徽章一致的派生状态（失败/已连接/未连接/已关闭）。 |
| P2-10 | 工具区计数重复 | 展开区 meta「2 个工具」+ 工具头「已注册工具 2 个工具」；设计为仅渐进/过滤时追加 `Showing X of Y`。 | 工具头默认只留标题；>20 或过滤时显示 `mcp.tools.showing`。 |
| P2-11 | 触控命中区未达设计目标 | 实测 `.skn_switch` 外层 44×32（目标 ≥44×44）；复制按钮 24×24（桌面满足 WCAG 24 下限，粗指针目标 32–44 未验证）；行操作按钮高 28（粗指针未验证）。 | 仅 `@media (pointer:coarse)` 提升 switch 命中高度到 44、复制 32/36、行按钮 36–40。 |
| P2-12 | `aria-controls` 指向折叠态不存在的节点 | 组折叠时 `aria-controls=skn-group-N` 对应的 `<ul>` 未渲染；行折叠时 facts 容器未渲染；展开后存在。 | 始终渲染容器并用 hidden，或折叠态去掉 `aria-controls`（保留 aria-expanded）。 |
| P2-13 | 标题层级跳级 | 可见标题 H3（页面标题）→ H4（入口与外观）；缺少 H1/H2 层级；配置区 H3 在隐藏子面板。 | 页面标题用 h1/h2，区块用 h2/h3，保持单一层级递增。 |
| P2-14 | 细节文案/宽度打磨 | 未生效行短徽章「已隐藏但未生效」+ 状态行「已隐藏但未生效，仍由 … 提供」重复短语；MCP 行 meta「状态: 运行中」；「入口位置」下拉 830px 过宽；配置区「查看 1 处冲突」链接居中漂浮。 | 徽章用「未生效」，长句只留状态行；meta 精简为「已连接 · 运行中」类；入口 select max-width 480；配置冲突链接左对齐/并入标题行。 |

## 4. 必须修清单（给 frontend-arch）

1. **P1-1** 批量菜单：打开聚焦首项 + ↑↓/Home/End + Esc 关闭回焦 trigger + 点击外部关闭（`SkillsPage.js`）。
2. **P1-2** 删除确认 Esc 取消回焦 Remove；Add/Edit/Import 取消与关闭后回焦触发按钮；菜单/批量完成后焦点落点（`McpServerRow.js` / `PanelPage.js` / 表单组件）。
3. **P1-3** 全局快捷键 `/`（非输入态聚焦当前页搜索）与表单 Ctrl/Cmd+Enter 提交；或明确在 ui-redesign §12 标注本轮 descope。
4. **P1-4** chevron 方向：折叠向右/下、展开向下/上，视觉与 `aria-expanded` 一致（分组与行，`.skn_chevron/.skn_chevronOpen`）。

P2 可随本轮或下一轮处理，其中 P2-1（配置布尔重复文案）、P2-2（初次打开即报错）、P2-9（空行/状态矛盾）体感最明显，建议顺手修。

## 5. 逐条核对 `ui-redesign.md` §12 验收清单

状态：✅ 通过 / ⚠️ 通过但有缺陷（见问题） / ○ 未在实时页复核（依赖单测/QA E2E）/ — 不适用

| # | 验收项（摘要） | 状态 | 证据与说明 |
|---|---|---|---|
| 1 | CSS 无颜色字面量/静态 token | ✅ | `lib/client.js` 扫描 hex/rgb/hsl 计数 0、`--dsw-static-*` 0；源码 `src/` 同样 0。 |
| 2 | 单 style 标签、`skn_` 前缀 | ✅ | `styleTags=1`；全部类名 `skn_`。 |
| 3 | 亮/暗对比度 | ✅ | 暗色实测：hint/desc/badge 文字 `rgb(207,211,214)`、主文字 `rgb(249,250,251)`、主按钮深字浅底（`review-visual.json`）；提示用 label-secondary（亮 5.8:1 / 暗 12.1:1）；未见低对比阻断。未逐元素跑全量对比度脚本。 |
| 4 | 主按钮亮暗前景/焦点环 | ✅ | 亮/暗按钮用 `label-primary-foreground`（暗色实测 rgb(15,17,21) on rgb(249,250,251)）；键盘 Tab 组头 outline `solid 2px rgb(65,118,230)`。 |
| 5 | panel 版式/标题/960 列/无重复标题 | ✅ | 根 `skn_pagePanel` 960×900；标题 20/28；可见标题仅「技能与 MCP 管理」+「入口与外观」，无重复 h4「技能」。sticky 未单独断言（CSS 存在）。 |
| 6 | tab 表面无重复大标题、一个刷新、搜索宽度 | ✅ | `entry-plugins-tab.png`/`review-visual.json`：root `skn_pageTab` 宽 960；无页面 h3；可见「刷新」1 个；搜索框 247px（原 956）；副标题存在。 |
| 7 | detail 表面 `.skn_pageDetail` 仅 bundle | ○ | QA E2E `full-sandbox-1` entries 13/13 通过（含 `entry-03-plugin-detail.png`）；本审核的自动点击未进入 detail（脚本命中问题），未重截。 |
| 8 | 子导航 aria-current、tab=2/tabpanel=2、默认技能清单 | ✅ | `review-main.json` initial：tabs 2、tabpanels 2、subnav 技能清单 aria-current=true；`nav[aria-label=技能子视图]`。 |
| 9 | pages=[] / 仅 mcp / 未知页 | ⚠️ | 模拟验证：pages=[] 无 tab + `page.empty`/`page.emptyHint` + 兜底配置（10 字段/10 Reset）+ 入口；仅 mcp tabs=[MCP]、panel=1、兜底配置；未知页 tab 出现但文字为 `page.foo`（P2-5），点开空态正常（P2-6 图标）。 |
| 10 | 入口卡片所有状态在末尾、aria-label/写 config.set | ✅ | 各模拟 pages 状态 `entryVis=true`；aria-label「入口位置」；写入逻辑沿用 config.set（单测）。 |
| 11 | 技能默认全折叠、组头展开/收起、aria | ⚠️ | 默认 rows=0、groupCount=5、aria-expanded=false、controls 存在；chevron 方向反（P1-4）；展开后只出本组 10 行。 |
| 12 | 搜索即时过滤/自动展开/清空恢复 | ✅ | 搜索 sandbox：3 行、1 组自动展开（`openGroups=1/totalGroups=1`）、计数 3；清空后回折叠；Escape 原生清空搜索（`escapeSearch`）。 |
| 13 | 状态/根筛选组合与计数 | ✅ | 已关闭→1 行；未生效（模拟）→1 行；已启用→33 行 5 组；`共 N 个技能` 随筛选变化；「已关闭 1 个」>0 显示。 |
| 14 | 未生效行显示正确、不显示已关闭、可操作 | ✅ | 模拟：徽章「已隐藏但未生效」+ 状态行「已隐藏但未生效，仍由 skill-filesystem 提供」+ hint；switch checked=false；「调整根目录顺序」可切配置并聚焦 roots（`deepLink` 验证）；无同名冲突时不显示「查看冲突」。短语重复见 P2-14。 |
| 15 | 批量菜单键盘/一次写入/结果提示 | ⚠️ | 鼠标路径通过：`bulkBody={kind:'skill.bulk', count:10, enabled:false}`、提示「成功 10 个，失败 0 个」；键盘路径失败 → P1-1。 |
| 16 | 展开全部/收起全部 + sessionStorage 恢复 | ✅ | 按钮存在；持久化实测 reload 后：subnav=冲突、query='sandbox'、openGroups=1 恢复（`review-sim.json: persistence`）。 |
| 17 | 行展开事实/复制/折叠无 dl/`/` 快捷键 | ⚠️ | 事实仅展开渲染（初始 dlCount=0；展开后 1 个，路径+复制按钮+是/否）；复制目标按钮反馈「已复制 — 复制目标：bing-search」；`/` 未实现 → P1-3。 |
| 18 | MCP 卡片信息/aria/折叠无 toolList | ✅ | bing-search/broken/playwright/sandbox-echo 名称、来源、transport、状态徽章、工具数、备注可见；`Edit/Remove/Show details` 文案与 aria 正确；折叠无 `.skn_toolList`。 |
| 19 | 状态派生（连接/失败/无工具/待重启） | ✅ | 实测：active+tools→已连接；broken（phase null + lastError）→连接失败 + 红色提示行 + `command ... does not exist or is not executable`；disabled→已关闭且无重新注册；无原始英文 phase 作主状态；meta 显示「状态: 运行中」。connecting/待重启未在实时出现（模拟 409/restart 写提示正常；QA 单测覆盖）。 |
| 20 | 展开事实完整、掩码提示条件显示、模板 | ✅ | bing 展开：传输方式/命令/参数/工作目录/目标/状态/备注齐全（无 env 时不显示 env/headers）；无掩码行不显示「已隐藏」提示（bing secretHint=false）；复制目标可用；空行/状态矛盾见 P2-9；凭据模板见单测/QA。 |
| 21 | 工具过滤 >10 / 渐进 >20 / 300px 滚动 | ○/⚠️ | 实时实例工具最多 2 个（无 120 工具 fixture），未复核渐进与过滤；`.skn_toolList` 独立滚动存在（`clientHeight/scrollHeight=85`）；来源/单测覆盖 20+40 与 300px（`SkilsPage`/`McpToolList`）；工具头计数重复见 P2-10。 |
| 22 | 添加表单：初始焦点/校验/被拒保留 | ⚠️ | 打开焦点 `#skill-mcp-panel-mcp-new-name`；单层表单（nestedForms=1）；高级选项展开出现 timeout/failOnStartup；名称/命令校验；提交非法命令被拒：`errorText='已被拒绝 "review-invalid" was not added: command ... not found on PATH.'`，`role=alert`，表单保留、值保留、焦点落在 `.skn_formError`；高级字段/凭据提示可见。pristine 错误提示见 P2-2。 |
| 23 | 编辑：直接出表单、预填、工具隐藏、取消回焦 | ⚠️ | 点行头编辑直接展开表单，工具列表隐藏，字段预填（command/args/env/cwd/note、transport/url/headers 逻辑见源码/test 19b），表单标题「编辑服务器：sandbox-echo」；取消后焦点回 body（P1-2）。 |
| 24 | 删除：首点不发请求/确认条/焦点/取消 | ⚠️ | 首点「删除」`writesUnchanged=true`；确认条 role=group，文案含「确定删除「playwright」？」+ 不可撤销警示；默认焦点「取消：playwright」；再点确认才会发 `mcp.remove`（单测 20/20b 已更新）；Esc 失败与取消后焦点丢失见 P1-2。 |
| 25 | 重新注册：显示条件/aria/title/detail | ○ | 实时页：enabled 行显示、disabled 行不显示、外部/内部标注、aria-label 保持长 hint（`09-mcp.png`）；未实际点击（避免重连真实服务器）；单测 20c 通过。 |
| 26 | 导入：单表单/名称必填/原样发送/被拒保留 | ○ | 本轮未手动打开导入表单；QA E2E + 单测 18b 覆盖；源码 `McpImportForm.js` 单表单、名称必填。 |
| 27 | 刷新/自动 focus 刷新/失败保留旧数据 | ✅ | 刷新 1 次 GET；模拟刷新失败：保留内容 + 横幅「刷新失败，显示的是上次读取的状态。 HTTP 500 重试」role=alert（`sim-refresh-fail.png`）；focus 条件刷新代码存在（`shouldRefreshOnFocus` >10s），未等 10s 实测。 |
| 28 | 首次加载骨架/错误卡/重试/版本原文 | ⚠️ | 模拟 500：保留标题+副标题+刷新，错误卡「无法读取宿主状态 / 无法读取宿主状态：HTTP 500 / 技术详情 HTTP 500 / 重试」；重试后恢复内容、错误消失；版本原文仅代码（`error.version`）与单测；焦点未移入错误卡（P2-4）。 |
| 29 | 写失败/409/写结果未知 | ✅ | 模拟 409：2 次 POST，提示「已生效 — sandbox-only-a 状态已过期，已重新读取并重试 — …」；模拟网络失败：1 次 POST（未重发），提示「写入结果未知；已重新读取宿主状态，请确认后再决定是否重试。」；第二次 409 路径由单测覆盖。 |
| 30 | restart-required 不读作成功 | ✅ | 模拟：提示「⚠ 已保存，重启宿主后生效 — sandbox-only-a — mock saved; restart required」，无「已生效」。 |
| 31 | 只读全部写控件禁用+横幅 | ✅ | 模拟 writable=false：横幅「本部署的设置为只读。 宿主没有可写的设置提供方…」role=status；14 个 switch 全 disabled + title；10 个配置控件 disabled；入口 select disabled；组头仍可展开；MCP 操作保持只读（展开/复制可用），添加/导入禁用。 |
| 32 | MCP 客户端/管理器缺失提示 | ○ | 源码 `McpPage.js` 有 `mcp.unavailable`/`mcp.managerUnavailable` 提示条与禁用逻辑；单测覆盖；未实时模拟。 |
| 33 | 组件崩溃边界 | ○ | 源码 `ErrorBoundary.js` 存在并包裹主体、入口卡在外；未注入真实渲染异常；单测/QA 覆盖。 |
| 34 | 配置 3 组/10 字段/10 Reset/无 dl | ✅ | `08-config.png`：发现范围/冲突与监视/高级与安全；10 字段 id 保留；10 个「重置」；根目录状态路径+技能数可见；配置区无 `<dl>`（初始 dl=0）；布尔文案重复见 P2-1。 |
| 35 | 配置提交/校验/Reset | ○ | 本轮未改配置（避免真实写）；源码 `ConfigSection.js` 有 blur/Enter 提交、Escape 恢复草稿、内联错误 `aria-invalid`/role=alert、字段级 pending；单测 14–17 通过。 |
| 36 | 根目录状态与 state.errors | ✅/○ | 根目录状态列表与缺失根文案存在（`rootsStatus`）；`state.errors` 实时为空（无异常根）；单测显示原始 errors 文案。 |
| 37 | 配置字段 Reset/保存反馈 | ○ | 单测 16 通过；源码字段状态 `config.fieldSaving/fieldSaved` 存在；未实时点击（避免写）。 |
| 38 | 双语键集合/文档数量/中文渲染 | ✅ | 源字典 en/zh 各 264 键、集合相等；`docs/copy-zh-en.md` 顶部 264、计数区 264 键且与源码完全一致（脚本核对）；页面中文渲染正常（全部实测截图）；宿主 detail/错误原文按设计保留在技术行（被拒示例见 `14-add-refused.png`）。 |
| 39 | 键盘 tabs/子导航/菜单 | ⚠️ | 主 tab ←→ 切换 + roving tabindex + aria-controls/labelledby（`tabArrow` 验证）；子导航 aria-current；chips/menu 键盘见 P1-1。 |
| 40 | aria-label/表单 label/反馈 role/焦点可见 | ✅ | 可见控件无未命名聚焦元素（`unnamed=[]`）；图标按钮有 `aria-label`（复制/关闭）；notice role=status/alert；banner role；错误块 role=alert；键盘 Tab 焦点环 2px 蓝色可见。 |
| 41 | 快捷键与焦点管理 | ⚠️ | tab 方向键通过；`/`、Ctrl/Cmd+Enter 未实现（P1-3）；Esc 删除确认/菜单失败、取消回焦失败（P1-2）；字段 Escape 恢复草稿代码存在。 |
| 42 | 390/768/1280/1440 无溢出、暗色、减少动效 | ✅ | 1280/1024/768/390 全部 `clippedCount=0`、`docSW=vw`、root 不溢出；390 MCP 动作行 268px + switch 44×32 在卡片内；768/390 截图 `res-*.png`；暗色截图 `dark-*.png`；reduced-motion CSS 存在（未开系统设置验证）。 |
| 43 | 回归/测试/变更清单 | ✅ | 外部证据：QA 全量门禁 24 suites 全绿、E2E sandbox 135/135、oneshot 140/140；UI 测试已对齐新文案（Edit/Remove/Show details/bulk 等）。 |
| 44 | 性能（139 技能/120 工具） | ○ | 实时沙箱 34 技能/4 服务器无法复核 139/120 规模；单测/基准/QA oneshot perf 覆盖；首屏默认仅组头（DOM 少）、工具渐进代码存在。 |

## 6. 体验亮点（建议保持）

- IA 改造成功：主 tab（技能/MCP）+ Skills 子导航（技能清单/冲突/发现配置），首屏从 6 个标题降为 1 个；搜索/根筛选宽度在所有表面固定（tab 表面 247px 不再 956px）；入口卡片永远可达，pages=[]/仅 mcp 兜底配置符合设计。
- 异常可理解性大幅提升：MCP 连接失败直接给红色提示行 + 宿主的真实 cause；只读横幅 + 全控件禁用；`restart-required` / 409 重试 / 结果未知 / 刷新失败均用清晰的中文状态文案且不误报成功；被拒表单保留输入并聚焦错误块。
- 行级操作常显、编辑直达、两步删除（首点不写）、复制目标/工具、工具列表限高滚动、未生效技能不再伪装成已关闭、单层表单、浅色/暗色/窄屏整体一致，DSH 原生感明显。

## 7. 复验计划（P1 修复后）

1. 运行本轮脚本 `review-sim.mjs` 的键盘段：期望 `menuOpen.activeRole='menuitem'`；ArrowDown+Enter 触发 `skill.bulk` 且菜单关闭；Esc 关闭菜单并回焦；`deleteConfirmEsc.confirm=false` 且 active 为 `删除: playwright`；`editCancelFocus`/`addCancel` active 为对应触发按钮。
2. 新增断言/手测 `/` 从标题聚焦当前搜索框（MCP tab 聚焦服务器搜索）；表单内 Ctrl/Cmd+Enter 提交（校验失败聚焦错误）。
3. 截图复验折叠组/行显示向右或向下 chevron、展开显示向下 chevron（与 aria-expanded 一致）。
4. 回归：24 suites + E2E 135/135 不降；重点回归未生效行、只读、被拒表单、两步删除不误发请求。
5. P2 中建议顺手修：P2-1、P2-2、P2-9、P2-4；其余进入下一迭代 backlog。

