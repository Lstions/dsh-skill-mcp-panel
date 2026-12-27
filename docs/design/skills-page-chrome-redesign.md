# 技能页顶部 Chrome 专项重构（skills-page-chrome-redesign）

> 作者：product-manager（task-19）· 2026-12-27 · 对象：当前线上技能管理台 `lib/client.js` **304,913 B @ 2026-12-26 18:36:06**（206 技能沙箱，3090）
> 触发：用户反馈“菜单栏 技能 MCP / 技能清单 冲突 / 全部 已启用 … 这部分UI设计的不好 空间利用率低、上下紧密 看看怎么重构优化”。
> 实测与截图：`.sandbox/reports/skills-chrome/measure.json`、`current-1440.png`、`current-1440-bulk.png`、`current-conflicts-1440.png`、`current-mcp-1440.png`、`current-settings-1440.png`、`current-dark-1440.png`、`current-1280.png`、`current-768.png`、`current-390.png`（脚本 `measure.mjs`）；对照线框 `docs/design/skills-page-chrome-compare.svg`（现状 / A / B + 指标）；高保真视觉由 ui-designer 的 `docs/design/skills-page-chrome-concepts.md` + SVG 提供。
> 协作：ui-designer（task-20，chrome 视觉/概念与 SVG）；本文件定义产品方向、布局规则、DOM/状态/接口、验收；实现与测试由 frontend-arch/qa 落地；**不改实现/测试，不 commit**。

## 0. 一页纸：结论

**推荐方向 A「双行工作台栏」**：把现在 5 条独立横带（页头 50 / 一级 tabs 41 / 二级子导航 33 / 状态+告警 36 / 搜索筛选 32）压成 **2 条语义清晰的工作台带**：
- **导航带（Row1，44px）**：`技能与 MCP 管理`（仅主面板显示，18px）+ 一级页面分段（技能 | MCP）+ 二级子导航（技能清单 | 冲突 1）+ **状态分段（全部 206 · 已启用 205 · 已关闭 1 · 未生效 0）** + 右侧 `来源与设置` `刷新`。
- **工具带（Row2，44px）**：`⚠ N` 告警徽章（单按钮，弹非 modal 列表；冲突数已由子导航表达，**删除重复的“1 处同名冲突”chip**）+ 搜索（flex 占满剩余宽度）+ 分类 + 来源（窄屏收进“筛选”面板）。
- 删掉副标题（作为 sr-only 描述保留）；冲突视图 Row2=冲突搜索+总数；MCP Row2=MCP 搜索+状态分段+服务器数；设置模式只有 Row1（← 返回 + `h2 来源与设置` + 刷新）。
- **预期效果**（验收实测）：1440 顶部占用 **284px → ≤130px**（-54%），首屏技能行 **9 → ≥10 行**（批量栏出现时 ≥9）；768：**284 → ≤140px**，行 6→≥8；390：**454 → ≤180px**，行 4→≥6；导航带占用 ~93%（现状 tabs 行 13%、子导航 17%）、工具带 100%（现状 health 63%、toolbar 88%），搜索 360→~506px 弹性占满；间距统一 8/12（现状 20/20/**0**/12/12）。
- **保留全部功能与语义**：宿主页面目录驱动的 2 个 `role=tab`（技能/MCP）、子导航 `nav` + `aria-current`、状态 `radiogroup`（计数口径不变、三态相加=全部）、搜索/分类/来源/清除、告警、来源与设置、刷新、批量栏/确认/撤销、冲突快捷修复、只读/空态/错误；`/` 聚焦搜索；**搜索→首行开关仍为 6 次 Tab**（告警/状态在搜索之前）。

**备选方向 B「单行顶栏 + 左筛选栏」**：顶部只留 1 行 44px（标题+一级 tabs+子导航+搜索 flex+⚠+操作），把状态计数/分类/来源/告警常驻为列表左侧 168px 筛选栏；1440 顶部仅占 76px，但表格宽度 864→约 680px（-21%），在插件详情 852px 表面可用宽度仅 ~630px，对 5 列表格偏紧。**不推荐作为主方案**，适合“重度按分类/来源筛选”的用户或未来 >1000 技能时评估。

## 1. 当前实测：问题证据（1440×1000，206 技能）

### 1.1 纵向堆叠（`measure.json → v1440`）

| 带 | y | 高度 | 内容 | 与前一带间距 | 横向占用 |
|---|---|---|---|---|---|
| 页头（标题+副标题+按钮） | 28 | 50 | `技能与 MCP 管理` + 副标题 + 来源与设置/刷新 | — | 100%（标题左、按钮右，中间大空） |
| 一级 tabs（技能/MCP） | 98 | 41 | 2 个标签 + 整宽下划线 | 20 | 内容约 110px / 864px（**87% 空**） |
| 二级子导航（技能清单/冲突 1） | 159 | 33 | 2 个按钮 + 整宽分隔线 | 20 | 约 145px / 864px（**83% 空**） |
| 状态分段 + 告警 chips | 192 | 36 | 4 个状态 + 2 个告警 chip | **0**（贴住子导航） | 545px / 864px（**63%**；冲突 chip 与子导航重复） |
| 搜索 + 分类 + 来源 | 240 | 32 | 搜索 360 + 两个 190 下拉 | 12 | 764px / 864px（**88%**，右侧空 100px） |
| 技能表表头/首行 | 284 | — | 50 行/页 | 12 | 100% |

- **顶部占用 284px**；批量栏出现再 +58px（表顶 342px），首屏技能行 9 → 8。
- **768（内容宽 651）**：顶部仍 284px，状态+告警 84%、搜索 247 + 两个 190 下拉刚好撑满；首屏 6 行。
- **390（内容宽 350）**：顶部 **454px**（root top 48；页头 100 + tabs 41 + 子导航 33 + 状态/告警 72 + 搜索/筛选 76），表顶 502px，首屏仅 **4 行**；搜索 350 单独一行，两个下拉各 169 一行。
- **冲突视图**：页头+tabs+子导航（159px）之后还有自己的搜索行；**MCP**：页头+tabs 之后的工具条在卡片上方另起；**设置模式**：页头（28px 高）之后直接内容，无工具带。

### 1.2 根因（不是“换个皮肤”能解决）

1. **三层导航 + 状态 + 工具各占整行**：每层左右都是全宽（宽度 864），但内容只在左侧 15–35%，形成 5 条“稀疏横带”；视觉上像 5 个同级菜单叠在一起。
2. **一级/二级导航视觉同级**：都是下划线 tab 风格（41px 与 33px），用户分不清“切页面（技能/MCP）”与“切子视图（技能清单/冲突）”；两条整宽细线进一步强调“堆叠感”。
3. **状态与告警硬塞一行**：299px 状态 + 238px 告警在 36px 内；告警里“1 处同名冲突”与子导航“冲突 1”重复，390 下被迫换行到 72px。
4. **搜索/筛选宽度固定**：搜索固定 min/max 360，分类/来源各固定 190；1440 下右侧空 100px，而搜索本可吃掉空白；390 下两个下拉各占半行但标签更短，仍单独一行。
5. **纵向节奏不一致**：20 / 20 / **0** / 12 / 12——子导航和状态贴在一起，其余 20 与 12 混用；不是统一间距阶梯（4/8/12/16/20）。
6. **页头信息密度低**：标题+副标题占 50px；副标题“查看来源与状态，批量整理技能开关。”不承载操作，可去掉/降为 sr-only。
7. **每层都有独立边线**：tabs 下划线、子导航下划线、健康条胶囊、工具条控件——行数多、分隔多，视觉紧张（“上下紧密”的直接来源）。

## 2. 方向 A（推荐）：双行工作台栏（Two-row Workbench Chrome）

### 2.1 视觉结构（960 内容列，864px 可用宽）

```
┌─ 导航带 Row1（44px，sticky）────────────────────────────────────────────────────────────┐
│ 技能与 MCP 管理  │ [技能] MCP │ 技能清单 冲突① │ 全部206 已启用205 已关闭1 未生效0 │ 来源与设置 刷新 │
└──────────────────────────────────────────────────────────────────────────────────────────┘  ← 8px
┌─ 工具带 Row2（44px）────────────────────────────────────────────────────────────────────┐
│ ⚠2 │ 搜索名称、描述、分类、来源或路径……………………………………… │ 全部分类▾ │ 全部来源▾ │
└──────────────────────────────────────────────────────────────────────────────────────────┘  ← 12px
┌─ 批量栏（有选择时出现，46px，原位）─────────────────────────────────────────────────────┐
│ 已选 3 个 / 当前筛选 206   [启用所选][关闭所选][清除选择]                                  │
└──────────────────────────────────────────────────────────────────────────────────────────┘
┌─ 技能表（原生 table）──────────────────────────────────────────────────────────────────┐
```

**Row1 导航带（44px，上下 padding 6，控件高 32；仅 panel 表面有 h1，16–18px / 24；硬约束：完整显示不截断）**
- **H1 规则（09:30 预览发现截断后定稿）**：panel 且容器 ≥860 时 h1 以 16–18px 单行完整显示 `技能与 MCP 管理`（`white-space: nowrap; flex: 0 0 auto; max-width: 180px` 但不允许 `text-overflow: ellipsis` / `overflow: hidden` 截断）；即允许把字号降到 **16–17px**、允许标题占 **≤180px**、允许把块间 gap 压到 **8px**（原 ~16–20px）来腾出空间；**不得**换行（Row1 必须保持 44px）、不得截断/省略、不得隐藏状态 4 项或操作文字（1440/1280）；确实放不下时按既有规则进入 <860 分支（h1 转 sr-only）而不是截断。1440 预算：完整标题 ~145–160 + tabs ~100 + 子导航 ~136 + 状态 240–260 + 操作 ~131 + 5×8 gap ≈ **792–827 / 864**。
- 顺序（DOM 与视觉一致）：`h1 技能与 MCP 管理`（仅 `surface=panel`；其他表面省略/ sr-only）→ 竖分隔（1px×18px，muted）→ **一级页面 tabs**（`role=tablist`，2 个 `role=tab`：技能 | MCP；分段胶囊/下划线由 ui-designer 定，但必须是**单行 32px**、不占整宽下划线）→ 竖分隔 → **二级子导航**（`nav aria-label=技能子视图`，两个按钮 技能清单 | 冲突 `1`，`aria-current`，32px 高；冲突 badge 数字；仅当前页为技能时显示）→（仅技能清单子视图）**状态分段**（`role=radiogroup`，4 项：全部 206 / 已启用 205 / 已关闭 1 / 未生效 0；紧凑分段 28px 高、12px 字号；单 Tab 停靠、←→ 切换；计数口径不变）→ 弹性空隙 → `来源与设置` `刷新`（按钮 32px 高；390 仅图标 44×44，aria-label 不变）。
- **不显示副标题**：`page.subtitle` 从可见界面移除，保留为 `aria-describedby` 的 sr-only 文本（或直接删除文案键）。
- **Row1 全项可见硬检查**：1440/1280 下 h1、2 个 tabs、子导航（技能清单/冲突+badge）、状态 4 项、来源与设置、刷新全部完整可见且不裁切；任何一项被 ellipsis/overflow 截断或挤出视为阻断（见 AC-C15）。
- **不显示** `1 处同名冲突` 告警 chip（已由子导航“冲突 1”表达），避免重复。
- 1440 宽度占用（精确）：h1 ~150 + tabs ~100 + 子导航 ~136 + 状态分段 ~240–260 + 操作 ~131 + 4×8 间隔 ≈ **800–810 / 864（93–94%）**；剩余 ~55px 作为弹性空隙，不再出现三条稀疏整宽带。
- 容器 < 860：隐藏 h1（sr-only 保留语义，详情表面内容 ~804 下 Row1 ≈ 660/804 = 82%）；容器 640–699：操作收为图标按钮（设置/刷新各 36，Row1 ≈ 600/651）；容器 < 640：状态分段移出 Row1（见 2.3 窄屏）。
- 冲突子视图：Row1 仍显示 h1（panel）+ tabs + 子导航（冲突 active）+ 操作；**不显示状态分段**。
- MCP 页面：Row1 = h1（panel）+ tabs（MCP active）+ 操作；无子导航、无状态分段。
- 设置模式：Row1 = `← 返回技能/返回 MCP` + `h2 来源与设置`（18px）+ 弹性空隙 + `刷新`；无 tabs/子导航/状态；无 Row2。

**Row2 工具带（44px，上下 padding 4，控件高 36）**
- 技能清单：`⚠ N` 告警按钮（N=非冲突的发现错误 + 缺失来源目录 + 关闭未生效；N=0 时不渲染；32px 方形图标按钮，aria-label=`N 个需要关注的问题`，点击打开非 modal 告警列表）→ **搜索**（`flex: 1 1 240px`，占满剩余；id `skn-skills-search`；placeholder 不变）→ 分类下拉（宽 140–150）→ 来源下拉（宽 150–160）。
- 搜索吃掉所有剩余宽度（精确）：固定项 = ⚠ 按钮 ~44 + 分类 ~140 + 来源 ~150 + 3×8 间隔 = **358px**；1440/内容 864 → 搜索 **~506px**（现状 360 固定 + 右侧空 100）；详情内容 804 → ~446；768 内容 651 → **~293px**（≥220 下限）；整行占用 **100%**。
- **清除筛选（有活动筛选时显示，定稿）**：DOM 与视觉都在 **⚠ 与搜索之间**（左置，位于搜索之前）：`[⚠][清除筛选][搜索][分类][来源]`；隐藏时 `[⚠][搜索][分类][来源]`。这样激活筛选时**从搜索到首行开关仍为 6 次 Tab**（分类→来源→全选→行复选→名称→开关）；清除按钮可见时搜索宽度 ~506−72≈434px。若视觉评审认为左置突兀，可把它做成搜索框右侧的纯图标按钮，但不得进入搜索之后的 Tab 序列（否则筛选态变 7 次 Tab，需 lead/用户批准并改 AC-C10）。
- 冲突子视图：`冲突搜索`（flex 占满）+ 右侧 `共 N 处同名冲突`；不显示告警/分类/来源（与冲突无关）。
- MCP 页面：MCP 搜索（flex）+ MCP 状态分段（全部/已连接/需要关注/已关闭，现有 `mcp.filter.*`，radiogroup 单停靠）+ 右侧 `N 个服务器`；现有 MCP 卡片上方那行工具条合并到这里（交互不变）。
- 设置模式：无 Row2。
- 批量栏：位置不变（工具带下方、表格上方），仅在 `selected>0` 时出现；高度 46px；确认态原位替换；不新增行。
- 通知条（notice）保持在 Row1 之上/内容顶部 sticky，占位时推开下面的带；不改变逻辑。

### 2.2 垂直节奏与视觉层级

- 间距阶梯：**4 / 8 / 12 / 16 / 20**；根 padding-top 20（390 为 16）；Row1 44 → **gap 8** → Row2 44 → **gap 12** → 批量栏（若出现）46 → **gap 12** → 表格；表格 header 用 1px 底线，不再给每层加整宽分隔线。
- 只保留 2 条视觉分隔：Row1/Row2 之间的弱分隔（或无）+ Row2 与列表之间的 1px 边线 / 表头底色；tabs/子导航不再各带整宽下划线（改成胶囊分段或短下划线，由 ui-designer 定）。
- 层级：Row1 是“我在哪”（页面 18px 标题 > tabs > 子导航；状态分段视觉更轻）→ Row2 是“怎么找”（搜索最重，筛选次之，告警为警示色小徽章）→ 表格是主体。
- Row1/Row2 合成一个 sticky 容器（`position: sticky; top: 0`）时为 P1（可先不做）；即使不 sticky 也强制 8/12 间距。
- Sticky 时背景用 `--dsw-alias-bg-*` 实底 + 底部 1px 边框，滚动时表格内容不穿透。

### 2.3 响应式（按容器 `skn-page` 宽度，非视口）

| 容器宽度 | Row1 | Row2 | 其他 | 顶部高度 | 首屏行 |
|---|---|---|---|---|---|
| ≥860（1440/1280 面板、960 tab） | h1 + tabs + 子导航 + 状态分段 + 文字操作（约 800–810/864） | ⚠44 + 搜索 flex（~506）+ 分类 140 + 来源 150（一行 44） | 批量栏 46；通知条按需 | **128px**（20+44+8+44+12） | ≥10（批量时 ≥9） |
| 700–859（详情 852 内容 ~804） | h1 sr-only；tabs + 子导航 + 状态 + 文字操作（≈660/804） | ⚠ + 搜索（~446）+ 分类 + 来源（一行） | 同左 | **128px** | ≥10（详情）/≥8 |
| 640–699（768 内容 651） | h1 sr-only；tabs + 子导航 + 状态 + **图标操作**（设置/刷新 36，≈600/651） | ⚠ + 搜索（~293）+ 分类 + 来源（一行，固定 358） | 同左 | **128px** | ≥8（行高 81） |
| <640（390 内容 350） | h1 sr-only；tabs + 子导航 + 图标操作（设置/刷新 44×44）一行 44 | ⚠ + 搜索（flex ~230）+ `筛选` 按钮（~60）一行 40 | Row3（44px）：状态分段（横向滚动，flex 占满，无换行）+ **紧凑全选**（右端 44×44，三态 indeterminate/aria-checked=mixed，`data-skn-select-all-compact`；**表头全选在 <640 隐藏**，只保留一个可见全选）；分类/来源收进 `筛选` 内联面板（非 modal，Esc 关闭回焦，含“清除筛选”）；活动筛选时按钮显示 `筛选 · 2` | **≤180px**（48 root + 20 + 44+8+40+6+44+12 ≈ 222 表顶；相对现状 502 减少 ~56%） | ≥6 |

- 390 下 Row1 的 tabs 与子导航必须同排：tabs ~100 + 子导航 ~136 + 图标 88 + 间隔 24 ≈ 348 ≤ 350（偏紧）；ui-designer 可把图标按钮压到 40、子导航字号 12px 或只给冲突保留数字 badge；若仍放不下，退路是视觉上把 tabs/子导航做成同一分段组（DOM 仍为两个独立可访问组 `role=tablist` + `nav`）。h1 在 <860 一律 sr-only 保留语义，不增行。
- 窄屏筛选面板：点击 `筛选` 在 Row3 下方展开一行/小块（分类 select + 来源 select + 清除筛选），不遮列表、不 trap 焦点；Esc 关闭回焦按钮；变更作用域仍清空选择（既有语义）；面板不持久化。
- 390 全选不丢：紧凑全选（44×44，三态 + `aria-checked`/`indeterminate`，aria-label=`全选当前筛选结果（N 个）`）并入 Row3 右端；它与表头全选共用同一选择逻辑/作用域语义（全选当前筛选 N，不是仅已渲染）；<640 表头全选隐藏避免重复；选中后批量栏仍在 Row2 下方原位出现。
- 所有可点击控件命中高度 ≥36 桌面 / ≥44 粗指针（现有 CSS 规则保留）；图标按钮 44×44 于 390。

## 3. 方向 B（备选）：单行顶栏 + 左筛选栏（Single Bar + Filter Rail）

```
┌─ 顶栏（44px）───────────────────────────────────────────────────────────────────────────┐
│ 技能与 MCP 管理 │ [技能] MCP │ 技能清单 冲突① │ 搜索……………… │ ⚠2 │ 来源与设置 刷新 │
└──────────────────────────────────────────────────────────────────────────────────────────┘  ← 12px
┌─ 筛选栏 168px（sticky）──┬─ 技能表（约 680px）─────────────────────────────────────────┐
│ 状态                     │ ☐ 技能            状态    来源        开关                │
│  全部 206               │ ☐ agent-teams   已启用  .hermes/skills              ●    │
│  已启用 205             │ ☐ airtable      已启用  .hermes/skills              ●    │
│  已关闭 1               │ …                                                           │
│  未生效 0               │                                                             │
│ 分类                     │                                                             │
│  .archive 109 … 更多    │                                                             │
│ 来源                     │                                                             │
│  .hermes/skills 200 …   │                                                             │
│ [清除筛选]               │                                                             │
└──────────────────────────┴─────────────────────────────────────────────────────────────┘
```

- 顶部只有 1 行 44px（+12px 到内容 = 56px；root padding 20 → 顶部 76px）；状态/分类/来源/告警常驻左侧 168px 栏（滚动时 sticky）；主表宽度 864→约 680px（减少 21%）。
- 适合：用户长时间按分类/来源筛选、把筛选当导航；表格行信息可略窄（来源列 120、长描述更多截断）。
- 代价：主任务“扫 206 行表格 + 看描述判断”空间被压缩；在插件详情 852px 表面，内容宽约 804 → 表格约 620px，5 列（复选 28 + 技能 ≥280 + 状态 90 + 来源 110 + 开关 52 + gap 24 = 584）勉强；长名称/长描述（28% >160 字）会更多换行，行高上升抵消部分收益。
- 窄屏（<760）：筛选栏折叠为与 A 相同的 `筛选` 内联面板（Row2=搜索+筛选），顶栏仍 1 行；390：顶栏（tabs+子导航+图标）+ 搜索行 + 状态横滚+筛选 → 与 A 类似（3 行），因为横向栏放不下。
- 状态/计数口径、告警 popover、键盘顺序与 A 相同（状态在搜索之前：窄屏时在 Row3；宽屏时在左栏、DOM 仍放搜索前）。

### 3.1 A vs B 对比与推荐

| 维度 | A 双行工作台栏（推荐） | B 单行顶栏 + 左筛选栏 |
|---|---|---|
| 顶部占用（1440） | 128px | 76px |
| 首屏技能行（1440） | ≥10（行高 81 不变） | ≥11（行高不变）；但列宽变窄→描述换行可能抵消 |
| 表格宽度 | 864px（完整） | ~680px（-21%）；852 表面更紧 |
| 宽度利用率 | Row1 ~84%、Row2 100%（搜索弹性） | 顶栏 ~90%、左栏纵向利用 |
| 筛选可达性 | 2 个下拉一次点击；窄屏 1 个“筛选”按钮 | 状态/分类/来源常驻可见（重度筛选更顺手） |
| 视觉层级 | “导航带 → 工具带 → 表格”三层清晰 | 顶栏 + 侧栏双区；窄屏仍需折叠 |
| 实现/测试改动 | 中：PanelPage/SkillsView/MCP/Conflicts 工具栏重排；测试改锚点 | 大：新增 rail 布局/网格/sticky/窄屏抽屉；表格列宽重排；E2E 大改 |
| 风险 | 640–819 宽度下 Row1 需精确排布（隐藏 h1、状态与 tabs 同排） | 描述列被压缩、行高上升；双滚动区；852 表面紧张 |
| 结论 | ✅ **主方案**：直接解决“堆叠 + 稀疏 + 节奏”，不牺牲表格 | 备选/P2：>1000 技能或重度筛选需求出现时再评估 |

**推荐理由**：用户抱怨的两点（空间利用率低、上下紧密）本质是“4–5 条整宽稀疏横带 + 间距不统一”；A 把导航/状态收进一条 44px 带、把搜索/筛选/告警收进第二条 44px 带，搜索吃掉全部剩余宽度，表格获得完整 864px 与首屏 ≥10 行；B 用 1 行顶部换来的收益被表格变窄抵消，且对插件详情 852px 表面不友好。A 也更容易保持既有 AC（6 Tab、5 槽位、无横向溢出）并在本轮内实现。

## 4. 组件、DOM、状态与接口改动（开发评审用）

### 4.1 目录与文件（增量；无新运行时依赖）

```
src/client/components/
  PanelPage.js                 # 改为：NoticeBar → WorkbenchChrome（sticky）→ banners → content；不再渲染旧 head/tabs
  chrome/                      # 新增（本专项核心）
    WorkbenchChrome.js         # 组合 NavBand + 上下文 ToolBand；根据 settingsOpen/activePage/subnav 选内容
    NavBand.js                 # h1(仅panel) + 主tabs + 子导航 + 状态分段(skills list only) + 操作(设置/刷新 或 返回/标题)
    ToolBand.js                # 按视图输出：SkillsToolBand | ConflictsToolBand | McpToolBand；设置模式不渲染
    StatusSegmented.js         # 从 SkillsHealthStrip 抽出的 radiogroup（紧凑胶囊；单 Tab 停靠；←→/Home/End）
    AlertButton.js             # ⚠ N 按钮（N=0 不渲染；aria-haspopup/expanded/controls）
    AlertsPopover.js           # 非 modal 告警列表（role=menu；项=发现错误/缺失根/未生效；Esc 关闭回焦）
    FilterButton.js            # 仅 <640 容器：筛选按钮（显示活动筛选数），打开内联筛选面板
    FiltersPanel.js            # 仅 <640 容器：分类/来源 select + 清除筛选；Esc 关闭回焦
    SkillsToolBand.js          # AlertButton + 搜索 + 分类 + 来源（≥640）；窄屏 AlertButton + 搜索 + FilterButton
    ConflictsToolBand.js       # 冲突搜索 + 共 N 处同名冲突（原 ConflictsView 顶部一行移入）
    McpToolBand.js             # MCP 搜索 + MCP 状态分段 + N 个服务器（原 McpPage 工具条移入）
  skills/SkillsView.js         # 不再渲染子导航（移入 NavBand）；只负责 清单/冲突 内容
  skills/SkillsListView.js     # 去掉健康条（状态移入 NavBand、告警移入 ToolBand）；只保留 工具带 + 批量栏 + 表格/尾部/空态
  skills/SkillsToolbar.js      # 拆为工具带中的搜索/下拉控件（仍导出可复用输入组件或并入 SkillsToolBand）
  skills/SkillsHealthStrip.js  # 删除（StatusSegmented/AlertButton 替代；buildHealthSummary 仍由 selector 提供）
  conflicts/ConflictsView.js   # 去掉顶部搜索行（改由 ConflictsToolBand 提供 query/count）；卡片/预览不变
  McpPage.js                   # 去掉卡片区顶部工具条（改由 McpToolBand 提供 query/status/count）；卡片/表单/删除不变
  settings/SettingsView.js     # 不变（页头改由 NavBand 提供；返回按钮 id/锚点保留在 NavBand）
store/selectors/health.js      # 增加 skillAlertItems(doc) -> [{key,labelKey,params,action,kind}]（不含 conflicts；含 skipped/other/缺失根/未生效）
store/actions.js               # 新增 openAlerts/closeAlerts/openFilters/closeFilters（纯 ui）；close on page/subnav/settings change
store/ui-prefs.js / defaultUi  # 新增 alertsOpen:false, filtersOpen:false（不持久化）；其余不变
styles/client.css              # 新 section：.skn_chrome / .skn_navBand / .skn_toolBand / .skn_segmented / .skn_alertBadge / .skn_popover / .skn_filterPanel；删旧 .skn_health 行/tabs 整宽下划线；容器查询 820/640；sticky；粗指针 44
i18n/page.zh.js, page.en.js    # 新增/调整少量键（见 §7）；docs/copy-zh-en.md 同步
public assets                  # 无新增；仅 Host token 派生色
```

- 后端/HTTP/状态契约 **零改动**；`skill.toggle`/`skill.bulk`/`config.set`/`config.unset` 与现有 revision/409 逻辑不变。
- 现有 MCP 表单/行/删除、冲突卡片/预览、设置全部组件保持；只移动它们上方那一行工具条。

### 4.2 DOM 结构（Before → After）

```
BEFORE（Skills 列表）:
div.skn_page
  div.skn_pageHead (h1 + subtitle + actions)
  NoticeBar
  div.skn_content
    div.skn_tabs (role=tablist, 2 tabs)
    div.skn_panes > div[role=tabpanel] > div.skn_listView
      div[data-skn-health] (radiogroup + alerts)
      div.skn_toolbar[role=search] (search + cat + src + clear)
      div[data-skn-bulk]?
      table[data-skn-skills-table]
      div[data-skn-list-footer]

AFTER（A 方向）:
div.skn_page
  NoticeBar (sticky)
  header.skn_chrome[data-skn-chrome] (sticky)
    div.skn_navBand[data-skn-nav-band]
      h1.skn_pageTitle (仅 panel；否则 sr-only) + p.sr-only[aria-describedby]
      div[role=tablist][data-skn-primary-tabs] (2 × role=tab, roving, ←→/Home/End)
      nav[aria-label=技能子视图][data-skn-subnav] (仅 activePage=skills: 2 buttons + aria-current + 冲突计数)
      div[role=radiogroup][data-skn-status-group] (仅 skills 清单子视图: StatusSegmented)
      div.skn_headActions (来源与设置 #skn-settings-trigger? 保留 data-skn-settings-trigger; 刷新; 设置模式时: 返回 #skn-settings-back + h2.skn_pageTitle 来源与设置)
    div.skn_toolBand[data-skn-tool-band] (设置模式无)
      skills:   AlertButton[data-skn-alert-button] + search#skn-skills-search + select[data-skn-filter-category] + select[data-skn-filter-root] + clear[data-skn-clear-filters] (≥640)
                或 AlertButton + search + FilterButton[data-skn-filters-button] (<640)；FiltersPanel[data-skn-filters-panel] 展开于其下
      conflicts: search#skn-conflicts-search + span 共 N 处同名冲突
      mcp:      search#skn-mcp-search + McpStatus radiogroup + span N 个服务器
  banners...
  content: SkillsView | McpPage | SettingsView
    list:  div[data-skn-bulk]? + empty? + table[data-skn-skills-table] + footer
```

- 关键：`div[data-skn-bulk]` 仍在表格上方、工具带下方；空态/表格/尾部结构不变；`SkillsListView` 不再拥有健康条。
- 设置模式：`header.skn_chrome` 仅 NavBand（back + h2 + refresh）；`data-skn-settings-mode` 保持在 root；`#skn-settings-trigger` 在设置模式隐藏（与现一致）。
- 冲突/MCP：`WorkbenchChrome` 用 `activePage/subnav/settingsOpen` 切换上下文带；原组件内搜索行删除，输入状态仍用 ui.query（技能搜索）/ ui.conflictsQuery / ui.mcpQuery，互不串。

### 4.3 组件接口（props）

| 组件 | props | 说明 |
|---|---|---|
| `WorkbenchChrome` | `{ t, doc, ui, pending, actions, surface, activePage, pages, subnav, settingsOpen, settingsReturnPage }` | 组合 NavBand + ToolBand；sticky 容器；不直接发写请求 |
| `NavBand` | `{ t, surface, pages, currentPage, subnav, settingsOpen, backLabel, statusCounts, statusFilter, settingsDirty, refreshing, onTab, onSubnav, onStatus, onOpenSettings, onCloseSettings, onRefresh }` | tabs roving/aria；子导航 aria-current；状态 radiogroup；动作区 |
| `StatusSegmented` | `{ t, options: [{value,labelKey,count}], value, onChange, labelKey }` | `role=radiogroup`；roving；←→/Home/End；`aria-checked`；紧凑 28px 高 |
| `ToolBand` | `{ t, doc, ui, activePage, subnav, actions }` | 选上下文工具带；返回元素 |
| `SkillsToolBand` | `{ t, query, category, root, categories, sources, filtering, filtersOpen, narrow, onQuery, onCategory, onRoot, onClear, onFilters }` | 搜索/分类/来源/清除；窄屏 FilterButton |
| `AlertButton` | `{ t, count, open, onToggle }` | `aria-haspopup=menu aria-expanded aria-controls=skn-alerts-popover`；count=0 返回 null |
| `AlertsPopover` | `{ t, items: [{key, labelKey, params, kind}], onSelect }` | `role=menu`；`role=menuitem` 按钮；Esc 关闭；在 ToolBand 下方绝对定位（不遮表格滚动？覆盖其下少量内容可接受，z-index 高于表格） |
| `FiltersPanel` | `{ t, category, root, categories, sources, filtering, onCategory, onRoot, onClear, onClose }` | 仅 <640；`role=region`；Esc 关闭；含“清除筛选” |
| `ConflictsToolBand` | `{ t, query, count, onQuery }` | 搜索 flex + 总数；输入 id `skn-conflicts-search` |
| `McpToolBand` | `{ t, query, status, counts, onQuery, onStatus }` | 复用现有 MCP 过滤语义；`skn-mcp-search`；状态 radiogroup |

**selectors/actions/state**：
```js
// health.js
skillAlertItems(doc) -> [{ kind: "skipped-skill"|"other-discovery"|"missing-root"|"ineffective", key, params, countLabel }]
   // 不含 conflicts（子导航已有）；N = 各类数量之和；uncount = 0 时隐藏 ⚠
// ui（新增，不持久化）
ui.alertsOpen = false | true
ui.filtersOpen = false | true
// actions
openAlerts() / closeAlerts() / toggleAlerts()        // 仅 ui；关闭/激活时焦点回 skn-alert-button
openFilters() / closeFilters()                        // 仅 ui；焦点回 skn-filters-button
// 既有 setStatus / setCategory / setRoot / resetFilters / setQuery / setSubnav / setUi(activePage) 不变；
// patchUi 在 activePage/subnav/settingsOpen 变化时额外清 alertsOpen=false, filtersOpen=false；
// bulk/undo/conflict/settings 写路径、撤销、草稿、beforeunload、焦点恢复全部不动
```

- 计数口径不变：状态计数 = `scopeSkills(query+category+root)` 后 `countByStatus`，不含 statusFilter；切换状态只改行不改数字。告警数基于全量 `doc`（与现一致）。
- 告警项点击行为：skipped/other → `openSettings("health")`；missing-root → `openSettings("roots")`；ineffective → 切回技能页并 `setStatus("ineffective")`（同时关闭 alerts）。冲突走子导航徽章（点击切冲突子视图）。
- 窄屏 FiltersPanel 的 category/root 变更仍走 `setCategory/setRoot`（触发 scope 清选择、limit 50）；面板不自动关闭（可连续改），点外部或 Esc/筛选按钮关闭；“清除筛选”保留。

### 4.4 数据/测试锚点变化

- 保留：`data-skn-root`、`data-skn-surface`、`data-skn-settings-trigger`、`data-skn-settings-back`、`data-skn-settings-mode`、`data-skn-status`（4 个 radio id `skn-status-*` 保留）、`#skn-skills-search`、`data-skn-filter-category`、`data-skn-filter-root`、`data-skn-clear-filters`、`data-skn-subnav-item`、`data-skn-bulk*`、`data-skn-skills-table`、`data-skn-skill*`、`data-skn-select-all`、`data-skn-show-more`、`data-skn-notice`、`data-skn-conflict*`、`data-skn-settings*`、`data-skn-sources*`、`data-skn-field`、`data-skn-reset`、`data-skn-entry-option`、`data-skn-health-panel`、`data-skn-alert`（旧 chips 移除；新 `data-skn-alert-button`/`data-skn-alert-item`）。
- 新增：`data-skn-chrome`、`data-skn-nav-band`、`data-skn-tool-band`、`data-skn-primary-tabs`、`data-skn-status-group`、`data-skn-alert-button`、`data-skn-alert-item`、`data-skn-filters-button`、`data-skn-filters-panel`、`#skn-mcp-search`（保留原 id 若已有）。
- 移除：`[data-skn-health]` 作为整行容器（拆为 NavBand 的 `[data-skn-status-group]` + ToolBand 的 AlertButton）；旧 `.skn_tabs` 整宽下划线样式；`[data-skn-alert=conflicts]`（冲突不再做 chip）。
- `test/ui-page.mjs` / `test/e2e` 需按新锚点重写头部/工具带断言（覆盖不降）；保留 2 tabs、子导航 aria-current、状态 radiogroup、5 槽位、inject、单 style、仅 react、i18n 成对、后端测试不动。

## 5. 关键流程与状态机

### 5.1 页面/视图切换（一行导航带）
```
activePage ∈ {skills, mcp}; subnav ∈ {skills, conflicts}; settingsOpen ∈ {false, true}
NavBand tabs（2 个 role=tab，roving）：点击/←→/Home/End → setUi({ activePage })（清 alertsOpen/filtersOpen；清选择/预览/旧通知：现有 patchUi 逻辑）；
  切到 mcp 或 skills 后：保持各自 query 状态？——沿用现有（query/status 为技能，mcpQuery/mcpFilter 为 MCP；互不影响）；
subnav（仅 skills 页）：点击/Enter → setUi({ subnav })（清 alertsOpen/filtersOpen；离开 skills 清单清选择/bulkConfirm/预览——现有 patchUi 已做）；
设置模式：点 #skn-settings-trigger → openSettings(returnPage=activePage)（保留现有草稿/未保存点语义）；#skn-settings-back → closeSettings；
冲突子视图：NavBand 仍显示 tabs/子导航/操作，不显示状态分段；ToolBand=冲突搜索+总数。
```

### 5.2 工具带交互（搜索/筛选/状态/告警）
```
搜索输入 → setQuery（即时；limit 50；scope 变清选择）；/ 聚焦 #skn-skills-search（PanelPage 全局 keydown 保留）；
状态 radio（NavBand）→ setStatus；只改行不改计数；单选 Tab 停靠 + ←→；
分类/来源（≥640 直接 select；<640 在 FiltersPanel）→ setCategory/setRoot；作用域变化清选择；
清除筛选：≥640 在 ToolBand 内、⚠ 与搜索之间（DOM 在搜索之前，有活动筛选时显示；保证筛选态 6 Tab）；<640 在 FiltersPanel 内（面板关闭时筛选按钮显示 `筛选 · N` 计数）；
⚠ 按钮：click/Enter → ui.alertsOpen=!alertsOpen；打开时焦点到第一项；↑↓ 在项间移动；Esc/外部点击/再次点击按钮关闭并回焦按钮；
  项点击 → 对应 openSettings(focus) 或 setStatus("ineffective") 后关闭弹层；
FilterButton（<640）：click → ui.filtersOpen 切换；面板内 select 保持焦点；Esc/清除/点外部关闭并回焦；
切换页面/子视图/进入设置 → alertsOpen=false, filtersOpen=false。
```

### 5.3 批量/撤销/冲突/设置（保持不变）
- 批量栏仍位于 ToolBand 下方、表格上方（仅在 `selected>0`）；关闭确认条原位替换；撤销/焦点/部分失败/409/未知结果逻辑不变。
- 冲突卡/预览/改用此文件/撤销不变；仅搜索行移入 ToolBand，`data-skn-conflict*` 不变。
- 设置模式：NavBand 显示 `← 返回` + `h2 来源与设置` + 刷新；无 ToolBand；健康检查/来源目录/发现规则/冲突策略/页面入口/高级全部不变；未保存草稿守卫、beforeunload、服务器变化横幅不变。
- `focusRequest`/跳过空态/只读/加载失败/刷新失败/版本错误不变。

## 6. 无障碍、键盘与焦点

- **语义不合并**：`role=tablist`（2 个 tab）与子导航 `<nav>` 仍是两个独立可访问组，视觉同排但 DOM 顺序：tabs → 子导航 → 状态 radiogroup → 操作 → 告警 → 搜索 → 分类 → 来源；读屏可分辨“页面”与“子视图”。
- **Tab 顺序**：tabs（roving 1 停靠）→ 子导航按钮（2）→ 状态 radiogroup（1）→ 来源与设置 → 刷新 → ⚠ 按钮 →（清除筛选，若激活）→ 搜索 → 分类 → 来源 → 表头全选 → 行复选框 → 行名称 → 开关；从搜索到首行开关仍为 **6 次 Tab**（分类、来源、全选、行复选、名称、开关）；**筛选激活时仍是 6 次**（清除筛选在搜索之前）；390 窄屏为 **6 次**（筛选按钮 → 状态 radiogroup → 紧凑全选 → 行复选 → 名称 → 开关）。
- `aria-label`：tabs 容器 `页面`；子导航 `技能子视图`；状态组 `按状态筛选`；告警按钮 `N 个需要关注的问题`（N=0 不渲染）；筛选按钮 `筛选`（活动时 `筛选，N 项生效`）；筛选面板 `筛选`。
- 告警弹层：`role=menu` + `role=menuitem`（或 list+buttons）；`aria-controls="skn-alerts-popover"`；Esc 关闭回焦触发按钮；↑/↓/Home/End 移动；不 trap 焦点（非 modal）。
- 焦点可见：所有新控件 `:focus-visible` 2px 环；命中：桌面 ≥32–36px 高，粗指针 ≥44×44（图标按钮 44×44）；状态分段 28px 高但粗指针 44。
- 标题层级：panel `h1`；tab/detail 表面 `h1.sr-only`（无可见标题）；设置 `h2`；无跳级。
- 暗色/亮色只用 `--dsw-alias-*` token 及 color-mix 派生；sticky 背景实底不透明。
- `prefers-reduced-motion` 不变；不引入动画依赖。

## 7. 双语文案策略

- 术语不变（已启用/已关闭/关闭未生效/来源目录/同名冲突/来源与设置）。
- 新增/调整键（zh/en 成对；`docs/copy-zh-en.md` 同步；删除不再使用的旧键）：
  - `chrome.title` = `技能与 MCP 管理` / `Skills & MCP`（沿用 page.title；仅 panel 可见）
  - `chrome.subtitle`（sr-only）= `查看来源与状态，批量整理技能开关。` / `Review sources and status, and tidy skill switches in bulk.`
  - `alerts.button` = `{count} 个需要关注的问题` / `{count} attention needed`（aria-label；可见仅 ⚠ 图标 + 数字徽标，或 `⚠ {count}`）
  - `alerts.menu` = `需要关注` / `Needs attention`；`alerts.missingRoot` = `来源目录不存在：{path}`；`alerts.unreadable` = `{count} 个技能文件无法读取`；`alerts.otherDiscovery` = `{count} 个发现错误`；`alerts.ineffective` = `{count} 个关闭未生效`
  - `filters.button` = `筛选` / `Filters`；`filters.buttonActive` = `筛选，{count} 项生效` / `Filters, {count} active`；`filters.panel` = `筛选` / `Filters`
  - `conflicts.total` 复用 `共 {count} 处同名冲突`；`mcp.count` 复用 `{count} 个服务器`
  - 保留：`skills.filterStatus.*`、`skills.searchPlaceholder`、`skills.filterCategory*`、`skills.filterRoot*`、`skills.filters.clear`、`skills.alert.*`（改为 popover item 文案用）、`conflicts.*`、`mcp.*`、`settings.*`、`entryMode.*` 等。
  - 移除：`skills.alert.conflicts`（不再在技能页做 chip；子导航计数用 `conflicts.count` 简化为数字 + aria-label）、旧 `page.subtitle` 可见用法（如保留键则改 sr-only）。
- 规则：主界面不出现内部 token；英文只来自 Host 原始信息（设置健康检查折叠项）；数字/占位符两语一致。

## 8. 验收标准（可自动/可人工；新增 AC-C）

> 保留 skills-page-product-spec.md 的 AC-01..33 全部行为（含搜索 6 Tab、状态计数口径、批量确认/撤销、冲突预览/撤销、来源目录草稿/保存/守卫、只读、空态、错误、i18n 等）；以下为本次专项新增/调整项。

| AC | 标准 | 方式 | 阶段 |
|---|---|---|---|
| AC-C1 | 1440×1000 面板：`chromeHeight`（root 顶 → 表格顶）= **≤130px**（现状 284）；首屏技能行 **≥10**（现状 9）；批量栏出现时 ≥9 | E2E 量 rect + 截图 | P0 |
| AC-C2 | 390×900：`chromeHeight` **≤180px**（现状 454）；首屏技能行 **≥6**（现状 4）；无横向溢出；Row3 状态分段可横向滚动且紧凑全选可见（44×44） | E2E + 截图 | P0 |
| AC-C3 | 768×900（内容 651）：顶部 ≤140px；首屏行 ≥8（现状 6）；无溢出/裁切 | E2E | P0 |
| AC-C4 | 宽度利用：1440 下 NavBand 内容占用 ≥ 内容宽 90%（~800/864）；ToolBand 填充 100%；搜索宽度 ≥ 420px（实测目标 ~506；现状 360 固定 + 右空 100）；768 下搜索 ≥ 250px；无整宽稀疏导航线（tabs/子导航不再单独成带） | E2E 量 rect | P0 |
| AC-C5 | 间距节奏：NavBand 底 → ToolBand 顶 = 8±1；ToolBand 底 → 表格顶 = 12±1；批量栏出现时 ToolBand→批量栏 8±1、批量栏→表格 12±1；无 0px 接触带（现状子导航/状态 0 间距） | E2E | P0 |
| AC-C6 | 导航合并后功能不变：2 个 `role=tab`（技能/MCP，pages 驱动）、子导航 2 按钮 + `aria-current`、设置入口/刷新、状态 4 项计数与口径、搜索/分类/来源/清除、告警（可发现错误/缺失根/未生效；冲突在子导航 badge）；切冲突视图/MCP/设置模式均正确，MCP/冲突工具带出现在对应页面 | E2E 回归 | P0 |
| AC-C7 | 告警：`⚠ N` 仅 N>0 显示；点击打开非 modal 列表（条目与 `skillAlertItems` 一致，不含 conflicts）；点击条目跳设置健康/来源或未生效筛选；Esc/外部点击关闭；焦点回按钮；键盘 ↑↓/Enter 可用 | E2E + unit | P0 |
| AC-C8 | 重复消除：技能清单不再出现“1 处同名冲突”告警 chip；冲突数只在子导航（含 aria-label）与冲突页出现 | E2E 断言 | P0 |
| AC-C9 | 窄屏筛选与全选：容器 <640 时分类/来源收进 `筛选` 按钮内的非 modal 面板；按钮显示活动筛选数；变更即过滤并清选择；清除筛选在面板内可用；Esc 关闭回焦；Row3 紧凑全选三态正确（false → mixed → true），全选当前筛选 N、可见表头全选唯一（<640 表头隐藏）；选中后批量栏出现；无溢出 | E2E 390/768 | P0 |
| AC-C10 | 键盘：`/` 聚焦搜索；桌面搜索→首行开关 **6 次 Tab**（含清除筛选激活时仍 6 次；390 为 6 次）；tabs ←→/Home/End；状态 radiogroup 单停靠+方向键；紧凑全选在 Row3 可达；告警弹层键盘完整；无未命名可聚焦元素；aria-controls 有效 | E2E | P0 |
| AC-C11 | 无障碍语义：tabs/tablist 仍 2 个且独立于子导航 nav；标题 panel h1 / 其他表面 sr-only h1 / 设置 h2；暗/亮 token；粗指针命中 ≥44（新控件含告警按钮/筛选按钮/状态分段）；焦点环可见 | E2E + 静态 | P0 |
| AC-C12 | 回归：AC-01..33 行为不退化（默认 50 行/排序/搜索高亮/状态计数/选择与全选/确认/撤销/部分失败/409/网络/冲突预览撤销/来源目录/设置字段/入口/只读/加载失败/刷新失败/pages=[]/MCP 回归）；紧凑全选（AC-09 的 390 形态）与表头全选语义一致；`test/ui-page.mjs` 重写后断言数 ≥ 当前基线（用户审核前 661；以实施前实测为准）+ 新 AC-C 断言；`all.mjs` 全绿；`build --check` 通过；`i18n-keys` 成对；后端测试不动 | 命令 + E2E | P0 |
| AC-C13 | 设置模式：Row1 = ← 返回 + h2 来源与设置 + 刷新；无 ToolBand/tabs/子导航；健康检查/来源目录/发现规则/冲突策略/页面入口/高级全部不变；未保存草稿提示/恢复/服务器变化不变；从 MCP 进设置返回 MCP | E2E 回归 | P0 |
| AC-C14 | 冲突/MCP：冲突 Row2=搜索+总数；MCP Row2=搜索+状态+服务器数；两页均无技能状态/分类/来源控件；返回技能页后状态/筛选保持原值；截图为亮/暗各一份 | E2E + 截图 | P0 |
| AC-C15 | **H1 完整且 Row1 全项可见（硬检查）**：1440 与 1280 面板（h1 可见档）下 `h1.innerText === "技能与 MCP 管理"`，h1 无 `text-overflow: ellipsis`、`scrollWidth ≤ clientWidth`、未被裁切；Row1 的 tabs（2）、子导航（技能清单 + 冲突 + 计数）、状态（4 项含计数）、来源与设置、刷新全部可见且无裁切；Row1 高度仍 44px、不换行；Row2 的 ⚠、搜索（≥420）、分类、来源完整可见；852 详情/768/390 按 <860 规则 h1 sr-only，不出现半个标题 | E2E 量 rect + 文案 + 截图 + 静态断言 | P0 |

## 9. MVP / P1 / P2

| 阶段 | 内容 | 退出标准 |
|---|---|---|
| **P0（本轮必须）** | WorkbenchChrome：NavBand（h1 仅 panel、tabs、子导航、状态分段、操作/设置返回）；SkillsToolBand（⚠+搜索+分类+来源+清除）；ConflictsToolBand；McpToolBand；窄屏 FilterButton/FiltersPanel；AlertsPopover + 项；删除副标题/重复冲突 chip/旧健康条行；PanelPage/SkillsView/ConflictsView/McpPage 适配；CSS 间距/容器查询/粗指针；i18n；测试锚点与 `ui-page`/E2E 更新 | AC-C1..C14 + AC-01..33 回归 |
| **P1（打磨）** | sticky Chrome（滚动吸顶、实底、底部边线）；状态分段与告警按钮 hover/focus 细节；窄屏状态横向滚动渐隐；告警弹层键盘 ↑↓/Home/End（若 P0 仅按钮+Esc）；焦点环/动效 reduced-motion；390 暗色截图复核；可选：在 1440 下把标题区做得更精致（ui-designer） | 视觉复验通过 |
| **P2（后续）** | 面板内容宽 960→1040（仅面板表面，需宿主风格评审）；保存视图/快速筛选 chips；拖拽/键盘重排分类；侧栏 B 方案（>1000 技能时）；搜索作用域切换 | 另评 |

## 10. 风险、开放决策与协作

**风险/缓解**：
1. **640–699 容器 Row1 排布**：h1 隐藏 + 操作收为图标（设置/刷新 36）后 Row1 ≈ 600/651（768 刚好）；需实测 768/1280/详情 852/1440 四档；必要时状态分段字号 11–12px 或压缩 padding（计数不可省）。若 768 仍显紧，退路是 768 也走“状态移到 Row3”的三行模式（顶部 ≤190，仍明显优于现状 284）。
2. **测试契约重写**：旧 `ui-page.mjs` 661 checks 与 E2E 大量依赖旧 `.skn_tabs`/`[data-skn-health]`/`data-skn-alert` 结构；按 §4.4 锚点改写，保留 2 tab/子导航/状态/搜索/告警功能断言，断言数不降；旧断言删除需在评审说明。
3. **告警弹层遮挡**：非 modal 弹层覆盖表格上部少量行；Esc/点外部关闭；列表项 ≤4；不用于批量操作，可接受。若 ui-designer 认为弹层重，可 P1 改为行内展开条（同样的 ⚠ 按钮，展开一行告警列表）——状态接口不变（alertsOpen）。
4. **窄屏行数**：390 下若 Row1 子导航与 tabs 同排过挤，退路为折叠“冲突”为菜单或隐藏 tab 文案只留图标（需保 aria）；优先按 ui-designer 视觉稿。
5. **sticky Chrome 与通知条**：通知条位于 Chrome 之上；滚动时通知条若也 sticky 会与 Chrome 叠加两行；建议通知条非 sticky 或关闭后 Chrome 才吸顶（P1 决策）。

**开放决策（默认已给，可在实现前定）**：
- D1 标题：仅 panel 显示 h1（18px），其他表面与 <820 容器隐藏（sr-only）；副标题删可见只留 sr-only。**推荐**。
- D2 冲突告警 chip 移除，仅保留子导航 badge。**推荐**（避免重复）。
- D3 告警弹层 vs 行内展开条：MVP 弹层（非 modal，`role=menu`）；若视觉评审偏好内联，接口不变。**默认弹层**。
- D4 390 状态分段横向滚动（不换行）+ 筛选按钮；分类/来源进面板。**推荐**。
- D5 面板宽度保持 960（不加宽）；B 方案列为 P2。**推荐**。
- D6 状态计数放在 NavBand（Row1）而非工具带：已按精确宽度定稿——Row1 ≈ 800–810/864；若把状态放 Row2，则固定项吃掉搜索（实测只有 61–234px 给搜索），不可取。**定稿 Row1（≥640）+ Row3（<640）**；640–699 操作为图标。
- D9（09:30 预览截断后追加，lead 已同意）：为让 1440 下 H1 完整，**接受** h1 字号 16–17px、标题宽 ≤180px、Row1 块间 gap 压到 8px 的微调；**不接受** H1 截断/省略/换行、隐藏状态项或隐藏操作文字、增高 Row1。Row1 含状态的裁决不变。

**分工**：ui-designer 交付 `docs/design/skills-page-chrome-concepts.md` + `skills-page-chrome-*.svg`（以 A 为主、B 对照；视觉 token/分段样式/间距/窄屏稿），本文件为产品行为与验收基准；frontend-arch 按 §4 目录/组件/接口实现；qa 按 §8 补 E2E/回归；PM 负责验收（AC-C + AC-01..33 回归）。

**预览实测快照（09:30，`.sandbox/reports/chrome-preview/skills-1440.png`）**：两行布局整体达标——Row1 单行（h1 + tabs + 子导航 + 状态 4 项 + 来源与设置 + 刷新）、Row2（⚠1 + 搜索 ~500 + 全部分类 + 全部来源）、表格从 ~136px 开始、首屏可见 ~11–12 行（≥10）；**但 H1 在 1440 被截成「技能与 MCP …」——按 AC-C15 列为必须修复的阻断项**（已知会 frontend-arch；允许 16–17px/≤180px/gap 8px 微调，不推翻 Row1 含状态裁决）。

**对齐快照（09:40，已与 ui-designer 确认）**：ui-designer 09:29 确认 **Row1 含状态分段**（原 Row2 状态方案记为否决备选），concepts 144 行与 A/B SVG 已更新落盘（`skills-page-chrome-concepts.md`、`skills-page-chrome-a-workbench.svg`、`skills-page-chrome-b-rail.svg`）。两项实现边界已定稿并写入本文件：**① 清除筛选在搜索之前（DOM+视觉，位于 ⚠ 与搜索之间），筛选激活时搜索→首行开关仍 6 Tab**；**② 390 紧凑全选并入 Row3 右端（44×44，三态/mixed，`data-skn-select-all-compact`），<640 表头全选隐藏，只保留一个可见全选**，390 chrome 上限相应为 **≤180px**、窄屏 Tab 为 6 次（筛选→状态→全选→行复选→名称→开关）。768 Row1 余量紧（≈600/651）已在 risk 1 列为实测项；390 Row1 ≈284–300/350（图标 40、子导航 12px、冲突仅数字为退路）。

**证据索引**：`.sandbox/reports/skills-chrome/measure.json`（各宽度 band 坐标/高度/横向占用/填充率/首屏行数）、`current-1440.png`、`current-1440-bulk.png`、`current-dark-1440.png`、`current-1280.png`、`current-768.png`、`current-390.png`、`current-conflicts-1440.png`、`current-mcp-1440.png`、`current-settings-1440.png`；脚本 `measure.mjs`（可复跑，只读）。

*（文档完）*