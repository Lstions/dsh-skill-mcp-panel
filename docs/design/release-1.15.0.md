# 1.15.0 发布文档（release-1.15.0）

> 版本：**1.15.0**（语义化 minor）· 计划发布日期：2026-12-27 · 文档维护：product-manager（task-25）· 对象：`@lstions/dsh-skill-mcp-panel`（`/home/bcat/workspace/dsh-plugins/dsh-skill-mcp-panel`）
> 状态：**实现已冻结（`lib/client.js` 337,762 B @ 2026-12-27 10:41:46，sha256 `a31c8d07…b36068`）· 版本 1.15.0（package/README/CHANGELOG 已同步，`version-check` 21/21、`build --check` up to date）· PM 产品验收通过（§6/§9）· QA task-28 最终全绿（sandbox 6/650、chrome 228 pass + 3 notes、oneshot 7/331+1skip、all.mjs 24 suites 0 failed/2052 PASS、ui-page 787、version-check 21/21、strict perf 42、build --check 337762）· 独立评审 task-29 完成（P0=0/P1=0/P2=6，可交付/可提交，P2-1 rebase 保留许可、P2-2 旧 CHANGELOG 占位、P2-3 QA 数字已回填）**；待 task-30/31 执行（用户已同意 5 提交粒度，lead 即将执行；未 commit）。基线 `master` HEAD `2c90f50`。
> 依据：`docs/design/skills-page-product-spec.md`、`skills-page-chrome-redesign.md`、`skills-page-chrome-review.md`、`skills-page-pm-acceptance.md`、`skills-page-visual-review.md`、`skills-page-code-review.md`、`backend-redesign.md`、`acceptance-report.md`、`checkbox-restyle.md`（task-26）、`release-1.15.0-review.md`（task-29）。

## 1. 发布摘要

1.15.0 是技能管理台（新体验）与双行工作台顶栏重构的发布版本，包含后端重构（模块化/缓存/串行写/结构化错误/性能）、自定义复选框（用户反馈「左边小方框太丑」）与 P2 收敛。相对 1.14.0 无破坏性安装、包名、配置或 MCP 数据变更（语义化 minor）。

- **后端**：`lib/` 按职责拆分（config/provider/state/operations/concurrency/mask/mcp-manager/mcp-format/mcp-import 等），旧导出保留 facade；配置与扫描缓存、写队列串行 + revision fence、MCP 生命周期/超时/结构化错误/深度掩码、watcher 生命周期修复；严格性能基准 42 项通过（139 技能热 GET P95 ≈0.50ms、50 MCP ≈1.23ms、describe ≈0.31ms）。
- **技能管理台**：平铺 50 行清单、全字段搜索与名称+描述双高亮（≥2 字符）、状态/分类/来源计数筛选、行详情、选择/全选/批量确认/一次撤销、冲突视图（预览/确认/撤销/解释）、来源与设置（健康检查/草稿编辑/守卫/只读/错误恢复）、MCP 管理与只读模式。
- **双行工作台顶栏**：5 条横带 → 2 条（1440 表顶 284 → **128px**；首屏 9 → **11 整行**；搜索 360 → **523px**）；390 三步网格（fine 表顶 154px/7 整行；coarse 170px/5 整行）；告警聚合弹层、上下文工具带、筛选项 inline 面板、44px 触控、亮暗 Host tokens。
- **自定义复选框**：行/表头/390 紧凑全选统一新视觉（品牌填充+白勾/横线/焦点环/disabled/暗色），保留原生 input 语义与 28/44 命中区，不改行高。
- **P2 收敛**：已修/本轮修见 §3 处置表；接受项为行高 83、390 设置来源行密度、390×844 coarse 首屏 5 行；**390 coarse 390×900 已修至 6 整行**（390×844 仍 5；44px 命中不变）；`deriveSkillsView` 已由 3 次收敛为 1 次。独立评审/视觉复验/PM 验收的 P1 全部关闭。
- **兼容性**：`engines.dsh` 与 1.14.0 相同（`>=0.1.7-alpha.1 <0.3.0-0 || >=0.3.0-alpha.1 <0.3.1-0 || >=0.4.0-alpha.1 <0.5.0-0`）；无新增运行时依赖；`/state`、`/apply` 既有字段兼容（新增 `detailCode`/`detailParams` 与 `skill.bulk` 等操作）；旧 `[data-skn-health]`/`[data-skn-alert]` DOM 锚点移除。

## 2. 版本范围（1.14.0 → 1.15.0）

### 2.1 后端重构（task-11 起）

- 模块拆分：`lib/index.js` → `lib/config.js`、`lib/provider.js`、`lib/state.js`、`lib/operations.js`、`lib/concurrency.js`、`lib/mask.js`、`lib/mcp-manager.js`、`lib/mcp-format.js`、`lib/mcp-import.js`、`lib/watcher.js` 等；`lib/index.js`/`lib/mcp.js` 作为 facade 保持原导出；`package.json` exports 不变。
- 性能：`ConfigStore` 字段级缓存 + provider 扫描快照缓存（技能开关只影响发布投影时不重扫树）；层索引 Map；`state.invalidate()` 强制重扫语义保留；payload 裁剪；MCP 工具快照、避免逐 server 全量工具枚举。
- 可靠性：HTTP 写队列串行、批量上限、revision fence；并发 `mcp.add` 不丢更新；MCP 挂载/重连/启动超时与取消；dispose 竞态处理；watcher 运行时开关/缺失根补齐/maxWait 重试。
- 错误与安全：`detailCode`/`detailParams` 结构化错误 + 原始 detail；`describe()` 深度掩码（嵌套 env/headers）；`sanitizeResult` 脱敏；身份/凭据路径不泄漏。
- 证据：`docs/design/backend-redesign.md`、`docs/design/acceptance-report.md` §3（strict perf 42 PASS：139 技能 P95 0.50ms≤2、50 MCP 1.23ms≤8、describe 0.31ms≤5；热缓存 0 扫描/0 整份 stringify；verify 13/0/1/134）。

### 2.2 技能管理台（新技能页）

- 清单与搜索：默认 50 行、`显示更多`；搜索覆盖名称/描述/分类/来源/路径，相关度排序；名称+描述双高亮且仅 ≥2 字符高亮；状态 4 项计数（全部/已启用/已关闭/未生效）；分类、来源筛选；空态一键清除。
- 行与详情：展开详情（文件路径+复制、根目录、分类、提供方/优先级、模型/用户可调用、同名冲突入口）；「查看冲突」与说明左对齐（本轮修）。
- 选择与批量：行复选 / 表头全选 / 390 紧凑全选（三态、mixed/indeterminate）；批量关闭确认、启用直接执行；一次撤销；部分失败/未生效/网络未知处理；`refused` 项保留选择。
- 冲突视图：搜索、共 N 处、候选来源、策略解释、「改用此文件」预览/确认/撤销、受影响的其他冲突；徽章与可操作一致（本轮修）。
- 来源与设置：健康检查（不可读含「已跳过」、原始信息折叠、跳转）、来源目录草稿编辑器（↑↓/移除/添加/校验/保存/取消/失败保留/未保存守卫/漂移横幅/离开保留草稿）、冲突策略、发现规则、页面入口、MCP 服务器/高级字段、只读禁写、失焦不写、恢复默认。
- MCP：添加/编辑/删除、启停、重新注册、工具数、状态分段、JSON 导入两步确认、`${credential:NAME}` 模板。
- 错误/恢复：加载失败重试、刷新失败保留状态、`pages=[]` 空态文案、渲染边界。
- 依据：`skills-page-product-spec.md`（AC-01..33）、`skills-page-product-review.md`、`skills-page-code-review.md`、PM 验收 §2–§8。

### 2.3 双行工作台顶栏（task-19..24）

- Row1（44px）：h1（仅 panel；≥860 容器可见 17px、完整不截断；<860 与其他表面 sr-only）+ 技能/MCP tabs + 子导航（技能清单 / 冲突 N）+ 状态分段（单 Tab 停靠 + ←→/Home/End）+ 来源与设置/刷新。
- Row2（44px）：⚠ N 告警按钮（不可读/其他发现/缺失根/未生效；不含冲突；N=0 隐藏；`role=menu` 非 modal，Esc/外点/方向键/Enter/回焦）+ 搜索（flex：1440 523px、768 310px）+ 分类 + 来源；有活动筛选时清除筛选在搜索之前（桌面 6 Tab）。
- 上下文：冲突 Row2 = 搜索 + 共 N 处；MCP Row2 = 搜索 + 服务器状态分段（4）+ N 个服务器；设置仅 Row1（← 返回 + h2 + 刷新；<860 仍可见 h2）；副标题仅 sr-only（`aria-describedby`）。
- 390（<640）：三行网格——Row1 tabs+子导航+图标操作；Row2 搜索+⚠；Row3 状态横滚+紧凑全选 44×44（仅复选框，aria-label 全称）+ 筛选按钮；分类/来源进非 modal 面板（活动计数、清除筛选、Esc/完成回焦）。
- 指标（冻结 337,762）：1440 表顶 128、首屏 11 整行、chrome 有效占比 93.2%、搜索 523；768×900 表顶 128、8 整行；390 fine 表顶 154、7 整行、状态可视 152；390 coarse 表顶 170（root 相对）、状态 140、命中 44、**390×900 首屏 6 整行**（第 6 行底 885；行高 106/107/133）、**390×844 仍 5 行**；均无溢出。
- 修复史：C9/C11（335,432）、390 compact 44×44 与 Row1 无重叠（335,818）、设置窄屏 h2（335,844）。证据：`skills-page-chrome-review.md`、`skills-page-pm-acceptance.md` §9、`final-visual-review.md`、`.sandbox/reports/skills-chrome/`。

### 2.4 自定义复选框（用户反馈，task-26/27）

- 触发：用户反馈「左边小方框太丑了」（`.sandbox/reports/checkbox/user-ugly-crop.webp`：原生 24px 方框）。
- 范围：技能表格行复选、表头全选、390 紧凑全选；规范 `docs/design/checkbox-restyle.md`（ui-designer，task-26）；实现 frontend task-27；验收见 §6.3。
- 要点：视觉框 16–18px、圆角 4–5px、1.5px 边框；未选/hover/checked（品牌填充+白勾）/indeterminate（横线）/focus-visible/disabled/只读/选中行/暗色；全部 Host tokens、0 硬编码颜色；原生 `input` 语义（Space、`aria-checked`、`indeterminate`）、label 命中区 fine 28×28 / coarse 44×44；不改变行高与 390 首屏行数。
- 验证（冻结 337,762，PM 独立实测 + ui-designer 复验）：视觉框 18×18、圆角 5px、边框 CSS 1.5px（Blink 计算 1px 取整为观察项）；亮色黑底白勾、暗色白底深勾、indeterminate 9×2 横线；行/表头 `label.skn_checkHit` 28×28、390 compact 44×44、coarse 可见行复选 44×44（50/50；表头隐藏）；原生 input 透明覆盖但保留语义；Space 切换、`aria-checked=mixed` + `indeterminate=true`；只读 `disabled` + 0.5 透明度 + 点击无效；行高 1440 82.5/63/83（首行 0.5px 亚像素观察项）、390 fine 90/91/117、coarse 106/107/133，均未改变；0 硬编码颜色；无溢出/无 console 错误。

### 2.5 P2 收敛

完整处置见 §3；CHANGELOG 文案见 §4 与 `CHANGELOG.md` 顶部。

## 3. P2 处置表（已修 / 本轮修 / 接受）

> 来源：Chrome 独立评审 `skills-page-chrome-review.md` §4（P2-1..P2-6）；PM 验收 `skills-page-pm-acceptance.md` §6/§9（P2-1..P2-10 + 新增）；视觉 `final-visual-review.md`（2 项）；用户新反馈 U1（复选框）。

### 3.1 已修（1.15.0 冻结前已有；本轮仅复核/保留）

| ID | 问题 | 处置 | 证据 / 验收 |
|---|---|---|---|
| PM P2-1 | 单字搜索高亮噪声 | **已修** | `HighlightText.js:5` 仅 `term.length >= 2` 才高亮；搜索 `tita` → 2 行 5 处 mark（名称+描述），`chrome-recheck.json → search` |
| PM P2-6 | `pages=[]` 旧文案 | **已修** | 空态指向「来源与设置」并本地化（`page.empty` + 提示）；`final-build2.json → pagesEmpty` |
| PM P2-7 | 未生效详情显示 `nearer-layer` 内部 token | **已修** | `page.zh.js:388`「更近的注册表层」+ `NoticeBar.js:11` 映射；`recheck2.json → p2_7`（hasRawToken=false） |
| PM P2-8 | 健康标题措辞（无法读取文件无「已跳过」） | **已修** | `page.zh.js:370` `health.unreadable`「技能文件无法读取：{path}，已跳过」；390 设置截图 `.sandbox/reports/skills-chrome/final-settings-390.png` |
| PM P2-5 | 复选框/名称按钮触控目标不足 | **已修** | `.skn_checkHit` 28×28 fine / 44×44 coarse（`client.css:485-491`）；`.skn_skillNameButton` coarse `min-height:44px`（`:475`）；复选框视觉重做见 U1 |
| Chrome P2-6 | 测试与文档同步缺口 | **已修（文档+设置 h2 断言）；余项随本轮补齐** | PM 验收/`acceptance-report`/`test-strategy` 已同步 335,844；`chrome.mjs` 已含 768/390 进设置断言（190 checks）；本轮新增 N→0、`/` overlay、设置焦点、复选框、冲突徽章、通知断言由 QA task-28 补 |
| 视觉 P2#2a | FilterButton 缺显式 `aria-label`（原判断） | **实测已存在，无需改** | `FilterButton.js:11-14` 已有 `aria-label`（`filters.button`/`filters.buttonActive`，zh/en 396-397）；390 实测初始「筛选」、选分类后「筛选，1 项生效」（`p2-probe.json → filterButton`）。task-27 A④ 不需新增 copy |

### 3.2 本轮修（1.15.0 收尾；task-26/27/28/29）

| ID | 问题 | 本轮处置 | 验收断言 / 证据 |
|---|---|---|---|
| U1 | 用户：左侧复选框原生方框太丑 | 自定义复选框（task-26 规范，task-27 实现） | §6.3 全部项；PM 实测：18×18/圆角 5px/28×28/44×44/Space mixed/只读 .5/行高不变；designer 复验 P0=0/P1=0（观察项 2：Blink 1px 边框取整、首行 82.5 亚像素）；截图 `.sandbox/reports/task27/*`、`.sandbox/reports/checkbox/*` |
| U2 | 390 coarse 首屏 5→6 整行（lead 10:36 追加） | 仅 coarse 窄屏行 padding 10→8 | 冻结 337,762 实测：390×900 完整 6 行、第 6 行底 885≤900、行高 106/107/133、表顶 170（root 相对）、44px 命中 7/7 与 50 可见行 44×44、无溢出；390×844 仍 5 行（`p2-verify-337762.json`、`p2-hit-check`、designer `checkbox-review.md`） |
| Chrome P2-1 | 告警 N→0 时 `ui.alertsOpen` 残留，之后 N>0 自动弹层 | `publishState`/effect 在 `alertTotal===0` 清 `alertsOpen`（不对已卸载按钮发 focusRequest）；`shouldQuietRefresh` 视 `alertsOpen` 为 openForm | **冻结实测**：打开弹层→刷新至 N=0→按钮与菜单均 0；恢复 N>0→按钮回（1）、`aria-expanded=false`、菜单 0（`release-1150-pm.json → alerts`；ui-page + chrome.mjs） |
| Chrome P2-2 | `/` 未避让告警弹层/筛选面板 | `PanelPage.hasOverlay(ui)` 加入 `ui.alertsOpen === true || ui.filtersOpen === true` | **冻结实测**：弹层打开按 `/` 保持 `skn-alert-item-0`；390 面板打开保持 `skn-filters-panel-category`；Esc/关闭后按 `/` 聚焦 `skn-skills-search`（`slashOverlay/v390`） |
| Chrome P2-3 | 进入设置模式无初始焦点（落 body） | `openSettings()` 默认聚焦 `#skn-settings-back`；返回仍回 trigger / MCP | **冻结实测（1440 与 390）**：进入 active=`skn-settings-back`、h2 85×24；返回后 active=`skn-settings-trigger`、列表 50 行；MCP 往返既有断言保留（`settingsFocus/v390`） |
| 视觉 P2#2b | 清除筛选按钮无显式 `aria-label` | FiltersPanel `[data-skn-filters-clear]`、SkillsToolBand `[data-skn-clear-filters]`、SkillsListView 空态按钮补 `aria-label=t('skills.filters.clear')`（文本不变） | **冻结实测**：工具栏 1 + 空态 2 个 `[data-skn-clear-filters]` 均 `aria-label=清除筛选`；390 面板 `[data-skn-filters-clear]` 同；FilterButton 保持 `筛选` / `筛选，1 项生效`（`clearAria/v390`） |
| PM P2-2 | 部分失败通知拼接通用「未保存，请查看原因。」 | `buildBulkNotice`（`actions.js:443-448`）当 `firstFailed.detailCode === 'generic'` 时**不带 detailCode/detailParams**；raw `detail` 仍进「技术详情」；具体 detailCode 照常本地化 | **冻结实测**：全拒绝 bulk（2 项 `detailCode=generic`）= `⚠ 已关闭 0 个，2 个失败 技术详情 ×`，`hasGeneric=false`，技术详情在，apply 1 次（`bulk`）；单条/MCP/设置路径不变（ui-page + E2E） |
| PM P2-3 | 冲突徽章按 `resolvable` 显示「可解决」，与 quickFix 资格不一致（policy=error/外部/rank 无按钮） | 徽章按 `fix.eligible` 三态：eligible→`conflicts.resolvable`「可解决」(ok)；!eligible 且 `reasonKey==='conflicts.errorPolicyHint'`→新 key `conflicts.needsPolicy`「需调整策略」/ en `Policy change needed`(muted)；其余 !eligible→`conflicts.unresolvable`「本插件无法改变」(muted)。hint 行保留 | **冻结实测**：baseline `可解决`/`skn_badge-ok`/改用按钮 1；policy=error `需调整策略`/muted/按钮 0；unresolvable 与 external `本插件无法改变`/muted/按钮 0（`badges`）；i18n 成对（copy 文档 399 键）；ui-page + subnav E2E 更新 |
| PM P2-9 | 详情「查看冲突」相对说明文本缩进 4px、命中区被拉伸整行 | `.skn_detailConflict{align-items:flex-start}` + `.skn_detailConflict .skn_linkButton{padding-left:0}`（或专用类） | **冻结实测**：pX=436、btnX=436、textLeft=436（offset 0）、btnW=52=scrollWidth（原 848）、padding `2px 4px 2px 0px`、container `align-items:flex-start`（`detailAlign`、`final-detail-conflict-337762.png`） |
| Chrome P2-5a | `PanelPage.js:242` 未用变量 `selecting`；chrome 段 CSS 多轮覆盖重复 2–3 次 | 删除 `selecting`；合并 `client.css` chrome 段重复 `@container`/coarse 规则（逐条等价） | **冻结实测**：grep 无 `const selecting`；`metrics-pre/post-dedupe.json` 7 场景逐字节 IDENTICAL；CSS 0 硬编码颜色；合并后 1440 表顶 128/11 行、768 8 行、390 fine 7 行/coarse 6 行与合并前一致（frontend 报告 + PM `p2-verify`） |
| Chrome P2-5b | `deriveSkillsView` 每渲染派生 3 次 | 改为 PanelPage 统一派生 1 次（SkillsListView/SkillsToolBand/FiltersPanel 等经 props.view 复用，保留 `?? derive` 兜底） | **已修**：grep 仅 PanelPage 1 处派生调用；`metrics-pre/post-dedupe.json` IDENTICAL；206 技能首屏 11 行/无回退（frontend 报告；PM 实测行数一致） |

### 3.3 接受（不修；写入发布已知项与验收/发布说明）

| ID | 问题 | 决定与理由 | 数据 / 定位 |
|---|---|---|---|
| PM P2-4 | 行高 81–83px | **接受**：行高由名称行 + 两行描述（clamp 2，40px）+ 单元格 8px 留白 + 行内状态决定；再压只能削减描述/留白，损信息与触控。首屏已超目标 | 1440 行 83px、首屏 11 整行；768×900 8 行；390 fine 7 行；`p2-probe.json → rows1440` |
| Chrome P2-4 / 视觉 P2#1 | 390 coarse 首屏 5 整行（6 行相交）< AC-C2 ≥6 | **已修**（lead 10:36 调整）：仅 coarse 窄屏行 padding 10→8 | **冻结 337,762 实测**：390×900 完整 6 行、第 6 行底 885≤900、行高 106/107/133、表顶 170（root 相对）、44px 命中 7/7 与 50 可见行 44×44、无溢出；390×844 仍 5 行（第 6 行底 885>844）；`p2-verify-337762.json`、`p2-hit-check`、designer `checkbox-review.md` |
| C4r | 390×844 coarse 首屏 5 行 | **接受（AC-C2 口径）**：390×900 已 6 整行；844 高度下第 6 行底 885>844，保持 5 行；44px 命中优先；AC-C2 以 fine ≥6 / coarse 390×900 ≥6 为准并记录 844=5 | `p2-verify-337762.json → v390coarse844`（full=5、第 6 行底 885） |
| PM P2-10 | 390 设置来源行偏挤 | **接受**：实测无溢出/无重叠；行间距 4/8px、信息完整；fine 按钮 26×34/44×34（同桌面）、coarse 44×44；避免改动设置布局引入回归；如后续视觉强要求可仅加按钮间距 | 3 行 `anyRowOverflow=false`、docSW=390；`p2-probe.json → sourceRows/sourceOverflow/sourceCoarse` |

## 4. 发布说明（CHANGELOG 用，中文）

> 权威文本：`CHANGELOG.md` 顶部 `## [1.15.0] - 2026-12-27`（版本历史表已加 1.15.0 行）。以下为发布说明要点（覆盖 1.14.0 → 1.15.0）：

- **后端重构**：`lib/` 模块化拆分（旧导出/入口保持兼容）；配置字段缓存 + provider 扫描快照；写队列串行 + revision fence；MCP 生命周期/超时/取消/深度掩码/工具快照；`detailCode`/`detailParams` 结构化错误；watcher 生命周期修复；严格性能门禁 42 项通过（P95 0.50/1.23/0.31ms）。
- **技能管理台**：清单 50 行/显示更多；全字段搜索与 ≥2 字符名称+描述高亮；状态/分类/来源计数筛选；行详情；选择/全选/批量确认/一次撤销；部分失败/未生效/网络未知；冲突视图预览/确认/撤销/解释；来源与设置（健康检查/来源草稿/守卫/只读/恢复）；MCP 管理；只读与错误恢复。
- **双行工作台顶栏**：Row1 标题+tabs+子导航+状态+设置/刷新；Row2 告警弹层+弹性搜索+分类/来源；冲突/MCP 上下文工具带；设置仅 Row1（窄屏 h2 可见）；390 三步网格+紧凑全选 44×44+筛选面板；44px 触控/亮暗 tokens；footer/批量等既有功能保留。
- **自定义复选框**：行/表头/390 紧凑全选统一新视觉（16–18px 视觉框、圆角、品牌勾/横线/焦点环/disabled/暗色），保留原生 input 语义与 28/44 命中区，不改行高。
- **P2 收敛**：告警 N→0 清理；`/` 避让弹层；设置初始焦点；清除筛选显式 aria-label（FilterButton 已有）；部分失败通知去通用文案；冲突徽章三态（新增「需调整策略」）；详情「查看冲突」对齐；删除死变量/合并重复 CSS；并含单字高亮、健康标题、`pages=[]`、`nearer-layer`、触控目标等已修项。
- **已知取舍**：行高 83px；390 来源行密度；390×844 coarse 首屏 5 行（390×900 已 6 整行；AC-C2 记录 coarse 口径）。
- **兼容性/升级**：语义化 minor；`engines.dsh` 不变（0.1.7–0.4.0 各分段）；无新运行时依赖；配置/MCP 数据无需迁移；旧 `[data-skn-health]`/`[data-skn-alert]` 锚点移除。

## 5. 兼容性、升级与发布注意

- **语义化版本**：1.14.0 → 1.15.0 为 minor（新增技能管理台、双行顶栏、自定义复选框等用户可见能力；无破坏性安装路径/包名/配置/数据变更）。
- **宿主兼容**：`engines.dsh` 与 1.14.0 相同（`>=0.1.7-alpha.1 <0.3.0-0 || >=0.3.0-alpha.1 <0.3.1-0 || >=0.4.0-alpha.1 <0.5.0-0`）；`peerDependencies`（cordis/dsh-settings）不变；`dependencies` 仍仅 `@deepseek-ai/schemastery`（无新增运行时依赖）；`files`/exports 不变。
- **API 兼容**：`/state`、`/apply` 既有字段与旧导出保留（`lib/index.js`/`lib/mcp.js` facade）；仅增量新增 `detailCode`/`detailParams`、`skill.bulk` 等操作与 `readOnly` 等字段；旧配置与 MCP 数据格式无需迁移。
- **行为/锚点变更**：旧 `[data-skn-health]` 健康条与 `[data-skn-alert]` 告警 chips 移除（外部脚本改用新结构）；顶栏结构详见 `skills-page-chrome-redesign.md` §4；通知、冲突徽章（新增「需调整策略」）、清除筛选 aria-label 变化见 §3 与 §4。
- **版本号唯一来源**：`package.json` 是唯一版本源（`lib/` 不得出现字面 `1.15.0`）；README 的 `1.x` 版本（56、88、865 行）已同步为 1.15.0，`## Versioning` 段包含 1.15.0；CHANGELOG 顶部 `## [1.15.0]` 发布段只出现一次、最新在前、版本历史表仅加一行 1.15.0；`node test/version-check.mjs` **21/21（已验证）**。
- **i18n/文案**：新增 `conflicts.needsPolicy`（zh「需调整策略」/ en「Policy change needed」）等键须 zh/en 成对、`docs/copy-zh-en.md` 同步；`test/i18n-keys.mjs` 通过；`filters.button`/`filters.buttonActive`/`skills.filters.clear` 已存在。
- **安装/升级**：`dsh plugin --profile web add @lstions/dsh-skill-mcp-panel@1.15.0`（详见 README 安装段）→ 重启/加载宿主；回滚可重装 1.14.0（无数据迁移）；发布产物只含 `files` 列表（`lib`、`locale`、`cordis.patch.yml`、`icon.svg`、`README.md`、`CHANGELOG.md`、`LICENSE`），不含 `.sandbox/`、设计文档与临时文件。
- **CHANGELOG/版本状态**：已写入 `## [1.15.0] - 2026-12-27` 与历史表 1.15.0 行（PM task-25）；package.json/README 已升 1.15.0（frontend）；`node test/version-check.mjs` **21/21**、`node scripts/build-client.mjs --check` up to date（337,762 B）、`lib/index.js` 无字面版本号。

## 6. 验收标准（1.15.0 发布门）

> 状态：实现已冻结 **337,762 B @ 10:41:46**（sha256 `a31c8d07…b36068`）；PM 在冻结版完成 §6.2/§6.3 独立浏览器验收（`release-1150-pm.json`、`p2-verify-337762.json`、`p2-hit-check`；结果见 §9）；**QA task-28 最终全绿**（sandbox 6/650、chrome 228 pass + 3 notes、oneshot 7/331+1skip、all.mjs 24 suites 0 failed/2052 PASS、ui-page 787、version-check 21/21、strict perf 42、build --check 337762）；**独立评审 task-29 完成**（P0=0/P1=0/P2=6，可交付/可提交；`docs/design/release-1.15.0-review.md`；P2-1 rebase 保留许可、P2-2 旧 CHANGELOG 占位、P2-3 QA 数字已回填）。QA 数字已回填 `acceptance-report.md`/`test-strategy.md`；剩余 task-30/31 由 lead 执行。

### 6.1 构建与门禁

| 项 | 通过标准 | 负责 / 状态 |
|---|---|---|
| 构建冻结 | 记录最终 `lib/client.js` 字节数、mtime、sha256；`node scripts/build-client.mjs --check` 为 up to date；自冻结到 QA/评审/PM 结束无重建 | frontend/PM/QA · **已完成冻结（337,762 B @10:41:46；sha256 a31c8d07…b36068；build --check up to date）** |
| 全量单测（临时副本） | `node test/all.mjs`：24 suites、failed=0、blocked=1（f44 环境项）、skipped=0；`ui-page` **787/787**（含本轮复选框/冲突徽章/通知/焦点/清除 aria 新断言）、`selectors` 224、`i18n-keys` 18、`panel-api` 16、`client` **36/36**、`verify` 134/134 | QA · **已完成（task-28）**：all.mjs 24 suites、0 failed、**2052 PASS**、blocked=1（f44 环境项）；ui-page 787/787、selectors 224/224、i18n-keys 18/18、panel-api 16/16、client 36/36、verify 134/134 |
| 严格后端性能 | `DSH_PERF_STRICT=1 node test/backend-perf.mjs`：42 PASS（139 技能 P95≤2ms、50 MCP≤8ms、describe≤5ms；0 扫描/0 整份 stringify）；后端测试不因前端改动回退 | QA · **已完成（task-28）**：strict perf **42 PASS** |
| 构建检查 | `node scripts/build-client.mjs --check` 通过；`lib/client.js` 与 `src/client/**` 一致；CSS 0 硬编码颜色；无 `innerHTML/eval` | frontend/PM · **已通过（build --check up to date 337,762；CSS 0 硬编码颜色）** |
| 版本门禁 | `node test/version-check.mjs` 21/21（package.json 1.15.0 + README 3 处 1.15.0 + CHANGELOG 1.15.0） | frontend/PM · **已通过 21/21** |
| 只读沙箱 E2E | 串行 `node test/e2e/run.mjs --mode sandbox`：6 cases / 650 checks 全 PASS（chrome 228 pass + 3 notes、entries 48、errors 12、skills-manage 152、smoke 74、subnav 129）；无 405/残留 | QA · **已完成（task-28）**：sandbox 6/650 全 PASS（chrome 228 pass + 3 notes） |
| Oneshot E2E | 串行 `--mode oneshot`：7 cases / 331 pass + 1 skip（beforeunload，单测覆盖）、0 fail；无 405/残留 | QA · **已完成（task-28）**：oneshot 7/331+1skip |
| 视觉/无障碍 | 复选框新规范视觉复验通过；1440/1280/768/390 fine/coarse 无溢出/重叠/裁切；亮/暗正常；44px coarse 命中；焦点环可见；before/after 截图归档 | ui-designer/PM · **已完成**：checkbox 复验 P0=0/P1=0（观察项 2 不阻断）；PM 浏览器验收 337,762 通过（`release-1150-pm.json`、`p2-verify-337762.json`） |

### 6.2 P2 修复验收断言（本轮修项）

1. **alertsOpen N→0**：打开告警弹层 → 触发静默刷新使告警 N=0 → 弹层/按钮卸载且 `ui.alertsOpen` 非 true；再次刷新使 N>0 → 弹层**不自动打开**；不向已卸载按钮发焦点请求；`shouldQuietRefresh` 将 `alertsOpen` 视为打开态。
2. **`/` 避让**：告警弹层打开时按 `/` 焦点不移动；390 筛选面板打开时按 `/` 焦点不移动；两者关闭后 `/` 聚焦 `#skn-skills-search`（含从开关焦点）。
3. **设置初始焦点**：从技能/ MCP 进入设置，`document.activeElement` 为 `#skn-settings-back`（或约定返回按钮）；点返回后焦点回原触发按钮（技能页 `#skn-settings-trigger` / MCP 对应按钮）；MCP→设置→返回 MCP 正常。
4. **清除筛选 aria-label**：FiltersPanel `[data-skn-filters-clear]`、SkillsToolBand `[data-skn-clear-filters]`、空态按钮均含显式 `aria-label`（zh「清除筛选」/ en「Clear filters」）；FilterButton 保持 `aria-label`「筛选」/「筛选，N 项生效」，无重复/冲突可访问名。
5. **部分失败通知**：批量部分失败/全拒绝（results 含 `status:'refused'`、`detailCode:'generic'`）通知文本不含「未保存，请查看原因。」，仅显示数量（如「已关闭 0 个，2 个失败」）+ 可展开「技术详情」（原始 detail）；有具体 detailCode 时仍显示本地化原因；单条开关/MCP/设置错误提示不变。
6. **冲突徽章**：可自动修复 fixture（可解、first-wins、候选在 roots 内）显示「可解决」+「改用此文件」；policy=error fixture 显示「需调整策略」（muted）且无「可解决」；unresolvable/external fixture 显示「本插件无法改变」（muted）；hint 行保留；i18n 成对；subnav/ui-page 旧断言按新语义更新。
7. **详情「查看冲突」对齐**：展开 `sandbox-conflict-demo` 详情，说明文本与「查看冲突」文字左对齐（按钮 `padding-left:0`、容器 `align-items:flex-start`），按钮命中区≈文字宽度而非整行；无溢出/换行异常。
8. **代码卫生**：`grep -n 'const selecting' src/client/components/PanelPage.js` 无结果；`client.css` chrome 段无重复等价覆盖（`metrics-pre/post-dedupe.json` 7 场景逐字节 IDENTICAL）；`deriveSkillsView` 仅 PanelPage 派生一次、子组件经 props 复用；1440 表顶 128、首屏 11 行、h1 完整（132×24，sw=cw=132）；768×900 8 行；390 fine 表顶 154/7 行、compact 44×44、状态 152、Row1 无重叠；390 coarse 表顶 170/44px 命中/390×900 6 整行（844 仍 5）；`console`/`pageerror` 0。
9. **回归**：AC-C1..C15、设置 h2 1440/852/768/390+coarse 可见 85×24、P1-1/P1-2、R1/R2、只读/错误/冲突/MCP/空态、header/footer/批量/撤销等既有验证不退化（PM 浏览器复验 + QA E2E）。
10. **390 coarse 首屏**：冻结实测 390×900 完整 6 行（行高 106/107/133、第 6 行底 885≤900、表顶 170 root 相对、44px 命中 7/7 与 50 可见行 44×44、无溢出）；390×844 仍 5 行（第 6 行底 885>844）；390 fine 7 整行、1440 11 整行、768×900 8 整行不变。
11. **共享派生与 CSS 去重**：`deriveSkillsView` 仅在 PanelPage 派生一次（`props.view ??` 兜底保留）；`metrics-pre/post-dedupe.json` 7 场景逐字节 IDENTICAL；`grep const selecting` 无结果。

### 6.3 自定义复选框验收（task-26 规范 `checkbox-restyle.md`；task-27 实现）

- **视觉**：行复选、表头全选、390 紧凑全选三处一致自定义样式（原生方框不再直接呈现）；视觉框 18×18、圆角 5px、边框 1.5px（`color-mix(label-primary 46%)`）；未选 / hover / checked（品牌填充 + 白勾，暗色为深色勾）/ indeterminate（9×2 横线）/ focus-visible（2px token 环、offset 2）/ disabled 与只读（opacity .5）/ 选中行高亮 / 暗色；全部 Host tokens，CSS 0 硬编码颜色。
- **语义与 DOM**：保留原生 `input`（透明覆盖 label 命中区），`span.skn_checkBox[aria-hidden]` 纯装饰；键盘 Space 切换；`aria-checked`（全选 `mixed`/`true`/`false`）与 `indeterminate` 属性同步；label 点击切换；既有 `data-skn-*` 测试锚点保留；读屏可访问名（`aria-label`）不变。
- **命中区与响应式**：fine 28×28（表头/行）与 390 紧凑全选 44×44、coarse 44×44 不变；<640 表头全选隐藏、紧凑全选唯一可见。**实现注意（designer 提示）**：`<640` 下 `.skn_compactSelectAll > span{display:none}` 必须改为 `> span:not(.skn_checkBox)`（或等价），否则会隐藏新复选框本体；QA 断言 compact 复选框可见。
- **布局不回退**：实测行高 1440 **82.5/63/83**（首行 0.5px 亚像素观察项）、390 fine 90/91/117、coarse 106/107/133；表顶绝对坐标 390 fine 202 / coarse 218（chrome 154/170）；首屏 1440 11、768×900 8、390 fine 7、390×900 coarse 6（390×844 5）；无溢出/重叠。
- **测试/证据**：`test/ui-page.mjs` 复选框三态/Space/aria/indeterminate/disabled/readonly 断言；E2E `chrome.mjs` 复选框 DOM 可见/尺寸/键盘/44px/截图；ui-designer before/after 对比图（1440、390 fine/coarse、暗色、三态、hover/焦点/disabled）存入 `.sandbox/reports/checkbox/`；PM 最终验收复测。
- **冻结结果（337,762）**：ui-designer 复验 **P0=0/P1=0**（观察项 2，不阻断：CSS 1.5px 边框经 Blink 计算取整 1px；1440 首行行高 82.5 亚像素）；PM 独立实测：视觉框 18×18、圆角 5px、`label.skn_checkHit` 28×28、compact 44×44、coarse 可见行 50/50 命中 44×44（表头隐藏）、Space 切换/`aria-checked=mixed`/`indeterminate`、只读 disabled+opacity 0.5+点击无效、0 硬编码颜色、行高与首屏行数不回退、console/page error 0（`.sandbox/reports/task27/*`、`.sandbox/reports/checkbox/*`、`release-1150-pm.json`、`p2-verify-337762.json`、`p2-hit-check`）。

### 6.4 角色与签收

- **QA（task-28）**：最终门禁/E2E/性能；更新 `acceptance-report.md`、`test-strategy.md` 数字与证据；给 lead 最终数字。
- **独立评审（task-29）**：`docs/design/release-1.15.0-review.md`——正确性（alertsOpen、`/`、设置焦点、aria、通知、徽章、对齐、CSS/死变量）、复选框（视觉/DOM/键盘/读屏/三态/44/28/焦点/暗色/无位移）、测试可信度、发布元数据（package 1.15.0、CHANGELOG/version-check、README、无敏感/无 .sandbox、构建一致、git diff 范围、commit 粒度）；无 P0/P1 方可发布。
- **PM（task-25）**：冻结后浏览器只读/mock 复验 §6.2 + §6.3 + 关键 AC 回归；更新 `skills-page-pm-acceptance.md` §10（最终构建号、P2 已修/接受、复选框验收、结论）；签收「通过，可交付用户体验」。
- **ui-designer**：`checkbox-restyle.md` 与视觉复验记录（after 截图、P0/P1/P2 结论）更新。
- **Lead + 实施**：确认 commit 粒度（等待用户回复）、rebase/commit/tag/推送、npm 与沙箱验证（§7）。

## 7. Commit 粒度与发布清单（task-30/31）

### 7.1 建议提交粒度（5 个逻辑提交；等待用户/lead 确认）

0. 先 `git fetch` 并 rebase 到 `origin/master`（含 `174043c` 许可相关提交：MIT + NO CLAUDE；保留 LICENSE/README/package license 的本轮修改，避免覆盖）。
1. `refactor(backend): split modules with config cache, serialized writes and structured errors` — 后端模块（`lib/config.js`/`provider.js`/`state.js`/`operations.js`/`concurrency.js`/`mask.js`/`mcp-manager.js`/`mcp-format.js`/`mcp-import.js`/`watcher.js` 及 `lib/index.js`/`mcp.js`/`state.js`/`http.js`）、后端测试（`test/backend-*.mjs`、`test/verify` 等）。
2. `feat(client): new skills workbench, two-row chrome and custom checkboxes` — `src/client/**`、`scripts/build-client.mjs`、`lib/client.js`、`test/ui-page.mjs`/`selectors.mjs`/`i18n-keys.mjs`/`client.mjs`/`panel-api.mjs`、`docs/copy-zh-en.md`（如随 i18n）、`package.json`/`pnpm-lock.yaml`（exports/依赖未变，版本号留给 chore(release)）。
3. `test(e2e): adapt and extend E2E for workbench chrome and 1.15.0` — `test/e2e/**`（cases/lib/run/README）、`test/all.mjs`（如变更）。
4. `docs: 1.15.0 design, acceptance and release documentation` — `docs/design/**`（含本文件、release/验收/评审/测试策略）、`README.md`（结构/功能，版本字面量留给 chore(release)）、`.gitignore`。
5. `chore(release): 1.15.0` — `package.json` version=1.15.0、`pnpm-lock.yaml` 版本字段（如有）、README 56/88/865 行 → 1.15.0、`CHANGELOG.md`（1.15.0 段与历史行；若未在 docs 提交中包含）。

> 不含：`.sandbox/`、临时副本、截图/报告证据、cookie/token；`.gitignore` 已忽略 `.sandbox/`。

### 7.2 发布清单（按序）

| # | 步骤 | 负责 | 完成判据 / 证据 |
|---|---|---|---|
| 0 | 用户确认 commit 粒度；确认发布窗口 | lead | **已完成**：用户已同意 5 提交粒度（lead 即将执行 task-30） |
| 1 | `git fetch` + rebase 到 `origin/master`（含 174043c）；保留 license 修改 | lead/frontend | `git log --oneline -3`；LICENSE/README/package license 正确 |
| 2 | 最终冻结实现：构建 `lib/client.js`；记录大小/mtime/sha256；不再改代码 | frontend | **已完成**：337,762 B @10:41:46，sha256 `a31c8d07c738453010cbe055269e6e9f7dea8e9b43ec7aa72de7d3ac80b36068`；`build --check` up to date |
| 3 | 升版：package.json 1.15.0；README 3 处版本字面量 → 1.15.0；核查 CHANGELOG 1.15.0 唯一位于顶部；`node test/version-check.mjs` 21/21 | frontend/QA（PM CHANGELOG 已完成） | **已完成**：package 1.15.0、README 56/88/865→1.15.0、`version-check` 21/21（PM 复核） |
| 4 | 最终门禁（临时副本）：`node test/all.mjs`、strict perf、build check | QA | **已完成（task-28）**：all.mjs 24 suites、0 failed、**2052 PASS**、blocked=1（f44）；ui-page 787/787、client 36/36、strict perf **42 PASS**；QA 数字已回填 `acceptance-report.md`/`test-strategy.md` |
| 5 | 最终 E2E（串行，3090 只读）：sandbox 6 cases + oneshot 7 cases | QA | **已完成（task-28）**：sandbox 6/650 全 PASS（chrome 228 pass + 3 notes）；oneshot 7/331+1skip、0 fail；无 405/残留；归档 `.sandbox/reports/e2e/task28-*` |
| 6 | 独立评审：release-1.15.0-review.md | skills-reviewer（task-29） | **已完成（task-29）**：P0=0/P1=0/P2=6（P2-1 rebase 保留许可、P2-2 旧 CHANGELOG 占位确认、P2-3 QA 数字已回填、P2-4 390×844 口径、P2-5 token 断言依赖、P2-6 提交粒度注意）；可交付/可提交；`docs/design/release-1.15.0-review.md` |
| 7 | 复选框视觉复验 + before/after 截图 | ui-designer | `checkbox-restyle.md` 更新；P0=0/P1=0；截图 `.sandbox/reports/checkbox/` |
| 8 | PM 最终验收：浏览器（只读/mock）复验 §6.2/§6.3 + 关键回归；更新 `skills-page-pm-acceptance.md` §10 | PM（task-25） | **已完成（337,762）**：P2 修复/复选框/只读/coarse/关键回归独立实测通过；§10 与本文件已更新；结论「通过，可交付用户体验」；设备数值见 §9 |
| 9 | 5 个逻辑提交（§7.1）；`git status` 无 `.sandbox`/临时文件 | lead | 提交列表；无敏感内容 |
| 10 | annotated tag `v1.15.0` 指向发布提交；push master + tag；GitHub Actions publish（OIDC）；`gh run watch` | lead | workflow 成功 |
| 11 | 验证 npm：`npm view @lstions/dsh-skill-mcp-panel@1.15.0 version dist.tarball`、`npm view ... versions`、latest tag | lead | 1.15.0 可解析且 metadata 正确 |
| 12 | 沙箱部署：仅重启 `.sandbox/3090`；更新 cookie/signin；截图到 `.sandbox/evidence/release-1.15.0/`；更新 `.sandbox/README.md`；验证无 Cookie 401/带 Cookie 200 | sandbox（task-31） | 新链接/PID/state；3080 未动 |

### 7.3 升版后必查命令

```
cd dsh-skill-mcp-panel
node scripts/build-client.mjs --check          # lib/client.js up to date
node test/version-check.mjs                     # 21/21（需 package.json + README 1.15.0）
grep -c '^## \[1.15.0\]' CHANGELOG.md          # 1
grep -oE '\b1\.[0-9]+\.[0-9]+' README.md | sort | uniq -c   # 除 Versioning 历史外只应有 1.15.0
grep -c '1\.15\.0' lib/index.js                # 0
```

## 8. 风险、回滚与已知限制

- **后端风险（来自 backend-redesign）**：全局写队列会把长 MCP mount（宿主默认启动超时约 30s）串行化，需依赖 mount 超时；后续可按 settings 短锁 + 每 server 锁细化。扫描快照缓存的失效入口必须收敛（watcher/fs 观察/配置 discovery 字段/`state.invalidate()`），错误失效会导致陈旧目录——`state.invalidate()` 的强制重扫语义与对应测试保留。payload 裁剪/掩码需保持与旧消费者兼容；`describe()` 深度掩码已修复。
- **测试/环境限制**：E2E 必须串行（并行 sandbox+oneshot 曾瞬时 405）；运行前确认 `lib/client.js` mtime 稳定、无并发重建；`verify`/f44 BLOCKED 为环境项（`~/.agents/skills` 非符号链接）；beforeunload 真实弹窗在 E2E 中 SKIP（单测覆盖）；axe-core 不可用（以 ariaSnapshot+键盘/焦点/结构断言替代）；非 loopback 宿主、旧 DSH 版本、Firefox/Safari、真机读屏未活验；320–414 仅抽测；>206 技能规模未压测（`deriveSkillsView` 已共享为每渲染 1 次；500+ 规模仍建议压测）。
- **兼容性限制**：旧 `[data-skn-health]`/`[data-skn-alert]` DOM 锚点移除；若外部脚本依赖需迁移到新结构（UI 语义与测试锚点见 `skills-page-chrome-redesign.md`）。spec `AC-C10` 390 写 6 次 Tab，实测 5 次（断言 5–6，记录实测 5）。E2E 未纳入 `npm test`（需浏览器/实例），CI 应串行运行。
- **回滚**：可重装 1.14.0（`dsh plugin ... add @lstions/dsh-skill-mcp-panel@1.14.0`）；无配置/MCP 数据迁移，后端旧导出兼容；若 npm latest 有问题用 dist-tag 回退并保留 v1.15.0 tag 取证。
- **接受项**：行高 83、390 设置来源行密度、390×844 coarse 首屏 5 行（390×900 已 6 整行；AC-C2 记录 coarse 口径）。非阻断观察项：CSS 1.5px 边框 Blink 取整 1px；1440 首行 82.5 亚像素。

## 9. 最终冻结验证、任务与证据索引（2026-12-27 10:41:46 冻结；QA 最终全绿、评审完成）

### 9.1 最终构建与版本（PM 复核）

- **冻结**：`lib/client.js` **337,762 B @ 2026-12-27 10:41:46**；sha256 `a31c8d07c738453010cbe055269e6e9f7dea8e9b43ec7aa72de7d3ac80b36068`（md5 `6b1ba428…`，frontend 报告；PM 复核 sha256 前缀与 `build --check`）。
- **版本**：`package.json` **1.15.0**；README 56/88/865 行 = 1.15.0、Versioning 含 1.15.0；CHANGELOG `## [1.15.0]` 唯一且最新、历史表 1.15.0 行；`lib/index.js` 无字面版本；`node test/version-check.mjs` **21/21**；`node scripts/build-client.mjs --check` → `lib/client.js is up to date (337762 bytes)`。
- **QA task-28 最终全绿（337,762）**：只读沙箱 E2E **6 cases / 650 checks 全 PASS**（`chrome` **228 pass + 3 notes**、entries 48、errors 12、skills-manage 152、smoke 74、subnav 129）；oneshot E2E **7 cases / 331 pass + 1 skip**（beforeunload，单测覆盖）、0 fail；`node test/all.mjs` **24 suites、0 failed、2052 PASS、1 blocked**（f44 环境）；`ui-page` **787/787**、`selectors` 224/224、`i18n-keys` 18/18、`panel-api` 16/16、`client` **36/36**、`verify` 134/134；严格后端性能 **42 PASS**；`version-check` 21/21；`build --check` up to date（337,762 B）；QA 最终数字已回填 `acceptance-report.md`/`test-strategy.md`。frontend task-27 补充：behavior checks 33/33、copy 文档 399 键、CSS 去重 7 场景 `metrics-pre/post-dedupe.json` 逐字节 IDENTICAL、`deriveSkillsView` 仅 PanelPage 1 处派生。
- **独立评审 task-29（`docs/design/release-1.15.0-review.md`）**：**P0=0、P1=0、P2=6**；可交付用户体验：是；可提交（提交前按 P2 清单：P2-1 rebase 保留 `174043c` MIT + NO CLAUDE 并逐项复验、P2-2 旧 CHANGELOG 占位文本人工确认、P2-3 QA 最终数字回填（已完成）；P2-4 390×844 coarse 5 行口径已披露、P2-5 `:has()`/token 值断言依赖、P2-6 提交粒度注意）。

### 9.2 PM 独立验收实测（冻结 337,762；只读 + 路由 mock；`release-1150-pm.json`、`p2-verify-337762.json`、`p2-hit-check`）

| 项 | 实测结果 | 判定 |
|---|---|---|
| 复选框视觉/结构 | `.skn_checkBox` 18×18、圆角 5px、`label.skn_checkHit` 28×28（表头同）；input 绝对定位 opacity 0 覆盖 28×28；390 compact 44×44（box 18×18、文字 span 隐藏）；coarse 可见行复选 50/50 均 44×44（表头隐藏）；0 硬编码颜色（designer） | ✅ |
| 复选框三态/键盘 | 行 input focus + Space → checked、批量栏「已选 1 / 当前筛选 206」、表头 `aria-checked=mixed` + `indeterminate=true`；再 Space → 取消、批量栏消失；compact 三态 false→mixed→true | ✅ |
| 只读 | `writable=false`：行/表头 input `disabled`、box opacity 0.5、label 28×28、点击不选中（checked=false、bulk=0） | ✅ |
| 亮/暗/选中行 | 目检 `1440-light-checkbox-crop.png`、`1440-dark-checked-crop.png`、`compare-*`：亮黑底白勾、暗白底深勾、indeterminate 横线、选中行底色；designer 复验 P0=0/P1=0（观察项：Blink 1px 边框取整、首行 82.5 亚像素） | ✅ |
| 行高/首屏 | 1440 行高 82.5/63/83、完整 11 行、h1 132×24（sw=cw=132）；390 fine 完整 7 行、表顶 154、compact 44×44、状态 152；390 coarse×900 **完整 6 行**（行高 106/107/133、第 6 行底 885）、表顶 170、命中 44（chips 4 / compact / filter / alert 49×44 / settings / refresh / tabs / subnav / search 高 44 / switch 44）；390 coarse×844 **仍 5 行**；docSW=390 无溢出 | ✅ |
| 告警 N→0 | 初始按钮 1 → 点击菜单 1（active `skn-alert-item-0`）→ 刷新至 N=0：按钮 0、菜单 0 → 恢复 N>0：按钮 1、菜单 0、`aria-expanded=false`（不自动弹） | ✅ |
| `/` 避让 | 弹层打开按 `/` 保持 `skn-alert-item-0`；390 筛选面板打开保持 `skn-filters-panel-category`；关闭后按 `/` 聚焦 `skn-skills-search` | ✅ |
| 设置初始焦点 | 1440 与 390：进入设置 active=`skn-settings-back`、h2「来源与设置」85×24；返回 active=`skn-settings-trigger`、列表 50 行 | ✅ |
| 部分失败通知 | 全拒绝 bulk（2 项 `detailCode=generic`）通知 `⚠ 已关闭 0 个，2 个失败 技术详情 ×`；不含「未保存，请查看原因。」；技术详情在；apply 1 次（mock） | ✅ |
| 冲突徽章三态 | baseline「可解决」`skn_badge-ok` + 改用按钮 1；policy=error「需调整策略」muted、按钮 0；unresolvable 与 external「本插件无法改变」muted、按钮 0 | ✅ |
| 详情「查看冲突」对齐 | pX=436、btnX=436、textLeft=436（offset 0）、btnW=52=scrollWidth（原 848）、padding `2px 4px 2px 0px`、container `align-items:flex-start` | ✅ |
| 清除筛选 aria-label | 桌面工具栏 1 + 空态 2 个 `[data-skn-clear-filters]` 均 `aria-label=清除筛选`；390 面板 `[data-skn-filters-clear]` 同；FilterButton `筛选` / `筛选，1 项生效` | ✅ |
| 代码卫生 | `grep const selecting` 无；`metrics-pre/post-dedupe.json` 逐字节 IDENTICAL；derive 仅 PanelPage 1 处；CSS 0 硬编码颜色 | ✅ |
| MCP/回归/诊断 | MCP 工具带 `data-skn-tool-band=mcp`「全部服务器 4 已连接 2 需要关注 1 已关闭 1 4 个服务器」；consoleErrors 0 / pageErrors 0；写操作全 mock、`/state` 未写入（rev 1） | ✅ |

> 未在冻结版由 PM 重测：768×900 8 行（frontend/designer 报告未变）、852 设置页（335,844 已验；设置 CSS 未改）——由 QA task-28 E2E 覆盖。

### 9.3 接受与观察项（不阻塞发布）

- 接受：行高 83（首行 82.5 亚像素）；390 设置来源行密度（无溢出/无重叠，coarse 44）；390×844 coarse 首屏 5 行（390×900 已 6 整行）。
- 观察（designer 2 项，不阻断）：CSS 1.5px 边框经 Blink 计算取整 1px；1440 首行行高 82.5 的 0.5px 亚像素。
- 已修不再接受：390 coarse 390×900 6 整行（U2）；`deriveSkillsView` 3→1（Chrome P2-5b）。

### 9.4 任务状态（2026-12-27 11:08）

| 任务 | 负责 | 状态 | 说明 |
|---|---|---|---|
| task-25 | product-manager | **completed** | 本文件 + CHANGELOG 1.15.0 + `skills-page-pm-acceptance.md` §10；PM 验收（337,762）通过 |
| task-26 | ui-designer | **completed** | `checkbox-restyle.md` 184 行 + `checkbox-review.md`；P0=0/P1=0/观察 2；before/after + compare 11 张 |
| task-27 | frontend-arch | **completed** | 冻结 337,762 B @10:41:46（sha256 a31c8d07…b36068）；P2/复选框/1.15.0 版本与 README；ui-page 787、client 36、version-check 21/21、behavior 33/33 |
| task-28 | qa-baseline | **completed** | 最终全绿：sandbox 6/650（chrome 228 pass + 3 notes）、oneshot 7/331+1skip、all.mjs 24 suites 0 failed/2052 PASS、ui-page 787、strict perf 42、version-check 21/21、build --check 337762；`acceptance-report.md`/`test-strategy.md` 已回填 |
| task-29 | skills-reviewer | **completed** | `docs/design/release-1.15.0-review.md`：P0=0/P1=0/P2=6；可交付/可提交；P2-1 rebase 保留许可、P2-2 旧 CHANGELOG 占位、P2-3 QA 数字已回填（P2-4..6 已记录） |
| task-30 | lead/实施 | pending | 用户已同意 5 提交粒度；lead 即将执行 rebase + 5 提交 + tag v1.15.0 + push + npm 验证 |
| task-31 | sandbox | pending | 3090 部署/截图/README（仅 .sandbox；3080 不动） |

### 9.5 文档与证据

- **文档**：`CHANGELOG.md`（1.15.0 段 + 历史行，PM）、`docs/design/release-1.15.0.md`（本文件）、`docs/design/checkbox-restyle.md`（184 行，ui-designer）、`docs/design/skills-page-pm-acceptance.md`（§10 已更新最终验收）、`docs/design/release-1.15.0-review.md`（已完成：P0=0/P1=0/P2=6）、`docs/design/skills-page-chrome-review.md`、`skills-page-visual-review.md`、`acceptance-report.md`、`test-strategy.md`、`backend-redesign.md`、`skills-page-product-spec.md`、`skills-page-chrome-redesign.md`、`docs/copy-zh-en.md`、`README.md`。
- **证据（只读，不提交）**：`.sandbox/reports/skills-chrome/`（`release-1150-pm.json`、`p2-verify-337762.json`、`p2-hit-check`、`p2-probe.json`、`chrome-390-fix.json`、`settings-h2.json`、`final-settings-*`、`final-detail-conflict-337762.png`）；`.sandbox/reports/task27/`（`behavior-checks.json`、`visual-metrics.json`、`metrics-pre/post-dedupe.json`、1440/390 light/dark/coarse 截图）；`.sandbox/reports/checkbox/`（`checkbox-review.md`、`before-*`、`after-*`、`compare-*` 11 张）；`.sandbox/reports/e2e/task28-*`（QA 最终门禁与 E2E）；`.sandbox/evidence/release-1.15.0/`（task-31 发布后截图）。

### 9.6 验收结论

**PM 最终验收（冻结 337,762 B @ 2026-12-27 10:41:46）：通过，可交付用户体验。** 无 P0/P1；P2 修复（§3.2）与复选框（§6.3）独立实测全部通过；coarse 390×900 6 整行、390×844 5 行；关键回归与版本门禁（version-check 21/21、build --check）通过；仅余 §9.3 接受/观察项。**发布最终门禁：QA task-28 最终全绿、评审 task-29 完成（P0=0/P1=0/P2=6，可交付/可提交）；待 task-30（提交/tag v1.15.0/推送/npm）与 task-31（沙箱 1.15.0 部署）由 lead 按 §7.2 执行。**

*发布文档随 QA/评审回填（如有）；PM 验收已完成。*