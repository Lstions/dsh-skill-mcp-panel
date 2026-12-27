# 技能页产品方案（skills-page-product-spec）

> 作者：product-manager（task-12）· 2026-12-26 · 状态：**待 lead/用户评审**（lead 已原则同意 D1–D5；本文件补齐细节与可执行验收）
> 依据：`docs/design/skills-page-product-review.md`（审计证据）、`docs/requirements.md`（F1–F8/N1–N6，其中 N5“分类折叠默认收起”被本方案推翻并说明）、`docs/design/ui-redesign.md`（继承其宿主视觉/异常矩阵，推翻其 IA 约束）。
> 协作：ui-designer（task-13，视觉与组件概念以 A 全宽库存表为主）、frontend-arch（实现方案对齐）；**用户审核前不进入实现**。

## 0. 一页纸：目标形态与关键决策

**目标形态：技能管理台（Skill Manager）**——默认首屏就是 206 条技能的可搜索、可筛选、可多选、可批量操作的清单；“分类”从首屏主角降为筛选/可选分组；风险动作必须有确认与撤销；健康问题从“页头英文报错”变成“可行动的告警 → 设置页修复”；“来源与设置”用页头设置按钮进入全页模式，不再在每个子视图页脚重复入口卡。

| # | 决策 | 结论 | 状态 |
|---|---|---|---|
| D-01 | 默认清单 | 平铺技能表（不按分类折叠）；默认名称 A→Z；搜索时按相关度；每页增量 50 条 | lead 原则同意 |
| D-02 | 批量 | 行复选框 + 全选当前筛选结果 + 批量栏；**移除**分类组头“批量…”菜单；批量关闭先 inline 确认；启用无需确认 | lead 原则同意 |
| D-03 | 撤销 | 单条/批量/来源顺序共用**一层撤销**（最近一次写操作），通知条内，仅对成功项；不跨刷新；下次写/关闭/离开即失效 | 本文件 §4.4 |
| D-04 | 状态措辞 | 已启用 / 已关闭 / **关闭未生效**；不用“隐藏”；“关闭未生效”的开关仍可操作（点击=取消关闭记录→已启用） | 本文件 §4.1.4 |
| D-05 | “来源与设置”落点 | **页头“来源与设置”按钮 → 全页设置模式**（非第三子视图、非第三顶栏页、非抽屉）；技能/MCP 两页均可进；隐藏 tabs/子导航，显示“← 返回” | 本文件 §3.2 |
| D-06 | 冲突修复 | 仅对“本插件可管理且同优先级”的可解冲突给“改用此文件”=把该来源移到第 1 位；预览含新胜者+受影响的其他冲突；确认一次 `config.set roots`；可撤销 | lead 原则同意 |
| D-07 | 入口位置 | 移入“来源与设置 → 页面入口”；技能清单/冲突/MCP/设置页脚不再出现入口卡 | lead 原则同意 |
| D-08 | 发现错误 | 页头不再平铺原始英文；健康条只显示告警 chip；设置“健康检查”显示本地化标题 + 可折叠原始信息 + 复制路径 | 本文件 §8.2 |
| D-09 | 保存模型 | 来源目录：草稿列表 + 显式保存/取消（上移/下移/移除/添加）；简单字段：下拉/复选改即写，文本/数字**仅值变化**后 blur/Enter 提交；高级折叠。**未修改失焦绝不写** | lead 原则同意 + 守卫见 §5.4 |
| D-10 | 旧契约 | 允许重写 `test/ui-page.mjs` / E2E 为行为级断言（覆盖不降）；旧 264 键文案/DOM id/分组折叠不再保留；仅保留宿主硬约束 | lead 原则同意 |
| D-11 | 分组/排序 | 可选“分组：不分组（默认）/分类/来源”为 **P1**（MVP 不做）；MVP 无排序控件（名称/相关度规则固定）；虚拟滚动 P2 | 本文件 §10 |
| D-12 | 后端 | **MVP 不改后端**；复用 `skill.toggle`/`skill.bulk`/`config.set`；结构化 errors 等为 P2 可选 | 本文件 §6.6 |

**Before → After 一览**

| 面向 | 现在（审计） | 改版后 |
|---|---|---|
| 首屏 | 27 个折叠分类，0 个技能名；入口卡在页内 | 工具条 + 状态计数 + 直接 50 条技能（名称/状态/来源/开关） |
| 找到要关的 | 只能按名字搜索或猜分类；搜索结果 206 条全展开无排序 | 搜索全字段 + 相关度 + 高亮；分类/来源/状态筛选；空态一键清除 |
| 批量 | 分类“批量…”整组 109 个点击即写、无确认无撤销 | 多选任意技能 + 全选当前筛选 + 确认条 + 撤销 |
| 状态 | 已启用/已关闭/已隐藏但未生效 混用；“已关闭 N 个”口径矛盾 | 已启用/已关闭/关闭未生效；计数=当前范围且三态相加=全部 |
| 来源/路径 | 藏在行展开 7 行 dl；冲突标记只在未生效行 | 来源短标签+分类在行内；路径/根/可调用性进详情；冲突 chip 全行显示 |
| 冲突 | 解释 + 跳去手改 textarea | 直接“改用此文件”+ 影响预览 + 撤销；不可解只解释 |
| 配置 | 10 字段长表单 + 每行重置；失焦即写；英文错误在页头 | “来源与设置”全页模式：健康检查、来源目录列表编辑器、简单字段只改才写、高级折叠 |
| 入口 | 4 个页面底部都有“入口与外观”卡 | 只在设置模式的“页面入口”区 |
| 键盘 | 搜索到首行开关 12 Tab；切换后焦点丢 BODY | ≤6 Tab；切换后焦点留在开关；状态 radiogroup 单 Tab 停靠 |

## 1. 产品目标与原则

### 1.1 目标

让一个拥有 100–500 个技能的用户，在 10 秒内回答三个问题——**我有哪些技能、哪些当前关着/没生效、哪里有问题**；并在 2 次交互内完成“**找到某个/某批技能并安全地启用或关闭**”；批量/危险动作**不可能误点无退路**。

可量化成功标准（详见 §10）：
- 206 技能默认首屏可见 ≥8 行技能（现在 0）；默认只渲染 50 行，DOM ≤1,500 节点（现在展开全部 2,969 节点/17,536px）。
- 从搜索框到当前筛选首行开关 ≤6 次 Tab（现在 12）；单条切换成功后焦点仍在原开关（现在 `BODY`）。
- 未修改字段失焦 0 次 `/apply`（现在每次 1 次）。
- 批量关闭 109 个：至少一次显式确认、1 次请求、可撤销（现在 0 确认/0 撤销）。
- 从进入冲突页到“改判成功” ≤3 次交互、1 次写请求、可撤销（现在需跳配置手改 textarea）。

### 1.2 产品原则（设计与实现冲突时的裁决顺序）

| # | 原则 | 含义 |
|---|---|---|
| P1 | **清单优先** | 首要视图是可操作的技能清单；“分类”只是筛选/可选分组，不当导航骨架。 |
| P2 | **说用户的语言** | 主界面用“启用/关闭/关闭未生效/来源目录/同名冲突”；`provider`、`rank`、`loopback`、`same-origin` 等只在“高级/详情”出现并配一句人话。 |
| P3 | **信息气味在行内** | 做决定所需的信息（名称、状态、来源、冲突、开关）不展开就可见；更细的实现事实进详情。 |
| P4 | **危险动作有确认有退路** | 单条开关即时但可撤销；批量关闭先确认；来源顺序调整给影响预览；任何成功写操作都留一层撤销。 |
| P5 | **搜索是主入口** | 全字段匹配、多关键词 AND、相关度排序、命中高亮、无结果可一键清除；搜索 1 字不制造结果墙。 |
| P6 | **问题前置但可行动** | 冲突/错误/未生效在页头用计数 chip 提示，点击直达处理面；原始错误不直接糊在主界面。 |
| P7 | **一处设置一处入口** | 页面入口只在设置里；不重复标题/不重复入口卡；不新增第四层导航。 |
| P8 | **已改才写，写必反馈** | 没有未修改的失焦写入；简单字段即时、复杂列表显式保存；保存失败保留草稿；状态永远来自宿主确认，不乐观更新。 |
| P9 | **一个页面四个入口一致** | 内容、标题层级、导航、键盘行为在侧边栏/插件页 tab/插件详情/设置插件页一致；详情/设置不重复它们的 host 标题。 |
| P10 | **可自动化验收** | 每条核心行为对应 E2E/单测断言；旧断言可以重写，但覆盖不降。 |

### 1.3 非目标（本轮不做）

不做 SKILL.md 正文预览/编辑（`/state` 不回传正文，安全与体积考虑，P2 另议）；不做技能市场/下载；不做 MCP 工具调用；不做多级撤销历史；不做拖拽排序（用 ↑↓ 按钮，拖拽 P2）；不做 URL 深链（沿用 sessionStorage）；不改后端状态契约；不新增第四层导航或第三个宿主页面。

## 2. 用户、任务与优先级

角色与任务见 review §3（A 日常使用者 / B 整理者 / C 排障者 / D 配置者），优先级按真实频率 × 阻塞程度：

| 优先级 | 任务 | 对应页面/流程 | 验收 |
|---|---|---|---|
| P0 | J1 定位（搜/筛/浏览） | 技能清单 | AC-01/03/04 |
| P0 | J2 判断（状态/来源/冲突一眼可见） | 技能清单行 + 详情 | AC-05/06/26 |
| P0 | J3 单条开关（焦点/反馈/撤销） | 技能清单 + 通知条 | AC-07/08 |
| P0 | J4 批量整理（选择/确认/撤销/失败） | 批量栏 + 确认条 | AC-09..15 |
| P1 | J5 核对路径/来源 | 行详情 | AC-05/06 |
| P1 | J6 冲突处理 | 冲突页 | AC-17/18 |
| P1 | J7 发现与修复配置 | 设置模式 | AC-19..24 |
| P1 | J8 避免迷失/误操作 | 全页 + 健康条 + 通知 | AC-07..18/25 |

## 3. 信息架构与导航

### 3.1 总体结构

```
技能与 MCP 管理（页面根，side panel / plugins.tab / plugins.detail.section / settings.plugins.tab）
├─ 页头：标题（仅 panel 表面）+  [来源与设置] [刷新]
├─ 顶层页面 tabs（宿主 pages 目录驱动，保持 2 个）：技能 | MCP
│  ├─ 技能：
│  │   ├─ 子导航：技能清单 | 冲突 (N)
│  │   ├─ 技能清单：健康摘要 → 工具条 → 批量栏 → 技能表（50/页 + 显示更多）
│  │   └─ 冲突：搜索 + 冲突卡片（改用此文件/预览/不可解解释）
│  └─ MCP：保持现有交互（添加/编辑/两步行内删除/失败原因/工具渐进/重新注册），移除页脚入口卡
└─ 设置模式（页头“来源与设置”按钮进入；覆盖整页，隐藏 tabs/子导航；显示 ← 返回）：
    ├─ 健康检查（发现错误本地化 + 来源目录缺失 + 冲突/未生效入口）
    ├─ 来源目录（列表编辑器，显式保存/取消）
    ├─ 发现规则（最大深度/隐藏目录/平铺文件）
    ├─ 同名冲突（策略）
    ├─ 页面入口（侧边栏 + 插件页 / 仅插件页）
    └─ 高级选项（折叠：文件监视/提供方名称/优先级/写操作校验）
```

### 3.2 决策：“来源与设置”的落点（lead 问题 1）

| 方案 | 优点 | 缺点/成本 | 结论 |
|---|---|---|---|
| A. Skills 内第三子视图（沿用旧“发现配置”） | 改动最小；继续留在 `SkillsPage` | MCP 页进不去（除非再复制入口）；设置里有页面入口/写校验等**插件级**项却挂在技能页下；第三子视图与 MCP 无关系 | ❌ |
| B. 宿主第三顶栏页面（新增 page 组件） | 全局可达 | 需新增 loader 组件 + pages 注册 + package/详情组件数变化；为低频任务常驻一个顶层 tab；与插件详情自带的“设置”tab 重名；本插件 settings/plugins.tab 入口里再出现第三 tab 噪音 | ❌（成本高、收益低） |
| C. 页头按钮 → **全页设置模式**（本方案） | 技能/MCP 两页同一按钮可达；不新增宿主页面/loader/槽位；进入后只显示设置，单焦点、无重复入口卡；返回记忆来源页；入口位置只在设置里出现一次 | 需管理 `settingsOpen` 状态、返回记忆、未保存草稿守卫、隐藏 tabs 的键盘焦点处理 | ✅ **推荐** |
| D. 齿轮 → 抽屉/弹层 | 不离开当前页 | 960/390 宽度下抽屉挤压内容；无障碍焦点陷阱与 portal 复杂度；设置内容多（来源列表+健康检查）不适合抽屉 | ❌ |

**推荐实现：C。** 页头右侧按钮 `[⚙ 来源与设置]`（390 下仅图标，aria-label 不变），与“刷新”并列；在任何页面/表面可见。点击后：`ui.settingsOpen = true`，`settingsReturnPage = 当前 activePage`；隐藏页面 tabs 与子导航，设置视图顶部显示 `← 返回`（返回按钮文案 `返回技能` / `返回 MCP`，aria-label 带目标页名）与标题“来源与设置”；再次点击页头按钮或返回即关闭。深层入口（健康条告警、“查看冲突”等）可带 `settingsFocus` 直接定位并聚焦某个字段/区块。

**不重复入口卡**：旧的 `EntryModeSection` / 入口与外观卡片从所有视图移除（`PanelPage` 页脚不再渲染）；“页面入口”仅在设置模式出现一次。MCP tab 内不再出现任何技能/入口设置；设置通过页头按钮从 MCP 页同样可达。

### 3.3 四个宿主入口的一致性（P9）

| 表面 | 标题 | 副标题 | 页头按钮 | 备注 |
|---|---|---|---|---|
| `panel`（侧边栏 main） | `h1 技能与 MCP 管理` | 一行价值说明（`查看来源与状态，批量整理技能开关。`） | 来源与设置、刷新 | 唯一有可见大标题的表面 |
| `plugins.tab`（插件页） | 无（宿主 tab 已显示“技能与 MCP”） | 同上一行 | 来源与设置、刷新 | 保留顶部 pills 以下直接是子导航 |
| `plugins.detail.section`（插件详情） | **不再重复**（宿主已有插件标题/描述） | 不重复（宿主已描述） | 来源与设置、刷新 | 内容紧接组件列表，不再多一个 768px 后的重复标题；heading 用 h2 起 |
| `settings.plugins.tab`（设置 → 插件） | 无（宿主 tab 已显示） | 同上 | 来源与设置、刷新 | 与 plugins.tab 同构 |
| 设置模式（所有表面） | `h2 来源与设置` + 返回按钮 | — | 刷新（来源与设置按钮为按下态/隐藏） | 隐藏页面 tabs 与子导航；返回记忆来源页 |

- 标题层级：panel 的 `h1` → 页内区块 `h2` → 行内详情/子区 `h3`；其他表面从 `h2` 起；不再出现 H3→H4 跳级。
- 任何表面都不再渲染 `入口与外观` 卡片；`plugins.detail.section` 的托管 `subject` 过滤逻辑不变。
- 页面内容宽度沿用 960px（`--skn-page` 列）；320–500 容器查询继续生效。

## 4. 页面与布局

线框见 `docs/design/skills-page-product-wireframes.svg`（桌面清单/390/冲突/设置）；流程见 `docs/design/skills-page-product-flows.svg`。

### 4.1 技能清单（默认视图）

**区域从上到下**

1. **页头**（§3.3）：标题 + `[来源与设置] [刷新]`。
2. **页面 tabs**：技能 | MCP（宿主 pages 目录驱动；本页保持 role=tab、roving、←→/Home/End）。
3. **子导航**：技能清单 | 冲突 `(N)`（`nav aria-label=技能子视图`；`button aria-current`；count 只显示数字，aria-label 为“N 处同名冲突”）。
4. **健康摘要条**（`data-skn-health`）：
   - 状态分段筛选（`radiogroup`，**单一 Tab 停靠**，←→ 切换）：`全部 206` · `已启用 205` · `已关闭 1` · `未生效 0`。数字是在“当前查询+分类+来源”范围内统计、**不含状态筛选本身**（点击后计数不跳变）；三态相加=全部。
   - 告警 chip（仅 >0 时显示，按钮；基于**全量数据**而非当前筛选，计数带 aria-label，逐类计算）：`{N} 处同名冲突`（→ 冲突视图）；`{N} 个技能文件无法读取`（**仅** `skipped-skill` + `more` 类错误，→ 设置健康检查）；`{N} 个发现错误`（其余非 MCP 的 catalog/root-problem/unknown 错误，与上一类分别计，→ 设置健康检查）；`{N} 个来源目录不存在`（doc.roots.exists=false，→ 设置来源目录）；`{N} 个关闭未生效`（→ 状态筛选=未生效）。MCP inventory 错误**不计入**技能告警（只在设置健康检查显示）。所有技能文件读取错误均为 skipped-skill 时可只显示“{N} 个技能文件无法读取”；混合其他错误时同时显示“{N} 个发现错误”。
   - 健康时只有状态 chips 一行；不显示“共 N 个技能/已关闭 N 个”两个口径的文本。
5. **工具条**（`role=search` 的容器或表单语义）：
   - 搜索框（`type=search`，id `skn-skills-search`，placeholder：`搜索名称、描述、分类、来源或路径`，aria-label `搜索技能`）；`/` 聚焦；原生 × 清除。
   - 分类下拉（`全部分类` + 每个分类 `名称（数量）`，按数量降序/名称）。
   - 来源下拉（`全部来源` + 短标签（末两级路径）+ `（数量）`；`title` 给完整路径；来源过滤按完整 root）。
   - `[清除筛选]` 仅当 query/category/source/status 任一非默认时显示，点击重置全部筛选/搜索并清空选择。
   - **MVP 无排序/分组控件**（规则固定；分组为 P1，若 P1 加入，需放在搜索框之前 DOM 顺序或接受 Tab 计数变化并重验 AC-25）。
6. **批量栏**（`role=region aria-label=批量操作`；仅 `selected.length > 0` 时渲染，位于工具条与表格之间；sticky 于内容顶部可选）：
   - `已选 N 个`（`aria-live=polite`；若当前筛选总数为 M，则 `已选 N / 当前筛选 M`）。
   - `[启用所选（N）]`（仅当选中项里存在已关闭/未生效项时可用；无确认）、`[关闭所选（N）]`（仅当选中项里存在已启用项时可用；进入确认态）、`[清除选择]`。
   - 确认态（同一位置替换为确认条，**非 modal**）：`关闭所选 N 个技能？` + `M 个已是关闭状态，将跳过。`（M>0 时）+ 说明 `关闭只影响模型与用户的调用，不会修改或删除 SKILL.md 文件；操作后可以撤销。` + `[确认关闭 N 个]`（危险主按钮）`[取消]`；进入确认态时焦点移到**取消**；Enter 不默认确认；Esc 取消并回焦“关闭所选”；确认后批量栏进入 pending（`aria-busy`），选择/复选框锁定（用 aria-disabled 而非 disabled，避免焦点丢失）。
7. **技能表**（原生 `<table>`；`<caption class=sr-only>` 例如“技能清单，共 N 个，当前显示前 50 个”；`data-skn-skills-table`）：
   - 表头：`选择`（表头复选框，aria-label `全选当前筛选结果（N 个）`，支持 indeterminate；点击：若未全选→选中当前筛选全部 N 个（含未渲染的），若已全选→清空选择）、`技能`、`状态`、`来源`、`开关`。
   - 行（`tr data-skn-skill data-skn-skill-state=enabled|disabled|ineffective`）：
     - 单元格 1：行复选框（aria-label `选择「name」`；与开关分离）。
     - 单元格 2（`th scope=row`）：名称按钮（id `skn-skill-toggle-<safeName>`，`aria-expanded`，`aria-controls` 仅在详情行存在时；点击/Enter 展开详情）+ 冲突 chip `同名冲突`（非交互徽章；只在 `conflict` 名称集合内）+ 描述（2 行截断，命中词 `<mark>`；展开后显示全文？详情里不需要重复描述）。
     - 单元格 3：状态徽章（见 §4.1.4）。
     - 单元格 4：来源短标签（末两级路径，如 `.hermes/skills`、`fixtures/skills-a`；title=完整路径）+ 第二行 muted 分类（`未分类` 或分类名）。
     - 单元格 5：开关（原生 checkbox role=switch；aria-label：启用→`关闭「name」`，已关闭→`启用「name」`，未生效→`取消关闭「name」`；**pending 时不使用原生 disabled**，用 `aria-disabled=true` + `aria-busy=true` + 事件守卫，保证焦点不丢）。
   - 展开详情行（紧跟在行后，`<tr class=skn-detail-row><td colspan=5>`）：两列网格：
     - 文件：完整 SKILL.md 路径（code）+ 复制路径按钮（aria-label `复制文件路径：name`）；复制技能名按钮（`复制技能名：name`）。
     - 来源目录：完整路径；分类；提供方 与 优先级（次要样式，标题 `高级信息` 可选）。
     - 可调用性：`模型可调用 是/否`、`用户可调用 是/否`。
     - 若同名冲突：`同名冲突：共 K 个文件提供此技能，当前生效的是此文件。` + `[查看冲突]`（→ 冲突视图并高亮该名称）。
     - 若关闭未生效：`关闭未生效：仍由 {provider} 提供。该技能由更近的注册表层提供，本插件无法覆盖它。` + 如冲突存在 `[查看冲突]`；否则无根因操作（不误导“调整来源顺序”一定有效）。
   - 行密度：桌面行高 56–66px（名称/徽章 18px + 描述 2×20px + 内边距 8px）；覆盖 960 列：复选框 28 + 名称弹性最小 320 + 状态 96 + 来源 150 + 开关 52 + gap。≤500 容器宽：转为卡片式行——第一行 名称+状态+开关，第二行 描述 2 行，来源/分类隐藏（详情内可见）；复选框保持在行首，目标 ≥44px。
8. **列表尾部**（`data-skn-list-footer`）：`已显示 {shown} / {total}`（仅 total>50 或搜索时显示，muted）+ `[显示更多（剩余 N 个）]` 按钮（每次 +50，aria-controls 表格）；全部显示后按钮消失。默认 limit=50；query/category/source/status/分组任一变化 → limit 重置 50、选择清空、details 保持按名称展开（不存在名称自然忽略）。
9. **通知条**（`data-skn-notice`，sticky 于内容顶部/页头下方，role：成功=status、失败=alert）：见 §4.4；不与健康条重叠。

#### 4.1.1 默认排序与相关度（lead 问题 2）

- **无搜索文本**：按名称升序，`localeCompare(b, undefined, { sensitivity: "base", numeric: true })`，名称相同再按来源/路径（理论上唯一）。
- **有搜索文本**：把输入按空白拆成词（AND：每个词都需在 name/description/category/provider/root/path 任意字段出现）。分数（每个词累加）：
  - 名称完全等于词：1000；名称以词开头：800；名称包含词：600；
  - 分类或来源（短/完整根）或路径包含词：300（只算一次/词）；
  - 描述包含词：200（只算一次/词）；
  - 所有词分数求和；平分按名称升序。
- 高亮：在名称与描述中对每个词做不区分大小写的 `<mark>` 包裹（React 分段渲染，不注入 HTML；避免 XSS）。分类/来源标签不高亮。
- 搜索框为空时不存在评分。

#### 4.1.2 筛选（MVP）

- 状态：radiogroup（`all|enabled|disabled|ineffective`），计数口径见 §4.1；`已关闭` 仅 `enabled=false && effective!==false`；`未生效` 仅 `enabled=false && effective===false`。
- 分类：单选下拉，选项按数量降序（同数量按名称）；`全部分类` 默认；值为 `skill.category` 原文（空字符串=根目录直接层，显示 `未分类` 或保留旧“（根目录直接层）”？**统一显示 `未分类`**，英文 `Uncategorized`；详情中仍可看到分类为空）。
- 来源：单选下拉，按 `config.roots`/`doc.roots` 顺序；选项 `短标签（数量）`；过滤按这些来源的 `skill.root` 匹配；不在 `roots` 列表中的 root（宿主内置无根技能）不进入来源筛选（显示在全部里，来源列显示 `内置`/短标签 `(built-in)`）。
- 搜索、分类、来源、状态共同构成“当前筛选”：`filtered = skills.filter(scope).filter(status)`；排序后应用 limit。
- **清除筛选**重置 query/status/category/source/all=all、limit=50、selected=[]、expanded 保留（按名称）；重新聚焦搜索框（可选）。

#### 4.1.3 “全选当前筛选结果”语义（lead 问题 2）

- 作用对象 = 当前 query+分类+来源+状态下的**全部** N 个技能（不是仅已渲染的 50 个）。
- 表头复选框三态：选中数=0 → unchecked；0<选中数<N → indeterminate（`indeterminate` DOM 属性同步）；=N → checked。
- 点击规则：若当前已全选 N → 取消全部（清空 selected）；否则 → selected = 全部当前筛选名称（若原本 selected 含其他名字，被替换）。
- 任何改变作用域的控件（query/status/category/source、以及 P1 的分组）变化即 `selected=[]`；`limit` 变化、行详情展开、`显示更多` 不清空。`doc` 刷新时：`selected = selected ∩ 现存技能名`（保持顺序），并清除不存在的。
- 离开技能清单视图（子导航/设置/页面 tab）→ 清空选择（避免隐藏选择）。
- 行复选框允许在默认 50 条里挑；选择可以跨“显示更多”累积（同一作用域内）；bulk 栏显示 `已选 N / 当前筛选 M`。

#### 4.1.4 状态措辞与可操作性（lead 问题 4）

| 数据事实 | 徽章（zh / en） | 行内其他 | 开关 | 详情 | 筛选归属 |
|---|---|---|---|---|---|
| `enabled !== false` | 已启用 / On | — | checked；点击=关闭 | 正常 | 已启用 |
| `enabled === false && effective !== false` | 已关闭 / Off | — | unchecked；点击=启用 | 正常 | 已关闭 |
| `enabled === false && effective === false` | **关闭未生效** / Off — not applied | 无额外行（解释在详情）；是否显示 icon？不用 | **unchecked，仍可操作**：点击=取消关闭记录→已启用；aria-label `取消关闭「name」` | 解释“仍由 {provider} 提供…” + 可选 [查看冲突]；不提供误导性的“调整来源顺序”除非存在同名冲突且可解 | 未生效 |
| 名称存在于 `doc.conflicts`（无论状态） | — | 名称旁 chip `同名冲突`；详情有 [查看冲突] | 同上 | 同名冲突摘要 + K 个文件 + 当前生效的是此文件 | — |

- **术语统一**：主界面只用“启用/关闭”；不用“隐藏/已隐藏”；“未生效”只作为“关闭未生效”的简写出现在筛选 chip 与计数（chip 文案 `未生效 0`，aria-label `关闭未生效`）；`aria-label` 与可见文案一致使用“关闭/启用”。
- 关闭未生效不假装“已关闭”：徽章明确写“关闭未生效”，通知条在其关闭请求成功但结果未生效时用 `已记录关闭，但未生效`（或直接展示该行状态；见 §5.1）。
- 状态计数：全部 = 已启用 + 已关闭 + 未生效（单元测试保证）。

### 4.2 冲突视图

**布局**：子导航激活“冲突”；顶部一行 `[搜索冲突技能（id skn-conflicts-search）]` + 右侧 `共 N 处同名冲突`（不是 label 拼接）；下方冲突卡片列表（`data-skn-conflict=name`）。

**卡片解剖**（每处冲突）
- 标题行：冲突技能名（strong）+ 状态 chip（`可解决`/`本插件无法改变`——由 `resolvable` 决定，不用整句长句）；右侧 [打开来源与设置] 文本链接（仅需要时）。
- 策略行：`当前策略：先到先得（靠前的来源胜出）` 或 `当前策略：报错（同名技能整组撤下）`；当 `policy==="error"` 时附提示 `调整来源顺序不会改变结果；可在来源与设置中把策略改为先到先得。` + `[更改冲突策略]`（进设置并聚焦策略字段）。
- 候选行（winner + losers，按“当前生效 / 被覆盖”分组；每行）：
  - 标签（生效/被覆盖）+ 来源短标签（`skills-a`）+ 完整路径（code，允许折行）+ `[复制路径]`；
  - 被覆盖行若可快捷修复：`[改用此文件]`；否则不显示。
- 解释（一行）：`先到先得：来源目录顺序决定胜者，排在前面的文件生效。` / `报错：同名技能不会出现在目录中，调用方不会读到错的那一份。`
- 不可解冲突（`resolvable===false`）：不显示“改用此文件”；显示 `该名字由更近的注册表层提供，调整本插件的来源目录不会改变结果。`

**“改用此文件”快捷修复的资格**（lead 问题 6；全部为客户端判定，基于 `doc.conflicts/config/roots`）：
1. `conflict.resolvable === true`；2. `conflict.policy === "first-wins"`（用 `conflict.policy` 字段；若缺省回退 `doc.config.duplicatePolicy`）；3. 全部候选（winner+losers）`provider === doc.config.providerName`；4. 全部候选 `rank` 相同；5. loser 的 `root` 与 winner 的 `root` 都非空且存在于 `doc.config.roots`（或 `doc.roots` 的路径集合）。
任一不满足 → 不显示按钮；卡片显示对应提示：
- 不满足 1：`本插件无法改变这个结果。`；
- 不满足 2：`当前策略为报错：同名技能会被整组撤下；请先在来源与设置中改为先到先得。` + 链接；
- 不满足 3/4/5：`该冲突涉及外部来源或不同优先级的提供方，调整来源顺序可能无效。` + [打开来源与设置]。

**点击“改用此文件” → 卡片内预览（非 modal）**：
- 标题：`改用「{shortRoot}」的文件？`
- 动作说明：`将来源目录 {shortRoot} 移到第 1 位（当前第 {index} 位）。该顺序对所有同名技能生效。`
- 新胜者：`调整后，由 {newWinnerPath} 生效。`
- 影响：`还会改变其他 {K} 处同名冲突的结果：{name1}、{name2}…`（K=0：`不会影响其他同名冲突。`）。**受影响集合**=对 `doc.conflicts` 中每个“同一资格”的冲突，按“把目标 root 移到 index 0 后的新 roots 顺序”模拟 winner（候选 = winner + losers；取 root 索引最小者；root 顺序相同时保持原 winner），winner.path 与当前不同的名称。
- 提示：`来源目录顺序是全局设置，会影响所有同名技能。`
- 按钮：`[确认调整]`（主按钮）`[取消]`；打开时焦点落“取消”（按设计：默认焦点**取消**）；Esc 取消回焦“改用此文件”；取消/切换预览清空 `conflictMovePreview`。
- 确认 → pending（`aria-busy`，按钮 aria-disabled）→ `config.set roots = nextRoots`（一次写）→ 成功后：`publishState`、清空预览、通知条 `已将 {shortRoot} 移到最前 [撤销]`；若原来冲突消失/胜者变化，卡片列表随状态刷新；若被拒/失败：保留预览与按钮，卡片内错误行 `调整失败：{reason}`（脱敏后的 detail），焦点移到错误行。
- 撤销：恢复旧 roots（一次 `config.set roots`），通知 `已撤销`；冲突恢复。

**其它**：冲突搜索按名称/胜者路径/来源/被覆盖者路径过滤；无结果空态给“清除搜索”按钮；无冲突时保留空态（`没有同名冲突。` + 说明），不显示空列表壳。

### 4.3 “来源与设置”（设置模式）

**顶部**：`← 返回{技能|MCP}` 按钮 + `h2 来源与设置` + 右侧 `[刷新]`（与页面页头同一按钮；设置模式不显示页面 tabs/子导航与“来源与设置”按钮自身）。返回按钮与页头按钮同义；返回前若 `rootsDraft.dirty`：草稿保留，toast/通知 `来源目录的修改尚未保存，已为你保留。`；设置入口按钮在任何页面显示一个“• 未保存”点（`aria-label` 含“有未保存的修改”）。

**区块顺序**：

#### A. 健康检查（`data-skn-health-panel`）
- 聚合：`doc.root` 缺失（`exists === false`）、`doc.errors` 分类结果、冲突数、关闭未生效数；无问题显示一行 `未发现问题。`
- 每条发现错误：本地化标题 + 路径（若有）+ `[复制路径]` + 折叠 `原始信息`（`<details>` 内 raw 字符串，`<code>` 可复制）；未知格式：`发现过程报告了问题` + raw 作为原始信息。
- 来源目录缺失：`来源目录不存在：{path}` + `[编辑来源目录]`（滚动并聚焦对应草稿行/输入框）；
- 冲突：`查看 {N} 处同名冲突`（→ 冲突视图）；未生效：`查看 {N} 个关闭未生效`（→ 技能清单筛选=未生效）。
- 分类规则（`classifyDiscoveryErrors`）：
  - `/^skipped unreadable or invalid skill file:\s*(.+)$/` → kind `skipped-skill`，path=捕获；
  - `/^root\s+(.+?):\s*(.+)$/` → kind `root-problem`，path=捕获1，detail=捕获2；
  - `/^the skill catalog could not be read:?\s*(.*)$/` → kind `catalog`；
  - `/^the MCP inventory could not be read:?\s*(.*)$/` → kind `mcp-inventory`；
  - `/^…? and (\d+) more unreadable or invalid skill file/` → kind `more`，count=捕获；
  - 其他 → kind `unknown`（标题通用 + raw）。
  注：MCP 清单错误仍显示在本页健康检查（同属 `doc.errors`），标题写“MCP 清单读取失败”，不误导为技能问题；MCP 页不新增错误条（保持现状）。

#### B. 来源目录（`SourcesEditor`；lead 问题 5）
- 说明一行：`排在前面的目录优先；同名技能会采用靠前来源的文件。`
- 列表（草稿，不写）：每行 = 排序序号 + 路径（code，完整可折行）+ 状态（`存在 · N 个技能` / `目录不存在` / 新加项 `保存后检查`）+ `↑`（上移，首行 aria-disabled）+ `↓`（末行 aria-disabled）+ `移除`（至少保留 1 个，否则 aria-disabled/提示）。所有按钮 aria-label 带路径（`上移来源目录 {path}` 等）。
- 添加：`[输入框：/绝对路径/到/skills] [添加]`；按 Enter 或添加按钮 → 校验（非空、绝对路径（以 `/` 开头或 `X:/`）、不与草稿中既有路径重复（去尾 `/` 后严格比较））→ 通过则追加到草稿末尾并清空输入；不通过就地报错（`aria-invalid` + role=alert），不追加。
- 变更只改 `ui.rootsDraft.roots` 与 `dirty`；**不发送请求**。每行 `data-skn-source-row`，当前 `doc.config.roots` 的对应项高亮“当前生效”可省略（草稿即所见）。
- 底部保存条（仅 dirty 或保存中/失败时显示）：`[保存来源目录]`（primary；无 dirty 或校验未通过时 `aria-disabled`）、`[取消]`（恢复为 `doc.config.roots`，清 draft/error）；左侧 `未保存的修改`。
- 保存：一次 `config.set roots = draft` → pending（aria-busy；按钮 aria-disabled）→ 成功（applied/unchanged）：`publishState` 后以新 `doc.config.roots` 重新初始化草稿、`dirty=false`、清 error，通知 `来源目录已保存`（role=status）并带 `[撤销]`（记录 `lastWrite.kind=roots`，previous=保存前 roots；与单条/批量共用一层撤销，下一次写/关闭/离开即失效；撤销 = 一次 `config.set roots previous`，成功通知 `已撤销`）；失败（refused/HTTP/网络/409 重试后仍失败）：**保留草稿**与选择、在保存条上方显示错误（`保存失败，修改已保留：{reason}`），焦点移到错误行，允许重试；409 按既有规则重读重试一次。
- 服务器状态变化冲突：保存期间如果 `doc.config.roots` 被别处改动（与进入编辑时 baseline 不同）→ 保存条上方提示 `来源目录已在别处更新。` + `[重新载入]`（丢弃本地草稿，载入服务器顺序，清 dirty）`[保留我的修改]`（保留草稿，可继续保存覆盖）；不自动覆盖用户草稿。
- 草稿生命周期：保存在共享 store 的 `ui`（内存）；离开设置/切子视图/切页面不丢；`beforeunload` 在 dirty 时弹浏览器确认；页面刷新后丢失（session 内仅内存）。保存成功/取消/重新载入后 `dirty=false`。
- 草稿校验在客户端只做基础校验；最终以宿主 `config.set` 结果为准（失败显示错误，不吞）。

#### C. 发现规则（简单字段，即时/只改才写）
- 最大深度（number，1–12）：onChange 仅本地；blur/Enter 且值 !== 当前 `doc.config.maxDepth` 才 `config.set`（未改不发请求）；非法输入（空/非整数/越界）显示内联错误，不提交，保留输入直到修正或 Esc 还原。
- 包含隐藏目录（checkbox）：toggle 即 `config.set`（值为 checked）；pending 时 aria-disabled/aria-busy，防重复。
- 包含直接放在来源目录里的技能文件（checkbox）：同上。
- 每个字段旁仅在有 pending 时显示 spinner/`保存中…`，成功后消失；失败在字段下显示 `保存失败：{reason}`（保留草稿值并显示错误，Esc 放弃草稿）；不整体回滚。

#### D. 同名冲突
- 策略下拉：`先到先得（保留第一个来源的文件）` / `报错（同名技能整组撤下）`；改动即 `config.set duplicatePolicy`（pending/失败内联提示）；附一行解释 + `查看 {N} 处同名冲突` 链接（有冲突时）。

#### E. 页面入口（原入口与外观）
- `radiogroup` 或两个单选卡片：`侧边栏 + 插件页（推荐）` / `仅插件页`；说明 `切换后立即生效；关闭后仍可从「插件」页进入。`；改动即 `config.set entryMode`；pending/失败内联提示。**不再出现在技能清单/冲突/MCP 页脚**。

#### F. 高级选项（`<details>` 默认折叠，`data-skn-advanced`）
- 标题 `高级选项` + 提示 `通常不需要修改。`
- 文件监视（watch，checkbox，即改即写）、刷新延迟（watchDebounceMs，number ≥50，只改才写）、提供方名称（providerName，text，required，只改才写；label `提供方名称`，hint `技能注册表中登记的名字；一般无需修改。`）、优先级（rank，number，只改才写；hint `同一层内数值小者优先；内置目录为 400/500。`）、写操作校验（writeAccess select：`同源（默认）`/`仅本机回环`；hint：`同源：只接受本页发起的写请求。仅本机回环：还要求请求来自本机。`）。
- 不单设“重置”大按钮列表；保留“恢复默认”（`config.unset`）为次要文本按钮：**MVP 对除 roots 外的 9 个可 unset 字段（maxDepth、rank、watchDebounceMs、duplicatePolicy、watch、includeHidden、includeFlatRootFiles、providerName、writeAccess）显示**（宿主 `/state` 无“是否被覆盖”元数据，不新增后端；roots 由来源目录编辑器的保存/取消/重新载入管理，不提供恢复默认）；显式点击才写（pending 同简单字段），失败内联提示；P2 可加 `configMeta.overriddenFields` 精确标注“已覆盖/默认值”。

### 4.4 单条开关、批量、确认与撤销（lead 问题 3）

**单条开关**：即时发送 `skill.toggle`（1 次 `/apply`），无确认；不使用乐观更新（开关保持旧值直到宿主返回并 `publishState`；pending 显示行内 spinner + aria-busy；**不设置原生 disabled**，避免焦点丢失，事件守卫忽略 pending 期间的重复触发）；成功：`publishState` + 通知条（`已关闭「name」` / `已启用「name」`，role=status）+ `[撤销]` + `[×]`；焦点仍在开关（同一元素、`checked` 更新）。结果为“关闭未生效”时：徽章/详情更新，通知文案 `已记录关闭，但未生效：仍由 {provider} 提供。`（tone warn；仍可撤销→取消关闭记录）。失败（refused/网络/未知/409 重试后仍失败）：状态不变，notify error（现有 noticeFromError 规则；网络未知先重读 state 不重发），焦点仍在开关。

**撤销**：
- 一层：store `lastWrite = { token, ops, prior, label }`（单条：`{kind:"skill.toggle", entries:[{name, priorEnabled}]}`；批量：entries 全部成功变更项及其旧值；来源顺序：`{kind:"roots", previous: roots}`——包含**冲突“改用此文件”**与**来源目录编辑器保存成功**两种 roots 写入）。通知条只有在 `lastWrite` 存在且 `notice.token===lastWrite.token` 时渲染 `[撤销]` 按钮；`role=status` 容器 + 按钮 aria-label `撤销上一次操作`。
- 位置：顶部通知条（与现有 notice 同一位置，页面内容顶部，sticky 于滚动容器内的页头下方），可见不随滚动丢失；文本 `已关闭「x」— 撤销`。
- 持续时长：**不自动消失**（没有计时器）；直到：用户点 ×、下一次写操作（新通知替换并清空 lastWrite）、离开当前页面/刷新/卸载、或点了撤销（撤销本身也产生一个不可再撤销的新通知 `已撤销`）。
- 并发多次写：写队列串行（现有 `enqueue`）；每次成功写替换 `lastWrite`（因此“并发多次”只有最后一次可撤销——明确不做历史栈）；pending 期间 `[撤销]` 不可用（aria-disabled）。
- 撤销执行：单条 → `skill.toggle {name, enabled: priorEnabled}`；批量 → 按旧值分组，构造至多 2 个 `skill.bulk` 操作（`enabled:true` 的旧值组 + `enabled:false` 的旧值组），**一次** `/apply`（ops 数组）提交；roots（冲突换源或来源目录保存）→ `config.set roots previous`。成功：通知 `已撤销` + 状态刷新；失败：通知 `撤销失败：{reason}`，**保留当前状态**（不乐观回滚），不自动重试（原子性以宿主返回为准；保留 lastWrite 与通知条 [撤销]，用户可手动重试，重试不产生新 lastWrite）；409 走既有重试一次。
- 批量撤销只覆盖当时 `applied` 的成功项；失败项不撤销；如果期间其他用户/标签页改了同一技能，按 revision fence 409 重读重试一次后以服务端结果为准。

**批量栏/确认**：见 §4.1 第 6 条。补充：**批量关闭总需确认**（即使仅 1 个被选）；**批量启用无需确认**（安全动作）→ 直接 `skill.bulk enabled=true`（只含当前已关闭/未生效的名字；若全为已启用则按钮不可用）。批量写请求只包含需要变化的名字（按当前 `enabled` 过滤 no-op；确认条显示跳过数）。

**批量结果与失败项**：`skill.bulk` 返回逐条结果（`results` 每项有 `status`/`target`/`detail`/`ok`）。分类口径：`status==="refused"` = 失败；`status` 为 applied/unchanged = 已处理（其中关闭请求 `status==="applied" && ok===false` = **已记录但未生效**，仍算已处理、移出选择、可撤销取消关闭记录）；网络/无逐条结果 = 未知。通知文案按以下优先级（tone：除“全部成功且无未生效”为 ok 外均为 warn）：
- 有失败且有未生效：`已记录关闭 {ok} 个，{failed} 个失败，{ineffective} 个未生效`（key `skills.bulk.resultPartialIneffective`）+ 第一失败原因（可展开/含 detail）；
- 仅失败：关闭操作 → `已关闭 {ok} 个，{failed} 个失败`（`skills.bulk.resultPartial`）；启用操作 → `已启用 {ok} 个，{failed} 个失败`（`skills.bulk.resultPartialEnabled`）；+ 第一失败原因；
- 无失败但有未生效：`已记录关闭 {ok} 个，其中 {ineffective} 个未生效`（`skills.bulk.resultIneffective`）；
- 全部成功且无未生效：`已关闭 {ok} 个技能`（`skills.bulk.resultOk`）；启用操作无未生效概念，全部成功用 `已启用 {ok} 个技能`（`skills.bulk.resultEnabled`，tone=ok）；启用有失败时走 `skills.bulk.resultPartialEnabled`（warn，文案 `已启用 {ok} 个，{failed} 个失败`，不得出现“已关闭”）；
- 未生效项计入 ok（已处理），**撤销覆盖全部已处理项（含未生效=取消关闭记录）**；`refused` 的名字**保留在选择中**，已处理项移出选择，批量栏显示 `已选 {failed} 个`，允许直接再次“关闭所选”；未知结果：不自动重试，重读 `/state`，通知 `写入结果未知…`（现有文案），**保留全部选择**，由用户确认后重试。

**通知条（NoticeBar）**：`{ key, tone, params, detail, detailCode, retried, undo?: { labelKey, token } }`；渲染 `role=status`(ok/muted) / `alert`(bad) / `role=status`(warn)；[撤销] 与 [×] 均为 aria-label 明确的按钮；不自动关闭；新通知出现时旧通知替换（同一时刻仅一条）。位置固定在内容顶部（sticky top 0，不遮住页头按钮）。

### 4.5 无障碍与键盘（MVP 最低要求）

- 页面内快捷键：`/` 聚焦当前可见搜索框（技能清单→技能搜索；冲突→冲突搜索；设置→不劫持）；Esc：确认条取消、预览取消、输入草稿还原（已有）；Ctrl/Cmd+Enter 保留（表单提交，技能页不涉及）。
- 状态筛选 radiogroup：ArrowLeft/Right/Up/Down 切换并即时过滤，Home/End；单一 Tab stop（roving tabindex）。
- 表格：原生 table + caption + th scope；行复选框/表头全选（indeterminate）；开关 role=switch + aria-checked + aria-label；`<mark>` 高亮可被读屏接受（文本仍连续）。
- 焦点：单条开关成功/失败后留在开关（**不 disabled**）；批量确认默认焦点“取消”，取消/Esc 回“关闭所选”，确认成功后焦点移到通知条“撤销”（若无撤销则通知条容器 tabIndex=-1 聚焦）；设置返回按钮关闭后焦点回到来源与设置按钮；保存成功焦点留在保存按钮（aria-disabled 而非 disabled）；来源行移除后焦点落到相邻行按钮或添加输入。
- `aria-controls` 只在目标 DOM 存在时设置（或目标始终渲染且 hidden）；标题层级不跳级；不使用 `▢`/`⌕` 等易被当控件的图标作为唯一空态标识（用语义 SVG 或省略）。
- 目标尺寸：所有可点击控件命中区 ≥44×44（粗指针媒体查询下提升；桌面至少 24×24，开关视觉 36×20、命中 44×32→升为 44×44）。
- **P1 增强**：行级 roving（方向键移动行、Space 开关、X 选择、Enter 展开）+ Shift 区间选择；MVP 保持 3 个 Tab 停靠/行（复选框、名称按钮、开关），从搜索框起 ≤6 Tab 到首行开关。

## 5. 核心流程与状态机

流程图总览见 `docs/design/skills-page-product-flows.svg`；文字状态机如下（实现与测试以此为准）。

### 5.1 单条开关（J3；无确认、即时写、焦点保留、一层撤销）

```
idle ──点击/空格（开关未 pending）──▶ pending(目标 skill:name, 开关保持旧 checked, aria-busy, aria-disabled, 忽略重复触发)
pending ──成功（1 次 POST /apply skill.toggle）──▶ applied
  applied: store 发布 state（enabled 翻转；若 enabled=false 且 effective=false → 行状态=关闭未生效）
           + notice { tone: ok|warn, key: skill.toggledOff/On（未生效用 skill.toggle.ineffective）, undo: { names:[name], priorEnabled } }
           + focus 保持在开关元素
pending ──HTTP/网络/409（重试一次后仍失败）──▶ failed: state 不变；notice error（网络未知先重读 /state 不重发）；focus 保持
pending ──409──▶ 重读 state → 自动重试一次（既有 PanelApi.apply 语义）
撤销（通知条）──▶ pending(undo) ──▶ 成功: 通知“已撤销”并发布 state；失败: 通知“撤销失败”，不乐观回滚
```

- 单条写操作成功才会替换 `lastWrite`（一层撤销）；下一次写/点×/离开/刷新即不可撤销。
- 若结果为未生效：行上徽章变“关闭未生效”，通知文案“已记录关闭，但未生效：仍由 {provider} 提供。”，撤销=恢复关闭前状态（启用）。

### 5.2 批量（J4；选择→确认→写→结果/撤销；失败项保留）

```
idle ──勾选行/表头全选──▶ selecting(selected=名称集合; bulkBar 显示 已选 N/当前筛选 M)
selecting ──作用域变更（query/status/category/source/分组）──▶ idle(selected=[])
selecting ──点“关闭所选”（存在 enabled 项）──▶ confirming({ names: 需关闭的已启用项 })  [不自动发请求]
confirming ──Esc/取消──▶ selecting（焦点回“关闭所选”）
confirming ──确认──▶ pending（1 次 POST /apply skill.bulk{names, enabled:false}；batch 栏 aria-busy）
pending ──全部成功──▶ done: 清空选择 + notice(已关闭 X 个 + undo{entries}) + 焦点到通知条“撤销”
pending ──部分 refused──▶ partial: 成功项移出选择；失败项保留 selected；notice(已关闭 X 个，Y 个失败 + 原因)；焦点通知条
pending ──网络/未知（无逐条结果）──▶ unknown: 保留全部 selected；重读 /state；notice(writeUnknown)；不自动重试
selecting ──点“启用所选”（存在关闭项）──▶ 直接 pending（无确认；names=仅当前关闭/未生效项）→ 同 done/partial/unknown
```

- 批量无 no-op 请求：`names` 由 `selected.filter(s => 当前 enabled 与目标相反)` 得到；若为空则按钮 aria-disabled。
- 撤销：只对成功项，按旧值分组，最多 2 个 `skill.bulk` op 一次 `/apply`（见 §4.4）；撤销失败保留现状。
- 确认条/批量栏在列表顶部（工具条下方）；不是 modal、无焦点陷阱；Enter 不默认确认。

### 5.3 冲突“改用此文件”（J6；预览→写 roots→撤销）

```
conflictCard(idle) ──点“改用此文件”（loser 行；仅 quickFix.eligible）──▶ previewing({ name, root, nextRoots, newWinner, affected })
previewing ──Esc/取消──▶ idle（焦点回“改用此文件”）
previewing ──确认──▶ pending（1 次 POST /apply config.set{roots:nextRoots}）
pending ──成功──▶ idle + 发布 state（冲突/胜者更新，可能冲突消失）+ notice(已将 {root} 移到最前 + undo{previousRoots})
pending ──失败──▶ previewing + 卡片内错误“调整失败：…”（焦点到错误行；草稿 nextRoots 可重试）
撤销通知 ──▶ config.set{roots: previousRoots}（一次写）→ 通知“已撤销”+ state 刷新
```

- 预览的 `affected` 由 `previewRootsMove` 计算（§6.4）——客户端模拟，宿主为最终权威；成功后以 `/state` 的 conflicts 为准。
- `resolvable=false` / `policy=error` / 外部 provider / 不同 rank / root 不在 config.roots → 不进入 previewing，只显示解释与去设置的链接。

### 5.4 来源目录编辑（显式保存 + 未保存守卫）

```
clean(baseline=doc.config.roots) ──上移/下移/移除/添加（校验通过）──▶ dirty(draft!=baseline; 不发请求)
dirty ──离开设置/切子视图/切页面──▶ dirty 保留（store 内存；设置按钮显示未保存点；返回恢复；不丢）
dirty ──编辑被拒绝（非绝对路径/重复/空/至少一个）──▶ dirty + inline error（aria-invalid，焦点到错误/输入）
dirty ──保存（校验通过）──▶ saving(1 次 config.set roots=draft; aria-busy)
saving ──成功（applied/unchanged）──▶ clean(baseline=新 doc.config.roots; draft 重置; notice 来源目录已保存 [撤销]; lastWrite.kind=roots)
saving ──失败（refused/HTTP/网络/409 重试后）──▶ dirty + 保留草稿 + 保存条上方错误“保存失败，修改已保留：…”（焦点错误）
dirty ──服务器 roots 变化（doc.config.roots !== baseline）──▶ dirty + 横幅“来源目录已在别处更新” [重新载入][保留我的修改]
dirty ──取消──▶ clean（弃草稿）; dirty ──beforeunload──▶ 浏览器确认
```

- 简单字段（发现规则/冲突策略/页面入口/高级）：下拉与复选 `onChange` 直接写；文本/数字只在 blur/Enter 且值严格变化时提交；pending 用 aria-busy/aria-disabled（不 native disabled，防焦点丢失）；失败显示字段级错误、保留输入不自动回滚。
- 未修改失焦 0 次 `/apply` 是硬验收（AC-23）。

### 5.5 页面加载/刷新/只读/写冲突（沿用现有矩阵）

| 状态 | 触发 | 界面 | 焦点/恢复 |
|---|---|---|---|
| 首次加载 | 无 doc | 骨架 + sr-only 状态文案 | — |
| 加载失败 | `/state` HTTP/网络/version | 错误卡（role=alert，tabIndex=-1），标题/原因/技术详情/重试按钮；焦点错误卡 | 重试后回列表 |
| 刷新失败 | 已有 doc 时刷新失败 | 保留旧数据 + 横幅 `刷新失败，显示的是上次读取的状态。` + 重试 | 不抢焦点 |
| 只读 | `writable=false` | 横幅；开关渲染但 `aria-disabled`/不可写；复选框/批量/保存/设置字段全部 aria-disabled + 说明；不发出写请求 | 保持可浏览/展开/复制 |
| 409 | 写入时 revision 过期 | PanelApi 自动重读并重试一次；仍失败按写失败处理 | 通知现有文案；不重复发送 |
| 写入结果未知 | 网络错误/无响应 | 不重发；重读 `/state`；通知 `写入结果未知…`（保留选择，批量） | 焦点按 §4.4 |
| refused | 宿主拒绝 | 字段/卡片/通知显示脱敏后的 detail；输入/选择保留 | 焦点到错误 |
| restart-required | 仅 MCP 相关（技能写不产生） | 既有 MCP 逻辑不变 | 既有 |

## 6. 组件、状态与接口设计（开发评审）

### 6.1 目录结构（src/client 目标）

```
src/client/
  api/panel-api.js, api/errors.js                  # 不改（read/apply/409 重试/revision）
  dom.js, runtime.js, contract.js, index.js        # index.js 仅保留槽位注册（5 槽位不变）
  components/
    PanelPage.js        # 表面壳：页头/标题规则/页面 tabs/设置模式切换/横幅/通知条/ErrorBoundary
    atoms.js            # Badge, Switch, CopyButton, EmptyState, Skeleton, Spinner, Checkbox, InlineError, IconButton
    ErrorBoundary.js
    skills/
      SkillsView.js          # 子导航（清单|冲突）+ 视图切换 + 选择作用域清理
      SkillsListView.js      # 健康条 + 工具条 + 批量栏 + 表格 + 尾部的组合
      SkillsHealthStrip.js   # 状态 radiogroup + 告警 chip
      SkillsToolbar.js       # 搜索/分类/来源/清除
      SkillsTable.js         # table 语义、表头全选、行与详情、显示更多
      SkillRow.js            # 行（复选框/名称按钮/徽章/来源/开关）
      SkillDetailsRow.js     # 展开详情（路径/根/分类/提供方/可调用性/冲突/未生效解释）
      BulkBar.js             # 选择态与确认态（同一组件）
    conflicts/
      ConflictsView.js       # 搜索 + 列表/空态
      ConflictCard.js        # 卡片 + 候选行 + 改用此文件触发
      ConflictFixPreview.js  # 预览（新胜者/受影响冲突/确认/取消/错误）
    settings/
      SettingsView.js        # 返回/标题/区块组合
      HealthPanel.js         # 健康检查（classifyDiscoveryErrors 结果）
      SourcesEditor.js       # 草稿列表编辑器 + 保存条 + 错误/冲突横幅
      DiscoveryFields.js     # 最大深度/隐藏目录/平铺文件
      ConflictPolicyField.js # 策略 select + 链接
      EntryModeField.js      # 页面入口 radio
      AdvancedFields.js      # <details> 高级（watch/debounce/providerName/rank/writeAccess/恢复默认）
    mcp/                     # 现有 MCP 组件原样保留（可平迁，不改行为；入口卡移除）
  store/
    panel-store.js           # 不改（useSyncExternalStore 外部 store）
    actions.js               # 新 actions：bulkSet/confirmBulkDisable/undoLastAction/applyRoots/rootsDraft/settingsOpen/select...
    selectors/
      index.js               # 汇总导出 + 既有 normalizeState/statusOf/serverView/mcp 相关保留
      skills.js              # skillState/filterSkills/scopeSkills/countByStatus/scoreSkill/sortSkills
      conflict.js            # conflictNamesOf/conflictQuickFix/previewRootsMove
      settings.js            # classifyDiscoveryErrors/validateRootsDraft/reorderRoots/shortRootLabel/rootDisplayList
      health.js              # buildHealthSummary(doc, config)
    ui-prefs.js              # 版本升 2；迁移：旧 version 1 丢弃（不兼容旧 UI 字段）
  i18n/page.zh.js, page.en.js   # 全量成对更新（含删除未用键；docs/copy-zh-en.md 同步）
  styles/client.css              # 单文件、按区块注释（shell / health / toolbar / table / bulk / conflicts / settings / responsive / a11y）
```

- 删除/替换：`SkillsPage.js`（旧分栏）、旧 `SkillRow.js`、`ConflictsSection.js`、`ConfigSection.js`、旧 `EntryModeSection.js` 的页内嵌用法。`EntryModeField.js` 是重构后的设置区块。MCP 文件不动。
- 构建：沿用 `scripts/build-client.mjs`（esbuild devDependency）；**无新增运行时依赖**；单 `<style data-plugin-css>` 标签不变（`test/client.mjs` 契约保留）。
- 样式只用 `--dsw-alias-*` token/派生，无硬编码颜色；容器查询继续沿用；所有类名保持 `skn_` 前缀。

### 6.2 关键组件接口（props）

| 组件 | props（输入） | 职责 / 事件 |
|---|---|---|
| `PanelPage` | `{ t, surface, subject, fetchImpl, runtime }` | 表面版式（panel/tab/detail/settings）、页面 tabs、设置模式、全局横幅、通知条、分享同一 runtime store |
| `SkillsView` | `{ t, doc, ui, pending, actions }` | 子导航 `清单|冲突`；渲染 `SkillsListView` 或 `ConflictsView`；切换时清选择 |
| `SkillsListView` | `{ t, doc, ui, pending, actions }` | 由 selectors 计算 scope/filtered/counts/rows；组合健康条/工具条/批量栏/表格 |
| `SkillsHealthStrip` | `{ t, counts, alerts, status, onStatus, onAlert(action) }` | `role=radiogroup` 状态 chips（roving）+ 告警 buttons；aria-label 带计数 |
| `SkillsToolbar` | `{ t, query, category, root, categories, roots, filtering, onQuery, onCategory, onRoot, onClear }` | 搜索(input#skn-skills-search)/两个 select/清除；`/` 由 PanelPage 统一处理 |
| `SkillsTable` | `{ t, rows, selected, expanded, pending, writable, total, shown, hasMore, onSelect, onSelectAll, onToggleExpand, onToggleSkill, onShowMore, onCopy }` | 原生 table；表头三态复选框；行/详情；`显示更多`；`data-skn-skill` |
| `SkillRow` | `{ t, skill, view, conflict, expanded, selected, pending, writable, onExpand, onSelect, onToggle, onCopyPath, onCopyName, onViewConflicts }` | 行单元格；开关 aria-label 按状态；pending 用 aria-disabled；名称按钮 aria-expanded |
| `SkillDetailsRow` | `{ t, skill, conflict, colSpan=5, onCopyPath, onCopyName, onViewConflicts }` | 详情网格：路径/来源/分类/提供方/优先级/可调用性/冲突/未生效解释 |
| `BulkBar` | `{ t, selectedCount, scopeTotal, canEnable, canDisable, confirm, pending, onEnable, onDisable, onClear, onConfirm, onCancel }` | 选择态/确认态；`role=region`；`aria-live` 选择计数；默认焦点/回焦 |
| `ConflictsView` | `{ t, doc, ui, pending, actions }` | 搜索/空态/卡片列表；`data-skn-conflict`；高亮参数 |
| `ConflictCard` | `{ t, conflict, config, quickFix, preview, pending, onUseThis, onConfirm, onCancel, onOpenSettings, onCopy }` | 卡片；资格由 `conflictQuickFix` 传入；预览展开 |
| `ConflictFixPreview` | `{ t, preview, pending, error, onConfirm, onCancel }` | 新胜者/受影响名单/全局提示/[确认调整][取消]/错误；默认焦点取消 |
| `SettingsView` | `{ t, doc, ui, pending, actions }` | 返回按钮/标题/健康检查/来源目录/发现规则/策略/页面入口/高级；隐藏 tabs（由 PanelPage 做） |
| `HealthPanel` | `{ t, issues, counts, onCopy, onOpenField, onOpenConflicts, onShowIneffective }` | 本地化错误行 + 原始信息 details + 链接 |
| `SourcesEditor` | `{ t, baseline, statusByPath, draft, dirty, error, pending, conflictBanner, onMove, onRemove, onAdd, onSave, onCancel, onReload, onKeep }` | 草稿列表/校验/保存条/错误/未保存/服务器变化横幅 |
| `DiscoveryFields` / `AdvancedFields` | `{ t, config, pending, writable, onSet, onChangeDraft }` | 受控字段：只改才提交；错误/aria-invalid；恢复默认 |
| `EntryModeField` | `{ t, value, disabled, pending, onChange }` | 页面入口 radio（在设置内唯一出现） |
| `NoticeBar`（内嵌 PanelPage 或独立） | `{ t, notice, undo, onUndo, onDismiss }` | tone/role；[撤销]/[×]；不自动消失 |

### 6.3 UI 状态（store.ui；从现有 store 扩展）

```js
// ui-prefs v2（sessionStorage 仅持久化：activePage/subnav/query/status/category/source/conflictsQuery）
ui = {
  activePage: "skills" | "mcp",
  subnav: "skills" | "conflicts",
  settingsOpen: false,
  settingsReturnPage: "skills" | "mcp",
  settingsFocus: null | "health" | "roots" | "duplicatePolicy" | "entry",
  query: "", statusFilter: "all", categoryFilter: "", rootFilter: "",
  expanded: { [name]: true },
  selected: [],                 // string[]（当前作用域）
  scopeKey: "",                 // 查询/状态/分类/来源的规范化字符串；变化即清选择
  limit: 50,
  bulkConfirm: null,            // { names: string[] } 关闭确认态（仅 disable）；enable 无确认
  conflictsQuery: "",
  conflictMovePreview: null,    // { name, root, nextRoots, newWinnerPath, affected: string[] }
  rootsDraft: null,             // { baseline: string[], roots: string[], error?: {key,params}, serverChanged?: boolean }
  focusRequest: null            // 既有 {id, token}（复用；切换/关闭/保存后的焦点恢复）
}
// store 新字段（不持久化）
lastWrite = { token, kind: "skill.toggle" | "skill.bulk" | "roots", entries: [{name, enabled}], roots?: string[], at } | null
// notice 扩展：notice.undo = { token, labelKey }（仅当 token===lastWrite.token）
```

- 选择与作用域：`scopeKey = JSON.stringify([query.trim(), statusFilter, categoryFilter, rootFilter])`；任何 action 改这四项前先 `selected=[]`。刷新 `doc` 后 `selected = selected.filter(n => byName.has(n))`。
- 设置模式切换：`openSettings(focus)` 记录 `settingsReturnPage = activePage`；`closeSettings()` 清 `settingsOpen` 并恢复 `activePage=settingsReturnPage`；**不清 rootsDraft**；焦点回到“来源与设置”按钮。
- `rootsDraft` 只在 `openSettings` 期间创建/沿用；`doc.config.roots` 变化且 draft 未 dirty → 同步 baseline；dirty 且 baseline 不同 → `serverChanged=true`。
- 阻止重复写：各 action 使用 `pending`/`enqueue`（现有）与 `aria-disabled` 守卫；不引入新 store。

### 6.4 selectors（纯函数；供组件/单测；放 `store/selectors/`）

```js
// skills.js
skillState(skill) -> "enabled" | "disabled" | "ineffective"   // enabled!==false → enabled；enabled===false && effective===false → ineffective
normalizeQuery(q) -> string[]  // trim().toLowerCase().split(/s+/).filter(Boolean)
skillMatches(skill, terms) -> boolean   // 每个 term 在 name/description/category/provider/root/path 任一处 includes
scoreSkill(skill, terms) -> number       // §4.1.1 规则之和；0 表示不匹配
scopeSkills(skills, { query, category, root }) -> Skill[]   // 仅 query+category+root，不含 status
countByStatus(scoped) -> { all, enabled, disabled, ineffective }   // 分区计数，三项和=all
filterByStatus(scoped, status) -> Skill[]
sortSkills(list, { query }) -> Skill[]     // query 非空→score 降序+name 升序；空→name 升序
shortRootLabel(rootPath) -> string        // 省略 ~ 前缀；末两级路径；无根→"内置"
highlightSegments(text, terms) -> [{text, mark}]   // 供 <mark> 渲染（不注入 HTML）

// conflict.js
conflictNamesOf(doc) -> Set<string>
conflictQuickFix(conflict, { config, conflicts, roots }) -> {
  eligible, reasonKey,          // reasonKey: "conflicts.unresolvable" | "conflicts.errorPolicy" | "conflicts.externalProvider" | "conflicts.rankDiff" | "conflicts.rootMissing"
  root?, index?, nextRoots?, newWinnerPath?, affected: string[], previewRoots: string[]
}
simulateWinner(conflict, roots) -> path | undefined   // 候选 winner+losers；root 索引最小；tie 保持原 winner
previewRootsMove(conflicts, config, root) -> { nextRoots, newWinnerPath, affected }

// settings.js
classifyDiscoveryErrors(errors) -> [{ kind, headlineKey, path?, detail?, count?, raw }]
classifyRoot(rootEntry) -> { path, exists, skillCount }
validateRootsDraft(roots) -> { ok, errors: {index?, key, params}[] }   // 绝对路径/重复/至少 1 个
reorderRoot(roots, path, "top"|"up"|"down") -> string[]
rootsStatusMap(doc) -> Map<path, { exists, skillCount }>

// health.js
buildHealthSummary(doc, config) -> { total, conflicts, ineffective, missingRoots: string[], discoveryIssues: [{kind,...}], rawErrors }
```

单元测试要求：计数分区、评分序、差异、冲突资格 5 条件、受影响冲突模拟（0/1/多）、错误分类（5 种+unknown）、根路径校验。

### 6.5 actions 与写路径

现有 `runtime.actions`（`actions.js`）新增/调整（保持返回 runtime.actions 形状，测试可注入）：

```js
setUi(patch)                             // 既有（内部保持 scope 清选择逻辑）
setQuery(q) / setStatus(s) / setCategory(c) / setRoot(r) / resetFilters()   // 均：selected=[]; limit=50; 保留 expanded
setLimit(n)                              // 显示更多 +50（不清选择）
toggleExpand(name)
selectSkill(name, checked) / selectAllFiltered(checked) / clearSelection()
requestBulkDisable()                     // bulkConfirm = { names: 当前 selected 中 enabled 项 }
cancelBulkConfirm()
confirmBulkDisable() -> Promise          // applyOps([skill.bulk{names, enabled:false}], targets:["bulk"])
bulkEnableSelected() -> Promise          // selected 中 enabled=false 项；skill.bulk enabled:true
toggleSkill(skill) -> Promise            // 既有签名；成功后 lastWrite + notice.undo + 焦点保持（组件保证）
undoLastAction() -> Promise              // 按 §4.4 构造反向 ops（单条/批量/roots）；成功后 notice 已撤销
applyRoots(nextRoots, { source, name }) -> Promise   // config.set roots；targets:["roots"]；成功 lastWrite roots + notice undo
openSettings(focus) / closeSettings()
setRootsDraft(nextRoots) / addRoot(path) / removeRoot(path) / moveRoot(path, dir) / resetRootsDraft()   // 仅本地
saveRootsDraft() -> Promise              // 校验→config.set roots；成功记录 lastWrite.kind=roots + notice.undo；失败按 §5.4
reloadRootsDraft()                      // 服务器变化后重载（baseline=doc；dirty=false）
keepRootsDraft()                         // 保持草稿并清 serverChanged（允许覆盖保存）
setConfig(key, value)                    // 既有；调用方保证只改才调（文本/数字）；config.unset 恢复默认
openConflicts(name?) / viewConflictMove(root, name) / cancelConflictMove() / confirmConflictMove()
```

- 复用现有 `enqueue` 写队列、`markPending`、`noticeFromResult/Error`、`applyOps` 的 `uiBefore/uiSuccess/onResult` 钩子；不新增第二套重试逻辑。
- 写后始终 `publishState(outcome.state)`（本轮不乐观更新）；`applyOps` 的 notice 扩展为 `token` 与可选 `undo`。
- 失败项识别：`skill.bulk` 的 `outcome.results` 逐项；`status === "refused"` 为失败；其余（applied/unchanged）为成功。网络/无逐条结果按未知处理。

### 6.6 数据/接口依赖（不改后端；可选 P2）

**MVP 复用现有协议**（`lib/contract.js` STATE_VERSION=1；`/skill-mcp-panel/state`、`POST /skill-mcp-panel/apply`）：
- state 使用字段：`skills[]`（name/description/path/root/category/enabled/effective/shadowedBy/modelInvocable/userInvocable/provider/rank）、`conflicts[]`（name/winner{path,root,provider,rank}/losers[]/policy/resolvable）、`roots[]`（path/exists/skillCount）、`errors[]`（字符串）、`config{roots,maxDepth,includeHidden,includeFlatRootFiles,duplicatePolicy,watch,watchDebounceMs,rank,providerName,writeAccess,entryMode}`、`writable`、`revision`、`pages[]`。
- 写 ops：`skill.toggle {name, enabled}`；`skill.bulk {names, enabled}`（服务端支持 skills/names；单 op 可含 206 names；请求 ops 上限 5000）；`config.set {key, value}`（`roots` 数组、`duplicatePolicy`、`entryMode` 等）；`config.unset {key}`（恢复默认，可选保留）。
- 409：`PanelApi.apply` 已实现重读 revision 重试一次；为新 UI 复用，不改。
- 不需要新的 state 字段/新端点/新导出；不必改 `lib/**` 与后端测试。**接口评审结论：纯前端改版可行。**

**可选后端增补（P2，需 lead 批准才做）**：
| 增补 | 收益 | 成本 | 建议 |
|---|---|---|---|
| `state.errorDetails: [{code, path, message}]`（保留 `errors` 字符串兼容） | 错误不靠正则分类，未来可扩展更多 code/actions，i18n 更稳 | 改 `lib/state.js` + 测试 ~0.5 天；客户端可在有 errorDetails 时优先用 | 推荐 P2 |
| 批量结果直接给 `failed[]` 摘要（现 results 已足够） | 无需 | 0 | 不做 |
| 冲突预览 API（服务端计算 affected） | 精确处理 rank/provider 混用 | ~1 天 + 测试；当前已限制在同类可解场景，客户端模拟足够 | 不做 |
| 来源目录拖拽排序/文件选择器 | 体验 | 需平台能力/新依赖；MVP 用按钮 | P2 观察 |
| 撤销服务端事务 | 原子撤销 | 复杂；反向写+409 已可用 | 不做 |

### 6.7 测试与契约变更

- **必须重写**（旧 UI 契约不再保留）：`test/ui-page.mjs`（**实测基线 273/273 checks**，针对旧 DOM/文案）→ 新的行为断言（总数不得低于 273 + 新功能断言，且含 §10 的 AC 中可单测项）；`test/e2e/` 现有选择器适配（新 `data-skn-*`）；`docs/copy-zh-en.md` 键表/计数同步；`test/i18n-keys.mjs` 的已删键/新增键调整（保持 zh/en 成对与引用完整性）。
- **保留不动**：`test/client.mjs`（5 槽位、inject、单 style、require react、包名）；所有 `test/backend-*.mjs`、`tests/verify/**`（不改后端）；`test/build-check.mjs`（产物与源码一致）。
- **新增**：`test/selectors-skills.mjs`（评分/计数/作用域/高亮分段）、`test/selectors-conflict.mjs`（资格 5 条件/模拟/affected）、`test/selectors-settings.mjs`（错误分类/根校验/移动/短标签）、`test/e2e` 新 case：`skills-manage`（默认/搜索/详情/切换焦点/批量确认撤销/撤销/冲突预览/设置保存/未保存守卫/失焦不写/响应式/暗色/键盘 Tab 计数）。
- **验收锚点**：`data-skn-root`、`data-skn-subnav`、`data-skn-skill`/`data-skn-skill-state`、`data-skn-skills-table`、`data-skn-bulk`、`data-skn-confirm`、`data-skn-conflict`、`data-skn-settings`、`data-skn-sources`、`data-skn-health`、`data-skn-notice`、`data-skn-advanced`、`id skn-skills-search / skn-conflicts-search / skn-settings-trigger`。
- **不降级门禁**：`node test/all.mjs`（临时副本跑，避免 HMR）、`node scripts/build-client.mjs --check`、沙箱只读 E2E + oneshot 写入 E2E；后端/perf 数字不退化；测试基线以实施前最后一次全量结果为准（`test/ui-page.mjs` 当前 273/273）。

### 6.8 持久化

- `sessionStorage("skn.ui.v1")` 版本升 2：`{version:2, activePage, subnav, skills:{query,status,category,root}, conflicts:{query}}`；不持久化 selected/expanded/limit/settingsOpen/rootsDraft。旧 v1 数据直接丢弃（不做迁移，避免旧字段污染）。
- `rootsDraft` 与 `lastWrite` 仅内存（共享 runtime）；页面刷新后丢失（`beforeunload` 提醒 dirty 草稿）。

## 7. 规模策略（200+ / 500+）

| 维度 | 策略 | 目标/上限 |
|---|---|---|
| 初始/默认渲染 | 平铺 + limit 50（每次 +50）；无“展开全部” | 206 技能默认 50 行；DOM ≤1,500 节点；首屏内容渲染 ≤200ms |
| 全量数据 | 客户端内存过滤/排序（206 条；state payload 约 70KB；无新请求） | 搜索输入→渲染 ≤100ms（206 规模）；不增加 /state 字段 |
| 搜索 1 字 | 仍按相关度，前 50 行 + 提示“结果较多（N 个）” | 不渲染 206 行；`a` 命中 206 时 DOM 保持 ≤~1,200 |
| 分类/来源 | 下拉筛选；P1 可选分组（分组也是 incremental 50 全局渲染） | 分类 27、来源 3–10；不常驻左栏 |
| 批量 | 选中集合=名称；全选当前筛选（N=206 也只是一次 `skill.bulk`，names≤206） | 1 次请求；无逐条往返；结果逐项汇总 |
| 冲突 | 客户端资格/模拟仅遍历 `doc.conflicts`（1 条现规模；≤几百条仍线性） | 预览计算 ≤1ms/100 冲突 |
| 虚拟滚动 | MVP 不做；>500 技能或需要拖拽时再评估（P2） | 若 >500 且 DOM>2,000 则引入窗口化 |
| 列表行 | 固定行高、`content-visibility:auto` 可选（不引入依赖） | 默认 50 行下无必要 |
| 数据形状 | 不新增 state 字段；不改后端 | /state payload 不增长（审计 206 约 70KB） |

## 8. 状态、异常、空态、加载与反馈

### 8.1 空态与边界（均有可执行下一步）

| 场景 | 文案/界面 | 行动 |
|---|---|---|
| 发现 0 个技能 | 空态 `没有发现任何技能。` + 说明 | `[去来源与设置]`（设置模式 sources 聚焦） |
| 搜索/筛选 0 | `没有符合当前筛选的技能。` + 当前条件摘要 | `[清除筛选]`（重置全部）；空态图标用语义 SVG（不渲染为控件） |
| 无冲突 | `没有同名冲突。` + 解释 | `[打开来源与设置]`（可选） |
| 冲突搜索 0 | `没有匹配的冲突技能。` | `[清除搜索]` |
| 健康（无问题） | `未发现问题。` | — |
| 只读 | 顶部横幅（verbatim 现有）+ 所有写控件 aria-disabled 与 title/说明 | 可浏览/展开/复制 |
| 加载 | 骨架 + sr-only “正在读取宿主状态…”；不闪空态 | — |
| 首次加载失败 | 错误卡（标题/原因/技术详情/重试）；焦点错误卡 | 重试 |
| 页面无可用技能页组件（pages 无 skills） | 既有 `page.empty` 兜底 + fallback 设置（MCP/设置模式仍可达） | 保持不变 |

### 8.2 发现错误的本地化与入口（lead 问题 7）

- **不在页头平铺**：`doc.errors` 不再渲染在 tabs 上方；技能清单健康条按 §4.1 分类显示告警 chip：skipped-skill/`more` → `{N} 个技能文件无法读取`；其余非 MCP 错误 → `{N} 个发现错误`；点击 → 设置模式健康检查并聚焦该区。MCP inventory 错误不计入技能告警。
- **设置 → 健康检查**：逐条 `classifyDiscoveryErrors`：本地化标题 + path（skipped-skill/root-problem）；原始字符串放 `<details>` “原始信息”（等宽 code）+ 复制路径；`root-problem` 同时给“编辑来源目录”；MCP inventory 错误标题 `MCP 清单读取失败`（不进技能告警总数，避免误报为技能问题）。
- 未识别格式：标题 `发现过程报告了问题` + raw 原文（永远不丢原始信息）；未来 `errorDetails` 可用时优先。
- 计数：`buildHealthSummary.discoveryIssues` 只把技能相关 kind（skipped-skill/root-problem/catalog/more/unknown 中非 mcp-inventory）计入技能告警；`more` 行可合并进总数。
- 原始信息含绝密？`errors` 是路径/原因文本（后端已脱敏约定），前端不再额外拼配置；只展示服务端给的 raw；`[复制路径]` 只复制 path。

### 8.3 反馈与状态（对接验收）

成功：通知条 `role=status` + [撤销]（若有）；行/计数即时更新（来自 state）。失败：`role=alert` + 原因 + 保留输入/选择；409 重试一次提示 `状态已过期，已重新读取并重试`；restart-required 只在 MCP；只读无写。通知不自动消失；新通知替换旧通知；点×仅关闭通知（不撤销）；离开页面清 lastWrite。

## 9. 双语与文案策略

### 9.1 术语表（主界面；两者必须一致）

| 概念 | zh | en |
|---|---|---|
| skill visibility on | 已启用 / 启用 | On / Turn on |
| skill visibility off | 已关闭 / 关闭 | Off / Turn off |
| disabled but ineffective | 关闭未生效 | Off — not applied |
| source directory | 来源目录 | Source folder |
| source short label | 短标签（末两级） | Short label (last two segments) |
| category empty | 未分类 | Uncategorized |
| duplicate name | 同名冲突 | Duplicate name |
| setting page | 来源与设置 | Sources & settings |
| page entry | 页面入口 | Page entry |
| advanced | 高级选项 | Advanced |
| undo | 撤销 | Undo |
| not applied filter chip | 未生效 | Not applied |
| provider (advanced only) | 提供方 | Provider |

**禁用/避免在主界面**：隐藏/已隐藏；nested-filesystem（放详情）；Provider 名称/优先级的裸英文；same-origin/loopback（改“同源/仅本机回环”并配人话）；“（根目录直接层）”（改“未分类”）；“冲突 1 处同名冲突”拼接。

### 9.2 文案键与规则

- **命名**：`skills.*`（技能清单）、`conflicts.*`、`settings.*`/`config.*`、`health.*`、`status.*`、`error.*`；新增/修改键 zh/en 成对，占位符一致；`docs/copy-zh-en.md` 同步计数；不保留旧 group-bulk/entry-card 相关键（`skills.bulk.menu*`、`entryMode.section` 等删除或改义）。
- **标题/按钮**：页面标题保留 `page.title`（`技能与 MCP 管理`）；tab 标签保留 `page.tabs`（`技能`/`MCP`）；子导航 `skills.subnav.list`（`技能清单`）、`page.section.conflicts`（`冲突`）；设置按钮 `settings.trigger` = `来源与设置` / `Sources & settings`。
- **关键新/改键（节选，实现需补齐全部并跑 i18n 测试）**：
  - `skills.searchPlaceholder`：`搜索名称、描述、分类、来源或路径` / `Search name, description, category, source, or path`
  - `skills.filterCategoryAll`：`全部分类` / `All categories`；`skills.filterRoot`：`按来源筛选` / `Filter by source`；`skills.filterRootAll`：`全部来源` / `All sources`
  - `skills.status.all`：`全部 {count}` / `All {count}`；`skills.status.enabled` / `skills.status.disabled` / `skills.status.ineffective`：`已启用 {count}` / `已关闭 {count}` / `未生效 {count}` / `On {count}` / `Off {count}` / `Not applied {count}`
  - `skills.showMore`：`显示更多（剩余 {count} 个）` / `Show more ({count} left)`；`skills.showing`：`已显示 {shown} / {total}`
  - `skills.searchMany`：`结果较多（{count} 个），继续输入可缩小范围。` / `{count} matches — keep typing to narrow the list.`
  - `skills.select.all`：`全选当前筛选结果（{count} 个）` / `Select all filtered skills ({count})`；`skills.select.row`：`选择「{name}」` / `Select “{name}”`
  - `skills.bulk.enable` / `disable`：`启用所选（{count}）` / `关闭所选（{count}）`；`skills.bulk.clear`：`清除选择`
  - `skills.bulk.confirmTitle`：`关闭所选 {count} 个技能？` / `Turn off {count} selected skills?`；`skills.bulk.confirmSkip`：`{count} 个已是关闭状态，将跳过。`；`skills.bulk.confirmNote`：`关闭只影响模型与用户的调用，不会修改或删除 SKILL.md 文件；操作后可以撤销。`；`skills.bulk.confirm`：`确认关闭 {count} 个`；`skills.bulk.cancel`：`取消`
  - `skills.bulk.resultOk`：`已关闭 {count} 个技能` / `Turned off {count} skills`；`skills.bulk.resultEnabled`：`已启用 {count} 个技能` / `Turned on {count} skills`；`skills.bulk.resultIneffective`：`已记录关闭 {ok} 个，其中 {ineffective} 个未生效` / `Recorded {ok} off, {ineffective} not applied`；`skills.bulk.resultPartial`：`已关闭 {ok} 个，{failed} 个失败` / `Turned off {ok}, {failed} failed`；`skills.bulk.resultPartialEnabled`：`已启用 {ok} 个，{failed} 个失败` / `Turned on {ok}, {failed} failed`；`skills.bulk.resultPartialIneffective`：`已记录关闭 {ok} 个，{failed} 个失败，{ineffective} 个未生效` / `Recorded {ok} off, {failed} failed, {ineffective} not applied`；`skills.bulk.failedReason`（detail 尾部）
  - `skills.undo`：`撤销` / `Undo`；`skills.undone`：`已撤销` / `Undone`；`skills.undoFailed`：`撤销失败：{reason}`
  - `skills.state.enabled|disabled` 保留（已启用/已关闭）；`skills.state.ineffective` 改 `关闭未生效` / `Off — not applied`；`skills.state.shadowed` 改 `仍由 {provider} 提供`；`skills.state.conflict`：`同名冲突`；`skills.state.ineffectiveExplain`：`关闭未生效：仍由 {provider} 提供。该技能由更近的注册表层提供，本插件无法覆盖它。`
  - `skills.toggle.cancelDisable`：`取消关闭「{name}」` / `Undo off for “{name}”`
  - `skills.copyName`：`复制技能名：{name}`；`skills.viewConflicts` 保留；`skills.openSettings`：`打开来源与设置`
  - `skills.uneffectiveNotice`：`已记录关闭，但未生效：仍由 {provider} 提供。`
  - `conflicts.useThis`：`改用此文件` / `Use this file`；`conflicts.useThisTitle`：`改用「{root}」的文件？`；`conflicts.previewMove`：`将来源目录 {root} 移到第 1 位（当前第 {index} 位）。该顺序对所有同名技能生效。`；`conflicts.previewWinner`：`调整后，由 {path} 生效。`；`conflicts.previewNoOthers`：`不会影响其他同名冲突。`；`conflicts.previewOthers`：`还会改变 {count} 处同名冲突的结果：{names}`；`conflicts.confirmMove`：`确认调整`；`conflicts.cancel`：`取消`；`conflicts.applied`：`已将来源目录 {root} 移到最前`；`conflicts.unresolvableReason`；`conflicts.errorPolicyHint`；`conflicts.externalHint`；`conflicts.openSettings`
  - `settings.title`：`来源与设置`；`settings.back`：`返回{target}`（target=技能/MCP）；`settings.trigger`：`来源与设置`；`settings.unsaved`：`有未保存的修改`；`settings.block.health`：`健康检查`；`settings.block.sources`：`来源目录`；`settings.block.discovery`：`发现规则`；`settings.block.conflicts`：`同名冲突`；`settings.block.entry`：`页面入口`；`settings.block.advanced`：`高级选项`；`settings.advancedHint`：`通常不需要修改。`
  - `config.sources.*`：add/addPlaceholder/up/down/remove/exists/missing/new/saved/saveFailed/dirtyLeave/serverChanged/reload/keep/invalidUnsafe/duplicate/needOne（见 §4.3）
  - `health.title`：`健康检查`；`health.ok`：`未发现问题。`；`health.skippedSkill`：`技能文件无法读取，已跳过：{path}`；`health.rootProblem`：`来源目录有问题：{path}`；`health.rootMissing`：`来源目录不存在：{path}`；`health.rawDetail`：`原始信息`；`health.copyPath`：`复制路径`；`health.unknown`：`发现过程报告了问题`；`health.mcpInventory`：`MCP 清单读取失败`；`health.conflictsLink`：`查看 {count} 处同名冲突`；`health.ineffectiveLink`：`查看 {count} 个关闭未生效`
  - `page.subtitle` 改：`查看来源与状态，批量整理技能开关。` / `Review sources and status, and tidy skill switches in bulk.`
  - `config.group.discovery`：`发现规则`；`config.group.advanced`：`高级选项`；`config.writeAccess`：`写操作校验`，选项 `同源（默认）` / `仅本机回环`，hint 见 §4.3F。

### 9.3 规则

- 所有可见中英文字串来自 `t()`；不得出现硬编码英文句子。宿主原始 `errors`/`detail` 只作为“原始信息”次级展示（保留原文，不伪装成译文）。
- 数字/复数不引入 ICU 库：用 `{count} 个` / `{count} skills` 简式；中文无复数；英文一律 `skills` 复数（1 个：`1 skill` 可由 `skills.count` 特例或保持 `{count} skill(s)`——实现选前者，文案表给 `one`/`other` 两个键若不引入运行时格式化则用模板判断）。
- 文案必须说明影响（“不会修改或删除 SKILL.md 文件”“可撤销”“顺序对所有同名技能生效”），不空泛。
- `docs/copy-zh-en.md` 顶部计数更新；字典键集合相等；新增/删键在 `test/i18n-keys.mjs` 对应。

## 10. 验收标准与 MVP 分阶段（lead 问题 8）

### 10.1 阶段划分（建议按 3 个可独立验收的 MVP 切片 + P1/P2）

| 阶段 | 范围 | 退出标准 |
|---|---|---|
| **MVP-1：清单/信息架构**（P0） | 页头/子导航/设置按钮与设置模式切换；健康摘要（状态计数）；平铺表格（名称/状态/来源/冲突/开关）；搜索（全字段/相关度/高亮/1 字提示/空态清除）；分类+来源+状态筛选；行详情；显示更多 50；状态措辞；只读/加载/错误；入口卡移除；4 表面标题规则 | AC-01..06、16、19、25（不涉及批量）、26、27、28、30、31、32 |
| **MVP-2：批量安全与撤销**（P0） | 行复选框/表头三态全选/作用域清选择；批量栏（启用/关闭/清除）；关闭确认 inline；逐项结果/部分失败；一层撤销（单条/批量）；焦点保留；通知条扩展 | AC-07..15、25（键盘部分）、32 |
| **MVP-3：冲突与设置**（P1） | 冲突页重做+搜索+快捷修复预览/确认/撤销+不可解/策略/外部提示；设置模式（健康检查+错误本地化；来源目录草稿编辑器+保存/取消+失败保留+未保存守卫+beforeunload+服务器变化横幅；发现规则/策略/页面入口/高级；未改失焦不写） | AC-17..24、29、32、33 |
| **P1（打磨/增强）** | 可选分组（不分组/分类/来源）；行级 roving+方向键/Shift 选择；`/` 与更多快捷键；复制技能名；冲突高亮；空态 actions；sticky 表头/批量栏；MCP 页一致性微调；axe/对比度全量审计；更多手工走查 | AC 全部 + 新 P1 用例 |
| **P2（后续）** | 结构化 `errorDetails`（后端）；虚拟滚动（>500）；URL 深链；拖拽排序；按状态/最近变化排序；多级撤销历史；技能正文预览；搜索作用域（仅名称/描述）；命令面板 | 另行评审 |

### 10.2 验收清单（可自动化/可人工）

| AC | 标准（通过条件） | 验证方式 | MVP |
|---|---|---|---|
| AC-01 | 206 技能默认 1440×1000：首屏可见 ≥8 行技能；无分类折叠墙；无“入口与外观”卡；健康条显示 `全部 206 / 已启用 205 / 已关闭 1 / 未生效 0` | E2E + 截图 | 1 |
| AC-02 | 默认只渲染 50 行；`显示更多（剩余 156 个）` 存在；点击后 100 行；默认 DOM ≤1,500 节点 | E2E | 1 |
| AC-03 | 默认名称 A→Z；搜索 `tita` → 2 行；`xag tita` → `xag-tita` 第一且名称/描述有 `<mark>`；`a` → 50 行 + 提示；无结果空态有 `[清除筛选]`，点击回全部默认 50 行 | E2E | 1 |
| AC-04 | 状态计数=查询+分类+来源范围（不含状态筛选）且三态相加=全部；切换状态只改行不改计数；`已关闭` 不含未生效；radiogroup 键盘切换；aria-label 带“关闭未生效” | E2E + unit | 1 |
| AC-05 | 折叠行可见名称/状态徽章/来源短标签/分类/同名冲突 chip/开关；折叠行 DOM 不含完整路径；展开后出现路径 + 复制路径 + 复制技能名 | E2E | 1 |
| AC-06 | 名称按钮切换展开，`aria-expanded`/`aria-controls` 正确（折叠态无悬空引用），Esc 可选收起；展开不丢焦点 | E2E | 1 |
| AC-07 | 单条开关：点击/Space → 1 次 `skill.toggle`；pending 不重复发；成功后焦点仍在开关（非 BODY）；通知含 `[撤销]`；未生效结果徽章 `关闭未生效` + 解释 + 通知 warn | E2E + oneshot | 2 |
| AC-08 | 通知条 `[撤销]` → 反向 1 次写 → 状态恢复 → 通知 `已撤销`；下一次写后旧撤销消失；`×` 仅关通知 | E2E | 2 |
| AC-09 | 行复选框独立于开关；选 3 → `已选 3 / 当前筛选 N`；表头复选框半选态；点表头选中当前筛选全部 N（含未渲染）；再点全不选 | E2E | 2 |
| AC-10 | 改搜索/状态/分类/来源 → 选择清空；改 limit/显示更多/展开 → 不清空；刷新移除名称 → selected 收敛 | E2E + unit | 2 |
| AC-11 | 关闭所选 → **0 请求** + inline 确认条（数量、跳过数、说明、默认焦点取消）；Esc/取消回焦“关闭所选”；确认 → 1 次 `skill.bulk`（仅需变化 names）→ 选择清空 + 通知数量 + 撤销 | E2E + oneshot | 2 |
| AC-12 | 启用所选 → 无确认；1 次 `skill.bulk enabled=true`，仅当前关闭项；全为启用时按钮不可用；若有 refused → 通知 `已启用 X 个，Y 个失败`（`resultPartialEnabled`，warn，不出现“已关闭”），失败项保留选择 | E2E | 2 |
| AC-13 | 批量撤销按旧值分组（≤2 个 skill.bulk op，一次 apply）恢复；撤销失败不乐观回滚且提示 | E2E mock | 2 |
| AC-14 | 部分失败：2 refused + 8 applied → 已处理 8、失败 2 保留选中；通知 `已关闭 8 个，2 个失败` + 原因；批量栏已选 2；若 8 个中有 Y 个 applied+ok=false → 通知 warn `已记录关闭 8 个，其中 Y 个未生效`（有 refused 时 `已记录关闭 X 个，Y 个失败，Z 个未生效`），未生效项移出选择但撤销可取消关闭记录 | E2E mock | 2 |
| AC-15 | 409 自动重试一次；网络失败不重发、重读 state、保留选择、通知“写入结果未知” | E2E mock | 2 |
| AC-16 | 只读：开关/复选框/批量/设置保存/入口全部不可写且有说明；全过程 0 写请求；可浏览/展开/复制 | E2E 注入 | 1/2 |
| AC-17 | 冲突：搜索；卡片显示生效/被覆盖/来源短标签+完整路径/策略；可解冲突给“改用此文件” → 预览（新胜者/受影响名单或“不影响其他”/全局提示）→ 确认 1 次 `config.set roots`（目标 root 移到 index 0）→ 通知含撤销；撤销恢复；不出现 `#N` 索引 | E2E + oneshot | 3 |
| AC-18 | 不可解/策略=error/外部 provider/不同 rank/root 缺失：无“改用此文件”，显示对应解释 + 去设置链接 | E2E 注入 + unit | 3 |
| AC-19 | 技能页与 MCP 页都有“来源与设置”按钮；设置模式隐藏 tabs/子导航、显示“← 返回”；返回回来源页；4 表面无重复大标题；入口卡只在设置 | E2E + 截图 | 1 |
| AC-20 | 页头不直接显示 raw errors；健康条告警 chip 仅 >0；点击 → 设置健康检查显示本地化标题 + `<details>原始信息` + 复制路径；未知格式回退；MCP inventory 标题正确 | E2E + unit | 3 |
| AC-21 | 来源目录：上移/下移/移除/添加仅改草稿（0 请求）；非绝对/重复/空/仅 1 个就地报错不提交；保存 → 1 次 `config.set roots` 新顺序；成功通知含 `[撤销]`，撤销 → 1 次写恢复旧 roots；失败保留草稿+错误；取消还原 | E2E + unit | 3 |
| AC-22 | 未保存守卫：dirty 时离开设置/切视图/切页面草稿保留 + 设置按钮未保存点 + 返回恢复；beforeunload 注册；保存成功/取消清除；服务器变化横幅两选项 | E2E + unit | 3 |
| AC-23 | 简单字段：下拉/复选 change → 1 次写；文本/数字未改失焦 **0 次 `/apply`**；改后 blur/Enter 1 次；非法输入内联错误不提交；高级默认折叠；9 个非 roots 字段显示且仅显式点击才发 `config.unset`（roots 不提供恢复默认） | E2E + 请求计数 | 3 |
| AC-24 | 页面入口：设置里两选项；切换 → `config.set entryMode`；侧边栏图标即时挂/卸；技能/冲突/MCP 页脚无入口卡 | E2E | 3 |
| AC-25 | `/` 聚焦当前搜索；从搜索框到首行开关 ≤6 Tab；状态 radiogroup 单 Tab stop + 方向键；Esc 取消确认/预览；无未命名聚焦元素 | E2E | 1/2 |
| AC-26 | 表格 caption/thead/th scope；三态复选框；switch aria-checked/aria-label；notice role；aria-controls 无悬空；heading 层级 h1→h2→h3（各表面从 h2） | E2E + 静态 | 1 |
| AC-27 | 390/768/1280/1440 无横向溢出/裁切；390 行含名称/状态/开关、来源进详情；可点击目标 ≥44×44（粗指针/实际命中区） | E2E + 手工 | 1 |
| AC-28 | 亮/暗主题可读；CSS/源码无硬编码颜色；仅 `--dsw-*` 派生 | 静态扫描 + 截图 | 1 |
| AC-29 | zh/en 键集合相等/占位符一致；无硬编码英文句；切 locale 关键文案变化；copy doc 同步 | Auto | 3 |
| AC-30 | 206 状态默认首屏渲染 ≤200ms、DOM ≤1,500；搜索输入到渲染 ≤100ms；无完整展开入口；`/state` 无新字段 | E2E perf | 1/2 |
| AC-31 | MCP 回归：既有 MCP 功能/测试不降；MCP 页无入口卡；页头设置按钮可达 | 现有测试 + E2E | all |
| AC-32 | 交付契约：5 槽位、inject、单 style、仅 require react、无新运行时依赖、build --check、all.mjs 全绿（f44 blocked 视为环境）、无 git commit | 命令 | all |
| AC-33 | 人工走查剧本 1（找 Tita 并关）、2（批量关 109 先确认+撤销）、3（看错误→设置→来源修复）在 206 沙箱完成；亮/暗/4 宽度截图归档 | 手工+截图 | MVP 末 |

**自动化归属**：E2E 用独立 oneshot 实例跑写路径（复制的 DSH_HOME、331x 端口），共享 3090 只读；单测覆盖 selectors/分类/校验；旧 `test/ui-page.mjs` 替换为新的行为断言（≥273 基线 + 新功能断言的等量或更多）；`i18n-keys` 与 copy doc 同步。

## 11. 风险、开放决策与非目标

**风险与缓解**：
1. **测试契约重写**（`test/ui-page.mjs` 273/273 checks 针对旧 DOM/文案）：允许重写，但先产出新行为断言清单；保留宿主/后端门禁不降；不要为旧 key 保留旧 UI。
2. **键盘 ≤6 Tab**：依赖“状态为 radiogroup（单停靠）+ MVP 不做分组 select + 表头复选框在行内”；若 P1 加分组 select，必须重排 DOM 或重验；P1 roving 可进一步降低。
3. **冲突预览是客户端模拟**：仅限同 provider/同 rank/root 在配置中的可解冲突；其他一律不提供快捷修复，避免不准确引导；成功后以 `/state` 为准。
4. **未保存草稿只在共享内存**：切宿主外层（侧边栏到另一个页面）后返回多数情况下 runtime 保留；浏览器刷新丢失→beforeunload 提示；文档写清边界。
5. **“关闭未生效”的开关仍可操作**：可能被误读为“能关”；用徽章+详情解释+通知文案，同时保持可撤销/取消意图；若用户反馈可改开关为只读+链接，属 P1 微调（需 lead 定）。
6. **入口搬到设置**的发现性：设置按钮常驻页头（图标+文字，390 仅图标 aria-label）；健康条告警/冲突页/空态都带深链；MCP 页同按钮。
7. **批量 206 names** 单 op：现有后端接受（ops≤5000；单 op names 不设上限）——若后续服务端加限制需分批（当前无需）。

**留给 lead/用户确认（多为已推荐，可一键覆盖）**：
- Q1（已推荐 C）：设置入口采用“页头按钮→全页设置模式”，不新增第三顶栏页/第三子视图。
- Q2（已推荐）：MVP 不做分组/排序控件（分类作为筛选）；分组为 P1。若用户强烈需要“按分类浏览”，可在 MVP 增加分组但需接受 Tab 计数重验或把分组放搜索前。
- Q3（已推荐）：单条开关无需确认；批量关闭一律 inline 确认；批量启用无确认；一层撤销只覆盖最近一次写。
- Q4（已推荐）：关闭未生效的开关保留可操作（点击=取消关闭记录）；若用户希望只读+提示，改 P1。
- Q5（已推荐）：发现错误本地化采用前端分类 + 原始信息折叠；结构化 `errorDetails` 留 P2。
- Q6（已推荐）：允许重写 UI 测试与 `docs/copy-zh-en.md` 键表（旧键不保留）。
- Q7：后端增补（结构化 errors）是否在本轮做？推荐不做（P2）。

**非目标/边界**：不修改后端（除非 Q7 批准）；不改 MCP 交互；不改宿主槽位/壳；不做技能正文；不引入运行时依赖；不新增第四层导航；不改变 `settingsScope`/loopback 硬约束（N3 仍由自有 HTTP 通道满足）。

## 12. 给实现的拆分建议（frontend-arch / ui-designer 对齐用）

| 步骤 | 内容 | 产出/验证 |
|---|---|---|
| 1 | 纯函数层：selectors/{skills,conflict,settings,health}.js + 单测 | 评分/计数/资格/模拟/分类/校验测试绿 |
| 2 | store/actions：scope 清选择、confirm/bulk/undo、rootsDraft、settingsOpen、lastWrite/notice.undo、焦点恢复 | 单测/假 React 测试（参照 test/ui-page.mjs 新行为） |
| 3 | PanelPage 壳：标题规则、tabs、设置按钮/设置模式、notice 扩展；移除入口卡 | 四表面截图与既有 client/slot 契约 |
| 4 | SkillsListView + 健康条 + 工具条 + 表格 + 行/详情 + 显示更多 + 空/错/只读 | E2E AC-01..06、16、19、25..28、30 |
| 5 | BulkBar（选择/确认/撤销/部分失败） | E2E AC-07..15 |
| 6 | ConflictsView/Card/Preview + applyRoots + undo | E2E AC-17/18 |
| 7 | SettingsView（Health/Sources/Discovery/Policy/Entry/Advanced）+ 错误分类 + beforeunload | E2E AC-20..24 |
| 8 | i18n 全量（zh/en 成对、删旧键、copy doc）、CSS 响应式/暗色/命中区/焦点样式、构建 `--check` | AC-28/29/32 |
| 9 | 重写 `test/ui-page.mjs`/E2E 选择器与断言；全量 `node test/all.mjs`（临时副本）、oneshot E2E、206 沙箱走查 | AC-32/33 + 交付 |

**与 ui-designer 的接口**：视觉以概念 A（全宽库存表）为主，吸收“需要关注”为健康条（C），不采用左栏/右 Inspector；token、间距、组件视觉由 ui-designer 定稿（`skills-page-concepts.md`），但必须满足本 spec 的 IA/交互/无障碍/验收；如与本文冲突，产品行为以本文为准，纯视觉细节以 ui-designer 为准。

**与 frontend-arch 的接口**：以实现方案（目录/构建/测试策略）对齐；本 spec §6 给出文件级目录、组件 props、state、selectors/actions 签名与数据依赖；若实现方案调整命名/拆分，保持语义、AC 与 data-skn 锚点不变。

*（文档完）*