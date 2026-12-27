# 技能页顶部 Chrome 专项重构概念（skills-page-chrome-concepts）

> 作者：ui-designer（task-20）· 2026-12-27 · 树：tree-aefbc5e126367dd3 · 产品规范：product-manager（task-19）`docs/design/skills-page-chrome-redesign.md`（已落盘，最终行为/验收以 PM 为准；本文补充视觉、线框、精确尺寸与实现注意点）。
> 输入：用户反馈「菜单栏 技能 MCP / 技能清单 冲突 / 全部 已启用…这部分 UI 设计的不好，空间利用率低、上下紧密，看看怎么重构优化」；lead 裁决与 PM 最终规格：**Row1 包含状态分段**（h1+tabs+子导航+状态计数+来源与设置/刷新；Row2=⚠N+搜索 flex+分类+来源）；B 左筛选栏对照。
> 产物：本文件 + `skills-page-chrome-a-workbench.svg`（主方案：1440 两行、宽度分配、390 三行、冲突/MCP/设置变体、popover/筛选面板/bulk 批注）+ `skills-page-chrome-b-rail.svg`（对照：单行顶栏+左栏）。不改实现/测试/不 commit；仅 Host tokens、React-only、5 slot、locale 成对。

## 0. 现状实测（2026-12-27，206 技能；1440/1280/768/390 + 暗色）

真实 Chromium + `getBoundingClientRect`（脚本/截图临时存 `/tmp/chrome-audit/`）：

| 指标 | 1440 / 1280 | 768 | 390 | 暗色 1440 |
|---|---|---|---|---|
| 内容列 | 864px（root 960, x=380/300） | 651px（root 712） | 350px（root 390） | 864px |
| head（h1+副标题+按钮） | 50px（副标题 18px，按钮 28px） | 50 | **100**（按钮换行） | 50 |
| 主 tabs | 41px；已用 **71px**，右空 **771px** | 41；空 557 | 41；空 263 | 同 1440 |
| 子导航 | 33px；已用 **102px**，右空 **744px** | 33；空 530 | 33；空 230 | 同 1440 |
| 健康条 | 36px（状态组 299 + 告警 238 = 537/864；右空 ~327） | 36 | **72**（两行） | 36 |
| 工具栏 | 32px（搜索 360 固定 + 2×190 = 740/864；右空 100） | 32（搜索 247） | **76**（搜索一行+两 select 一行） | 32 |
| 表格前 chrome（h1 顶→thead 顶） | **256px**（root 顶→表顶 284px） | 256 | 表格无 thead；首行 y=**502**；root 顶→首行 **434px** | 256 |
| 间距（head→tabs / tabs→subnav / subnav→health / health→toolbar / toolbar→thead） | **20 / 20 / 0 / 12 / 12** | 同 | 20 / 20 / 0 / 12 / 12 | 同 1440 |
| 首屏可见行（1440×1000 / 1280×800 / 768×1024 / 390×844） | 10 / 7 | 8 | **4** | 10 |
| 横向溢出 | 0 | 0 | 0 | 0 |

**诊断**：4–5 条全宽横带（副标题/标题/两层导航/健康/工具栏）→ 256px（390 434px）；水平利用 10%–38%（tabs 空 89%、subnav 空 86%、heading 中间空 528px）；纵向间距 20/20/**0**/12/12 既松又紧；冲突数重复（子导航 + 健康 chip）；搜索固定 360 而右侧空 100；390 首屏仅 4 行。

## 1. 目标与原则

- **双行工作台栏（≥640）**：Row1=导航带（标题+主 tabs+子导航+状态分段+操作），Row2=工具带（告警+弹性搜索+分类+来源）；去掉副标题、去掉整宽下划线与健康条容器；冲突数只在子导航；表格前顶部 **128px**（现 284px，-55%），搜索成为唯一弹性主控件。
- **390 三行**：Row1（tabs+子导航+44×44 图标操作）→ Row2（⚠+搜索+筛选）→ Row3 44（状态分段横滚 + 紧凑全选 44×44）；分类/来源进筛选面板；顶部 **≤180px**（20+44+8+40+6+44+12=174；+root 48 ≈222 表顶）、Tab 6、首屏 ≥6 行。
- **最终选择（回应 lead/PM 裁决）**：采用 **Row1 含状态分段**（不是 Row2 放状态）；我原先 Row2 状态方案仅作备选记录（会挤压搜索至 ~61–234px 且 768 折行，已否决）。
- 视觉层级：Row1「我在哪」（18px h1 > 一级分段 tabs > 二级文字子导航 > 轻量状态分段）；Row2「怎么找」（搜索最重 > 筛选 > 告警小徽章）；表格主体。
- 能力全保留：主 tabs 2 个（pages 驱动、roving）、子导航 aria-current、状态计数口径、搜索/分类/来源/清除筛选、告警 popover、来源与设置/刷新、冲突/MCP/设置模式、bulk/通知、全选三态（含 390）。
- 间距阶梯 4/8/12/16/20；仅 Host tokens；桌面 ≥32–36 高、coarse ≥44；亮暗同构；无新后端/依赖。

## 2. 概念 A（主方案，推荐；PM 已采纳）：双行工作台栏 Two-row Workbench

线框：`skills-page-chrome-a-workbench.svg`。

### 2.1 桌面（内容 864；≥860 容器；1280/1440 同）

```
header.skn_chrome（sticky P1；实底；高 44+8+44=96）
┌ Row1 导航带 44px（padding 6 0，控件 32）─────────────────────────────────────────────┐
│ 技能与 MCP 管理 │ [技能|MCP] │ 技能清单 冲突① │ [全部206 已启用205 已关闭1 未生效0]  [来源与设置][刷新] │
└──────────────────────────────────────────────────────────────────────────────────┘  ← 8
┌ Row2 工具带 44px（padding 4 0，控件 36）─────────────────────────────────────────────┐
│ [⚠ 2] [🔍 搜索名称、描述、分类、来源或路径 ……………………………… flex] [全部分类▾ 144] [全部来源▾ 152] │
└──────────────────────────────────────────────────────────────────────────────────┘  ← 12
┌ 表格（原生 table；thead 1px 底线；无整宽带）────────────────────────────────────────┐
│ ☐ 技能 …                                         状态   来源·分类      开关          │
│ 行…（1440×1000 首屏约 10 行；行高 81 不变；12 行需行高降到 ~68 属 P2）            │
```

- **Row1 44px**（`data-skn-nav-band`；DOM 顺序 = 视觉：h1 → 主 tabs → 子导航 → 状态 → 操作）：
  - `h1` 18/24·600：**仅 panel 且容器 ≥860 可见**；`<860` 改 `sr-only` 保留标题语义；tab/detail 无可见 h1（sr-only h1）；**副标题移出可见界面**（保留 `aria-describedby` 的 sr-only 文本，文案键可保留/删除按 PM）。
  - 竖分隔 1px×18 `border-l3`（muted，左右 8）；**主 tabs**：`role=tablist aria-label=页面`，2 个 `role=tab`（技能 | MCP），**胶囊分段控件**风格（包裹 `bg-module-platform`/透明 + 32 高；active 为 `bg-layer-1` 小胶囊 + 0.5px `border-l3` + 600；inactive secondary），宽约 84–100，单行 32；保留 ←→/Home/End roving。**不再用整宽下划线**，与子导航视觉区分。
  - **子导航**：`nav aria-label=技能子视图`，2 个 button（技能清单 | 冲突 + 数字胶囊 1；13/20·600/500，32 高；active = 文字 primary + **2px business 短下划线**仅文字宽；count 只显示数字，aria-label `N 处同名冲突`；`aria-current`）；总宽 ~110–136；仅在 skills 页显示。
  - **状态分段**（仅技能清单视图；冲突/MCP 不显示）：`role=radiogroup aria-label=按状态筛选`，4 项（全部 206 / 已启用 205 / 已关闭 1 / 未生效 0；aria-label 未生效=`关闭未生效 0`）；**紧凑**：组 padding 2px、chip padding 3px 8px、font 12/18、gap 2；组高 28 垂直居中（外层 32 命中），整组 **240–260px**；active chip `bg-module-platform` + 600；单 Tab 停靠 + ←→↑↓/Home/End；计数口径不变（query+category+source 范围，不含 status；三态和=全部）。不再包 36px 健康条容器。
  - 弹性 spacer；**操作**：`[来源与设置]`（32 高，~80，aria-label/文本；可选 ⚙ 图标）、`[刷新]`（32 高，~44）；gap 8；容器 640–699 收为 36×36 图标按钮（aria-label 不变）；<640（390）44×44 图标。
  - **宽度（864）**：h1 150 + tabs 100 + 子导航 136 + 状态 250 + 操作 131 + 4×8 gap = **799（92.5%）**；余 ~65 为弹性 spacer（无稀疏整宽带）。容器 700–859 隐藏 h1 → ~660/804（82%）；640–699 隐藏 h1+图标操作 → ~600/651（92%）。
  - 冲突子视图：Row1 仍 h1（panel≥860）+ tabs + 子导航（冲突 active）+ 操作；无状态分段。MCP：h1 + tabs（MCP active）+ 操作；无子导航/状态。设置模式：Row1 仅 `← 返回{技能|MCP}` + `h2 来源与设置` 18/24 + spacer + 刷新；无 tabs/子导航/状态/设置按钮自身；无 Row2。
- **Row2 44px**（`data-skn-tool-band`；padding 4 0；控件高 36；gap 8）：
  - **告警按钮**：`⚠ N`（`data-skn-alert-button`；N>0 渲染，N=0 不占位；约 44×36 视觉/coarse 44×44；aria-label `N 个需要关注的问题`；`aria-haspopup=menu`、`aria-expanded`、`aria-controls=skn-alerts-popover`；N=未生效 + 不可读取(skipped+more) + 其他非 MCP 发现错误 + 缺失来源目录；**不含冲突**，也不含 MCP inventory）。点击开 **非 modal popover**（`role=menu`，`role=menuitem` 按钮；锚定下方 8px；宽 320–360，最大高 360 滚动；项=文案+计数+动作：skipped/other→`openSettings(health)`、missing-root→`openSettings(roots)`、ineffective→技能页 `setStatus(ineffective)`；打开焦点到首项，↑↓/Home/End，Esc/外点/再点按钮关闭并回焦按钮；不 trap 焦点）。
  - **搜索**：`flex:1 1 240px; max-width:none`；实际 ≈**506px**（44+搜索+144+152+3×8=864）；`type=search` id `skn-skills-search`；placeholder 不变；`/` 聚焦；原生 ×；高亮/相关度/limit 不变；**当前 360 固定 + 右空 100 → 变为吃满全部剩余**。
  - **分类 select** 144（140–150）×36；**来源 select** 152（150–160）×36；aria-label 保持；选项/计数/完整路径 title/内置 root 行为不变。
  - **清除筛选**（PM 定稿；仅任一筛选非默认时）：**DOM 与视觉都在搜索之前**——有筛选时 `[⚠][清除筛选][搜索][分类][来源]`，隐藏时 `[⚠][搜索][分类][来源]`；按钮 ~64–72×36 ghost 文本，aria-label 用现有 `skills.filters.clear`；**不放进 `[role=search]` 表单内、不改变 Enter 提交语义**；可见时搜索 **≈434**（506−72，仍 ≥420），隐藏时 ≈506；因 DOM 在搜索前，筛选激活时从搜索到首行开关仍 **6 次**（分类→来源→全选→行复选→名称→开关）。
  - Row2→表格 gap 12（工具带底→表头顶）；无 bulk 时 chrome 顶部占用：root padding-top 20 + 44 + 8 + 44 + 12 = **128px**（AC-C1 ≤130）；首行 y≈20+44+8+44+12+表头 37 ≈ 165（1440×1000 可见约 10 行；PM 目标 ≥10）。
- **批量栏/通知**：bulk bar 仍在 Row2 下方、表格上方（`[data-skn-bulk]`；仅 selected>0）；出现时 ToolBand→bulk **8±1**、bulk(46)→表格 **12±1**；确认条原位；通知条在 Row1 上方/内容顶部 sticky，占位时推开 Chrome（PM 建议通知非 sticky 或关闭后 Chrome 吸顶为 P1 决定）；不改变批量/撤销/焦点逻辑。
- **视觉 token/排版**：h1/h2 18/24·600；tabs 13/20·500/600；子导航 13/20；状态 12/18；Row1/2 操作按钮 13/20；搜索/select 13/20·36；告警 12/18；胶囊 radius-md 8/999；边框 `border-l3/l4`；背景 `bg-layer-1/2`、`bg-module-platform`；active/焦点 business；告警 warn 10% 底/35% 边/55% 混色文字；暗色自动翻转。无整宽行分隔线；仅 Row2→表格可用 1px `border-l3` 或表头底色（二选一）；Row1/2 无卡片阴影；popover `elevation-prominent`；reduced-motion。

### 2.2 响应式（按容器 `skn-page` 宽度；PM §2.3/AC-C1–C5）

| 容器 | Row1 | Row2 | 其余 | 顶部高度 | 首屏 |
|---|---|---|---|---|---|
| ≥860（1440/1280 面板、960 tab） | h1（18px）+ tabs + 子导航 + 状态 + 文字操作 ≈800–810/864（93–94%） | ⚠44 + 搜索 **~506** + 分类 144 + 来源 152（一行 44，100%） | bulk 46；通知按需 | **128** | ≥10（批量 ≥9；1440 约 10 行） |
| 700–859（plugin detail 852；内容 ~804） | h1 **sr-only**；tabs + 子导航 + 状态 + 文字操作 ≈660/804 | ⚠ + 搜索 **~446** + 分类 144 + 来源 152（一行） | 同左 | 128 | ≥10 / ≥8 |
| 640–699（768 内容 651） | h1 sr-only；tabs + 子导航 + 状态 + **图标操作 36×36**（≈600/651，不折行） | ⚠ + 搜索 **~293** + 分类 144 + 来源 152（固定 358，一行） | 同左 | ≤140（PM 128） | ≥8（现 6） |
| <640（390 内容 350） | h1 sr-only；tabs + 子导航 + 图标操作 44×44（一行 44） | Row2 40：⚠44 + 搜索 flex **~230** + `[筛选]`（~60，显示活动数 `筛选 · 2`）；清除筛选在筛选面板内 | Row3 44：状态分段横向滚动（flex 占满、单 Tab 停靠、不换行）+ **紧凑全选 44×44 右端**（三态 indeterminate/aria-checked mixed/true/false，aria-label `全选当前筛选结果（{N} 个）`，`data-skn-select-all-compact`）；<640 表头全选隐藏、同一时刻只有一个可见全选；分类/来源进筛选内联面板（非 modal，Esc 关闭回焦，含清除筛选） | **≤180**（20+44+8+40+6+44+12=174；root 48 → 表顶 ≈222） | ≥6（现 4） |

- **390 细节**：Row1 350 宽排布：tabs 胶囊 ~84（技能/MCP；padding 4px 8px/12–13px）+ 8 gap + 短分隔 + 子导航 12px（技能清单 ~52、冲突+数 ~50）= ~102 + spacer + 图标 44+44 + 6 gap ≈ **284–300 <350**，不折行；若仍紧：图标压 40、子导航 12px/冲突仅数字 badge（PM 允许）。h1 在所有 <860 一律 sr-only（不增行）。
- **390 Row2**：alert 44（图标+数字）、搜索 flex（~230）、筛选按钮 ~60（44 命中；aria-expanded/controls）；活动筛选数按 PM（分类/来源/搜索/状态非默认计数）；点击打开 `FiltersPanel`（`role=region`；分类 select + 来源 select + [清除筛选]；非 modal；插在 Row3 下方、表格上方，不遮列表，展开时把列表下推约 96–112；变更即时过滤+清选择；不自动关闭；Esc/点外/再点筛选按钮关闭并回焦）。
- **390 Row3（44px，PM 定稿）**：状态分段横向滚动（flex 占满、`overflow-x:auto`、不换行、单 Tab 停靠、chips 44 命中）+ **紧凑全选**（右端 44×44；三态 `indeterminate` + `aria-checked=mixed/true/false`；aria-label `全选当前筛选结果（{N} 个）`；`data-skn-select-all-compact`；<640 表头全选隐藏，同一时刻仅一个可见全选；与表头共用选择逻辑：全选当前筛选 N 含未渲染、作用域变化清空、刷新取交集）。不再另起全选行。
- **390 批量栏**：选中后批量栏仍在 Row2 下方原位渲染（375/390 现实现为 fixed bottom + safe-area 的 P1 修复保持；不占 Chrome；如有冲突以 PM/现有 P1 验收为准）；通知 sticky 顶部；详情/冲突/设置：详情展开行内；冲突 Row2=搜索+共 N 处；设置 Row1 only。
- **390 Tab（PM 定稿）**：从搜索起 **6 次**：筛选按钮 → 状态 radiogroup → 紧凑全选 → 行复选 → 名称 → 开关（AC-C10 已更新）；状态在 Row3 视觉/顺序中位于筛选按钮之后、紧凑全选之前。

### 2.3 冲突 / MCP / 设置 / 四入口

- **冲突视图**：Row1 = h1（panel≥860）+ tabs + 子导航（冲突 active）+ 操作（无状态）；**Row2** = `#skn-conflicts-search`（flex 占满）+ `共 N 处同名冲突`（右对齐，13/18 secondary）；无告警/分类/来源；卡片/预览/撤销不变；Row2→卡片 gap 12。
- **MCP 页**：Row1 = h1 + tabs（MCP active）+ 操作（无子导航/状态）；**Row2** = MCP 搜索（flex）+ MCP 状态分段（全部/已连接/需要关注/已关闭，radiogroup 单停靠；沿用 `mcp.filter.*`）+ `N 个服务器`；现有卡片上方工具条合并到 Row2（添加/导入动作保留在合适位置或卡片工具行，最终以 PM/MCP 回归为准）；不新增入口卡。
- **设置模式**：`header.skn_chrome` 仅 Row1：`← 返回技能/返回 MCP` + `h2 来源与设置` 18/24 + spacer + 刷新；无 tabs/子导航/状态/Row2；返回记忆来源页/回焦触发按钮；健康检查/来源目录/发现规则/同名冲突/页面入口/高级/草稿守卫全部不变。
- **四入口**：panel：可见 h1（≥860）；`plugins.tab` / `plugins.detail.section`：h1 sr-only（不可见；宿主已有插件标题）、Row1 从 tabs 起；旧 `settings.plugins.tab`：同 tab/设置模式；全部 960 列、无入口卡、无重复标题。

### 2.4 键盘、焦点、ARIA（PM §6）

- **DOM 顺序 = 视觉顺序（≥640）**：h1 → 主 tabs（roving 1 停靠）→ 子导航按钮（2）→ 状态 radiogroup（1，roving）→ 来源与设置 → 刷新 → ⚠ 按钮 → **清除筛选（DOM 在搜索前，仅激活时显示；不放进 role=search 表单）** → 搜索 → 分类 → 来源 → 表头全选 → 行复选 → 行名称 → 行开关；**从搜索起：分类→来源→全选→行复选→名称→开关 = 6**（默认与筛选激活均 6；清除在搜索前不增加停靠）。**390**：搜索 → 筛选按钮 → 状态 radiogroup → 紧凑全选 → 行复选 → 名称 → 开关 = **6 次**（PM 定稿）。
- **语义**：tabs（`role=tablist` 2 个 `role=tab`，`aria-label=页面`）与子导航（`nav aria-label=技能子视图`）仍为两个独立组；状态 `role=radiogroup aria-label=按状态筛选` + `role=radio` + aria-checked；告警 `role=menu` + `role=menuitem`（或 list+buttons），aria-haspopup/expanded/controls；筛选 `aria-expanded/controls`；面板 `role=region aria-label=筛选`；仅技能清单显示状态；标题层级 panel h1 / 其他 sr-only h1 / 设置 h2；无跳过层级。
- **焦点**：`/` 聚焦当前搜索（冲突→冲突搜索；设置不劫持）；告警打开焦点到首项、Esc/外点回焦按钮；筛选面板 Esc/关闭回焦筛选按钮；状态方向键；`aria-controls` 仅目标存在时；确认/预览/设置返回/保存/来源移除/通知撤销等既有焦点规则全部保留。
- **命中**：桌面 Row1 控件 32、Row2 36、告警 36（≥32 高）、状态 28 视觉/32 命中；coarse ≥44×44：tabs/子导航/状态 chip/告警/搜索/select/筛选/全选/操作图标/面板控件；保持已修 P1（行复选 label 44、off 开关对比、compact 全选三态、bulk fixed bottom 等）。
- **亮暗**：仅 `--dsw-alias-*`/color-mix 派生；sticky 背景实底（`bg-layer-1/2` 不透明）避免穿透；亮暗截图复核；对比度正文/次文/状态/告警沿用已验证组合（≥4.5:1）。

### 2.5 优缺点（A）

- 优点：直接消除 5 条稀疏横带与 0px 贴边；Row1 利用率 93–94%、Row2 100%、搜索 506（现 360+右空 100）；顶部 128px（-156px），1440 首屏 ≥10 行；390 顶部 ≤180（174，Tab 6）、首屏 ≥6 行；不牺牲表格宽度；标题/层级/入口/MCP/冲突/设置统一；写路径/表格/详情/冲突/设置组件基本复用；改动集中在 PanelPage/SkillsView/新增 WorkbenchChrome 等壳层。
- 缺点/风险：640–699 的 Row1 需要精确排布（h1 sr-only+图标操作 36/36；≈600/651 仅 51px 余量，字体/计数渲染差异易溢出，需实测 768；若实测溢出可退 768 三行模式、顶部 ≤190，由 lead 在实现前定）；390 Row1 tabs+子导航+图标紧凑（约 284–300/350，可调）；告警 popover 是新增交互/测试点；副标题移除与文案键/测试同步；sticky Chrome 与通知条叠层 P1 决策；MCP Row2 需整合现有工具条避免回归。清除筛选位置与 390 全选入口已由 PM 定稿（§4 已记录，无待决）。

## 3. 概念 B（对照，不推荐）：单行顶栏 + 左 168px 筛选栏

线框：`skills-page-chrome-b-rail.svg`。

- 布局：顶部仅 **1 行 44px**（+12px 间距；root padding 20）：紧凑 h1（panel≥860；否则 sr-only）+ tabs + 子导航 + 弹性搜索（864 下约 250–300）+ ⚠ + 来源与设置/刷新；下方左 **168px sticky 筛选栏**（状态 4 行 + 分类列表带数量可滚动 + 来源列表 + 告警列表 + 清除筛选）+ 右侧表格（864→**约 680–696px**，-20%）；≤760 左栏折叠为与 A 相同的筛选内联面板/抽屉，搜索仍在顶栏；390 = 顶栏 + 搜索行 + 状态横滚 + 筛选按钮（与 A 类似三行）。
- 优点：顶部纵向占用 76px（比 A 再省 52px）；搜索/告警/导航同一行，横向利用高；适合长时间按分类/来源逐层筛选的重度用户；分类 27 项可一次看到全部计数。
- 缺点：表格永久少 ~168px（-20%；plugin detail 内容 ~804 → 表 ~620px；长名称/描述换行增多、行高上升抵消首屏收益）；左栏需独立滚动（27 分类+3 来源+状态+告警长列表）；与「默认平铺扫表、分类只作筛选」原则冲突；390 仍需折叠，交互更重；新增 rail/grid/sticky 组件，实现与 E2E 改动大；Tab 顺序左栏多停靠点。
- 结论：不符合当前主要任务（扫 206 行 + 开关）与 852 详情宽度；仅作 P2 备选（如未来分类/来源策展成为主任务）。A 的 Row1 已把导航+状态+操作压缩成一行，取得 B 的核心收益（单行利用）而不牺牲表宽。

## 4. 与 PM 规范对齐 / 需确认的实现边界

- **已按 PM 定稿/lead 裁决对齐**：**Row1 含状态分段**（≥640，240–260px）；Row2 仅告警 44 + 搜索 flex（~506/446/293）+ 分类 144 + 来源 152；**清除筛选 DOM+视觉都在搜索前**（激活时 `[⚠][清除筛选][搜索][分类][来源]`，搜索≈434；隐藏时 `[⚠][搜索][分类][来源]`，搜索≈506；不放进 `[role=search]` 表单/不改 Enter；筛选激活仍 6 Tab）；**390 紧凑全选并入 Row3**（Row3 44px=状态横滚+全选 44×44 三态；<640 表头全选隐藏、仅一个可见全选；390 chrome ≤180、Tab 6 次）；768 不折行（h1 sr-only + 图标操作 36；如实测溢出可退三行 ≤190，由 lead 实现前定）；390 Row1 tabs+子导航+44 图标、Row2 ⚠+搜索+筛选、筛选内联面板含清除；副标题 sr-only；冲突数仅子导航；告警 N=skipped+more+其他非 MCP discovery+缺失根+未生效，不含冲突/MCP；popover 非 modal；冲突/MCP/设置变体；bulk 位置；44/tokens；AC-C1..C14。此前的 Row2 状态备选已否决。
- **剩余实现注意（不阻塞概念；PM 已无待决产品项）**：
  1. **操作图标尺寸/390 Row1 紧度**：<640 图标 44×44；若 350 宽实测 >350，按 PM 退路：图标 40、子导航 12px/冲突仅数字 badge；640–699 图标 36×36 需实测 768（Row1 ≈600/651 余量 ~51；溢出退路见上）。
  2. **MCP Row2**：MCP 搜索+状态分段+N 服务器宽度需实测；若过紧可让服务器数换行或状态 chips 横向滚动（保持 radiogroup 单停靠）；不改 MCP 动作语义。
  3. **通知条与 sticky Chrome**：PM 已将 sticky 置 P1；若做，通知条建议非 sticky 或 Chrome 在通知关闭后吸顶；避免两层 sticky 叠加。
  4. **390 批量栏**：PM 文案为“Row2 下方原位”；现实现是 fixed bottom（P1 已验收），实现时以不遮全选/列表与既有 P1 验收为准，必要时与 PM 确认。

## 5. 验收清单（视觉/行为；AC-C 以 PM §8 为准）

1. **1440×1000（AC-C1/C4）**：顶部 chrome（h1/root 顶→表格顶）≤130；首屏技能行 ≥10（实测口径；行高 81 不变，不承诺 12）；Row1 占用 800–810/864（≥90%）；Row2 100%（最右来源右缘距 contentRight ≤2）；**搜索默认 500–506px、清除筛选可见时 ≈434px（≥420）**；无整宽下划线；无可见副标题（sr-only 保留）；标题/导航/状态/操作一行。
2. **间距（AC-C5）**：Row1→Row2 = 8±1；Row2→表格 = 12±1（无 bulk）；bulk 时 Row2→bulk 8±1、bulk→表格 12±1；无 0px 贴边。
3. **宽度档**：700–859（详情 804）h1 sr-only、搜索 ≥440；640–699（768/651）h1 sr-only + 图标操作 36×36、Row1 ≤651 不换行、搜索 ≥280；<640 390：Row1 ≤350 单行、Row2 搜索 ≥220、Row3 状态横滚不换行；整页无横向溢出（docSW=vw）1440/1280/768/390。
4. **Row1 语义**：2 个 `role=tab`（pages 驱动、roving ←→/Home/End）、子导航 2 按钮 + aria-current + 冲突计数（数字/aria-label）、状态 radiogroup 单停靠 + 方向键 + 计数口径（切换 status 数字不跳变）；冲突/MCP 不显示状态；标题层级 panel h1 / 其他 sr-only h1 / 设置 h2。
5. **Row2 告警**：`⚠ N` 仅 N>0；N 口径正确（不含冲突/MCP）；无「1 处同名冲突」chip；popover 打开/项跳转/焦点/↑↓/Esc/外点回焦；`aria-*` 正确；空告警时搜索自动更宽（无空洞）。
6. **Row2 搜索/筛选**：搜索 flex 吃满、`/` 聚焦、placeholder/高亮/相关度/limit/清选/展开保持；分类/来源选项/计数/完整路径/内置 root 不变；清除筛选仅激活时出现（位置按 §4 结论；两种状态 Tab 计数需重验）；390 筛选按钮/内联面板/活动数/清除/Esc 回焦/不遮列表/变更即过滤清选。
7. **390（AC-C2/C9）**：顶部 **≤180px**（20+44+8+40+6+44+12=174；root 48→表顶 ≈222）；首屏 ≥6 行；Row1 tabs+子导航+图标 44 单行；Row2 ⚠+搜索+筛选；Row3 44=状态横滚 + 紧凑全选 44×44（`data-skn-select-all-compact`；三态 indeterminate/aria-checked mixed/true/false；aria-label 全选当前筛选结果（N 个）；<640 表头全选隐藏、仅一个可见全选）；筛选面板展开/收起稳定；无溢出；详情/冲突/设置 Row 变体正确。
8. **冲突/MCP/设置（AC-C13/C14）**：冲突 Row2=搜索 flex+共 N 处；MCP Row2=搜索+状态+N 服务器；设置模式仅 Row1（← 返回 + h2 + 刷新），无 Row2/tabs/子导航/触发按钮；返回记忆来源页并回焦；冲突/MCP/设置行为不回归。
9. **键盘/焦点/ARIA（AC-C6/C10/C11）**：桌面搜索→首行开关 6 Tab（默认与清除筛选激活均 6；清除按钮 DOM 在搜索前）；**390 6 Tab：筛选按钮 → 状态 radiogroup → 紧凑全选 → 行复选 → 名称 → 开关**；告警 popover 键盘完整；tabs/状态 roving；无未命名可聚焦项；`aria-controls` 有效；焦点环 2px 可见。
10. **命中/亮暗/视觉**：桌面控件 32–36 高（≥32–36；≥24 基线），coarse ≥44×44（tabs/子导航/状态/告警/搜索/select/筛选/面板/全选/图标）；亮/暗均仅 Host tokens、无硬编码色；Row1/Row2 无整宽分隔线（仅 Row2→表 1px 或表头底色）；告警/状态/焦点对比度 ≥4.5:1；`prefers-reduced-motion`。
11. **回归（AC-C12）**：AC-01..33 全部行为（50 行/排序/高亮/状态计数/选择/全选三态/确认/撤销/部分失败/409/网络/冲突/来源/设置/入口/只读/加载失败/刷新失败/pages=[]/MCP/390 fixed bulk/off 开关/coarse 命中）不退化；`test/ui-page.mjs` 基线（用户审核前 661；以实施前实测为准）+ 新 AC-C 断言；`all.mjs`、`build --check`、i18n 成对；后端不动。
12. **性能/规模**：206 默认 50 行、DOM ≤1500、搜索→渲染 ≤100ms 目标不变；Chrome 新增节点 <~60；popover/panel 按需渲染；无 console/pageerror。

## 6. 证据与文件

- 现状量化：`/tmp/chrome-audit/audit.json`（1440/1280/768/390/dark 精确 box/宽度/间距/首行 y）与 `/tmp/chrome-audit/shots/current-{1440,1280,768,390,dark-1440}.png`（临时，不在交付 scope）。
- 线框：`skills-page-chrome-a-workbench.svg`（A：1440 Row1/Row2 + 宽度预算 + 间距 + 390 三行 + 冲突/MCP/设置变体 + popover/筛选面板/bulk 批注）；`skills-page-chrome-b-rail.svg`（B：单行顶栏 + 左 168 栏 + 窄屏折叠 + A/B 对比）。
- 上游：`docs/design/skills-page-chrome-redesign.md`（PM 产品规范，最终）；`skills-page-product-spec.md`、`skills-page-concepts.md`、`skills-page-visual-review.md`。

