# 技能页新概念探索与视觉方案（不沿用旧 UI）

> 作者：ui-designer（task-13）· 日期：2026-12-26 · 树：tree-71bca0fd590898d1
> 输入：用户反馈「技能页面做的不好」「无须沿用旧 UI」；product-manager 的 `docs/design/skills-page-product-review.md` / `skills-page-product-spec.md`（2026-12-26 16:57 完整版，含 PART2 §5–§12；最终以 spec 为准）；lead 收敛指示（保留 2 个布局方向对照）；PM 审计证据 `.sandbox/reports/pm-audit/`、`.sandbox/evidence/skills-pm/`；沙箱 206 技能真实规模（`/home/bcat/.hermes/skills` 200 + fixtures 4，27 分类，`.archive` 109，同名冲突 1，发现错误 1，来源目录 3）。
> 产物：本文件 + `skills-page-concept-a-listtable.svg`（推荐主方案线框）、`skills-page-concept-b-rail.svg`（备选布局对照）、`skills-page-concept-components.svg`（共享组件/设置模式/冲突预览/390 移动端）。本文档负责概念、视觉与交互规范，不改实现代码；与 PM spec 冲突处以 PM spec 为准（本文档已按 spec 对齐）。

## 0. 对齐摘要（PM spec D-01–D-12 摘要）

- **目标形态**：技能管理台（inventory + 管理动作）。默认首屏＝平铺技能清单（206 条直接可见/可搜/可筛）；分类仅作筛选与 P1 可选分组；不做分类折叠目录、不做左侧常驻栏、不做右侧常驻 Inspector、不做第三子视图/第三顶栏页。
- **主形态**：概念 A「全宽技能库工作台」；概念 B「左栏智能视图 + 列表工作台」仅作对照，PM 已否决常驻左栏（960 列 + 390 承受不了），其「智能视图」由健康摘要条的状态分段 + 告警 chip + 分类/来源筛选承接。
- **导航（D-05/D-07）**：宿主页面目录顶层 tab（技能 / MCP）保留；Skills 子导航只剩 **技能清单 | 冲突 (N)**；页头按钮 **[⚙ 来源与设置] [刷新]**（技能/MCP 页都可进）打开 **全页设置模式**：隐藏本组件渲染的页面 tabs 与子导航，显示 `← 返回技能`/`← 返回 MCP` + `h2 来源与设置`；返回记忆来源页；设置模式中该按钮不再显示；**页面入口只在设置「页面入口」区**（设置按钮在所有页面/表面可见，故无需页脚入口卡或兜底卡）。
- **默认清单（D-01）**：不分组平铺；无搜索时名称升序 A→Z；有搜索时相关度；每次渲染 50 条 + `显示更多（剩余 N）`（+50）；无排序/分组控件（分组为 P1）；不虚拟滚动。
- **批量与撤销（D-02/D-03）**：行复选 + 表头「全选当前筛选结果（N）」（含未渲染）；**移除**分类组头「批量…」菜单；批量栏位于工具条与表格之间（sticky 可选），关闭前用**同位置 inline 确认条**（非 modal，默认焦点「取消」），启用无需确认；**单条/批量/roots 共用一层撤销**（顶部通知条，不自动消失；下一次写/手动关/离开/刷新即失效；仅成功项；不提供历史栈）；roots 撤销含**冲突「改用此文件」与来源目录保存**两种（`lastWrite.kind=roots`，previous roots；来源目录保存成功通知 `来源目录已保存` + `[撤销]`）。
- **状态（D-04）**：已启用 / 已关闭 / **关闭未生效**；不用「隐藏」；筛选 chip 用「未生效」+ aria-label「关闭未生效」；关闭未生效开关保留可操作（点击=取消关闭记录→已启用，aria-label「取消关闭『name』」）；解释只在展开详情（不在行内加行）。
- **冲突（D-06）**：仅对「本插件可管理且同优先级」的可解冲突给「改用此文件」=把候选来源目录移到第 1 位；卡片内预览（新胜者/受影响其他冲突/全局顺序提示）→ 确认一次 `config.set roots`；可撤销；不可解/策略 error/外部 provider/不同 rank 仅解释 + 链接设置。
- **保存模型（D-09）**：来源目录＝草稿列表 + 显式保存/取消（上移/下移/移除/添加；至少保留 1 个）；简单字段：下拉/复选**值变化即写**，文本/数字**值变化且 blur/Enter 才写**；高级选项默认折叠；未修改失焦 0 次 `/apply`；草稿留在 store、设置按钮脏点、beforeunload 守卫。
- **发现错误（D-08）**：页头不再出现原始英文；健康摘要条只在有问题时出告警 chip（全量数据）：主文案 `{N} 个技能文件无法读取` 只计 skipped-skill 与 more 类；若还有 root-problem/catalog/unknown 等非 MCP 错误，另显示 `{N} 个发现错误` 分别计数；MCP inventory 不计入技能告警、只在设置健康检查显示。设置「健康检查」：本地化标题 + 路径 + 原始信息折叠 + 复制路径。
- **硬约束**：React-only、无新运行时依赖、单 style 标签、5 个 slot 不变、仅 Host `--dsw-alias-*`/radius/font/elevation tokens、亮暗主题、zh/en 成对、**内容宽沿用宿主 960 列**、1440/1280/768/390 无横向溢出、目标命中 ≥44px、搜索→首行开关 ≤6 Tab。旧 264 文案键 / DOM id / 测试按行为级重写（D-10）；MVP 不改后端（D-12；结构化 errors 等 P2 可选）。

## 1. 产品任务与设计原则

### 1.1 用户任务（按优先级）

| # | 任务 | 设计落点 |
|---|---|---|
| A | 在 200+ 技能里快速找出要关/要开的 | 平铺清单 + 全字段多关键词 AND 搜索（相关度 + 名称/描述高亮）+ 分类/来源/状态筛选；一屏看名称/状态/来源短标签/开关；默认 50 条 + 显示更多。 |
| B | 批量整理 | 行复选 + 表头全选当前筛选结果（N，含未渲染）+ 批量栏（启用所选（N）/关闭所选（N）/清除选择）+ 同位置 inline 关闭确认（跳过已关闭数、不改 SKILL.md、可撤销）+ 通知条一层撤销。 |
| C | 一眼判断状态与来源 | 三态徽章 + 同名冲突 chip（任何冲突行，非交互）+ 来源短标签（末两级路径）+ 分类第二行；路径/来源根/提供方/优先级/可调用性/冲突摘要/复制（路径与技能名）放展开详情。 |
| D | 发现与修复配置问题 | 健康摘要告警 chip 直达；设置模式健康检查（本地化包装+原文折叠+复制）；来源目录列表编辑器（↑↓/移除/添加/显式保存/取消）；简单字段只改才写；高级折叠；页面入口。 |
| E | 处理冲突 | 冲突卡片解释 + 候选行「改用此文件」+ 卡片内预览 + 确认 + 撤销；不可解/策略 error/外部 provider/不同 rank 仅解释 + 打开设置。 |

### 1.2 设计原则

1. **清单优先**：首屏是可操作的 206 条技能清单；分类只是筛选维度（分组 P1）。
2. **信息气味在行内**：名称、状态、冲突 chip、来源短标签、开关不展开就可见；实现细节在展开详情。
3. **危险有确认有退路**：单条开关即时可撤销；批量关闭先确认；来源顺序调整有影响预览+撤销；成功写操作留一层撤销；状态永远以宿主确认为准（不乐观更新）。
4. **问题前置但可行动**：健康摘要告警 chip 直达处理面；原始英文只在设置健康检查折叠显示。
5. **一处设置一处入口**：设置全页模式；不重复标题/入口卡/第四层导航。
6. **可自动化验收**：每条核心行为对应 E2E/单测断言；旧断言可重写但覆盖不降；206 规模性能门槛可测。

## 2. 概念 A（主方案）：全宽技能库工作台（Inventory Workbench）

线框：`docs/design/skills-page-concept-a-listtable.svg`；共享组件/设置模式/冲突预览/390：`docs/design/skills-page-concept-components.svg`。

### 2.1 布局与信息层级（所有表面沿用宿主 960 列；panel 为唯一大标题表面）

```
┌ 页头（panel：h1 技能与 MCP 管理 + 一行副标题）        [⚙ 来源与设置] [刷新] ┐
├（仅 panel 渲染）宿主页面 tabs：技能 | MCP                                   │
├ Skills 子导航：技能清单 | 冲突 (1)                                        │
├ 健康摘要条：状态分段[全部206|已启用205|已关闭1|未生效0]  ⚠1处同名冲突 ⚠1个技能文件无法读取 │
├ 工具条：[🔍 搜索名称/描述/分类/来源/路径…] [全部分类 ▾] [全部来源 ▾] [清除筛选（激活时）] │
├ 通知条（sticky，仅最近一次动作）：✓ 已关闭「xag-tita」 [撤销] [×]         │
├ 批量栏（仅选中时，位于工具条与表格之间）：已选 12 / 当前筛选 206  [启用所选(12)] [关闭所选(12)] [清除选择] │
├ 技能表（原生 table，caption sr-only）：                                    │
│  表头：[☐ 全选当前筛选结果(206)]  技能 | 状态 | 来源 · 分类 | 开关          │
│  行 × 50：[☐] 名称 [同名冲突 chip] / 2 行描述 | 已启用 | hermes/skills / xag | [switch] │
├ 列表尾：已显示 50 / 206      [显示更多（剩余 156 个）]                       │
└ 行内展开详情行（<tr colspan=5>，仅展开时渲染）                               │
```

- **通知条实际位置（PM 已确认，实现以 spec 为准）**：线框 ASCII/SVG 为展示将其画在工具条下方；**实际实现 = 滚动内容顶部 sticky（页头/工具栏之下、页面 tabs/健康条之上）**，不遮页头按钮、不与健康条重叠；390 检查不占满首屏。
- **页头（按 PM spec §3.3）**：panel = `h1` 标题 20/28 + 一行副标题（`查看来源与状态，批量整理技能开关。`）+ `[⚙ 来源与设置]` + `[刷新]`；`plugins.tab` 无大标题、保留一行副标题 + 按钮；`plugins.detail.section` **不重复标题与副标题**（宿主已有插件名/描述），只保留按钮行与内容；旧 `settings.plugins.tab` 无标题、同 tab 副标题；标题层级 `h1 → h2 → h3`，不再跳级。设置按钮在有未保存草稿时显示圆点（aria-label 含「有未保存的修改」）；390 下仅图标、aria-label 不变。
- **子导航**：`nav aria-label=技能子视图`；`技能清单 | 冲突 (N)` 两个按钮 + `aria-current`；冲突 count 只显示数字，aria-label「N 处同名冲突」；下划线式 13px；不用 `role=tab`（不影响顶层 2 个 role=tab/tabpanel）。
- **健康摘要条**（`data-skn-health`，单行 metadata strip，不是仪表盘大卡）：左侧状态分段（`radiogroup`，单一 Tab 停靠，←→/Home/End）：`全部 206 · 已启用 205 · 已关闭 1 · 未生效 0`——数字为当前「查询+分类+来源」范围内、**不含状态筛选本身**的真实计数，三态相加=全部；右侧仅在问题 >0 时显示告警 chip（全量数据、按钮、aria-label 带计数）：`1 处同名冲突`（→ 冲突视图）、`N 个技能文件无法读取`（→ 设置健康检查；**只计 skipped-skill 与 more 类**）、`N 个发现错误`（仅当另有 root-problem/catalog/unknown 等非 MCP 错误时显示，与技能文件告警分别计数）、`n 个来源目录不存在`（→ 设置来源目录）、`n 个关闭未生效`（→ 状态筛选=未生效）；MCP inventory 不计入技能告警、只在设置健康检查显示。健康时只有状态分段一行；不再出现「共 N 个技能 / 已关闭 N 个」双口径文字。
- **工具条**（`role=search` 容器）：搜索（`type=search`，id `skn-skills-search`，aria-label「搜索技能」，placeholder「搜索名称、描述、分类、来源或路径」）；**分类下拉**（全部分类 + 每分类 `名称（数量）`，含 `未分类` 表示根目录直接层、`.archive` 普通分类）；**来源下拉**（全部来源 + 短标签 `末两级路径（数量）`，title 完整路径，按根路径匹配）；`[清除筛选]` 仅当 query/category/source/status 任一非默认时显示；**MVP 无排序/分组控件**（默认名称 A→Z / 搜索相关度固定；分组 P1 若加入需放搜索框之前 DOM 或不改变 Tab 计数并重验 AC）。
- **技能表（原生 `<table>`，`data-skn-skills-table`）**：caption sr-only（如「技能清单，共 N 个，当前显示前 50 个」）；表头 `选择`（表头复选，aria-label「全选当前筛选结果（N 个）」，indeterminate）、`技能`、`状态`、`来源`、`开关`；行高 56–66px；列宽（960 列内）：复选框 28 + 名称弹性最小 320 + 状态 96 + 来源 150 + 开关 52 + gap。单元格：①行复选（aria-label「选择『name』」）；② `<th scope=row>` 名称按钮（`aria-expanded`，`aria-controls` 仅在详情行存在时）+ 冲突 chip `同名冲突`（非交互徽章，仅名称在 conflicts 集合内）+ 描述 2 行截断（命中 `<mark>`，展开不重复描述）；③状态徽章；④来源短标签（末两级路径，如 `.hermes/skills`、`fixtures/skills-a`，title 完整路径）+ 第二行 muted 分类（`未分类` 或分类名）；⑤开关（原生 checkbox role=switch，视觉 36×20 + 命中 ≥44；aria-label：启用→「关闭『name』」、已关闭→「启用『name』」、关闭未生效→「取消关闭『name』」）。
- **状态语义**：`enabled!==false`→已启用；`enabled===false && effective!==false`→已关闭；`enabled===false && effective===false`→**关闭未生效**（徽章）；关闭未生效行不在行内加说明行，解释在展开详情（「仍由 {provider} 提供。该技能由更近的注册表层提供，本插件无法关闭它。」+ 如有同名冲突给 `[查看冲突]`，不显示误导性的「调整来源顺序」除非有冲突且可解）；开关仍可操作（点击=取消关闭记录→已启用）。筛选 chip 文案 `未生效 N`（aria-label「关闭未生效」）。
- **行内展开详情**（紧接行后的 `<tr class=skn-detail-row><td colspan=5>`，仅展开时渲染；按名称保留展开，可多行同时展开，筛选/limit/刷新不清展开，名称消失则自然失效）：两列网格：文件（完整 SKILL.md 路径 code + `[复制路径]` aria「复制文件路径：name」+ `[复制技能名]` aria「复制技能名：name」）；来源目录（完整路径）；分类；提供方 + 优先级（可归「高级信息」次要样式）；可调用性（模型可调用 是/否、用户可调用 是/否）；若同名冲突：`同名冲突：共 K 个文件提供此技能，当前生效的是此文件。` + `[查看冲突]`（→ 冲突视图并高亮）；若关闭未生效：解释（见上）。
- **列宽/密度**：桌面 960 列完整显示 5 列（来源短标签第二行放分类）；`container ≤500` 转卡片式行（第一行 名称+状态+开关，第二行描述 2 行，来源/分类隐藏仅详情可见；复选在行首，命中 ≥44）。首屏 1440×1000 目标可见 ≥8 行（约 56–66px 行高）。
- **无左栏、无 Inspector、无分类手风琴**；分类/来源只在工具条下拉 + 健康摘要告警 + 详情中出现。

### 2.2 关键交互（概念 A，对齐 PM spec）

| 交互 | 行为 |
|---|---|
| 搜索/排序 | 客户端即得（无防抖/无网络）；按空白拆词，**AND**（每词须在 name/description/category/provider/root/path 任一出现）；每词计分：名称全等 1000、前缀 800、包含 600、分类/来源（短/完整根）/路径 300（每词仅一次）、描述 200（每词仅一次），求和；平分按名称升序；无搜索按名称 `localeCompare(base, numeric)` 升序。高亮：名称与描述中的命中词用 `<mark>`（React 分段渲染，不注入 HTML；分类/来源不高亮）。单字高命中给提示 `结果较多（{count} 个），继续输入可缩小范围。`（`skills.searchMany`），仍只渲染前 50。搜索/分类/来源/状态变化 → 清空选择 + limit 重置 50；展开按名称保持（浏览器刷新不持久化展开）。 |
| 默认列表/分页 | 每次渲染 50 条；列表尾 `已显示 {shown} / {total}`（仅 total>50 或搜索时）+ `[显示更多（剩余 N 个）]`（+50；全部显示后消失）；无虚拟滚动；206 条默认 DOM ≤1500 节点。 |
| 筛选 | 状态分段（全部/已启用/已关闭/未生效，计数=当前查询+分类+来源范围互斥计数，三态和=全部）；分类单选下拉；来源单选下拉（按 roots 顺序）；`[清除筛选]` 重置 query/status/category/source、limit=50、清空选择、保留展开、可回焦搜索；空结果给 `[清除筛选]` 按钮。 |
| 单条开关 | 即时 `skill.toggle`（无确认，不乐观）；pending 用 `aria-disabled + aria-busy` + 事件守卫（**不用原生 disabled**，焦点不丢）；成功→通知条 `已关闭「name」`/`已启用「name」` + `[撤销]` + `[×]`，焦点仍在原开关；结果为关闭未生效 → 通知 `已记录关闭，但未生效：仍由 {provider} 提供。`（warn，可撤销=取消关闭记录）；失败→状态不变 + 错误条（role=alert，可重试，409 重试一次，网络未知先重读 state），焦点仍留开关。 |
| 选择 / 全选 | 行复选 + 表头全选：表头复选框三态（0 未选 / 部分 indeterminate / 全选 checked）；点击：未全选 → selected=当前筛选全部 N 名（替换原有）；已全选 → 清空；作用域（query/status/category/source，及 P1 分组）变化 → selected=[]；limit/展开/显示更多不清选择；刷新后 selected=selected∩现存技能；**离开技能清单视图（子导航/设置/页面 tab）清空选择**。批量栏显示 `已选 N / 当前筛选 M`（aria-live polite）。 |
| 批量栏/确认 | 批量栏位于**工具条与表格之间**（`role=region aria-label=批量操作`；仅 selected.length>0 渲染；sticky 顶部可选）：`已选 N / 当前筛选 M` + `[启用所选（N）]`（选中含已关闭/未生效才可用；无确认）+ `[关闭所选（N）]`（选中含已启用才可用；进入确认态）+ `[清除选择]`。确认态**同位置替换**为确认条（非 modal）：`关闭所选 N 个技能？` + `M 个已是关闭状态，将跳过。`（M>0）+ `关闭只影响模型与用户的调用，不会修改或删除 SKILL.md 文件；操作后可以撤销。` + `[确认关闭 N 个]`（危险主按钮）+ `[取消]`；进入确认态焦点移「取消」；Enter 不默认确认；Esc 取消回焦「关闭所选」；确认后批量栏 pending（aria-busy，选择/复选用 aria-disabled 锁定避免焦点丢失）；只提交需变更项（按 enabled 过滤 no-op）。批量启用同理但无确认、只含已关闭/未生效。 |
| 批量结果/失败 | 逐条结果分类：`status==="refused"`=失败；applied/unchanged=已处理；关闭请求 `status==="applied" && ok===false`=**已记录但未生效**（仍算已处理、移出选择、可撤销=取消关闭记录）；网络/无逐条结果=未知。通知优先级（关闭类，tone 除全成功无未生效为 ok 外均 warn）：①有失败且有未生效→`已记录关闭 {ok} 个，{failed} 个失败，{ineffective} 个未生效`（`skills.bulk.resultPartialIneffective`）+ 第一失败原因（可展开/含 detail）；②仅失败→`已关闭 {ok} 个，{failed} 个失败`（`skills.bulk.resultPartial`）+ 第一失败原因；③无失败但有未生效→`已记录关闭 {ok} 个，其中 {ineffective} 个未生效`（`skills.bulk.resultIneffective`）；④全部成功且无未生效→`已关闭 {ok} 个技能`（`skills.bulk.resultOk`，ok）；启用全部成功→`已启用 {ok} 个技能`（`skills.bulk.resultEnabled`，ok）；启用有 refused→`已启用 {ok} 个，{failed} 个失败`（`skills.bulk.resultPartialEnabled`，warn，不得出现“已关闭”）+ 第一失败原因。关闭类 tone：仅④为 ok，①②③为 warn。**失败名保留在选择中，已处理项（含未生效）移出选择**（批量栏显示 `已选 Y 个`，可再点关闭所选）；撤销覆盖全部已处理项（含未生效）；网络/未知结果 → 不自动重试、重读 `/state`、通知「写入结果未知…」、**保留全部选择**、无 lastWrite。 |
| 撤销 | 一层，共享于单条 toggle / 批量 / roots（冲突换源、来源目录保存）；顶部通知条（role=status/alert，sticky 滚动内容顶部：页头之下、页面 tabs/健康条之上，不自动消失）；仅当 `lastWrite` 存在且当前通知属于它时显示 `[撤销]`（aria-label「撤销上一次操作」）；失效条件：点 ×、下一次写操作（新通知替换+清 lastWrite）、离开当前页面/刷新/卸载、已点撤销（产生不可再撤销的「已撤销」通知）；pending 时 `[撤销]` aria-disabled；执行：单条→`skill.toggle {name, enabled: priorEnabled}`；批量→按旧值分组构造至多 2 个 `skill.bulk`（enabled:true 旧值组 + enabled:false 旧值组）**一次** `/apply`；roots→`config.set roots previous`（冲突换源与来源目录保存均记录 `lastWrite.kind=roots` + previous roots；来源保存成功通知 `来源目录已保存` + `[撤销]`）；成功通知「已撤销」，失败通知「撤销失败：{reason}」且**保留当前状态、不自动重试**（409 走既有重试一次）；只撤销当时成功变更项。 |
| 冲突/设置 | 冲突 chip 非交互；详情 `[查看冲突]` → 冲突子页高亮；页头 `[⚙ 来源与设置]` 打开全页设置（见 §4.8）。 |

### 2.3 优缺点（概念 A）

- 优点：960 列内可落（PM spec §3.3），首屏 ≥8 行、206 直见；Tab 路径最短（≤6）；信息气味在行内（名称/状态/冲突/来源/开关）；无侧栏/无 Inspector/无折叠分类，四种入口与 390 一致；与 PM 产品任务 A–E 一一对应；复用现有 `/state`+`/apply` 与串行队列，MVP 不改后端；健康摘要+通知条+行内展开覆盖告警/冲突/详情。
- 缺点：分类/来源的「按目录逐层浏览」不如左栏直觉，靠下拉筛选与告警 chip 补齐；行内展开使表格行高变化（用 `<tr>` 详情行，上下文不丢）；两行式表格在 390 需转卡片式行；设置内容多，需要全页模式与草稿守卫。

## 3. 概念 B（备选对照，未采纳）：左栏智能视图 + 列表工作台（Rail Workbench）

线框：`docs/design/skills-page-concept-b-rail.svg`。

- 布局：左栏 216px 常驻（智能视图：全部/需关注/已启用/已关闭/关闭未生效/同名冲突；分类含 `.archive 109` 折叠项；来源根 + 健康点 + 数量；点击即筛选），右侧为同款表格（去掉状态分段，由 rail 承担）。
- 优点：分类/来源/智能视图一眼可达，适合按目录/来源重度策展；分类计数暴露大目录。
- 缺点：960 列下主表仅 ~744px，来源/描述/操作更挤；390 必须把左栏整体折叠；多一套 rail 选中 vs 筛选状态与更长键盘路径；实现与测试成本高；与 PM「不做左侧常驻栏，960 宽 + 390 承受不了」直接冲突。
- 结论：不采用常驻左栏。B 的意图（状态快捷视图、分类/来源入口）由 A 的**健康摘要条状态分段 + 告警 chip + 分类/来源下拉**承接；若未来用户研究证实分类/来源浏览是第一任务且目标屏幕 ≥1200，可作为 P2 渐进增强（默认收起），不改变 A 的行/批量/设置组件。

## 4. 共享交互规范（与 PM spec 逐条对齐）

### 4.1 导航、入口与四表面

- **宿主槽位不变**：`plugins.tab`、`plugins.detail.section`、`main`+`sidebar.panellist`、旧 `settings.plugins.tab` 五槽位；顶层页面目录仍由 `state.pages` 驱动（`skills`/`mcp`，`role=tab`/`tabpanel` 各 2 个，roving tabindex + ←→/Home/End）。
- **Skills 子导航**：只剩 `技能清单 | 冲突 (N)`（`nav aria-label=技能子视图`，按钮 + `aria-current`，非 `role=tab`）；无第三子视图、无第四层导航。
- **设置模式**：页头 `[⚙ 来源与设置]`（所有页面/表面可见；390 仅图标、aria-label 不变）→ 进入全页设置；隐藏本组件渲染的页面 tabs 与子导航（宿主外层 tab 如 `plugins.tab` 的「我的/技能与 MCP」由宿主控制保留）；顶部 `← 返回技能` / `← 返回 MCP`（返回按钮文案含目标页，aria-label 带目标页名）+ `h2 来源与设置` + `[刷新]`；设置模式不显示 `[来源与设置]` 按钮自身（按压态/隐藏）；返回回进入前页面，若 `rootsDraft.dirty` 则草稿保留并 toast/通知「来源目录的修改尚未保存，已为你保留。」；设置按钮脏点 + aria-label；深层入口（健康告警、「查看冲突」「更改冲突策略」等）可带 `settingsFocus` 定位并聚焦对应区块/字段。
- **页面入口**：仅在设置模式「页面入口」区出现一次；技能清单/冲突/MCP/设置页脚不再出现入口卡；`[⚙ 来源与设置]` 在所有页面可用，故无需兜底卡。
- **四表面**：panel（唯一大标题 `h1` + 副标题 + 仅 panel 渲染页面 tabs）；`plugins.tab`（无大标题、保留一行副标题 + 按钮；宿主 pills 下直接子导航）；`plugins.detail.section`（**不重复标题/副标题**，不重复插件描述；只保留按钮行 + 子导航/内容；bundle 详情保留顶部分隔，row 详情不加）；旧 `settings.plugins.tab`（无标题、同 tab 副标题，无 sticky）。“来源与设置”页头按钮在每个表面都可见。

### 4.2 健康摘要条（`data-skn-health`）

- 从左到右：**状态分段**（radiogroup 单 Tab 停靠）`全部 206 · 已启用 205 · 已关闭 1 · 未生效 0` + **告警 chip**（仅 >0）：`1 处同名冲突`（→ 冲突视图）、`1 个技能文件无法读取`（→ 设置健康检查）、`n 个来源目录不存在`（→ 设置来源目录）、`n 个关闭未生效`（→ 状态筛选=未生效）。
- 口径：状态分段计数基于当前「查询+分类+来源」范围且**不包含状态筛选本身**（点击状态后数字不跳变；三态之和=全部）；告警 chip 基于全量数据（不随筛选变化），aria-label 明确；正常时只有状态分段一行，不显示「共 N 个技能 / 已关闭 N 个」双口径文本。
- 告警 chip 可聚焦按钮，位于搜索之前，不计入「搜索→首行开关」Tab 数；健康摘要本身不是 live 区；发现错误原始英文不在页头出现（只经 chip 进设置）。

### 4.3 搜索、相关度、筛选与计数

- 搜索字段、多词 AND、计分（1000/800/600/300/200）、平分按名称、无搜索时 A→Z、高亮仅名称/描述——按 PM spec §4.1.1 与 §2.2；`<mark>` 用 React 文本分段，不注入 HTML。
- 分类下拉：`全部分类` + 每分类 `名称（数量）`，按数量降序同数量按名称；`未分类` 代表根目录直接层（`.archive` 只是普通分类，可筛）；来源下拉：`全部来源` + `短标签（数量）`（末两级路径；title 完整路径；按完整 root 过滤；不在 roots 的 root 如内置技能只在全部里、来源列显示「内置」）；来源按 `config.roots`/`roots` 顺序。
- 状态：`已关闭` 仅 enabled=false && effective!==false；`未生效` 仅 enabled=false && effective===false（chip 文案「未生效」，aria-label「关闭未生效」）；筛选共同构成当前范围：先 scope（query+分类+来源）再 status 过滤再排序取 limit；所有作用域变化清空选择并把 limit 重置 50；展开按名称保持；空结果给清除筛选；`[清除筛选]` 同时清 query/status/category/source、limit、选择，保留展开，可回焦搜索。
- MVP 无分组/排序控件；P1 分组（不分组/分类/来源）若加入，必须不破坏 AC Tab 计数或放搜索框之前 DOM 并重验 AC-25。

### 4.4 技能表、行、状态与展开详情

- 原生 `<table>`（caption sr-only、thead/th scope、`tr data-skn-skill`、行状态 `data-skn-skill-state=enabled|disabled|ineffective`）；行 5 列 + 展开详情行 `tr.skn-detail-row > td[colspan=5]`；表头/行/开关/复选语义见 §2.1。行高桌面 56–66px；≤500 容器转卡片式行（第一行 名称+状态+开关、第二行描述 2 行、来源/分类隐藏；复选在行首，命中 ≥44）。
- 行内信息：复选、名称按钮（展开，14/20·500–600，高亮）、冲突 chip（非交互徽章，任何冲突行；无冲突不显示）、2 行截断描述（高亮）、状态徽章、来源短标签（末两级路径 + title 完整路径）与第二行 muted 分类、开关（36×20 视觉 + ≥44 命中；原生 checkbox role=switch，pending 用 aria-disabled/aria-busy 不设 disabled）。
- 关闭未生效：徽章「关闭未生效」；**行内无额外说明行**；开关可操作（点击=取消关闭记录→已启用；aria-label「取消关闭『name』」）；解释仅在详情：「关闭未生效：仍由 {provider} 提供。该技能由更近的注册表层提供，本插件无法关闭它。」+ 如有同名冲突给 `[查看冲突]`，否则不显示误导性的根因操作。
- 展开详情：点击名称按钮（Enter/Space），`aria-expanded`；`aria-controls` 只在详情行存在时；按名称保持展开，可多行；筛选/limit/显示更多/刷新不清展开（不存在的名称忽略）；两列网格：文件（code + 复制路径 + 复制技能名）、来源目录、分类、提供方+优先级（次要「高级信息」）、模型/用户可调用（是/否）；同名冲突摘要 + `[查看冲突]`（→ 冲突视图并高亮）；关闭未生效解释。
- 复制按钮：成功反馈「已复制」/失败「复制失败」（role=status/alert）；不改变行高；图标按钮有 aria-label。

### 4.5 选择、批量、确认与撤销

- 选择语义、全选三态、作用域清空、离开视图清空、刷新取交集、批量栏位置与标签、确认条文案/焦点/Enter 不默认确认/pending aria-disabled、批量启用无确认——按 PM spec §4.1.3/§4.1-6/§4.4（本文 §2.2 已逐条写）。
- 批量结果/部分失败/网络未知：逐条结果分三类——`refused`=失败（保留选择）；applied/unchanged=已处理（移出选择）；关闭请求 `applied && ok===false`=已记录但未生效（仍算已处理、移出选择、可撤销取消关闭记录）；网络/无逐条结果=未知（保留全部选择、重读 state、不自动重试、无 lastWrite）。通知按 spec §4.4 优先级：有失败且有未生效 `已记录关闭 {ok} 个，{failed} 个失败，{ineffective} 个未生效` → 仅失败 `已关闭 {ok} 个，{failed} 个失败` → 无失败有未生效 `已记录关闭 {ok} 个，其中 {ineffective} 个未生效` → 全成功无未生效 `已关闭 {ok} 个技能`；启用全成功 `已启用 {ok} 个技能`（resultEnabled，ok）；启用有 refused `已启用 {ok} 个，{failed} 个失败`（resultPartialEnabled，warn，不得出现“已关闭”）。tone：关闭类仅全成功无未生效为 ok，其余（含仅失败、含未生效）warn；启用全成功 ok、有失败 warn。批量关闭即使仅选 1 个也走确认。
- 移除分类组头「批量…」/「关闭该分组全部技能」；`skill.bulk` 仅由选择批量与撤销触发。
- 撤销：一层共享（单条/批量/roots：冲突换源 + 来源目录保存）；详见 §2.2 撤销行；仅成功项；通知条位置 = 滚动内容顶部 sticky（页头之下、页面 tabs/健康条之上；线框为展示放在工具条下）；撤销按钮/关闭按钮 aria-label 明确；无计时器不自动消失。

### 4.6 单条开关与通知条

- 单条即时写、无确认、不乐观；pending 不设原生 disabled（aria-disabled+aria-busy+事件守卫）；成功/失败焦点都留开关；失败状态不变+错误条+可重试；关闭未生效通知文案「已记录关闭，但未生效：仍由 {provider} 提供。」（warn，可撤销）。
- 通知条 `data-skn-notice`：role=status(ok/muted/warn)/alert(bad)；内容＝图标+主文案+target+detail/detailCode+retried+可选详情；`[撤销]`（仅当 `lastWrite` 存在且 `notice.undo.token===lastWrite.token`）与 `[×]` 均 aria-label 明确；同一时刻仅一条，新通知替换旧的；不自动消失；位置 = 滚动内容顶部 sticky（页头/工具栏之下、页面 tabs/健康条之上；线框为展示放在工具条下方）；`notice.undo={token,labelKey}` 由写成功时附加。409 重试提示 `状态已过期，已重新读取并重试`。
- 焦点：通知关闭→回触发控件；批量确认成功→焦点移通知条「撤销」（无撤销则通知条容器 tabIndex=-1）；撤销→焦点留通知条；单条 toggle→留开关。

### 4.7 冲突视图与「改用此文件」

- 布局：子导航激活「冲突」；顶部 `[搜索冲突技能（id skn-conflicts-search）]` + 右侧 `共 N 处同名冲突`（不是 label 拼接）；冲突卡片列表 `data-skn-conflict=name`；无冲突→空态「没有同名冲突。」+ 说明；搜索无结果→空态 + 清除搜索。
- 卡片：标题行 冲突名 + 可解性 chip（`可解决` / `本插件无法改变`，不用长句）+ 右侧 `[打开来源与设置]`（仅需要时）；策略行（先到先得/报错 + 对应提示；error 时提示调整顺序无效 + `[更改冲突策略]` 进设置聚焦策略）；候选行按「当前生效 / 被覆盖」分组：标签 + 来源短标签 + 完整路径（code 折行）+ 复制路径；被覆盖可快捷修复行给 `[改用此文件]`；解释一行。
- 资格（客户端判定，全部满足才显示按钮；selector `conflictQuickFix`）：① `resolvable===true`；② 策略 `first-wins`（`conflict.policy`，缺省回退 `config.duplicatePolicy`）；③ 全部候选 provider = 本插件 providerName；④ 全部候选 rank 相同；⑤ winner/loser root 非空且存在于 roots。任一不满足：不显示按钮，按原因显示对应提示（不满足 1：`该名字由更近的注册表层提供，调整本插件的来源目录不会改变结果。`；不满足 2：`当前策略为报错：同名技能会被整组撤下；请先在来源与设置中改为先到先得。` + `[更改冲突策略]`；不满足 3/4/5：`该冲突涉及外部来源或不同优先级的提供方，调整来源顺序可能无效。` + `[打开来源与设置]`）。
- 点击「改用此文件」→ 卡片内预览（非 modal；`conflictMovePreview`）：标题 `改用「{shortRoot}」的文件？`；说明 `将来源目录 {shortRoot} 移到第 1 位（当前第 {index} 位）。该顺序对所有同名技能生效。`（**不出现 `#N` 索引写法**）；新胜者 `调整后，由 {newWinnerPath} 生效。`；影响 `还会改变其他 {K} 处同名冲突的结果：{names}`（K=0：`不会影响其他同名冲突。`；受影响集合按「把目标 root 移到 index 0」模拟每个同资格冲突的新赢家，root 索引最小者胜，索引相同保持原 winner，path 与当前不同者）；全局提示 `来源目录顺序是全局设置，会影响所有同名技能。`；`[确认调整]`（主）+ `[取消]`；**打开时焦点「取消」**；Esc 取消回焦「改用此文件」；取消/切换清预览。确认→pending（aria-busy/按钮 aria-disabled）→一次 `config.set roots=nextRoots`；成功：publishState、清预览、通知 `已将来源目录 {shortRoot} 移到最前 [撤销]`（撤销恢复旧 roots）；失败/拒绝：保留预览与按钮 + 卡片内错误行 `调整失败：{reason}`（脱敏 detail），焦点移错误行。冲突搜索按名称/胜者路径/来源/被覆盖者路径过滤。

### 4.8 来源与设置（全页设置模式）

**顶部**：`← 返回技能`/`← 返回 MCP` + `h2 来源与设置` + `[刷新]`；设置模式不显示页面 tabs/子导航/`[来源与设置]` 按钮自身；返回前 dirty 则保留草稿 + 通知「来源目录的修改尚未保存，已为你保留。」；返回后焦点回「来源与设置」按钮。

**区块顺序**（按 PM spec §4.3）：

1. **健康检查 `data-skn-health-panel`**：聚合 `roots[].exists===false`/`doc.errors` 分类/冲突数/关闭未生效数；无问题显示「未发现问题。」；每条发现错误：本地化标题 + 路径（若有）+ `[复制路径]` + `<details>`「原始信息」含 raw `<code>` 可复制；未知格式 → 通用标题「发现过程报告了问题」+ raw；错误分类 `classifyDiscoveryErrors`：`skipped unreadable or invalid skill file: <path>` → `技能文件无法读取，已跳过：{path}`；`root <path>: <detail>` → `来源目录有问题：{path}`；`the skill catalog could not be read`；`the MCP inventory could not be read` → `MCP 清单读取失败`（不误导为技能问题，也不计入技能告警总数）；`… and N more unreadable or invalid skill file` → 合并 more；其他 unknown；root 缺失→「来源目录不存在：{path}」+ `[编辑来源目录]`（滚动聚焦对应草稿行/输入）；冲突→`[查看 N 处同名冲突]`；未生效→`[查看 N 个关闭未生效]`。`settingsFocus` 取值：`health` / `roots` / `duplicatePolicy` / `entry`。
2. **来源目录 `SourcesEditor`**：说明一行 `排在前面的目录优先；同名技能会采用靠前来源的文件。`；草稿列表每行 `data-skn-source-row`＝序号 + 路径 code + 状态（存在·N 个技能 / 目录不存在 / 新加项「保存后检查」）+ ↑（首行 aria-disabled）+ ↓（末行 aria-disabled）+ 移除（至少保留 1 个，否则 aria-disabled/提示；aria-label 带路径，如「上移来源目录 {path}」）；添加：`[输入框 /绝对路径/到/skills] [添加]`，Enter/按钮校验（非空、绝对路径以 `/` 或 `X:/` 开头、去尾 `/` 后不与草稿重复）→ 通过追加清空，否则就地错误（aria-invalid + role=alert）不追加；变更只改 store `ui.rootsDraft.roots`/dirty，不发请求；底部保存条仅 dirty/保存中/失败显示：`未保存的修改` + `[保存来源目录]`（dirty/校验通过才可用，aria-disabled 非 disabled）+ `[取消]`（恢复 `doc.config.roots` 清 draft/error）；保存一次 `config.set roots=draft`，pending aria-busy，成功重新初始化草稿、dirty=false、记录 `lastWrite={kind:"roots", roots:previousRoots}`（与冲突换源共享一层撤销）、通知 `来源目录已保存` + `[撤销]`（点击撤销 `config.set roots previous`，与下一次写/关闭/离开/刷新互斥）；失败保留草稿+选择+错误「保存失败，修改已保留：{reason}」+ 焦点错误行 + 可重试（409 一次重试）；保存期间若 `doc.config.roots` 被别处改动（与 baseline 不同）→ 提示「来源目录已在别处更新。」+ `[重新载入]`（丢弃草稿）`[保留我的修改]`（继续保存覆盖）；草稿存共享 store（内存），离开设置/切子视图/切页不丢，刷新丢失；dirty 时 beforeunload 确认。
3. **发现规则（简单字段）**：最大深度（number 1–12；onChange 仅本地；blur/Enter 且值≠当前 `doc.config.maxDepth` 才 `config.set`；非法空/非整数/越界显内联错误不提交，保留输入直到修正或 Esc 还原）；包含隐藏目录（checkbox 即写）；包含来源目录直接放的技能文件（checkbox 即写）；字段旁仅 pending 时 spinner/保存中，成功消失，失败显示「保存失败：{reason}」保留值、Esc 放弃草稿，不整体回滚。
4. **同名冲突**：策略下拉（先到先得（保留第一个来源的文件）/ 报错（同名技能整组撤下））；改动即 `config.set duplicatePolicy`（pending/失败内联）+ 解释一行 + `[查看 N 处同名冲突]` 链接。
5. **页面入口**：`radiogroup` 或两个单选卡片（侧边栏 + 插件页（推荐） / 仅插件页）；说明「切换后立即生效；关闭后仍可从「插件」页进入。」；改动即 `config.set entryMode`；pending/失败内联；**仅在设置出现，不再出现在技能/冲突/MCP 页脚**。
6. **高级选项 `<details>` 默认折叠**（`data-skn-advanced`）：标题「高级选项」+「通常不需要修改。」；文件监视（watch，checkbox 即写）、刷新延迟（watchDebounceMs，number ≥50，只改才写）、提供方名称（providerName，text required，只改才写，label「提供方名称」，hint `技能注册表中登记的名字；一般无需修改。`）、优先级（rank，number，只改才写，hint `同一层内数值小者优先；内置目录为 400/500。`）、写操作校验（writeAccess select：`同源（默认）`/`仅本机回环`，hint `同源：只接受本页发起的写请求。仅本机回环：还要求请求来自本机。`）；不单设“重置”大按钮列表；保留「恢复默认」（`config.unset`）为次要文本按钮；**MVP 对除 roots 外的 9 个可 unset 字段显式显示**（`maxDepth`、`rank`、`watchDebounceMs`、`duplicatePolicy`、`watch`、`includeHidden`、`includeFlatRootFiles`、`providerName`、`writeAccess`），不按值猜测、不新增后端；显式点击才写 `config.unset`（pending 同简单字段，失败内联提示）；**roots 不提供恢复默认**（由来源目录编辑器的保存/取消/重新载入管理）；`configMeta.overriddenFields`（精确标注已覆盖/默认值）留 P2。

### 4.9 空态、加载、错误、只读、刷新与离开

- **首次加载**：骨架（工具条/摘要条/6–8 行 skeleton），`aria-busy=true` + sr-only loading；不显示结论计数。
- **空技能库**：`没有发现任何技能。` + 说明 + `[去来源与设置]`（设置模式 sources 聚焦）；**搜索/筛选无结果**：`没有符合当前筛选的技能。` + 当前条件摘要 + `[清除筛选]`（重置全部），保持/回焦搜索；空态图标用语义 SVG，不作为唯一可点击标识。
- **加载失败**：保留页头（来源与设置 + 刷新），本地化错误卡 `role=alert` + 原因 + `[重试]` + 技术详情（原始 reason；未知版本原文保留）；焦点错误卡/重试；**刷新失败（已有数据）**：保留旧数据 + 顶部警告横幅（本地化 + 原始原因 + 重试），不白屏。
- **只读**（writable=false）：页头/页内只读说明；所有写控件禁用（行复选/开关、批量栏、冲突改用、设置字段/保存/添加、来源目录编辑、入口选择）；仍可搜索/筛选/展开/复制/进设置查看。
- **发现错误**：仅健康摘要告警 chip + 设置健康检查；主 chip `{N} 个技能文件无法读取` **只计 skipped-skill 与 more**；若 `doc.errors` 还有 root-problem/catalog/unknown 等非 MCP 错误，另显示 `{N} 个发现错误` 并分别计数；MCP inventory 不计入技能告警总数（只在设置健康检查显示「MCP 清单读取失败」）；MCP 页不新增错误条、沿用现有客户端/管理器提示；技能页不常驻英文原文。
- **失败保底**：批量/保存/撤销/冲突调整/删除等失败保留选择/草稿/预览 + 错误 role=alert + 可重试；网络未知不自动重发、重读 `/state` 对账；409 自动重读重试一次并提示 `状态已过期，已重新读取并重试`。
- **离开/刷新/持久化**：离开技能清单视图清空选择；离开页面/刷新/卸载使撤销失效；来源目录草稿留在 store（离开保留、刷新丢失）；dirty 时 beforeunload 守卫；返回设置前若有 dirty 保留并提示。`sessionStorage("skn.ui.v1")` 升 v2，仅持久化 `activePage/subnav/skills.{query,status,category,root}/conflicts.query`；旧 v1 丢弃；**不持久化** `selected/expanded/limit/settingsOpen/rootsDraft`；浏览器刷新后展开、选择、limit 回到默认（筛选/limit/显示更多/状态刷新不清展开）。

### 4.10 视觉系统（仅 Host tokens；亮暗自动翻转）

沿用 `ui-redesign.md` §4 的 token 映射与对比度规则：仅 `--dsw-alias-*` / `--dsw-radius-*` / `--dsw-font-*` / `--dsw-elevation-*` / `--ds-transition-*`；禁止字面色/`--dsw-static-*`；单 style 注入、`skn_` 前缀。

| 角色 | Token / 用法 |
|---|---|
| 页面/卡片/表头 | 页面透明继承 `bg-base`；卡片 `bg-layer-2` + 0.5px `border-l3`；表头/次级面 `bg-module-platform` |
| 主/次文字 | `label-primary` / `label-secondary`（提示/描述/meta 一律 secondary） |
| 边框/分隔 | `border-l1/l2/l3/l4`；行分隔 `border-l1`；卡片/输入 `border-l3/l4` |
| 选中/悬停/高亮 | 行选中 `color-mix(state-business-primary 8%, transparent)` + 左侧 2px business；悬停 `interactive-bg-hover`（仅 hover:hover）；`<mark>` 用 `color-mix(state-business-primary 16%, transparent)` + `label-primary` |
| 状态徽章/告警 | 文字 `color-mix(label-primary 50%, state-<tone>-primary)`；底 10–12% tint；边 20%；图标/点纯语义色；已启用=success、关闭未生效/同名冲突=warn、已关闭=neutral、错误=error、普通信息=business |
| 开关/按钮 | 开关 Host 视觉 36×20（on `brand-primary` + thumb `label-primary-foreground`；off `border-l3` + `switch-thumb`；焦点环 2px business；命中 ≥44×44）；主按钮 `button-primary-fill`/`label-primary-foreground`；次按钮描边；危险错误 outline |
| 通知/浮层/确认 | 通知 10–12% semantic tint + 20% 边 + 混色文字（错误 role=alert）；确认条/展开详情用 `bg-layer-2`/`bg-module-platform` + `border-l3` + 必要 `--dsw-elevation-prominent` |
| 字体/字号/间距 | panel h1 20/28·600；h2 14/20·600；行名 14/20·500–600；描述 13/20；meta/来源 12/18；徽章 11/16·500；mono 12/18；间距 4/8/12/16/20/24/32；行 padding 8px 12px（桌面行高 56–66） |
| 动效/主题 | chevron/thumb 120ms、通知淡入 0.2s；`prefers-reduced-motion` 全关；亮暗由宿主 `body[data-ds-dark-theme]` 翻转 |

视觉语言：安静、数据优先（白/深色面 + 发丝线 + 一处 business 蓝用于焦点/选中/高亮/链接；状态色只用于徽章/点/告警条；不做仪表盘大卡片/大插画/装饰渐变）；线框 SVG 颜色仅示意。

### 4.11 响应式、键盘与无障碍（对齐 PM spec §4.5）

- **宽度/断点**：内容宽沿用宿主 **960 列**；容器查询 `container: skn-page / inline-size`：≥960 宽版（5 列表格全显；panel 内边距 28/24–48）；769–959 紧凑（隐藏来源列内容并入名称下 meta 或缩列，行仍两行）；501–768 窄版（状态分段/告警 chip 可横向滚动，工具条换行，批量栏 sticky top/fixed）；≤500 卡片式行（第一行名称+状态+开关、第二行描述 2 行、来源/分类隐藏仅详情；复选在行首；批量栏 fixed bottom + safe-area；筛选仍为下拉；设置单列）。`plugins.tab`/detail 在宿主 960 列内自动紧凑；390/768/1280/1440 均无横向溢出（`docSW == vw`）。
- **Tab 路径（默认）**：从搜索框起：`分类下拉 → 来源下拉 → [清除筛选（仅激活时）] → 表头全选复选 → 首行复选 → 首行开关` = **5 步（无筛选）/ 6 步（有筛选），均 ≤6**；状态分段位于搜索之前的健康摘要条内（单 Tab 停靠，不占搜索后的 Tab）；行内另有名称按钮（每行 3 个停靠：复选、名称按钮、开关），不影响「到首行开关」计数；若 P1 加分组控件必须保持 ≤6 并重验 AC。
- **键盘快捷键**：`/` 聚焦当前可见搜索（技能清单→`skn-skills-search`；冲突→`skn-conflicts-search`；设置页不劫持；document 级在面板可见且非可编辑、无弹层时）；Esc：确认条取消回焦触发、预览取消回焦「改用此文件」、输入草稿还原、搜索原生 ×；Ctrl/Cmd+Enter 保留（表单提交；技能页不涉及）；状态 radiogroup ←→↑↓/Home/End；主 tabs roving ←→/Home/End。
- **焦点**：单条开关成功/失败焦点留原开关（不 disabled）；批量确认默认焦点「取消」；取消/Esc 回「关闭所选」；确认成功后焦点移通知条「撤销」（无撤销则通知条容器 tabIndex=-1 聚焦）；撤销焦点留通知条；通知关闭回触发控件；设置返回按钮关闭后焦点回「来源与设置」按钮；设置保存成功焦点留保存按钮（aria-disabled 非 disabled）；来源行移除后焦点落相邻行按钮或添加输入；冲突预览默认焦点「取消」、Esc 回「改用此文件」、失败焦点移错误行；加载失败焦点错误卡/重试；不把焦点丢到 body。
- **ARIA/语义**：原生 `table` + `caption sr-only` + `th scope=row/col`；表头复选 `aria-label=全选当前筛选结果（N 个）` + indeterminate DOM 属性；行开关原生 checkbox role=switch + aria-checked + aria-label（关闭/启用/取消关闭）；名称按钮 aria-expanded + aria-controls 仅当详情行存在；`<mark>` 文本连续（读屏可读）；状态 radiogroup + radio aria-checked；`aria-controls` 只在目标 DOM 存在时设置（或目标始终渲染 hidden）；不使用 `▢`/`⌕` 等易被当控件的图标作为唯一空态标识（语义 SVG 或省略）；列表行不用 div 冒充表格；所有图标按钮有 aria-label；选择数 aria-live polite；通知 role=status/alert；确认条 role=group；不复用 `role=menu` 的旧批量。
- **目标/对比度**：所有可点击控件命中区 ≥44×44（粗指针媒体查询下提升；桌面至少 24×24；开关视觉 36×20、命中由 44×32 升为 44×44）；文字/背景对比 ≥4.5:1（`label-secondary` 亮 5.8:1/暗 12.1:1；语义文字 50/50 混色亮 ≥6.2:1/暗 ≥9.7:1）；焦点环 2px business ≥3:1；禁用 opacity + title/aria-disabled；粗指针输入 16px；`prefers-reduced-motion` 关闭 chevron/thumb/spinner 动效。

## 5. 规模、性能与验证指标

- 现状实测（`.sandbox/reports/pm-audit/scale/scale.json`）：206 技能/27 分类/`.archive` 109；旧 UI 展开全部 2969 节点、HTML 207KB、页高 17,536px；搜索 tita 147–187ms（含展开 DOM）；默认首屏 0 个技能名可见、390 首行 y≈541。
- 新概念目标（PM spec §7）：默认首屏渲染 50 行（206 状态首屏内容渲染 ≤200ms、DOM ≤1500 节点；1440×1000 可见 ≥8 行）；搜索输入→渲染 ≤100ms（206 条内存计算 + 仅渲染 50 行；`a` 命中 206 时 DOM ~≤1200 且仅 50 行 + `skills.searchMany` 提示）；`显示更多` +50（全部 206 行节点预计 <2500，可接受；不虚拟滚动）；`/state` payload ~70KB、不新增状态字段；表头全选不预先渲染未显示行（仅记录 Set）；单条 toggle 只更新受影响行 + pending（memo 行组件）；行内展开只渲染被展开的详情行。
- 写请求：单条 toggle 1 次 `skill.toggle`；批量 1 次 `skill.bulk`（仅需变更项）；撤销 1 次 `/apply`（单条 1 op；批量按旧值分组至多 2 个 `skill.bulk` ops；roots 1 次 `config.set roots`——冲突换源与来源目录保存均可撤销）；冲突改用/来源保存 1 次 `config.set roots`；简单字段仅变化时 1 次 `config.set`；未修改失焦 0 次；响应自带 state，不额外 GET；409 自动重读重试一次；网络失败不自动重发，重读对账。
- 后端：**MVP 不改状态契约/端点**（PM D-12）；`state.errors` 结构化 `{code, path?, raw}` 作为 P2 可选（当前客户端按 PM spec 正则分类 `classifyDiscoveryErrors` + 未知回退通用标题+raw）；冲突预览客户端模拟（基于 conflicts/root/rank/provider，最终以宿主 state 为准）；`skill.bulk` 已支持按 names+enabled。

## 6. 文案键与术语（建议；最终以 PM spec/实现为准）

- **术语**：已启用 / 已关闭 / **关闭未生效**（筛选 chip「未生效」）；来源目录 / 来源 / 分类（空→未分类 / Uncategorized）/ 同名冲突 / 提供方（高级）；「来源与设置 / Sources & settings」；「页面入口」；不再用「隐藏」；不再显示「共 N 个技能 / 已关闭 N 个」双口径文本。
- **命名域（以 PM spec §9.2 为准）**：`skills.* / conflicts.* / settings.* / config.* / health.* / status.* / error.*`；PM spec §9.2 已给关键键名与 zh/en 原文，实现必须逐键采用并补齐全部（含 `skills.subnav.list`、`settings.trigger/title/back/unsaved`、`skills.status.*`、`skills.select.all/row`、`skills.bulk.*`、`skills.undo/undone/undoFailed`、`skills.state.ineffective*`、`skills.toggle.cancelDisable`、`skills.copyName`、`skills.uneffectiveNotice`、`conflicts.useThis*`、`health.*`、`config.sources.*`、`page.subtitle` 等）；旧 `skills.bulk.menu*`、`entryMode.section` 等组批量/入口卡键删除或改义；zh/en 成对、占位符一致；`docs/copy-zh-en.md` 同步计数。下表为设计侧示例，键名/文本冲突时以 PM spec §9.2 为准。
- **关键文案示例（不对应最终键名；PM spec 可能调整）**：

| 场景 | 中文 | English |
|---|---|---|
| 页头按钮 | ⚙ 来源与设置 / 刷新 | Sources & settings / Refresh |
| 子导航 | 技能清单 / 冲突 (N) | Skill list / Conflicts (N) |
| 状态分段 | 全部 206 · 已启用 205 · 已关闭 1 · 未生效 0 | All 206 · On 205 · Off 1 · Off, not applied 0 |
| 告警 chip | 1 处同名冲突 / N 个技能文件无法读取（仅 skipped+more）/ N 个发现错误（其他非 MCP，非 0 时）/ n 个来源目录不存在 / n 个关闭未生效 | 1 duplicate name / N skill files unreadable (skipped + more only) / N discovery errors (other non-MCP, only if >0) / n source dirs missing / n disabled but ineffective |
| 搜索 | 搜索技能 / 搜索名称、描述、分类、来源或路径 | Search skills / Search name, description, category, source, or path |
| 工具条 | 全部分类 / 全部来源 / 清除筛选 / 显示更多（剩余 N 个） | All categories / All sources / Clear filters / Show more (N remaining) |
| 列表尾 | 已显示 {shown} / {total} | Showing {shown} / {total} |
| 状态 | 已启用 / 已关闭 / 关闭未生效 | On / Off / Off — not applied |
| 详情解释 | 仍由 {provider} 提供。该技能由更近的注册表层提供，本插件无法关闭它。 | Still provided by {provider}. A nearer registry layer provides this skill, so this plugin cannot disable it. |
| 开关 aria | 关闭「{name}」/ 启用「{name}」/ 取消关闭「{name}」 | Disable “{name}” / Enable “{name}” / Cancel disabling “{name}” |
| 批量栏 | 已选 {n} / 当前筛选 {m}；启用所选（{n}）；关闭所选（{n}）；清除选择 | {n} selected / {m} filtered; Enable selected ({n}); Disable selected ({n}); Clear selection |
| 确认条 | 关闭所选 {n} 个技能？{m} 个已是关闭状态，将跳过。关闭只影响模型与用户的调用，不会修改或删除 SKILL.md 文件；操作后可以撤销。确认关闭 {n} 个 / 取消 | Disable {n} selected skills? {m} are already off and will be skipped. This only affects model and user invocation and does not modify or delete SKILL.md files; you can undo it. Disable {n} / Cancel |
| 批量结果（关闭） | `skills.bulk.resultPartialIneffective`（warn）：已记录关闭 {ok} 个，{failed} 个失败，{ineffective} 个未生效；`skills.bulk.resultPartial`（warn，严格此文案）：已关闭 {ok} 个，{failed} 个失败；`skills.bulk.resultIneffective`（warn）：已记录关闭 {ok} 个，其中 {ineffective} 个未生效；`skills.bulk.resultOk`（ok）：已关闭 {ok} 个技能 | `resultPartialIneffective` (warn): Recorded off for {ok}; {failed} failed; {ineffective} not applied; `resultPartial` (warn, exact text): Turned off {ok}; {failed} failed; `resultIneffective` (warn): Recorded off for {ok}; {ineffective} not applied; `resultOk` (ok): Turned off {ok} skills |
| 批量结果（启用） | `skills.bulk.resultEnabled`：已启用 {ok} 个技能（全部成功 tone ok）；`skills.bulk.resultPartialEnabled`（启用有 refused，warn）：已启用 {ok} 个，{failed} 个失败（不得出现“已关闭”）+ 原因 | `skills.bulk.resultEnabled`: Turned on {ok} skills (all ok, tone ok); `skills.bulk.resultPartialEnabled` (warn): Turned on {ok}, {failed} failed (never “off” wording) + reason |
| 恢复默认 | 恢复默认（仅除 roots 外 9 个可 unset 字段显示：maxDepth/rank/watchDebounceMs/duplicatePolicy/watch/includeHidden/includeFlatRootFiles/providerName/writeAccess） | Reset to default (only the 9 unsettable fields except roots) |
| 单条通知 | 已关闭「{name}」/ 已启用「{name}」/ 已记录关闭，但未生效：仍由 {provider} 提供。 | Disabled “{name}” / Enabled “{name}” / Disable recorded, but not applied: still provided by {provider}. |
| 撤销 | 撤销 / 已撤销 / 撤销失败：{reason} | Undo / Undone / Undo failed: {reason} |
| 冲突改用 | 改用此文件 / 改用「{shortRoot}」的文件？/ 将来源目录 {shortRoot} 移到第 1 位（当前第 {index} 位）。该顺序对所有同名技能生效。/ 调整后，由 {newWinnerPath} 生效。/ 还会改变其他 {K} 处同名冲突的结果：{names} / 不会影响其他同名冲突。/ 确认调整 / 取消 | Use this file instead / Use the file from “{shortRoot}”? / Move source directory {shortRoot} to first place (currently #{index}). This order applies to all duplicate names. / After the change, {newWinnerPath} takes effect. / This also changes {K} other duplicate names: {names} / No other duplicate names are affected. / Apply change / Cancel |
| 冲突成功 | 已将 {shortRoot} 移到最前 / 已撤销 | Moved {shortRoot} to the front / Undone |
| 健康检查 | 未发现问题。/ 技能文件无法读取，已跳过：{path} / 原始信息 / 复制路径 / 来源目录不存在：{path} / 查看 {n} 处同名冲突 / 查看 {n} 个关闭未生效 | No problems found. / Skill file could not be read and was skipped: {path} / Raw message / Copy path / Source directory missing: {path} / View {n} duplicate names / View {n} disabled but ineffective |
| 来源目录 | 排在前面的目录优先；同名技能会采用靠前来源的文件。/ 添加来源目录（输入框 + 添加）/ 保存来源目录 / 取消 / 未保存的修改 / 保存失败，修改已保留：{reason} / 来源目录已在别处更新。/ 重新载入 / 保留我的修改 / 来源目录已保存 [撤销] | Earlier directories win; duplicate-name skills use the file from the earlier source. / Add source directory / Save changes / Cancel / Unsaved changes / Save failed; your changes were kept: {reason} / Source directories changed elsewhere. / Reload / Keep my changes / Source directories saved |
| 设置其他 | 最大深度 / 包含隐藏目录 / 包含直接放在来源目录里的技能文件 / 同名冲突策略 / 页面入口 / 高级选项 / 通常不需要修改。 / 恢复默认 | Max depth / Include hidden directories / Include flat skill files directly under a source / Duplicate-name policy / Page entry / Advanced / Usually not needed. / Reset to default |

## 7. 落地评估与实现边界

- **技术基线（与 frontend-arch 对齐）**：保留 runtime/store/API `/state`+`/apply` 与 `skill.toggle`/`skill.bulk`/`config.set`/`config.unset`；UI 层按新管理台重建组件（按 PM spec §6.1：`PanelPage`、`SkillsView`、`SkillsListView`、`SkillsHealthStrip`、`SkillsToolbar`、`SkillsTable`、`SkillRow`、`SkillDetailsRow`、`BulkBar`、`ConflictsView/Card/Preview`、`SettingsView`、`SourcesEditor`、`HealthPanel`、atoms 等）；store/ui 字段按 spec §6.3（`selected/scopeKey/bulkConfirm/conflictMovePreview/rootsDraft/focusRequest`；`lastWrite={token,kind,entries,roots?}`）；selectors 按 spec §6.4（`skillState/skillMatches/scoreSkill/scopeSkills/countByStatus/sortSkills/shortRootLabel/highlightSegments/conflictQuickFix/simulateWinner/previewRootsMove/classifyDiscoveryErrors/validateRootsDraft/reorderRoot/buildHealthSummary`）；actions 按 spec §6.5（`toggleSkill/confirmBulkDisable/bulkEnableSelected/undoLastAction/applyRoots/openSettings/closeSettings/saveRootsDraft` 等；`applyRoots` 与 `saveRootsDraft` 成功都写 `lastWrite.kind=roots` previous roots 供共享一层撤销）；验收锚点：`data-skn-root/subnav/skill/skill-state/skills-table/bulk/confirm/conflict/settings/sources/health/notice/advanced`、`id skn-skills-search / skn-conflicts-search / skn-settings-trigger`；列表默认 50 + 显示更多；来源目录草稿 + 显式保存 + 未保存守卫；不改后端（MVP）。
- **可重写范围（D-10）**：技能页 DOM（含原生 table）、CSS（`skn_` 前缀 + 单 style）、文案键、旧 DOM id、旧测试断言（`test/ui-page.mjs` 实测 273/273 checks 针对旧 DOM；PM 已确认并修正 spec §6.7/§10.2/§11 为 273 基线；按行为重写且 ≥273 + 新功能断言、覆盖全部新 AC，含新 selectors 单测与 E2E 用例）；保留 5 slot、`__ModuleLoader__` 契约、`dsh.client.inject`（slots/locale）、React-only、无新运行时依赖、无 settingsScope 依赖；后端/后端测试/`build --check` 不降级。
- **分阶段**：MVP = 概念 A 全部（健康摘要+状态分段/告警、搜索相关度/高亮、分类/来源筛选、原生表格 50/页+显示更多、行内详情行、单条开关+通知撤销、批量选择+确认+撤销、冲突改用此文件预览+撤销、设置全页模式健康检查/来源目录/发现规则/策略/入口/高级、四表面一致性、响应式/亮暗/a11y、206 性能门禁、行为级测试与 E2E）；P1 = 分组（不分组/分类/来源）、行级 roving/Shift 选择、可选 rail 增强（不默认）；P2 = 结构化错误 code、拖拽排序、多级撤销（若产品改主意）、虚拟滚动。
- **风险**：① 960 列两行表格与 390 卡片式行需实拍验证 ≥8 行/无溢出；② 原生 table + 详情行 colspan 的键盘/读屏与展开保持；③ 选择语义（作用域变化清空、离开视图清空、刷新取交集、批量失败保留选择）需精确测试；④ 撤销一层与 roots/批量反向 ops 的构造与失败语义；⑤ 冲突预览客户端模拟的保守资格与受影响集合；⑥ 设置草稿与即时字段并存（0 次失焦写、409、保存期间服务器变更提示）；⑦ 设置按钮隐藏后返回/焦点回按钮、beforeunload 仅在 dirty；⑧ 旧测试全量行为重写需 QA 同步；⑨ `plugins.tab` 宿主外层 tab 不可隐藏（仅隐藏本组件 tabs/子导航）需在验收口径写明。

## 8. 验收清单（行为级，PM spec §4/§10 对齐）

**默认视图与规模**
1. 1440×1000 首屏可见 ≥8 行技能；默认名称 A→Z；默认只渲染 50 行 + `显示更多（剩余 156 个）`；无折叠分类；点显示更多 +50；全部显示后按钮消失。
2. 206 默认 DOM ≤1500 节点；1440/1280/768/390 无横向溢出（`docSW == vw`）；390 首屏能看到技能行（不再 y≈541 无技能名）；≤500 容器为卡片式行（复选在行首、命中 ≥44）。
3. 搜索 `tita` → 2 行（xag-tita / xag-weekly-report），名称/描述高亮 `<mark>`，多词 AND，相关度排序（名称命中优先于描述命中）；覆盖名称/描述/分类/来源/路径；空查询恢复 A→Z；1 字搜索不制造结果墙（50 行截断 + 显示更多）。

**行、状态、详情**
4. 行内同时可见：复选、名称按钮、冲突 chip（冲突行、非交互）、2 行描述、状态徽章、来源短标签（末两级路径，title 完整路径）+ 分类第二行、开关；桌面行高 56–66；目标命中 ≥44（开关 44×44）。
5. 三态措辞 已启用/已关闭/关闭未生效；主界面无「隐藏」；关闭未生效行内无额外说明行、解释只在展开详情；开关可操作，aria-label「取消关闭『name』」，点击后变已启用；通知「已记录关闭，但未生效：仍由 {provider} 提供。」（warn 可撤销）。
6. 同名冲突 chip 在任何冲突行显示；详情 `[查看冲突]` 进冲突视图并高亮；详情中冲突摘要含 K 个文件与当前生效文件；无冲突行无 chip。
7. 行内展开：默认不渲染详情行；点击名称/Enter/Space 展开（aria-expanded；aria-controls 仅详情行存在时）；显示文件路径+复制路径+复制技能名、来源目录、分类、提供方+优先级、模型/用户可调用、冲突摘要/查看冲突、关闭未生效解释；按名称保持、可多行；筛选/limit/刷新不清展开；复制反馈正确。

**开关与撤销**
8. 单条开关即时 1 次 `skill.toggle`（无确认、不乐观）；pending 不设原生 disabled（aria-disabled/aria-busy/事件守卫），成功/失败焦点都留原开关；成功通知条 `已关闭「x」`/`已启用「x」` + 撤销 + ×（role=status，不自动消失）；失败状态不变+错误+可重试；409 重试一次；网络未知重读 state 不重发。
9. 撤销一层共享：单条/批量/roots（冲突换源 + 来源目录保存）；仅成功项；撤销按钮 + 通知条 role=status；失效条件：×、下一次写（替换通知+清 lastWrite）、离开页面/刷新/卸载、已撤销；pending 时撤销 aria-disabled；单条撤销 `skill.toggle` 恢复 priorEnabled；批量撤销至多 2 个 `skill.bulk` ops 一次 `/apply`；roots 撤销 `config.set roots previous`（来源目录保存成功通知 `来源目录已保存 [撤销]`）；撤销失败保留当前状态不重试（409 一次）。
10. 批量/roots（含来源目录保存与冲突换源）撤销后状态与通知正确（已撤销 / 旧 roots 恢复）；旧撤销不可再用；无计时器自动消失。

**选择与批量**
11. 表头全选 = 当前 query+状态+分类+来源全部 N（含未渲染）；标签「全选当前筛选结果（N 个）」；三态 unchecked/indeterminate/checked；点击全选替换选择、已全选清空；作用域变化 selected=[] 且 limit=50；limit/展开/显示更多不清选择；刷新 selected∩现存；离开技能清单视图清空选择。
12. 批量栏位于工具条与表格之间，仅选中时渲染：`已选 N / 当前筛选 M` + `启用所选（N）`/`关闭所选（N）`/`清除选择`；无 no-op 选项时按钮不可用（aria-disabled）；aria-live 播报选中数。
13. 批量关闭总需确认（含仅 1 个）：同位置 inline 确认条（非 modal）含标题、跳过数（M>0）、不改 SKILL.md 可撤销说明、`[确认关闭 N 个]`（危险）+`[取消]`；默认焦点取消；Enter 不默认确认；Esc 取消回焦「关闭所选」；确认后 pending（aria-busy，选择/复选 aria-disabled 锁定）、只提交需变更项 1 次 `skill.bulk`；结果通知按 §4.5 优先级（`resultPartialIneffective`/`resultPartial`/`resultIneffective`/`resultOk`；全成功无未生效 ok、其余关闭类 warn）；**已处理项（含 applied+ok=false 未生效）移出选择、refused 保留选择**；全成功清空选择 + 通知 + 撤销（未生效项也可撤销=取消关闭记录）；109 个批量场景先确认、1 次请求、可撤销。
14. 批量启用无确认，1 次 `skill.bulk`（只含已关闭/未生效）；全部成功通知 `已启用 {ok} 个技能`（`resultEnabled`，tone ok）+ 撤销；启用有 refused 走 `skills.bulk.resultPartialEnabled`（warn，文案 `已启用 {ok} 个，{failed} 个失败`，不得出现“已关闭”）+ 第一失败原因；已关闭/未生效项移出选择。批量部分失败：refused 保留选择、applied/unchanged 与 applied+ok=false（未生效）均移出选择；通知按 `已记录关闭 {ok} 个，{failed} 个失败，{ineffective} 个未生效`（有失败且有未生效）/`已关闭 {ok} 个，{failed} 个失败`（仅失败）/`已记录关闭 {ok} 个，其中 {ineffective} 个未生效`（无失败有未生效）/`已关闭 {ok} 个技能`（全成功无未生效）+ 第一失败原因；撤销覆盖全部已处理项（含未生效）；网络未知保留全部选择并重读 state、无 lastWrite。旧组头「批量…」菜单已移除。

**冲突**
15. 冲突视图：搜索框（id skn-conflicts-search）+ `共 N 处同名冲突`（非 label 拼接）；卡片标题/可解性 chip/策略行/候选行（生效/被覆盖 + 来源短标签 + 路径 + 复制路径）；空态/搜索无结果 + 清除搜索；子导航冲突计数仅数字、aria-label「N 处同名冲突」。
16. 资格全满足才显示「改用此文件」（resolvable + first-wins + 全候选本插件 provider + 同 rank + root 有效）；不满足按原因给提示与「打开来源与设置」，不显示按钮。
17. 点击「改用此文件」→ 卡片内预览（非 modal）：目标来源移到第 1 位与当前位置、新胜者、受影响其他冲突名单或「不会影响其他同名冲突」、全局顺序提示、`[确认调整][取消]`；默认焦点取消；Esc 取消回焦；确认 pending → 1 次 `config.set roots`；成功清预览+通知 `已将 {shortRoot} 移到最前` + 撤销（恢复旧 roots）；失败保留预览+卡片内错误行+焦点错误行；状态无变化显示 unchanged。

**设置模式**
18. Skills 子导航仅 技能清单 | 冲突 (N)；页头 `[⚙ 来源与设置] [刷新]`（390 下仅图标、aria-label 不变；dirty 时圆点+aria-label）；从技能/冲突/MCP 与四表面均可进入设置；进入后隐藏本组件 tabs/子导航与来源与设置按钮自身，显示 `← 返回技能/返回 MCP` + `h2 来源与设置` + 刷新；返回记忆来源页并把焦点还回「来源与设置」按钮；dirty 返回保留草稿并通知。四种表面标题/副标题层级符合 §4.1（panel h1；tab 无大标题有副标题；detail 不重复标题/副标题；旧 settings 无标题）。
19. 健康检查（`data-skn-health-panel`）：聚合缺失 root/errors/冲突/未生效；无问题「未发现问题。」；错误分类（skipped-skill/root-problem/catalog/mcp-inventory/more/unknown）本地化标题 + 路径 + 原始信息 `<details>` 含 raw + 复制路径；MCP 错误标题「MCP 清单读取失败」；链接 `[编辑来源目录]`/`[查看冲突]`/`[查看未生效]` 可用；页头仅告警 chip 无原始英文；健康条主 chip「N 个技能文件无法读取」只计 skipped+more，其他非 MCP 错误另显示「N 个发现错误」，MCP inventory 不计入技能告警。
20. 来源目录：排序 ↑↓（首/末 aria-disabled）、移除、添加输入框+添加按钮（每行 `data-skn-source-row`）；校验非空/绝对路径(/ 或 X:/)/去尾斜杠重复（就地 aria-invalid+role=alert，不追加）；至少保留 1 个；草稿只改 store 不发请求；保存条仅 dirty 出现：`未保存的修改` + `[保存来源目录]`（aria-disabled 非 disabled）+ `[取消]`；保存 1 次 `config.set roots`；成功重新初始化草稿、dirty=false、通知 `来源目录已保存` + `[撤销]`（恢复旧 roots，与冲突换源共享一层撤销）；失败保留草稿/选择+错误+焦点错误行+可重试；保存期间服务器变更提示 `[重新载入]`/`[保留我的修改]`；草稿离开保留、刷新丢失、dirty beforeunload；未保存 0 次 `/apply`。
21. 发现规则：maxDepth 仅值变化且 blur/Enter 才写（非法空/非整数/越界内联错误不提交、Esc 还原）；includeHidden/includeFlatRootFiles 仅值变化即写；pending 字段内 spinner/保存中；失败「保存失败：{reason}」保留值可 Esc 放弃；不整体回滚。
22. 同名冲突策略下拉改动即写（pending/失败内联）+ 解释 + 查看冲突链接；页面入口 radio/select 改动即写 + 说明；**页面入口只在设置出现**（四个页面页脚无入口卡）；高级 `<details>` 默认折叠含 watch/watchDebounceMs/providerName/rank/writeAccess；「恢复默认」仅可 reset 字段显式出现，点击即写。
23. 设置草稿与即时字段：未修改字段聚焦再失焦 0 次 `/apply`（含文本/数字/复选/下拉/入口/来源目录）；无效输入不发送；「恢复默认」仅对除 roots 外 9 个可 unset 字段显示（maxDepth/rank/watchDebounceMs/duplicatePolicy/watch/includeHidden/includeFlatRootFiles/providerName/writeAccess），显式点击才 `config.unset`，roots 不显示；writable=false 时所有写控件禁用+说明，仍可查看/复制/搜索/展开。

**无障碍/主题/异常/回归**
24. Tab 路径：搜索框→分类→来源→[清除筛选（激活时）]→表头全选→首行复选→首行开关 = 5/6 步（≤6）；状态分段单 Tab 停靠 + ←→↑↓/Home/End；`/` 聚焦当前搜索（冲突页→冲突搜索；设置不劫持）；Esc 关确认/预览/还原草稿并回焦；行名称 Enter/Space 展开；Space 切复选/开关。
25. 焦点：单条开关成功/失败留开关；确认默认焦点取消；取消/Esc 回关闭所选；确认成功焦点移通知条撤销（无撤销则通知容器聚焦）；撤销留通知；通知关闭回触发；设置返回回按钮；保存成功留保存按钮；移除来源行落相邻/添加输入；冲突预览取消/Esc/失败按 §4.7；加载失败错误卡/重试；不落 body。
26. ARIA/语义：原生 table+caption+th scope；表头全选 indeterminate；开关 role=switch+aria-checked+aria-label 三态；名称按钮 aria-expanded+controls 仅在详情行存在；`<mark>` 文本连续；状态 radiogroup；aria-controls 不悬空；无 `▢/⌕` 空态图标；无未命名可见控件；选择数 aria-live polite；通知 role=status/alert；确认条 role=group；图标按钮 aria-label；标题层级 h1→h2→h3 不跳级。
27. 亮/暗主题截图正常（仅 Host tokens、单 style、无颜色字面量/静态 token；正文/提示 ≥4.5:1、语义混色 ≥6.2:1 亮/≥9.7:1 暗、焦点环 ≥3:1；命中 ≥44；prefers-reduced-motion 生效）。
28. 只读/加载/错误/刷新失败/空/无匹配：只读横幅+写控件禁用；骨架 aria-busy；加载失败错误卡+重试+技术详情（原始 reason 保留）；刷新失败保留旧数据+横幅；空库可进设置加来源；无匹配可清除筛选并回焦搜索；均有恢复路径。
29. 失败保底：批量/保存/撤销/冲突调整失败保留选择/草稿/预览 + 错误 role=alert + 重试/恢复；409 自动重读重试一次并提示；网络未知重读不重发。离开/刷新使撤销失效；dirty 草稿 beforeunload。
30. i18n：zh/en 成对、占位符一致、无硬编码可见英文（原始错误/路径/技能名/工具名除外）；切 zh 全中文；无「隐藏」残留（状态描述）；术语与 PM spec 一致。
31. 回归/门禁：新行为级测试 + E2E（1440/1280/768/390、亮暗、206 规模）+ 性能门禁（DOM ≤1500、首屏 50 行、搜索输入→渲染 ≤100ms、206 首屏渲染 ≤200ms、首屏 ≥8 行）；`/state`+`/apply` 与 MCP 页现有行为不回归；旧 UI 测试按行为重写覆盖不降（`test/ui-page.mjs` 实测 273/273 → 新行为 ≥273 + 新功能断言；PM 已修正 spec 基线）；`docs/copy-zh-en.md` 与 i18n 键同步；`node test/all.mjs` 全绿（f44 blocked 视为环境）、`build-client --check` 通过、5 槽位/单 style/仅 require react/无新依赖/无 git commit。

### 8.1 与 PM spec §10.2 AC-01..33 的对应与补充

- **对应关系**：本文第 1–3 条≈AC-01/02/03/30；第 4–7 条≈AC-05/06/26；第 8–10 条≈AC-07/08/13；第 11–14 条≈AC-09/10/11/12/14/15；第 15–17 条≈AC-17/18；第 18–23 条≈AC-19/20/21/22/23/24；第 24–27 条≈AC-25/26/27/28；第 28–29 条≈AC-16/20/21/22/31；第 30–31 条≈AC-29/31/32。**PM spec §10.2 的 AC-01..33 是最终验收依据**，如本文表述与之有差异，以 PM spec 为准。
- **补充到 AC 的细节（本文未单列但已在规范中）**：AC-03 搜索 `a` → 50 行 + `skills.searchMany` 提示；AC-04 状态计数切换筛选不跳变；AC-05 折叠行 DOM 不含完整路径；AC-06 `aria-controls` 折叠态无悬空（Esc 收起可选）；AC-17 冲突卡片不出现 `#N` 索引式序号；AC-21 来源目录取消还原 `doc.config.roots` 并清 draft/error；保存成功通知 `来源目录已保存` + `[撤销]`（恢复旧 roots）；AC-22 保存成功/取消清 dirty、dirty 时 `beforeunload` 注册；AC-23 非法输入内联错误不提交、Esc 还原、高级默认折叠、恢复默认可用（MVP 仅除 roots 外 9 个可 unset 字段显式显示次要恢复默认；roots 由来源目录编辑器管理）；AC-14 部分失败分类：2 refused + 8 applied → 已处理 8 移出选择、失败 2 保留选择；若 8 个中有 Y 个 applied+ok=false 则通知 `已记录关闭 8 个，其中 Y 个未生效`；有 refused 时 `已记录关闭 X 个，Y 个失败，Z 个未生效`；启用有 refused 走 resultPartialEnabled（warn，已启用 {ok} 个，{failed} 个失败，不得出现“已关闭”）；AC-24 页面入口切换后侧边栏图标即时挂/卸；AC-30 性能数字 200ms/100ms/DOM 1500/`/state` 无新字段；AC-33 人工走查三个剧本（找 Tita 并关；批量关 109 先确认+撤销；看错误→设置→来源修复）+ 亮/暗/4 宽度截图归档；AC-32 交付契约（5 槽位、inject、单 style、仅 require react、无新运行时依赖、`build --check`、`all.mjs` 全绿、无 git commit）。

## 9. 与 PM spec 的对齐状态与剩余待决

**已按 PM spec（含 16:57 PART2 与随后确认）定稿（本文遵循）**：主形态 A（全宽表格）；内容宽 960；默认 A→Z + 每页 50；搜索多词 AND + 1000/800/600/300/200 计分 + 仅名称/描述高亮 + 单字高命中提示；状态分段在健康摘要条内 + 告警 chip 仅 >0（全量口径；`{N} 个技能文件无法读取` 只计 skipped-skill+more；其他非 MCP 错误另显示 `{N} 个发现错误`；MCP inventory 不计入技能告警）；通知条实际位置=滚动内容顶部 sticky（页头之下、页面 tabs/健康条之上；线框为展示可留在工具条下）；来源目录保存也提供 `[撤销]`（与冲突换源共用 roots 一层撤销）；恢复默认 MVP 仅除 roots 外 9 个可 unset 字段显式显示（roots 由来源目录编辑器管理；`configMeta.overriddenFields` 为 P2 可选）；批量结果通知按 spec §4.4 优先级与 tone（含 applied+ok=false 未生效分类；`resultPartialIneffective`/`resultPartial`/`resultIneffective`/`resultOk`/`resultEnabled`/`resultPartialEnabled`）；分类/来源 visible 下拉、清除筛选仅激活时显示；MVP 无排序/分组、无快速视图 chips、无左栏/Inspector；全选当前筛选 N（含未渲染）、作用域变化/离开技能清单清空选择、刷新取交集；批量栏在工具条与表格之间，关闭总需确认（同位置 inline，默认焦点取消，Enter 不默认确认）；单条/批量/roots（冲突换源 + 来源目录保存，均 `lastWrite.kind=roots`）一层撤销；关闭未生效解释仅在详情、开关可操作；冲突改用资格 1–5 + 卡片内预览（含全局顺序提示、不出现 #N）+ 默认焦点取消 + 失败保留预览/内联错误；设置全页模式（页头 `[⚙ 来源与设置]`、隐藏 tabs/子导航、返回技能/返回 MCP、返回记忆页）；设置区块顺序 健康检查→来源目录→发现规则→同名冲突→页面入口→高级折叠；来源目录草稿显式保存/取消、服务器变更提示 reload/keep、离开保留+脏点+beforeunload；简单字段只改才写；页面入口只在设置；MVP 不改后端；旧契约行为级重写（`test/ui-page.mjs` 实测 273 checks→新行为 ≥273 + 新功能断言；PM 已修正 spec 基线为 273）；`sessionStorage` v2 仅持久化 activePage/subnav/query/status/category/source/conflictsQuery。
**已确认记录（PM 2026-12-26 后续消息，非待决）**：
1. 启用部分失败（spec §4.4/§9.2/AC-12 已更新）：新增 `skills.bulk.resultPartialEnabled` = zh「已启用 {ok} 个，{failed} 个失败」/ en「Turned on {ok}, {failed} failed」（tone=warn）；启用有 refused 时用它（不得出现“已关闭”）；关闭类仍用 resultPartial/resultPartialIneffective/resultIneffective/resultOk；§9 原“实现提醒”已确认关闭。
2. 告警 chip 计数：`{N} 个技能文件无法读取` 只计 skipped-skill 与 more 类；其他非 MCP 发现错误另显示 `{N} 个发现错误` 分别计数；MCP inventory 不计入技能告警、只在设置健康检查显示。
3. 通知条位置：滚动内容顶部 sticky（页头之下、页面 tabs/健康条之上；不遮页头按钮、不与健康条重叠）；线框为展示可留在工具条下方，实现不得按线框放错位置；390 检查不占满首屏。
4. 来源目录保存撤销：冲突换源与来源目录保存都写 `lastWrite.kind=roots`（previous roots），成功通知均给 `[撤销]`（来源保存：`来源目录已保存` + `[撤销]`），共享一层撤销；下一次写/关闭/离开/刷新即失效。
5. 恢复默认（spec §4.3F）：MVP 仅除 roots 外 9 个可 unset 字段（maxDepth、rank、watchDebounceMs、duplicatePolicy、watch、includeHidden、includeFlatRootFiles、providerName、writeAccess）显示次要「恢复默认」，显式点击才 `config.unset`；roots 不提供（由来源目录编辑器保存/取消/重新载入管理）；`configMeta.overriddenFields` 留 P2。
6. 测试基线（spec §6.7/§10.2/§11）：旧 `test/ui-page.mjs` 实测 273/273，重写后 ≥273 + 新功能断言；279 已从 spec 清除。
7. 批量 applied-but-ok=false（spec §4.4/§9.2/AC-14）：单条文案不变；关闭类通知优先级 ①`已记录关闭 {ok} 个，{failed} 个失败，{ineffective} 个未生效`（`resultPartialIneffective`）②`已关闭 {ok} 个，{failed} 个失败`（`resultPartial`）③`已记录关闭 {ok} 个，其中 {ineffective} 个未生效`（`resultIneffective`）④`已关闭 {ok} 个技能`（`resultOk`）；启用 `已启用 {ok} 个技能`（`resultEnabled`）；tone：关闭类除全成功无未生效为 ok 外均 warn；启用全部成功 resultEnabled ok、启用有 refused 用 `skills.bulk.resultPartialEnabled`（已启用 {ok} 个，{failed} 个失败，warn，不得出现“已关闭”）；关闭类 resultPartial 文案严格用「已关闭 {ok} 个，{failed} 个失败」，仅含未生效的两种 key 用「已记录关闭」；未生效计入 ok/已处理、移出选择、可撤销（取消关闭记录）；refused 才算失败并保留选择。
8. 无其他 PM 待决点。

**剩余实现细节（不阻断，均为微调级；PM 已无待决点）**：
1. ≤500 卡片式行中描述是否保持 2 行与收藏/复制入口位置（默认按 spec：来源/分类隐藏、详情可见、复制在详情）；390 下工具栏三控件换行与告警 chip 横向滚动具体排布在实现时微调。
2. 分组（P1）控件 DOM 位置（搜索框之前或筛选区）与 Tab 计数重验策略；MVP 不加。
3. 搜索高亮 `<mark>` 在暗色的对比度取 `state-business-primary 16%` tint（已按 token 计算）；如需更强可用 20%，以亮暗截图验收。
4. 冲突预览受影响集合的平局规则（root 顺序相同保持原 winner）已按 spec；如后端/多 provider 边界出现差异以宿主 state 为准并在预览文案加「以保存后结果为准」。
5. 错误分类正则与 MCP 清单错误归属已按 spec §4.3A；后端未来提供结构化 errors 可替换客户端正则（P2）。

## 10. 证据与引用

- `docs/design/skills-page-product-review.md`、`docs/design/skills-page-product-spec.md`（PM 最终产品方案，优先于本文）；`docs/design/skills-page-product-wireframes.svg` / `-flows.svg`（PM 线框/流程）；本文件 3 张 SVG 为设计侧概念与组件视觉。
- `.sandbox/reports/pm-audit/scale/scale.json` / `scale/*.png`（206 默认/展开/搜索/筛选/批量菜单）；`.sandbox/evidence/skills-pm/state.json` / `summary.json` / `timing-trial.json`（206 技能/27 分类/.archive 109/1 冲突/1 错误/来源 3；GET /state ≈50–55ms）。
- `docs/design/ui-redesign.md` §4 Host token/对比度规则；`docs/design/ui-review-recheck.md` 上一版 UI 已知交互基线（本方案按新 IA 重写，不继承旧布局/DOM 契约）。
- `docs/design/skills-page-concept-a-listtable.svg`、`skills-page-concept-b-rail.svg`、`skills-page-concept-components.svg`。

