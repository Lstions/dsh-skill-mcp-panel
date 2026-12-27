# 新技能管理台视觉/体验复验（skills-page-visual-review）

> 复验人：ui-designer（task-17）· 时间：2026-12-26 17:50–18:08 · 对象：`http://100.64.0.9:3090/` 新技能管理台（206 技能沙箱）
> 构建：截图基线 `lib/client.js` 298,143B @17:48；最终构建 298,849B @18:02（只读/MCP 收尾）上复跑了桌面目标/筛选 Tab/coarse 390/插件详情等关键探针。依据：`skills-page-product-spec.md`、`skills-page-concepts.md` + 3 张概念 SVG。
> 方法：真实 Chromium（`/usr/bin/chromium`）+ playwright-core，真实 206 状态只读浏览；写操作状态用 Playwright 路由 mock `/apply`（未写入沙箱、状态未变）；未生效/只读通过路由注入只读 state 截图；coarse 用 `hasTouch:true` 模拟；设置/冲突/批量/详情/错误态均真实交互；未修改任何实现代码/测试，未 git commit。
> 证据：`.sandbox/reports/skills-visual-review/shots/`（01–56 + final-default-1440/final-390，50+ 张）、`review.json`、`probe3.json`、`probe2.json`、`nav-probe*.json`（脚本同目录）。

## 1. 结论摘要

- **无 P0。主流程与视觉方向达成度高**：默认首屏 960 列平铺 206 技能（50 行，1440×1000 可见 10 行、≥8 行达标），健康摘要/状态分段/搜索高亮/详情/冲突预览/批量确认/通知撤销/设置模式/只读/未生效/亮暗均可用；1440/1280/768/390 零横向溢出、零 console/pageerror；四入口中 panel/plugins.tab/plugin detail/MCP 标题与宽度一致，入口卡已移除。
- **P1 = 7，P2 = 9。** P1 主要集中在移动端（390 卡片行多一行、全选消失、批量栏滚动后消失、命中区不足）与两处核心视觉/文案（亮色关闭开关几乎不可见、术语/文案偏离 PM spec、筛选态 Tab 超过 6）。均为低-中风险定点修复，建议修完 P1 后可交付用户审核；P2 记 backlog。
- **可交付判断：有条件通过**（无数据损坏/崩溃/主流程阻断）。若用户审核临近，建议至少先修 P1-1/P1-2/P1-3/P1-6；其余可同批或紧随其后。

### 必须修（P1 清单）

| ID | 问题 | 证据（当前实测） | 期望 / 建议 |
|---|---|---|---|
| P1-1 | **命中区不足**：桌面 <24×24，coarse 指针 <44×44 | 桌面：行复选/表头全选 16×16、名称按钮高 22（`box` 29×22）、通知关闭 20×20、撤销 32×22、链接按钮高 22；coarse（`(pointer:coarse)=true`，390）：复选 22×22、名称按钮高 36、状态/告警 chip 高 40、页头按钮高 36、显示更多高 36、批量按钮高 40；仅开关 44×44 达标。`probe3.json`、CSS `.skn_rowCheck/.skn_skillNameButton/.skn_buttonSmall` 等 | 保持视觉尺寸，扩大命中区：桌面 ≥24×24、coarse ≥44×44（label/伪元素/最小 padding；`.skn_rowCheck`/`.skn_selectAll` 与名称按钮、chip、通知按钮、批量按钮逐一覆盖）；AC-27 |
| P1-2 | **390 卡片行仍显示来源/分类第三行**，超出行规格 | 390 全部 50 行 `.skn_rowInlineSource` 可见（`inlineSourceVisible=50`），行高 108–109px，描述 2 行后又一行 `.hermes/skills · autonomous-ai-agents`；spec §4.1 要求 ≤500 第一行 名称+状态+开关、第二行描述 2 行、来源/分类隐藏（详情可见）。`30-skills-390.png`、`35-bulk-selected-390.png`、`review.json responsive[390_skills]` | `@container skn-page (max-width:520px)` 下隐藏 `.skn_rowInlineSource`（详情仍保留完整来源/分类）；行高回到约 2 行+内边距；AC-27 |
| P1-3 | **390 隐藏表头后“全选当前筛选结果（N）”消失且无替代入口** | `thead display:none`、`selectAllVisible=false`、`可见 aria-label 含“全选”控件=0`；390 只能逐行复选，无法批量全选 206（批量任务在手机端不可用）。`30-skills-390.png`、`probe3.json coarse` | ≤520 在工具条下方/列表顶部提供紧凑“全选当前筛选结果（N 个）”控件（复选/按钮，保留三态与 aria-label）；或保留一条响应式表头行；AC-09/10/27 |
| P1-4 | **390 批量栏滚动后消失**（sticky bottom 未生效） | 选中首行后批量栏 y=496（视口内）；滚动 760px 后 y=-264、`inViewport=false`；`position:sticky; bottom:0` 在列表上方正常流中不会钉底，挑选下方行时看不到“启用/关闭/清除”。`probe3.json bulkBefore/bulkScrolled`、`37/38`（脚本证据） | ≤520 改为 `position:fixed; bottom:0` + safe-area（或置顶 sticky top 并保持不与健康条重叠），确认条同位置替换；保证滚动选行时操作一直可见 |
| P1-5 | **筛选激活时 搜索→首行开关 = 7 次 Tab**（默认 6 次） | 默认：搜索→分类→来源→全选→行复选→名称按钮→开关（6 次 Tab）；筛选（输入 tita）后多出“清除筛选”停靠：搜索→分类→来源→清除筛选→全选→行复选→名称按钮→开关 = **7 次 Tab**（`filteredSeq` 8 个停靠含初始搜索框）。`probe3.json filteredSeq`，AC-25 | 保持每行 3 停靠与清除筛选可见的前提下使该路径 ≤6：建议把「清除筛选」移到搜索框之前 DOM（从搜索开始 Tab 不再经过）或改用搜索框内清除/在结果区提供清除（空态已有），由前端/PM 定；回归默认+筛选两态 Tab 计数；AC-25 |
| P1-6 | **亮色主题关闭开关几乎不可见** | off 轨道 `background:transparent` + 1px `border-l3` inset + 白色 thumb；白底截图中已关闭行开关像空白胶囊（agent-teams 关闭后、airtable 关闭后、sandbox-only-a 关闭/未生效行）；`12-notice-undo-1440.png`、`14-bulk-done-1440.png`、`07-detail-conflict-1440.png`、`22-ineffective-row-1440.png`，CSS `.skn_switchTrack` | 使用 Host tokens 给 off 轨道可见底色/边界（如 `bg-module-platform` + `border-l4`，thumb 保留对比），亮/暗两主题复核可辨识；开关视觉仍 36×20、命中 44 |
| P1-7 | **文案/术语偏离 PM spec（可见多处）** | ① 冲突说明：实际 `根目录顺序决定胜者；把想要的根目录排到前面即可改判。`，spec `先到先得：来源目录顺序决定胜者，排在前面的文件生效。`（“根目录”应为“来源目录”）；② error 策略说明实际 `策略为「error」时，该名字不会出现在目录中，调用方绝不会读到错的那份。`（裸 `error`/口语），spec `报错：同名技能不会出现在目录中，调用方不会读到错的那一份。`；③ 高级选项：实际 `Provider 名称`/`谁可以写入`/`同源`/`仅回环`/`监视文件变化`/`监视防抖（毫秒）` 及 hint，spec `提供方名称`/`写操作校验`/`同源（默认）`/`仅本机回环`/`文件监视`/`刷新延迟` 与对应 hint，并禁止主界面裸 `Provider`；④ 健康检查：实际 `技能文件无法读取：{path}`，spec `health.skippedSkill=技能文件无法读取，已跳过：{path}`；⑤ 搜索大结果提示实际 `请继续输入以缩小范围`，spec `继续输入可缩小范围`。`08-conflicts-1440.png`、`20-settings-1440(advanced).png`、`15-settings-top-1440.png`、`page.zh.js:72,73,130–135` | 按 PM spec §4.2/§4.3F/§9.2 精确同步 zh/en 文案键（含上述 5 组），改后跑 i18n/文案测试；AC-29 |

## 2. P2（打磨/待办）

| ID | 问题 | 证据 | 建议 |
|---|---|---|---|
| P2-1 | **桌面行高超出 spec 56–66px 且行高不齐**：1 行描述 61px、2 行描述 81px | `review.json default.rowHeights=[80.5,61,61,81,61,81,...]`，spec §4.1 行密度 56–66（名称/徽章 18 + 描述 2×20 + 内边距 8） | 与 PM 校准：要么压缩 2 行行内边距/线高至 ≤66，要么把 spec 行密度改为 61–81；当前 1440 首屏仍可见 10 行、AC-01 ≥8 通过 |
| P2-2 | **选中行 hover 时丢失选中蓝底**（CSS 特异性 `.skn_skillRow:hover` 高于 `.skn_skillRowSelected`） | `10-bulk-selected-1440.png` 第 2 行已勾选但显灰；`probe3.json selectedHover`：未 hover `8% business blue` → hover `rgba(38,49,72,0.06)` 灰色 | 将选中规则写成 `.skn_skillRowSelected, .skn_skillRowSelected:hover`（或提升优先级），保持选中/悬停可叠加 |
| P2-3 | **“已撤销”通知残留进入设置页**（并 sticky 覆盖在滚动内容上方） | `15–20-settings-*.png` 顶部仍显 `✓ 已撤销`（无撤销按钮）；`20-settings-advanced-1440.png` 随滚动 sticky 覆盖来源行上方 | 进入设置模式/离开技能清单视图时清除已结束通知（或不在设置页显示技能写通知）；保底不覆盖可操作行 |
| P2-4 | **9 个“恢复默认”按钮无区分性可访问名**（全部同名、无 aria-label） | `review.json advanced.resets` 9 个 `恢复默认` aria=null；`20-settings-advanced-1440.png` | 为每个 reset 增加 aria-label（含字段名，如 `恢复默认：最大深度`）；视觉可保持次要文本按钮 |
| P2-5 | **复制路径仅 `⧉` 图标、无可见文字/title，移动端与“复制技能名”换行相邻易混** | `07-detail-conflict-1440.png`（图标 + 复制技能名）；`31-detail-390.png`（复制路径图标换到下一行、紧贴“复制技能名”） | 用语义 copy SVG 或文字 `复制路径`/加 title；390 详情让复制路径与路径同行（或组内排列） |
| P2-6 | 空态同时出现工具条“清除筛选”与空态卡片“清除筛选”两个同名操作 | `06-empty-1440.png` | 可保留，但建议空态只保留一个主按钮（工具条次级可隐藏/合并） |
| P2-7 | 搜索 `a` 时高亮 392 个 `<mark>`、DOM 1681（spec §7 目标 ~≤1,200）；视觉噪音偏大 | `05-search-a-1440.png`、`review.json searchA={domNodes:1681,marks:392}` | 评估单字搜索的高亮/标记包裹策略（如仅高亮前若干或降级为整词匹配），并以 QA perf 门禁为准（默认 50 行 DOM 请 QA 附 AC-02/30 数据） |
| P2-8 | 详情“根目录”列路径断行位置不雅（`/home/.../dsh-` + `plugins/...`） | `07-detail-conflict-1440.png`、`23-ineffective-detail-1440.png` | 根目录字段跨两列或缩小字号/调整 `minmax` 比例，避免长路径在 dash 处断行（不阻断） |
| P2-9 | `settings.plugins.tab` 在当前宿主设置弹窗中不可达，未能验证 | 宿主设置弹窗左侧仅 `通用设置/模型/Agent 预设/远程连接`（`53-host-settings-1440.png`、`review.json hostSettingsNav`）；插件侧 `src/client/index.js` 已注册该 slot | 与宿主/QA 确认该入口在目标 DSH 版本是否暴露；若宿主不显示属宿主限制，建议在验收记录注明；其余三入口已实测一致 |

## 3. 已验证通过项（摘要）

- **默认 1440×1000**：根列 x=380 w=960；50 行、可见 10 行（首行 y=322）；表格 864px 列 44/472/118/170/60，表头与行同列对齐；描述 2 行截断（1 行 20px、2 行 40px，无横向溢出）；状态/来源/分类/开关对齐；健康 206/205/1/0，告警 1 冲突 + 1 无法读取（全量口径）；无“共 N 个技能”矛盾文本；无入口卡；无 console/pageerror；`docSW=1440`。
- **搜索/筛选**：`tita`→2 行，名称/描述 `<mark>` 高亮；`a`→50 行 + 结果较多提示；`zzzz`→空态含“清除筛选”；分类 `xag`→18 行；清除筛选恢复 50 行；健康计数按当前查询/分类/来源范围变化，告警不变；空态/搜索真正常用。
- **详情**：`tr.skn_detailRow > td[colspan=5]`，`aria-expanded` 正确，展开显示文件路径/复制路径/复制技能名、根目录、分类、高级信息（提供方/优先级）、模型/用户可调用、冲突摘要+查看冲突、关闭未生效解释；无冲突行无 chip；390 详情单列无溢出（高 347px）。
- **冲突**：卡片、策略行、生效/被覆盖、路径与复制；预览（非 modal）含新胜者/不影响其他/全局顺序提示/当前第 3 位（无 `#N`）；默认焦点取消，Esc 关闭回焦“改用此文件”；无横向溢出。
- **批量/通知/撤销**：批量栏位于工具条（240–272）与表格（342+）之间（y=284）；已选 2 / 当前筛选 206，启用（0）aria-disabled，关闭（2）；确认条同位置替换、默认焦点取消、Esc 回焦关闭所选；成功单条通知位于页头与 tabs 之间（y=98），焦点留开关，通知 `✓ 已关闭「agent-teams」` + 撤销/×；撤销后 `已撤销`、计数恢复；批量成功后焦点落撤销按钮，选择清空；只读态写控件全禁用且有横幅。
- **设置模式**：h2 来源与设置 + ← 返回技能，tabs/子导航/触发按钮隐藏；区块顺序 健康检查→来源目录→发现规则→同名冲突→页面入口→高级折叠；健康错误本地化+原始信息折叠+复制路径；来源编辑器无效路径红框+错误（行数不变）、上移出现未保存条（保存/取消）、取消还原；高级 9 个恢复默认（符合 MVP 显示口径）；返回回技能清单且焦点回“来源与设置”。
- **未生效/只读**：搜索 sandbox-only-a 注入未生效：徽章“关闭未生效”、告警“1 个关闭未生效”、行内无说明行、详情解释正确、开关 aria-label“取消关闭「sandbox-only-a」”；只读：横幅 role=status、50/50 开关 disabled、50/50 行复选 disabled、无溢出。
- **响应式**：1280 根 x=300 w=960；768 根 x=56 w=712（宿主折叠侧栏），来源列隐藏并转入名称下 meta、650.6 表格无横向溢出、可见 8 行；390 卡片行 grid 布局、名称+状态+开关/描述可读、工具栏两行、健康条两行、无横向溢出（`docSW=390`）；390 冲突/设置/详情无溢出。
- **亮暗/对比度**：暗色 body bg rgb(21,21,23)、文字 249,250,251；实测对比度：浅色标题 18.9、副标题/描述 5.8、code 5.36、状态 chip 17.46；暗色标题 17.45、副标题/描述 12.11、code 8.03、状态 chip 11.57（≥4.5:1）；亮暗仅 Host tokens、无颜色字面量（源码/浏览器未见硬编码色）；暗色冲突/设置视觉一致、可读。
- **键盘/焦点**：`/` 从页面标题聚焦搜索；状态 radiogroup ArrowRight 切换并过滤且单 Tab 停靠；搜索/分类/来源/复选框/名称按钮/开关 focus ring 可见（2px business 蓝）；菜单确认/预览 Esc 行为正确；默认 搜索→首行开关 6 次 Tab。
- **入口一致性**：panel（H1+副标题+按钮/页 tabs）→ 技能/MCP；plugins.tab（`.skn_pageTab`，无大标题、仅副标题、960 列、按钮、无入口卡）；plugin detail（见 `52-entry-plugin-detail-1440.png`：宿主插件标题/描述 + 设置/概述 tabs + 嵌入组件“来源与设置/刷新”按钮行，无重复 H1/副标题/入口卡）；MCP 页保留 H1 一次、设置按钮可达、无入口卡；从 MCP 进设置显示“← 返回 MCP”，返回后聚焦触发按钮且选中 tab 为 MCP。

## 4. 证据索引（`.sandbox/reports/skills-visual-review/`）

- 数据：`review.json`（默认/搜索/详情/冲突/批量/通知/设置/只读/未生效/响应式/暗色/入口/MCP/对比度）、`probe3.json`（桌面目标、筛选 Tab 序列、coarse 390、移动滚动/全选/悬停）、`probe2.json`、`nav-probe*.json`。
- 截图 `shots/`: `01-skills-default-1440.png`、`02-focus-search-1440.png`、`03-focus-switch-1440.png`、`04-search-tita-1440.png`、`05-search-a-1440.png`、`06-empty-1440.png`、`07-detail-conflict-1440.png`、`08-conflicts-1440.png`、`09-conflict-preview-1440.png`、`10-bulk-selected-1440.png`、`11-bulk-confirm-1440.png`、`12-notice-undo-1440.png`、`13-notice-undone-1440.png`、`14-bulk-done-1440.png`、`15-settings-top-1440.png`、`16-settings-sources-1440.png`、`17-settings-source-invalid-1440.png`、`18-settings-dirty-1440.png`、`19-settings-health-open-1440.png`、`20-settings-advanced-1440.png`、`21-after-settings-back-1440.png`、`22-ineffective-row-1440.png`、`23-ineffective-detail-1440.png`、`24-readonly-1440.png`、`30-skills-{1280,768,390}.png`、`31-detail-{768,390}.png`、`32-conflicts-{768,390}.png`、`33-settings-{768,390}.png`、`34-settings-sources-390.png`、`35-bulk-selected-390.png`、`36-bulk-confirm-390.png`、`40-dark-skills-1440.png`、`41-dark-conflicts-1440.png`、`42-dark-settings-1440.png`、`50-plugins-page-1440.png`、`51-entry-plugins-tab-1440.png`、`52-entry-plugin-detail-1440.png`、`53-host-settings-1440.png`、`55-mcp-page-1440.png`、`56-mcp-settings-1440.png`、`final-default-1440.png`、`final-390.png`。

## 5. 限制与后续

- 写操作状态用 `/apply` 路由 mock（不改沙箱）；read-only/ineffective 用 state 路由注入；真实沙箱状态保持 206/205/1/0。
- 截图基线为 17:48 构建；18:02 最终构建（只读/MCP 收尾）复跑了 desktop/coarse/筛选 Tab/插件详情等关键探针；`24-readonly-1440.png` 为 17:48 构建，18:02 构建的只读/MCP 修复以 lead/QA 门禁为准（本轮未见只读/MCP 视觉回归，只有 `settings.plugins.tab` 宿主弹窗不可达这一环境限制）。
- 本轮未重跑 axe 全量、未测真机粗指针/屏幕阅读器；建议 P1 修复后做一次 390 coarse + 亮暗回归和 axe 抽检。
- 结论（初检）：**有条件通过**；修完 P1（尤其 P1-1/2/3/6）即可交付用户审核，P2 进 backlog。

---

## 6. 复验记录（冻结构建 302,838B @18:11:36）

> 复验时间：2026-12-26 18:14–18:19 · 对象：`lib/client.js` **302,838B @18:11:36**（前端冻结版） · 方法同 §1（真实浏览器 + `/apply` mock；coarse 用 `hasTouch:true` 390 模拟；未改沙箱/代码）。证据：`.sandbox/reports/skills-visual-review/recheck.json`、`recheck2.json`、`probe3.json`（旧基线）、`shots/r-*.png`。

### 6.1 P1 逐项复验

| P1 | 状态 | 复验证据（18:11 冻结构建） |
|---|---|---|
| P1-1 命中区 | **基本关闭，1 处残留（R1）** | 桌面：行复选 24×24、表头全选 24×24（可见）、名称按钮高 24、图标按钮 28×28、通知撤销 44×24、关闭 28×28、详情复制路径 28×28、复制技能名高 24、查看冲突高 24、批量/页头/链接 ≥24；coarse 390：名称按钮 44、开关 44×44、状态/告警 chip 44、页头按钮 44、显示更多 44、批量按钮 44、compact 全选 label 350×44、通知按钮按 CSS 44；**残留：行复选框在 coarse 下实测 `26×26`（`padding:0px`、`box-sizing:content-box`，rect 26×26；CSS 写了 `padding:9px;box-sizing:content-box` 但 Chromium 渲染框仍 26×26，且无 label/可点击单元格包裹）**，未达 ≥44 |
| P1-2 390 卡片行隐藏来源/分类 | **关闭** | `inlineSourceVis=0`（50 行均隐藏），详情仍保留 `根目录`/`分类`（`recheck.mobileDetail`）；`r-08-390-detail.png` |
| P1-3 390 紧凑全选 | **基本关闭，1 处残留（R2）** | `.skn_compactSelectAll` 显示（350×44，`aria-label=全选当前筛选结果（206 个）`）；点击后选中 206 个名称（DOM 50 行选中、bulk 栏 `已选 206 / 当前筛选 206`），全选后 checked=true；**残留：仅选 1 行时 compact 复选框 `checked=false, indeterminate=false`**（代码只给表头 `.skn_selectAll` 绑定 ref/effect，未绑定 compact 输入） |
| P1-4 390 批量栏 | **关闭** | fixed bottom：选中后 bar x=0,y=749,w=390,h=95（vh=844）；滚动 700 后仍在 y=749–844；确认条 y=675–844；默认焦点取消（`skn-bulk-cancel`）；`r-05/r-06/r-07` |
| P1-5 筛选态 Tab ≤6 | **关闭** | 「清除筛选」DOM 已移到搜索框前（order：清除筛选→搜索→分类→来源）；默认 6 Tab、筛选（tita）6 Tab；序列：搜索→分类→来源→全选→行复选→名称按钮→开关；`recheck.defaultTabs=6, filteredTabs=6` |
| P1-6 亮色关闭开关 | **关闭** | off 轨道 `label-primary 18%` 底 + `42%` 内描边；亮色 track `rgba(15,17,21,0.18)`/暗色 `rgba(249,250,251,0.18)`；thumb 亮 255/暗 173,178,184；`r-09-light-off-switch.png`/`r-09-dark-off-switch.png` 可见 |
| P1-7 术语/文案 | **关闭（实质）** | 冲突卡片：`先到先得：来源目录顺序决定胜者，排在前面的文件生效。`；i18n：`conflicts.explain.firstWins/error`、`config.watch=文件监视`、`watchDebounceMs=刷新延迟（毫秒）`、`providerName=提供方名称`、`writeAccess=写操作校验`、`同源（默认）`/`仅本机回环`；高级展开文本已核对（`recheck2.advanced`）；health 文本含“已跳过”；searchBroad“继续输入可缩小范围”；page.zh/en 各 388 键、copy doc 388。微小差异见 P2-10 |

### 6.2 残留（需收尾）

- **R1（P1 级残留）**：coarse 指针下 390 行复选框命中区 26×26（实测 rect；父 TD 44×32 但无 label/onClick）。建议用 `<label>` 包裹（label 宽高 ≥44）或在 coarse 下用 `appearance:none` + 可见盒 26×26 + padding/伪元素把命中区扩到 44×44；复测行首 44×44。
- **R2（P1 级残留）**：390 紧凑全选框在部分选中时没有 `indeterminate` 三态（选 1 行 → checked=false、indeterminate=false；表头 `.skn_selectAll` 有 ref 但 compact 输入没有）。给 compact 输入同样绑定 ref + `el.indeterminate = someSelected` 和/或 `aria-checked=mixed`；复测 0/部分/全选三态。
- P2 进展：`a` 搜索 0 个 `<mark>`（DOM 1292）、选中行 hover 保持蓝底（8%→12%）、成功通知不常驻技术详情（`tech=false`）已确认修复；空态指向来源与设置、nearer-layer 本地化未在本轮单独复测（代码/文案已由前端自测）。
- 回归：1440/390 `docSW=vw`、50 行默认、无 console/pageerror（base/mobile/off 检查均为空）；设置/冲突/详情/通知关键路径保持；未发现新增回归。

### 6.3 最终结论（给 lead）

- **P1 关闭情况**：P1-2、P1-4、P1-5、P1-6、P1-7 **全部关闭**；P1-1、P1-3 **功能与绝大部分已关闭，仅剩 R1（coarse 行复选命中区 26×26）与 R2（compact 全选缺 indeterminate）两处低风险残留**。
- **可交付判断：有条件可交付**——请前端在用户审核前用极小改动修掉 R1/R2（均为 CSS/一个 ref 级别，预计数分钟；修完我可 5 分钟内复测）；若用户审核时间不可延后，两处可作为已知小项记录（不影响主流程/数据/核心批量全选与撤销）。
- P2 剩余（不阻断）：行高 61–83 vs spec 56–66；已撤销通知残留进设置页；9 个恢复默认无 aria-label 区分；复制路径图标 `⧉`/390 换行；空态重复清除筛选；健康文案顺序/key 名（`health.unreadable` vs `health.skippedSkill`，语义已含“已跳过”）；`searchBroad` 分号/逗号；`settings.plugins.tab` 宿主弹窗不可达；详情根目录断行。

### 6.4 R1/R2 二次复验（最终构建 303,853B @18:18:42）

> 复验时间：2026-12-26 18:20–18:22 · 对象：`lib/client.js` **303,853B @18:18:42**（最终冻结）· 证据：`.sandbox/reports/skills-visual-review/recheck3.json`、`shots/r-12-390-partial-tristate.png`、`r-13-390-all-selected.png`、`r-14-final-default-1440.png`。

- **R1（coarse 行复选命中区）关闭**：`.skn_checkHit` label 包裹行复选/表头全选；桌面 label 28×28、input 24×24（≥24）；coarse 390 label **44×44**、input 24×24；在 label 内距角 2px（输入框外）真实点击 → 行选中（`rowChecked=true`，已选 1），命中区有效。桌面 header label 28×28、aria「全选当前筛选结果（206 个）」、aria-checked=false。
- **R2（compact 三态）关闭**：coarse 390 选 1 行后 compact 输入 `checked=false, indeterminate=true, aria-checked=mixed`；表头（隐藏）`indeterminate=true, aria-checked=mixed`；点 compact label 全选后 compact/header 均 `checked=true, aria-checked=true`、已选 206、bulk 栏 `已选 206 / 当前筛选 206`；再点全不选：均 false、0 选中、批量栏消失；再次点行复选角 → 两处 mixed。三态 0/partial/all 与 aria 全部正确。
- **回归**：默认 1440 根 960、50 行、首行 y=325、`docSW=1440`；390 `docSW=390`；`errs=[]`（无 console/pageerror）；紧凑全选 label 350×44、批量栏 fixed bottom 与确认条、来源隐藏、off 开关等此前修复保持。
- **最终结论（更新）：可交付用户审核。** 全部 P1（P1-1..P1-7）已关闭，无 P0、无新增回归；P2 清单仍记 backlog（不阻断）。建议 lead 可按此放行用户审核；后续若再改构建，请重跑 `recheck.mjs` + `recheck3.mjs`。

