# 技能页（技能管理台）前端实现方案（skills-page-implementation-plan）

> 作者：frontend-arch · 2026-12-26 · 状态：**技术方案，待 lead/用户审核；不编码**
> 依据：PM `skills-page-product-review.md`、`skills-page-product-spec.md`（全文 §0–§12，含 PART2）、PM 2026-12-26 确认消息（含 1–8 点最新口径）、ui-designer `skills-page-concepts.md`（最终版 324 行）及 3 张 SVG（skills-page-concept-a-listtable.svg / skills-page-concept-components.svg / skills-page-concept-b-rail.svg）、当前 `src/client/**`、`docs/requirements.md`、`lib/contract.js`/`lib/state.js`/`lib/operations.js`、`frontend-architecture.md`。
> 对齐原则：IA/交互/文案术语/验收以 **PM spec** 为准；视觉/组件/tokens 以 **ui-designer** 为准；本文定义实现结构、状态与接口、API 评估、性能/测试/迁移与风险。**审核前不编码。**

## 0. 技术结论（先看这里）

1. **模块策略**：保留宿主接入壳（5 槽位、`inject=['slots','locale']`、React-only、单 `<style>`、`src/client/**` → esbuild 0.28.2 → `lib/client.js`）；重写技能页 UI 层（新 `SkillsWorkbench` + `ConflictsView` + `SettingsView`），删除旧 `SkillsPage/SkillRow/ConflictsSection/ConfigSection/EntryModeSection` 及旧分组/发现配置 UI；MCP 组件保留，仅做页头/入口一致性最小改动。
2. **数据层**：**MVP 不改后端**，继续用 `GET /skill-mcp-panel/state` + `POST /skill-mcp-panel/apply` 的 revision fence、单写队列、409 重试一次、`skill.toggle`/`skill.bulk`/`config.set`（roots/字段/entryMode）/`config.unset`；批量与撤销的前端语义在 store/actions 实现，不需要新端点。
3. **状态模型**：现有 `ui` 增加工作台字段（`settingsOpen`、`selected`、`limit`、`categoryFilter`、`rootFilter`、`rootsDraft`、`conflictMovePreview`、`expanded` 等，采用 spec §6 命名），新增 `lastWrite`（一层撤销）与统一 NoticeBar；派生数据由纯 selector 计算，状态永远以宿主 `publishState` 为准（**不做乐观更新**）。
4. **性能**：MVP 不做虚拟滚动；固定切片 50 行 + 显示更多（+50）+ `useMemo` 记忆化搜索/排序/计数；目标 206 技能默认 DOM ≤1500、搜索 <50ms；500 技能同样 50 行首屏，O(N) 过滤足够。
5. **验收**：`test/ui-page.mjs` 可拆/重写为行为级，旧 30 块逐块映射不降覆盖；E2E 重写只读 smoke/subnav + 新增 oneshot `skills-ui`；保留 MCP/N3/409/只读/错误/i18n 覆盖，新增批量/确认/撤销、冲突预览、roots 草稿、搜索高亮、焦点/无障碍/响应式/206 技能性能断言。

## 1. 与 PM / 设计师的对齐记录

| 议题 | PM spec（裁决） | ui-designer 建议 | 本方案采用 |
|---|---|---|---|
| 设置落点 | 页头「来源与设置」按钮 → 全页设置模式；技能/MCP 均可进；隐藏 tabs/子导航；`← 返回` 记忆来源页 | 同方向（全宽工作台） | **PM**：`ui.settingsOpen` + `settingsReturnPage`；取消 `config` 子视图与页脚入口卡 |
| 子导航 | 仅 `技能清单 | 冲突 (N)` | 同 | PM |
| 内容宽度 | 沿用 960px 列（所有表面） | 概念文档已对齐 960 列（早先消息曾建议 1120，最终以 PM/概念文档为准） | **已对齐：960px**；断点按容器 760/520（仅调 CSS） |
| 表格行数 | 50/页 + 显示更多 +50 | 60/页 | **PM 50** |
| 选择与筛选 | 任一筛选/搜索/状态/分类/来源变化即清空选择；全选=当前筛选全部（含未渲染） | 跨筛选保留并显示“M 不在当前筛选” | **PM 清空**；选择仍可跨“显示更多”累积 |
| 状态计数 | 当前 query+分类+来源 范围（不含状态自身），三态相加=全部；告警全量 | 一致 | PM |
| 批量 | 行复选框+表头全选；关闭先 inline 确认；启用无需确认；移除分组批量菜单 | 同；底部 sticky 批量栏 | PM；批量栏在工具条与表格之间、sticky top（spec §4.1 第 6 条） |
| 撤销 | 一层；单条/批量/roots（冲突换源与来源目录保存共用）；仅成功 applied；不跨刷新；下次写/关闭/离开失效；批量撤销一次 `/apply` 内至多 2 个 `skill.bulk` | 同（快捷键仅 P1 可选） | **PM**：MVP 不绑定 Ctrl/Cmd+Z；MVP 用通知条 [撤销]；P1 可选增强不得劫持输入/确认/预览、不纳入验收 |
| 搜索 | 多词 AND + 相关度（1000/800/600/300/200）+ 名称/描述 `<mark>`；无排序控件 | 一致 | PM |
| 冲突修复 | 仅 `resolvable && first-wins && 全候选同 providerName && 同 rank && winner/loser root 均在 config.roots`；卡片内预览（新胜者+受影响同类冲突）；确认一次 `config.set roots`；可撤销 | 同 | PM |
| 来源/设置保存 | roots 草稿列表+显式保存/取消；简单字段改即写；文本/数字仅变更后 blur/Enter 提交；高级折叠；entryMode 独立即时保存；roots 草稿存共享 store、beforeunload 警告、服务器漂移横幅 | 统一 Save/Discard sticky 底栏、整页 draft | **PM**：roots 自有保存条；entryMode 不并入 roots 保存；简单字段各自即时/变更后写 |
| 旧契约 | 允许重写 UI DOM/id/文案键与测试为行为级 | 同 | 重写 page 字典与测试；保留宿主硬约束与 MCP 行为 |

**待确认（不阻塞结构设计）**
- spec PART2（§5 流程/§6 接口/§7 状态/§8 文案/§9 测试/§10 验收/§11 风险）落盘后逐条核对；本文未落盘部分按 PM 消息与 §0–§4.5 约定。
- 恢复默认：PM 已确认 MVP 范围为**除 roots 外的 9 个可 unset 字段**（maxDepth、rank、watchDebounceMs、duplicatePolicy、watch、includeHidden、includeFlatRootFiles、providerName、writeAccess）；roots 不提供“恢复默认”，由来源目录编辑器保存/取消/重新载入管理。显式点击才发 `config.unset {key}`；当前 `/state` 无覆盖元数据，P2 可增补 `configMeta.overriddenFields`。
- 结果 `status='applied'` 但 `ok=false`（关闭未生效）：归入 applied/已处理，`ok` 计数包含它并另计 `ineffective`；聚合通知键按 PM 最新确认（见 §8.3/§12.1）；tone=warn；撤销覆盖（取消关闭记录）；已处理项（含未生效）移出选择，refused 保留选择。
- 宽度已对齐为 960px 列（所有表面；概念文档已收回 1120 建议）；断点按容器 760/520 实现。

### 1.1 与 PM spec §6（组件/状态/接口建议）的命名对齐

PM spec PART2 已于本文件落盘后补全，§6 给出了对象名/字段名/接口建议；**实现以 PM spec §6 为准**，前文/后文出现的工作名按下表映射，不形成两套实现：

| 本方案工作名/前述写法 | PM spec §6 采用名（以此为准） |
|---|---|
| store/skills-selectors.js、conflict-selectors.js、settings-selectors.js | `store/selectors/index.js`（汇总保留既有 MCP/共享导出）+ `skills.js` / `conflict.js` / `settings.js` / `health.js`；导出函数按 spec：skillState/scopeSkills/countByStatus/filterByStatus/sortSkills/shortRootLabel/highlightSegments、conflictNamesOf/conflictQuickFix/previewRootsMove、classifyDiscoveryErrors/validateRootsDraft/reorderRoot/rootsStatusMap、buildHealthSummary |
| SkillsWorkbench / HealthBar / SkillTableRow / ConflictMovePreview | `components/skills/SkillsView.js` + `SkillsListView.js` + `SkillsHealthStrip.js` + `SkillsToolbar.js` + `SkillsTable.js` + `SkillRow.js` + `SkillDetailsRow.js` + `BulkBar.js`；`components/conflicts/ConflictFixPreview.js`；`HighlightText` 作为辅助组件保留（可内联于行） |
| Settings 字段组件 | `DiscoveryFields.js`、`ConflictPolicyField.js`、`AdvancedFields.js`、`EntryModeField.js`（内部可复用 ConfigFieldRow 实现） |
| MCP 组件位置 | 按 spec 建议平迁 `components/mcp/`（行为不变；若为减小 diff 暂留原路径，契约/测试等价；实现时以 spec 目标结构为准） |
| ui.sourceFilter / expandedSkills / bulkConfirmOpen / conflictPreview / baseRoots | spec：`ui.rootFilter` / `ui.expanded` / `ui.bulkConfirm: {names} | null` / `ui.conflictMovePreview` / `rootsDraft: {baseline, roots, error?, serverChanged?}`；`scopeKey` 规范化字符串变化即清选择；`settingsFocus: 'health'|'roots'|'duplicatePolicy'|'entry'` |
| lastWrite entries[{before,after}] / notice.undo 计算 | spec：`lastWrite {token, kind:'skill.toggle'|'skill.bulk'|'roots', entries:[{name, enabled}], roots?, at}`；`notice.undo = {token, labelKey}`（仅 token===lastWrite.token 时渲染撤销）；`applyRoots(nextRoots,{source,name})` 统一 roots 写 |
| actions 工作名 | spec §6.5：`setQuery/setStatus/setCategory/setRoot/resetFilters`、`setLimit`、`toggleExpand`、`selectSkill/selectAllFiltered/clearSelection`、`requestBulkDisable/cancelBulkConfirm/confirmBulkDisable/bulkEnableSelected`、`toggleSkill`、`undoLastAction`、`applyRoots`、`openSettings(focus)/closeSettings`、`setRootsDraft/addRoot/removeRoot/moveRoot/resetRootsDraft/saveRootsDraft/reloadRootsDraft/keepRootsDraft`、`setConfig`、`openConflicts/viewConflictMove/cancelConflictMove/confirmConflictMove` |
| 测试文件工作名（ui-skills/ui-settings/ui-conflicts、skills-ui E2E） | spec §6.7：新增 `test/selectors-skills.mjs`、`selectors-conflict.mjs`、`selectors-settings.mjs`；`test/ui-page.mjs` 行为级重写（≥同等断言）；E2E 新 case `skills-manage`；`client.mjs`、`backend-*`、`tests/verify`、`build-check.mjs` 保持；旧文件命名差异仅影响实现拆分，不改变覆盖映射 |
| 锚点/选择器 | 以 spec §6.7 为准：`data-skn-root`、`data-skn-subnav`、`data-skn-skill`/`data-skn-skill-state`、`data-skn-skills-table`、`data-skn-bulk`、`data-skn-confirm`、`data-skn-conflict`、`data-skn-settings`、`data-skn-sources`、`data-skn-health`、`data-skn-notice`、`data-skn-advanced` 与 `id skn-skills-search / skn-conflicts-search / skn-settings-trigger` |
| 批量失败判定/撤销范围 | spec §6.5：`skill.bulk` 结果 `status==='refused'` 为失败，其余（applied/unchanged）为成功；撤销仅 applied 项；网络/无逐条结果按未知保留全部选择；失败项保留选择，成功项移出 |
| 持久化 | ui-prefs v2 仅持久化 `activePage/subnav/query/status/category/rootFilter/conflictsQuery`；旧 v1 丢弃；不持久化 selected/expanded/limit/settingsOpen/rootsDraft |
| 恢复默认 | 仅除 roots 外 9 个可 unset 字段；显式点击 `config.unset`；roots 无恢复默认 |
| Ctrl/Cmd+Z | MVP 不实现（不在验收）；P1 可选增强（仅非可编辑且无确认/预览时，不劫持输入） |
| 路径校验 | 仅接受 `/...` 或 `X:/...`；`~`/相对路径拒绝，不做客户端展开；host 最终权威 |
| NoticeBar 位置 | 内容顶部 sticky：页头/工具栏之下、tabs/健康条之上；不遮页头按钮，不与健康条重叠；role=status(ok/muted/warn)/alert(bad)，同时仅一条、不自动消失 |
| 关闭未生效与批量聚合 | `applied && ok=false` 记“已记录但未生效”：`ineffective` 计入 `ok`，`refused` 才是失败；已处理项（applied 含未生效、unchanged）移出选择，refused 保留；撤销覆盖全部已处理 applied（含未生效=取消关闭记录）；关闭类聚合优先级/文案/参数见 §8.3（resultOk/resultEnabled 用 `{count}`；resultPartial/resultIneffective/resultPartialIneffective 用 `{ok}`/`{failed}`/`{ineffective}`）；tone：关闭类仅 resultOk 为 ok、其余 warn；启用成功 resultEnabled 按 ok、启用有失败走 resultPartialEnabled（warn，新增键，不复用 resultPartial）；单条未生效保持 warn 原键 |
| 来源目录保存撤销 | **已按 PM 新确认更新**：来源目录保存成功也记录 `lastWrite.kind='roots'`（previous=保存前 roots），通知 `来源目录已保存 [撤销]`；撤销=一次 `config.set roots previous`，成功通知 `已撤销`；与冲突换源共用一层撤销，下一次写/关闭/离开即失效 |
| 批量栏位置/确认 | 按 spec/概念修正：批量栏位于**工具条与表格之间**（仅 selected>0；非底部、非 modal）；关闭确认同位置 inline 确认；启用无确认 |
| 健康摘要 | 状态分段在健康条内（radiogroup 单 Tab 停靠）；告警 chip 仅 >0；**告警口径**：`skipped-skill`/`more` → 「N 个技能文件无法读取」；其余非 MCP 发现错误 → 「N 个发现错误」；MCP inventory 不计入健康 chip（仍可在健康检查面板显示）；MVP 无筛选 popover/快速视图/排序/分组控件（分组 P1，需保持 Tab ≤6） |
| 设置兜底 | 所有页面/表面均有“来源与设置”按钮，故**无兜底入口卡**；入口仅在设置“页面入口”区；无 skills 页时设置仍可达（按 spec） |

> 前文 §3–§12 的模块拆分/流程/时序/测试映射/风险仍有效；实现时以 spec §6 的对象名、字段名、接口签名为准，并将前文细节落到对应文件。基线已由 PM 确认：`test/ui-page.mjs` 为 **273/273**（spec 原 279 为 grep 计数误差，已改）；重写后断言总数不得低于 273 + 新功能断言，实施前以最后一次全量结果为准。

## 2. 范围与硬约束

**本轮范围（MVP + P0/P1）**
- 技能清单工作台：健康摘要/状态分段（radiogroup、单 Tab 停靠）、搜索（多词 AND/相关度/高亮）、分类/来源筛选、清除筛选、50 条增量、表头全选（含未渲染）、行详情、单条开关、批量栏（启用即写/关闭 inline 确认）、通知条与一层撤销、空态/无结果/加载/错误/只读。
- 冲突视图：搜索、冲突卡片、资格判定、来源移最前预览（新胜者+受影响其他冲突）、确认写 roots、撤销、不可解/policy=error 解释与设置链接。
- 来源与设置全页模式：健康检查（本地化分类+raw 折叠+复制）、来源目录草稿编辑器、发现规则/冲突策略/页面入口/高级选项、roots 保存失败保留、服务器漂移横幅、离开设置草稿保留、beforeunload 警告。
- 入口一致性：页头设置/刷新按钮；panel/tab/detail/settings 标题层级按 spec §3.3；入口卡只出现在设置“页面入口”（以及无 skills 页的兜底区）；MCP 页保留现有行为。
- 文案/测试重写：新 `skills./bulk./undo./sources./settings./health./conflicts.*` 键；旧 page 键清理；`docs/copy-zh-en.md` 同步；`test/ui-page.mjs` 与 E2E 行为级重写。

**非目标**：虚拟滚动；拖拽排序；多级撤销；SKILL.md 正文预览/编辑；后端新端点；第四层导航/新宿主页面；MCP 交互重写；分组与排序控件（分组 P1、排序 P2）；URL 深链。

**硬约束**
- 5 槽位：`main` + `sidebar.panellist`、`plugins.tab`、`plugins.detail.section`（ownership 过滤 `isOurs`）、`settings.plugins.tab`；`inject=['slots','locale']`。
- bundle：`window.__ModuleLoader__.load({ id: '@lstions/dsh-skill-mcp-panel', factory })`；只 `require('react')`；无静态 import/相对 require；单 `<style>` 标签按 id 更新；全部 `skn_` 类名；仅 Host `--dsw-alias-*`/radius/font/elevation tokens，亮暗可用，无硬编码颜色。
- 构建：`node scripts/build-client.mjs`（锁定 esbuild@0.28.2）→ `lib/client.js`；`--check` 必须通过；不新增运行时/构建依赖。
- 数据契约：`STATE_VERSION=1` 不变；`/state`/`/apply` 格式不变；不改后端 `lib/*.js`（`lib/client.js` 除外）。
- 双语文案成对；主线 UI 不出现原始英文 detail；raw detail 仅放 `<details>`/技术详情。
- 不 commit；不改主 profile/3080；写测试走独立 oneshot/route mock，不污染 3090。

## 3. 目标目录结构（新增 / 修改 / 删除）

```
src/client/
  index.js                          [修改] 保持 5 槽位/inject/样式注入/entryStore；字典合并不变
  runtime.js                        [保持] createRuntime({onState})
  dom.js                            [修改] h/cx/copyText/focusElementById/safeToken；滚动/聚焦辅助
  contract.js                       [保持] re-export ../../lib/contract.js
  api/panel-api.js                  [保持] GET state / POST apply、revision fence、409 重试一次
  api/errors.js                     [修改] normalizeError/errorNotice；技能/config/roots 结果本地化映射
  store/
    panel-store.js                  [保持]
    ui-prefs.js                     [修改] prefs version 2；query/status/category/source、activePage、subnav、expandedSkills、mcp；旧 openGroups/rootFilter 丢弃或映射 source
    selectors.js                    [修改] 保留 normalizeState/pageDirectory/hasSkillsPage/status/detailCode/MCP selectors；移出旧 skills 分组与 conflict 展示 helper
    skills-selectors.js             [新增] 三态/计数、scope 过滤、搜索分词+评分+排序、高亮分段、来源短标签/选项、健康摘要、切片
    conflict-selectors.js           [新增] 资格判定、root 重排预览、受影响冲突模拟、策略/候选格式化
    settings-selectors.js           [新增] 字段 spec/校验、roots 草稿校验/dirty、发现错误分类、字段文案映射
    actions.js                      [修改] 核心：load/refresh/applyOps/队列/pending/notice/lastWrite/undo/409/未知结果重读；组合领域 actions
    skills-actions.js               [新增] 选择/全选/清除、单条 toggle、批量启停/确认、撤销生成、视图切换清选择/撤销失效
    settings-actions.js             [新增] roots 草稿增删改序/校验/保存/取消/漂移横幅、简单字段写、entryMode、beforeunload
    conflict-actions.js             [新增] 预览/取消、确认写 roots、撤销记录、错误状态
  components/
    PanelPage.js                    [修改] 页面壳：surface 标题层级、页头设置/刷新、tabs、settings 模式、快捷键、焦点恢复、NoticeBar、ErrorBoundary、空目录兜底
    ErrorBoundary.js                [保持]
    atoms.js                        [修改/扩展] Button/IconButton/Switch/Checkbox/Badge/Banner/CopyButton/EmptyState/Spinner；语义 SVG、可访问名称、粗指针命中
    NoticeBar.js                    [新增] sticky 通知条：tone/role、消息、撤销、关闭；不自动消失
    settings/SettingsView.js        [新增] 全页设置（返回、h2、刷新、健康检查/来源/发现规则/冲突策略/页面入口/高级）
    settings/HealthPanel.js         [新增] 健康摘要/发现错误本地化卡片/跳转/raw 折叠+复制
    settings/SourcesEditor.js       [新增] roots 草稿列表 + 保存/取消 + 漂移横幅 + 校验错误
    settings/ConfigFieldRow.js      [新增] 简单/高级字段（select/checkbox/text/number + Reset + pending/error），只改才写
    settings/EntryModeField.js      [新增] 页面入口 radiogroup/单选卡（独立即时保存；设置与无 skills 兜底复用）
    skills/SkillsWorkbench.js       [新增] 技能子导航（技能清单|冲突）、健康摘要、工具条、批量栏、列表/空态/错误（替代 SkillsPage）
    skills/HealthBar.js             [新增] 状态 radiogroup + 告警 chip（全量告警）
    skills/SkillsToolbar.js         [新增] 搜索/分类/来源/清除筛选 + 结果计数提示
    skills/SkillsTable.js           [新增] 原生 table + caption + thead 全选 + tbody 行/详情行 + 显示更多 footer
    skills/SkillTableRow.js         [新增] 行：checkbox/名称按钮+冲突 chip+描述/状态/来源/开关；展开详情行
    skills/HighlightText.js         [新增] 文本分段渲染 `<mark>`（不 dangerouslySetInnerHTML）
    skills/BulkBar.js               [新增] 选择摘要 + 启用/关闭/清除 + inline 关闭确认态
    conflicts/ConflictsView.js      [新增] 冲突搜索/卡片列表/空态（替代 ConflictsSection）
    conflicts/ConflictCard.js       [新增] 候选行、资格说明、改用此文件、错误/pending
    conflicts/ConflictMovePreview.js[新增] 预览面板：新胜者、受影响冲突、确认/取消、错误聚焦
    McpPage.js / McpServerRow.js / McpServerForm.js / McpImportForm.js / McpToolList.js [最小修改] 不改交互；页头/入口卡由 PanelPage 统一；保持 MCP 现有测试
    SkillsPage.js / SkillRow.js / ConflictsSection.js / ConfigSection.js / EntryModeSection.js [删除，被新组件取代]
  i18n/
    page.en.js / page.zh.js         [重写] 新技能/批量/撤销/冲突/设置/来源/健康域；保留 MCP 域键；card.* 保持不动
    card.en.js / card.zh.js         [保持] 旧 card 40 键；仍合并注册
    index.js                        [保持接口] en/zh/UI_EN/UI_ZH/cardEn/cardZh/pageKeys
  styles/client.css                 [重写/扩展] 新管理台、table、sticky bar、mark、响应式、粗指针、减少动效；token-only
scripts/build-client.mjs            [保持] 锁定 esbuild@0.28.2；产物格式不变
test/selectors.mjs                  [重写/扩展] skills/conflict/settings 纯函数矩阵；保留 MCP/既有断言
test/ui-page.mjs                    [重写为行为级；可拆 ui-harness/ui-skills/ui-settings/ui-conflicts/ui-mcp；all.mjs 注册]
test/i18n-keys.mjs                  [更新] 新键集合、zh/en 对等、占位符、copy doc 一致
test/panel-api.mjs / client.mjs / build-check.mjs [保持/最小更新]
test/e2e/cases/smoke.mjs、subnav.mjs [重写] 新工作台只读行为与 206 规模；entries.mjs 更新标题/入口一致性
test/e2e/cases/skills-ui.mjs        [新增] oneshot：单条/批量/确认/撤销、冲突预览+roots+撤销、roots 草稿/漂移、未改失焦 0 请求、entryMode
test/e2e/cases/perf.mjs             [扩展] 50 行上限/DOM 预算/搜索/Tab 步数；保留后端 P95
docs/copy-zh-en.md                  [更新] 新 page 键/计数；旧键清理
README.md / docs/design/frontend-architecture.md [更新] 新 IA/测试/结构；ui-redesign.md 历史保留
```

## 4. 组件树与组件接口

```
PanelPage({ t, surface, subject, fetchImpl, runtime? })
  ├─ 页头（按 surface 标题层级）+ [来源与设置] [刷新]
  ├─ NoticeBar({ t, notice, canUndo, onUndo, onDismiss })      // sticky；role=status/alert
  ├─ ErrorBoundary / 加载骨架 / 加载错误卡 / 只读横幅 / 刷新错误横幅
  ├─ settingsOpen ? SettingsView({ t, doc, ui, actions, pending })
  │     ├─ BackBar: ← 返回{技能|MCP} + h2 来源与设置 + 刷新
  │     ├─ HealthPanel({ t, doc, health, actions })
  │     ├─ SourcesEditor({ t, doc, draft, pending, errors, actions })
  │     ├─ ConfigFieldRow × 发现规则: maxDepth/includeHidden/includeFlatRootFiles
  │     ├─ ConfigFieldRow × 同名冲突: duplicatePolicy + 查看冲突链接
  │     ├─ EntryModeField({ t, value, pending, error, onChange })
  │     └─ details 高级选项: watch/watchDebounceMs/providerName/rank/writeAccess
  └─ workbench: tabs + panes（保持 role=tab/roving/←→/Home/End）
        ├─ skills pane: SkillsWorkbench
        │     ├─ nav 子导航：技能清单 | 冲突 (N)
        │     ├─ conflicts 子视图 → ConflictsView
        │     │     └─ ConflictCard → ConflictMovePreview
        │     └─ 技能清单:
        │           HealthBar → SkillsToolbar → BulkBar → SkillsTable
        │           └─ SkillTableRow → (展开时) DetailRow；HighlightText
        ├─ mcp pane: McpPage（现有交互；页头/入口卡外移）
        └─ 兜底：无 skills 页时 fallback 设置卡（health + sources/entry 可达；不重复页脚入口卡）
```

**关键接口**
- `SkillsWorkbench` 接收 `{ t, doc, ui, actions, pending, health, derived }`；不直接 fetch/api；不保存第二份服务端状态。
- `SkillsTable/SkillTableRow` 纯展示+回调：`onSelect(name, checked)`、`onSelectAll()`、`onToggleExpand(name)`、`onToggleSkill(skill)`；行 key=`skill.name`；详情行仅 `ui.expandedSkills[name]===true` 时渲染；展开按钮 `aria-expanded`，仅展开时设置 `aria-controls`。
- `BulkBar` 不自行发请求；`onRequestDisable` 只置 `ui.bulkConfirmOpen=true`；确认态焦点由 effect 聚焦 Cancel；Esc 取消回“关闭所选”。
- `NoticeBar` 接收 `notice`/`canUndo`；成功/警告 role=status、失败 role=alert；`[撤销]`/`[×]` 独立 aria-label；不自动消失。
- `SourcesEditor` 操作 `ui.rootsDraft` 草稿（增删改序/校验/保存/取消/重新载入/保留我的修改）；`ConfigFieldRow` 对 select/checkbox 即时写、对 text/number 本地 draft 在 blur/Enter 且值变化且校验通过时调用 `actions.setConfigField`；`EntryModeField` 独立即时 `config.set entryMode`。
- `ConflictCard/ConflictMovePreview` 资格与预览由 `conflict-selectors.js` 纯函数基于当前 doc/config 计算；动作只调用 `actions.openConflictPreview/confirmConflictMove/cancelConflictPreview`；状态变化时重新校验。

## 5. 状态、Selectors 与 Actions 设计

### 5.1 store state（扩展）

```
state = {
  doc, loading, error, refreshing, refreshError, stale, lastLoadedAt,   // 现有
  pending,                                                            // skill:<name>, bulk:skills, config:<key>, roots, entryMode, conflictMove, undo, mcp:*
  notice,                                                             // { key,tone,params,detail,detailCode,detailParams,retried }
  formError,
  lastWrite: null | { token, kind:'skill'|'skills'|'roots', entries:[{name,before,after}], rootsBefore?, rootsAfter?, labelKey },
  ui: {
    activePage, activeSubnav:'skills'|'conflicts', settingsOpen, settingsReturnPage, settingsFocus,
    query, statusFilter:'all'|'enabled'|'disabled'|'ineffective', categoryFilter, sourceFilter, limit,
    selected: string[], bulkConfirmOpen: bool, expandedSkills:{[name]:true},
    rootsDraft: null | { baseline:string[], roots:string[], error: null|{key:params,detailCode,detail}, serverChanged?: boolean },
    conflictPreview: null | { conflictName, loserPath, loserRoot, openedFromId },
    conflictFixError: null | { conflictName, key, params, detail, detailCode },
    configErrors: {[key]:{key,params,detail,detailCode}},
    focusRequest: null|{id,token}, focusField, focusToken,
    // MCP 现有字段保持：addingServer/editingServer/import*/confirmRemove/tools*/…
  }
}
```

- `ui.expandedSkills` 按名称保留，不因筛选/分页清空；不持久化 `selected`、`limit`、`rootsDraft`、`lastWrite`、`notice`、`conflictPreview`。
- `ui.rootsDraft` 是唯一跨设置/技能/MCP 切换保留的“未保存设置”状态（内存）；设置按钮未保存点由 `rootsDraftDirty` 计算。
- `selected` 仅含当前 doc 存在的名字；`publishState` 时取交集并保持顺序；离开技能清单（切子导航/设置/页面 tab）清空；任一范围变化清空并关闭 `bulkConfirmOpen`。
- `ui.limit` 默认 50；范围变化重置 50；显示更多 +50；不持久化。
- `ui.settingsOpen` 不持久化；`settingsReturnPage` 记录进入时 activePage；`settingsFocus` 用于健康/冲突链接定位字段（duplicatePolicy/sources/entryMode）。

### 5.2 Selectors（纯函数，无 React/DOM/写副作用）

**skills-selectors.js**
- `skillState(skill)`: enabled/disabled/ineffective；`skillStateLabelKey`（已启用/已关闭/关闭未生效）与 ARIA 标签 key（关闭「name」/启用「name」/取消关闭「name」）。
- `countSkillsByState(skills)`: {all,enabled,disabled,ineffective}；`all = enabled+disabled+ineffective` 必须断言。
- `filterSkillsScope(skills, config, {query,category,source})`: 按空白分词 AND；每词匹配 name/description/category/provider/root/path 任一字段；不含 status。
- `scoreSkill(skill, tokens)`: 名称精确 1000/前缀 800/包含 600；分类/来源短标签/完整 root/path 包含 300（每词只算一次）；描述包含 200；每词累加。
- `sortSkills(scopeSkills, tokens, config)`: 无搜索词按名称 localeCompare(...,{sensitivity:'base',numeric:true})，同名按来源/路径；有搜索词按分数降序、平分名称升序。
- `deriveSkillsView(doc, ui)`: 返回 {scope, counts, items, total, shown, hasMore, tokens, searchBroadHint, categoryOptions, sourceOptions, conflictNames, alerts}；组件 useMemo 依赖 [doc, query, status, category, source, limit]；选择/展开变化不重算。
- `sourceShortLabel(root, roots)`: 末两级路径（.hermes/skills、fixtures/skills-a）；不在 roots 的显示内置标签；「title」/详情用完整路径。`categoryLabel` 空分类→未分类。
- `highlightSegments(text, tokens)`: 不区分大小写按词切分（保留原大小写），返回 [{text,match}]；无 HTML 注入。
- `healthSummary(doc)`: conflicts/ineffective/missingRoots/unreadableFiles（skipped-skill+more）/otherDiscoveryErrors（其余非 MCP 错误）/mcpErrors（不计入健康告警 chip，仅供健康检查面板）；告警基于全量；`searchBroadHint`: query 单字且命中>100。
- 分类/来源选项计数基于全量（稳定选项）；状态 chip 计数基于 query+分类+来源 scope（不含状态自身），点击后计数不跳变。

**conflict-selectors.js**
- `candidateList(conflict)`: [winner,...losers]（root 兼容字符串/对象）。
- `conflictFixEligibility(conflict, doc)`: 严格五条：resolvable、policy==='first-wins'（缺省回退 config.duplicatePolicy）、全部候选 provider===config.providerName、全部候选 rank 相同、winner.root 与 loser.root 非空且在 roots 中、loser.root!==winner.root、目标 root 非 index 0；不满足给 reasonKey（不可解/policy-error/外部来源或不同优先级）。
- `rootsAfterMove(roots, root)`: [root,...roots.filter!=root]；`affectedConflicts(doc, nextRoots)`: 仅对“同一资格”冲突模拟 winner（候选 root 索引最小；相同保持原 winner；winner 路径缺失跳过）；返回 {name,beforePath,afterPath}[]，排除与当前相同者；包含目标冲突自身。
- `conflictPolicyView(conflict, doc)`: 策略文案/解释键/设置链接。

**settings-selectors.js**
- `CONFIG_FIELDS`: 有序 field spec {key,kind,section:'rules'|'conflicts'|'entry'|'advanced',labelKey,hintKey,min?,max?,required?,options?,resettable,immediate}；覆盖 maxDepth/includeHidden/includeFlatRootFiles/duplicatePolicy/entryMode/watch/watchDebounceMs/providerName/rank/writeAccess；roots 不走简单字段。
- `validateConfigField(spec, raw)`: 复用现有 validateConfigValue 语义；host 最终权威。
- `validateRootsDraft(roots)`: {ok,roots,errors:[{index,key,params}]}；trim 非空；绝对路径仅 `/...` 或 `X:/...`（拒绝 `~`/相对路径，不展开）；去尾 `/` 后严格去重；至少保留 1 个来源；错误映射到行 aria-invalid/role=alert。
- `rootsDraftState(ui, doc)`: {present,dirty,serverChanged,valid,errors,currentRoots,draftRoots}；`serverChanged = draft && !same(draft.baseline, doc.config.roots)`；`dirty = draft && !same(draft.roots, doc.config.roots)`。
- `classifyDiscoveryErrors(errors)`: 按 PM spec §4.3 A 正则分类 skipped-skill/root-problem/catalog/mcp-inventory/more/unknown → {kind,path?,detail?,count?,raw}；未知保留 raw 技术信息。
- `rootHealthRow(path, doc, draft)`: 存在·N 个技能 / 目录不存在 / 新加项保存后检查；用 Map 缓存避免 O(N²)。

**selectors.js（共享保留）**：normalizeState、pageDirectory、hasSkillsPage、statusOf/isPersistedResult、DETAIL_CODE_LOCALE_KEYS/detailCodeKey/localizedDetail、MCP serverView/filterServers/toolView/nameProblem/urlProblem/phaseKey、dict helpers、shouldRefreshOnFocus/countOpenForms（扩展：bulkConfirmOpen、rootsDraft? 处理：pending/确认阻止静默刷新；rootsDraft 允许刷新但保留 draft 并由 serverChanged 横幅提示）。

### 5.3 Actions（全部写操作经同一 applyOps 队列）

**核心 actions.js**
- load/refresh/quietRefresh/dispose 保持；quietRefresh 不覆盖 rootsDraft；publishState 剪枝 selected。
- `applyOps(ops,{targets,noticeTarget,uiBefore,uiSuccess,onResult,kind})` 保持单队列/pending/publishState/逐条结果/notice/错误归一/409 一次重试；新写操作开始时（非 undo）清除旧 lastWrite；成功后由领域 action 生成新 lastWrite；未知结果不自动重试。
- `dismissNotice()` 清 notice 与 lastWrite；`undoLast()` 用 lastWrite 生成反向 ops，pending 'undo'，撤销本身不生成新 lastWrite；撤销失败保留 lastWrite 与 [撤销] 供手动重试，不自动重试、不乐观回滚。
- 网络/未知（无逐条结果）：不自动重试，调用 api.read()/refresh 重新发布 state，保留选择与 draft，通知“写入结果未知…”，清 pending。

**skills-actions.js**
- `setSkillsScope(patch)`: query/status/category/source 变化 → limit=50、selected=[]、bulkConfirmOpen=false；持久化 prefs。
- `setLimit/showMore`: limit +=50；不清选择/展开；全部显示后 focus footer 状态（tabIndex=-1）并 aria-live。
- `toggleSkill(skill)`: 1 次 skill.toggle；不乐观更新；pending 键 skill:<name>；写前快照 before；成功后 status==='applied'（含 ok=false）建立 lastWrite + notice；unchanged 不出撤销；失败保留旧值+错误；忽略 pending 重复；不原生 disabled；焦点留原 switch（若行因筛选消失按 §8.2.5）。
- `selectSkill/selectAllFiltered/clearSelection`: 维护 selected；表头全选基于当前筛选全集（含未渲染）；变化不写。
- `requestBulkDisable`: 仅当选中项存在 enabled!==false 可用；置 bulkConfirmOpen=true（不写）；目标=选中项中 enabled!==false；跳过数=选中项中 enabled===false。
- `confirmBulkDisable`: targets 为空返回；applyOps([{kind:'skill.bulk',names:targets,enabled:false}],{targets:['bulk:skills'],kind:'skills-bulk'})；pending 锁定选择（aria-disabled）；结果分类见 §8.3；成功后移出 applied/unchanged，refused/缺失保留；通知带撤销（仅 applied）；若 selected 仍非空保留批量栏可重试；成功后空选择关闭栏/确认态。
- `toggleSelected(enabled)`: 启用无确认；目标=选中项中 enabled===false（含未生效）；1 次 skill.bulk enabled:true；结果规则同上。
- `leaveSkillsPage()`: activePage 改变/卸载清 lastWrite/notice；切子导航/打开设置清 selected、关 bulkConfirm；Esc 优先取消确认。

**settings-actions.js**
- `openSettings({focus})/closeSettings()/toggleSettings()`: settingsOpen/settingsReturnPage；清 selected/bulkConfirm；返回时若 rootsDraft dirty 保留 draft 并提示「来源目录的修改尚未保存，已为你保留。」；焦点回设置按钮；settingsFocus 滚动/聚焦字段。
- `beginRootsDraft()`: draft 为 null 时以当前 doc.config.roots 初始化 `{baseline:[...], roots:[...], error:null}`。
- `rootsDraftAdd/Remove/Move/Edit`: 只改 `draft.roots` 并重新校验；不发请求；最后一行移除/越界移动 selector 拒绝并在 UI aria-disabled+提示；`draft.roots` 与 server roots 相同可视无 dirty。
- `rootsDraftCancel()`: 丢弃 draft/error；焦点回来源区/添加输入。
- `rootsDraftReloadServer()`: 丢弃草稿回服务端顺序（或 baseline=roots=doc.config.roots）、清横幅/错误，焦点编辑器；`rootsDraftKeepMine()`: 保留 `draft.roots`、`draft.baseline` 更新为当前 server roots、关横幅（后续保存覆盖）。
- `saveRootsDraft()`: 校验通过且 dirty；pending 'roots'（aria-busy/aria-disabled，不 disabled 保焦点）；一次 config.set roots=draft.roots；成功（applied/unchanged）→ 记录 `lastWrite.kind='roots'`（previous=保存前 roots）、`publishState`、以新 doc.config.roots 重置/清 draft、清 error、通知「来源目录已保存」+ [撤销]（token===lastWrite.token）、焦点保存按钮/状态；失败保留草稿 `draft.roots`+error（`sources.saveFailed`）且不写 lastWrite，焦点错误行，允许重试；409 走现有一次重试；刷新导致 `serverChanged` 时显示横幅。
- `setConfigField(key,value,{rawDraft?})`: 规范化后与 doc.config[key] 相同 → 直接返回（0 请求）；否则 pending config:<key> 发 config.set；成功清 error/draft；失败写 ui.configErrors[key]（保留字段本地 draft；select/checkbox 保持服务器值+内联错误；焦点不丢）；显式 Reset 仅对除 roots 外 9 个可 unset 字段发 `config.unset`。
- `setEntryMode(value)`: 同 setConfigField('entryMode',value) 即时写，独立于 roots 保存条；成功后 onState 同步侧边栏入口；pending/失败仅影响入口小节。
- beforeunload：SettingsView/PanelPage 在 rootsDraft dirty 时绑定 window beforeunload（preventDefault/returnValue=''），dirty false/卸载移除；测试环境 guard。

**conflict-actions.js**
- `openConflictPreview(conflict, loser)`: 资格校验；设 ui.conflictPreview={conflictName,loserPath,loserRoot,openedFromId}，清 error；预览内容实时由 selector 派生；焦点移 Cancel。
- `cancelConflictPreview()`: 清预览/错误，焦点回该行“改用此文件”按钮（稳定 id）。
- `confirmConflictMove()`: 重新校验；nextRoots=rootsAfterMove(doc.config.roots, loserRoot)；不再有效则显示错误/禁用；pending 'conflictMove'，一次 config.set roots；成功 publishState、清预览、lastWrite{kind:'roots',rootsBefore,rootsAfter}、通知「已将 {shortRoot} 移到最前」+撤销；失败保留预览+错误（脱敏 detail/detailCode 本地化+raw），焦点卡片错误行。
- 撤销 roots：undoLast 发 config.set roots=rootsBefore；成功清 lastWrite、通知已撤销；失败保留 lastWrite+错误通知不自动重试。
- 状态刷新/切预览/离开冲突视图清 preview/error；若 lastWrite 存在且仍在技能页保留通知条撤销。

## 6. 数据层与 API 需求评估（尽量复用现有 apply）

### 6.1 复用的现有契约（无需修改）
| 需求 | 现有接口/字段 | 说明 |
|---|---|---|
| 读取全部技能/来源/冲突/配置/页面 | GET /skill-mcp-panel/state | 全量；前端切片 50；无分页/排序接口需求 |
| 单条开关 | POST /apply {ops:[{kind:'skill.toggle',name,enabled}]} | 逐条结果 target/name/status/ok/detail/detailCode；不改 |
| 批量启停 | POST /apply {ops:[{kind:'skill.bulk',names:[...],enabled}]}（或 skills:[{name,enabled}]） | 后端一次 settings 写、逐条结果；names≤5000；批量关闭只含需变化项；撤销按旧值分组至多 2 个 skill.bulk op 放同一 /apply |
| 来源重排/冲突修复 | POST /apply {ops:[{kind:'config.set',key:'roots',value:nextRoots}]} | 一次写入；host normaliseRoots 去重/解析；409 重试一次 |
| 简单字段/入口/Reset | config.set {key,value} / config.unset {key} | 只改才写；entryMode 独立即时；显式 Reset |
| 冲突数据 | doc.conflicts[] {name,winner,losers,policy,resolvable}；候选 {path,root,provider,rank} | 资格/预览纯客户端；winner.root 兼容字符串/对象；config.roots 顺序 |
| 来源健康 | doc.roots[] {path,exists,skillCount} + doc.config.roots | 健康摘要足够；错误从 doc.errors 客户端分类 |
| 错误本地化 | detailCode/detailParams（已有 10 个枚举） | MCP 继续映射；技能结果用 status/ok+行状态本地化；config 用 detailCode+field 参数；未知/raw detail 折叠展示 |
| 页面目录/入口 | doc.pages[]、config.entryMode | 不新增宿主页面；入口只在设置/兜底；tabs 仍按 pages 驱动 |

### 6.2 判定：MVP 不需要后端增补
- **排序/计数/搜索/高亮/分页**：全部客户端基于 206–500 条计算；无后端排序/计数/分页接口（payload 约 50–120KB；测试验证 DOM/首屏时间）。
- **批量接口**：skill.bulk 已满足一次写入+逐条结果+≤5000 names；skills 数组支持撤销混合旧值；无需新批量端点。
- **冲突修复**：一次 config.set roots 足够；无需 conflict.fix op。
- **撤销**：前端 lastWrite 生成反向 skill/config ops，经同一 apply 队列与 revision fence；无需服务端历史/undo 接口（不跨刷新/不跨标签页）。
- **错误本地化**：技能主文案由前端状态机生成（已关闭/已启用/关闭未生效/失败/跳过）；失败原因优先 detailCode 本地化，否则 raw detail 放 details；发现错误客户端 classifyDiscoveryErrors 包装本地化标题+raw；MCP 保持现有 detailCode 映射。

### 6.3 可选后端增补（P2，非 MVP、不阻塞）
1. **结构化发现错误**：保留 errors:string[] 兼容，附加 errorDetails?: [{code:'root-missing'|'root-unreadable'|'skill-invalid'|'catalog-unreadable'|'mcp-inventory-unreadable'|'more-skipped',path?,message,raw?}]；前端优先 errorDetails，回退字符串分类。收益：本地化标题/路径更稳；成本：后端小改+测试。
2. **字段覆盖元数据**：configMeta?: {overriddenFields?: string[]} 用于“恢复默认仅当可 reset”；MVP 无此数据时除 roots 外 9 个可 unset 字段显示恢复默认（显式点击才写），roots 不提供恢复默认。
3. **技能结果 detailCode 补充**（可选）：若未来完全本地化 skill.bulk refused/未生效原因，可增 skill-shadowed/skill-not-found 等 code/params；MVP 用 status/ok+模板+raw。
4. **来源健康增强**（可选）：roots[].lastError/lastScanAt 减少对 errors 字符串依赖；MVP exists/skillCount 足够。
> 以上均可在 STATE_VERSION=1 下作为向后兼容可选字段；normalizeState 缺省兼容。

## 7. 列表性能（206 / 500 行；显示更多 vs 虚拟化）

**决策：MVP 不做虚拟滚动**，固定 50 行切片 + 「显示更多（剩余 N 个）」每次 +50；筛选/搜索变化重置 50。
- 理由：虚拟化引入行高测量、键盘焦点/读屏行进入/退出、展开详情、sticky/fixed 布局和测试复杂度；206/500 规模过滤/排序/搜索纯函数成本低（O(N×字段)+N log N），DOM 限制 50 行即可；PM 验收明确不做虚拟滚动。
- 预算/测量（E2E/单测固化）：206 首屏 ≥8 行可见；默认 DOM ≤1500（当前展开全部 2969→50 行切片）；初始 state 解析+首渲染 ≤200ms（本地无网络）；搜索 tita 命中 2 行；500 技能首屏仍 50 行、搜索/筛选 <50ms；payload 若不新增后端字段线性增长，>200KB 再评估后端裁剪（P2）。
- 不重算全量：deriveSkillsView 用 useMemo 依赖 [doc,query,category,source,status,limit]；选择/展开/notice 变化只重渲染不重跑评分排序；选项/健康/冲突名集合按 doc memo。
- DOM 策略：行仅可见列与控件（~15–20 节点/行）；详情行仅 expandedSkills[name]===true 时渲染；高亮仅命中片段生成 <mark>；来源选项预构建 Map；图标/徽章共享组件/纯文本；React 事件委托。
- 显示更多焦点/滚动：按钮原地保留；limit 增加不跳视口；全部显示按钮移除时 focusRequest 移 footer 状态（tabIndex=-1）并 aria-live 播报“已显示全部 N 个”，不落 body；aria-controls 指向表格 id。
- 升级阈值：仅当实测 1000+ 或移动端掉帧再引入虚拟化（P2）；SkillsTable 行切片接口可替换。

## 8. 批量 / 确认 / 撤销时序与失败恢复

### 8.1 状态机
```
选择空闲(selected=[]) --select--> 已选择(selected>0, bulkConfirmOpen=false)
  --点击“关闭所选”--> 确认态(bulkConfirmOpen=true, 默认焦点取消, 不发送请求)
       --取消/Esc--> 已选择(焦点回“关闭所选”)
       --确认关闭--> pending(bulk:skills; aria-busy; 选择/复选框锁定 aria-disabled)
            --成功/部分失败--> selected = selected ∩ 失败(refused/缺失)；成功 applied 生成 lastWrite+NoticeBar[撤销]；selected>0 保留批量栏
            --网络/未知--> 重读 state；selected 保留全部；notice 错误/未知；无 lastWrite
  --点击“启用所选”--> pending(bulk:skills; enabled=true; 无确认)
  --清除选择/范围变化/离视图--> selected=[]，确认态取消
NoticeBar: 成功/部分失败显示；撤销 pending 时 aria-disabled；下一次写/点×/离开页面清 lastWrite；点撤销 -> pending(undo) -> 成功 notice=已撤销(无撤销) / 失败 notice=撤销失败，保持当前状态，lastWrite 保留供手动重试
```

### 8.2 单条开关时序
1. 事件守卫检查 pending['skill:'+name]、writable、是否批量 pending；不发确认。
2. want = skill.enabled===false（关闭未生效的开关 unchecked，点击=取消关闭记录→enabled true）；不乐观更新：控件保持当前 checked，aria-busy=true，行内 spinner；焦点保持该 switch（不 disabled）。
3. applyOps([{kind:'skill.toggle',name,enabled:want}],{targets:['skill:'+name],kind:'skill'})；经 FIFO 队列；PanelApi 409 重读重试一次；成功 publishState 更新行状态。
4. 结果：status==='applied'（无论 ok）→ 建立 lastWrite（仅单条 priorEnabled）+ NoticeBar；applied && ok===false → tone=warn「已记录关闭，但未生效：仍由 {provider} 提供」，仍提供撤销（恢复 enabled=true）；unchanged → 成功无撤销；refused/错误 → 状态保持旧值，notice error（detailCode/raw），焦点仍 switch；网络/未知 → 不自动重试，重读 state 后保持当前显示与焦点。
5. 若行在当前状态筛选下消失（如筛选=已启用时关闭该行）：焦点移下一条可见行 switch；无下一行则移回状态 radiogroup 或搜索框，并 aria-live 播报；先记录焦点目标。

### 8.3 批量时序（关闭确认 / 启用即写）
1. 选择：行复选框/表头全选当前筛选结果（含未渲染）；范围变化清选择；选择不重算列表。
2. 点击“关闭所选”：targets=selected.filter(s=>s.enabled!==false)；skipped=selected.filter(s=>s.enabled===false).length；targets 空则按钮 aria-disabled；置 bulkConfirmOpen=true（不发请求）；确认条显示「关闭所选 N 个技能？」「M 个已是关闭状态，将跳过」（M>0）+ 不修改文件/可撤销说明；焦点移 Cancel；Esc 取消回“关闭所选”；Enter 不默认确认。
3. 确认：applyOps([{kind:'skill.bulk',names:targets,enabled:false}],{targets:['bulk:skills'],kind:'skills-bulk'})；pending 锁定选择/复选框（aria-disabled，不 disabled）；aria-busy；按钮 aria-disabled，焦点留确认按钮/栏内。
4. 结果映射（按 target Map）：applied（ok true 或 false）→ 从 selected 移除；计入 `ok`；若 ok===false 另计 `ineffective`；加入 lastWrite entries {name,before:true,after:false}；unchanged → 移出 selected，不入 undo，不增加 applied 计数（targets 已过滤 no-op，通常不出现）；refused → 保留 selected + 收集原因（`failed` 计数）；缺失结果 → 保留 selected（未知/失败）。
5. 通知聚合（PM spec §4.4/§9.2/AC-14 最终定稿 + ui-designer 确认）：逐条分类 `refused`=失败（保留选择）；`applied`/`unchanged`=已处理（关闭请求 `applied && ok===false`=已记录但未生效，计入 ok/已处理、移出选择、可撤销=取消关闭记录）；网络/无逐条结果=未知。计数：`ok`=applied 数（含 ok=false 未生效），`failed`=refused 数，`ineffective`=applied && ok===false 数；`unchanged` 移出选择但不计入 applied/不进撤销。关闭类通知优先级：a) `failed>0 && ineffective>0` → `skills.bulk.resultPartialIneffective`「已记录关闭 {ok} 个，{failed} 个失败，{ineffective} 个未生效」+ 第一失败原因；b) 仅 `failed>0` → `skills.bulk.resultPartial`「已关闭 {ok} 个，{failed} 个失败」+ 第一失败原因；c) 无失败有未生效 → `skills.bulk.resultIneffective`「已记录关闭 {ok} 个，其中 {ineffective} 个未生效」；d) 全部成功且无未生效 → `skills.bulk.resultOk`「已关闭 {count} 个技能」（`count`=ok）。启用操作无未生效概念：全部成功 → `skills.bulk.resultEnabled`「已启用 {count} 个技能」（ok）；启用有失败（refused）→ `skills.bulk.resultPartialEnabled`「已启用 {ok} 个，{failed} 个失败」（warn；PM 2026-12-26 补充新增键，**不再复用 resultPartial**，避免出现“已关闭”）；启用 mixed 无 ineffective 概念，不走 resultPartial/resultIneffective。tone：关闭类仅 d 为 ok，其余 warn；启用成功 resultEnabled 按 ok；启用有失败按 warn（PM 确认）；单条未生效保持 warn 原键 `skills.uneffectiveNotice`；失败/未生效可附首原因（detailCode 本地化/raw，可展开）。网络/未知（无逐条结果）不自动重试，重读 state，保留全部选择，通知“写入结果未知…”（alert），无 lastWrite；部分结果+缺失按缺失保留。
6. 后续：已处理项（applied 含未生效、unchanged）移出选择；refused（及缺失）保留 → selected 仍有失败项时批量栏保留「已选 Y 个」，可直接再次关闭（重算 targets）；selected 空关闭批量栏/确认态；下一次写/关闭通知/离开页面使 lastWrite 失效。
7. 批量启用：目标 selected.filter(s=>s.enabled===false)（含未生效）；无确认；发送 skill.bulk enabled:true；结果规则同上（applied/unchanged 移出，refused 保留；undo before=false,after=true；成功通知 `skills.bulk.resultEnabled`）；空目标按钮不可用。

### 8.4 撤销
- 时机：lastWrite 只在写成功时创建：单条/批量仅 `status==='applied'`（含 applied ok=false 的未生效，撤销即恢复 enabled=true；不含 unchanged/refused）；**批量撤销覆盖全部已处理 applied 项（含未生效=取消关闭记录）**；roots 包括**冲突换源**与**来源目录保存**（kind='roots'，记录 previous roots / rootsBefore），两者共用一层撤销。
- 触发：**MVP 仅 NoticeBar [撤销] 按钮**（PM 确认不实现 Ctrl/Cmd+Z；P1 可选增强仅非可编辑且无确认/预览时，不劫持输入，且不纳入验收）；pending 时 aria-disabled+守卫；不自动消失；点 × 清通知/lastWrite；下一次任意写操作开始时清旧 lastWrite/通知（撤销本身不生成新 lastWrite）；离开当前页面（activePage 改变/卸载）清 lastWrite/notice；切子视图/设置保留通知条（按 activePage 解释“离开页面”；若 lead 要求子视图切换亦失效则调用同清理函数）。
- 执行：单条 → skill.toggle {name,enabled:before}；批量 → 按 before 分组至多 2 个 skill.bulk op（enabled:true 组 + enabled:false 组）放进一次 /apply 的 ops（不同 name 集合顺序不影响）；roots（冲突换源或来源目录保存）→ 一次 `config.set` roots=previous；走同一队列/409 一次重试/结果规则；撤销成功通知「已撤销」（不可再撤销），失败「撤销失败：{reason}」保留 lastWrite 供手动重试、不自动重试。
- 成功：publishState，notice「已撤销」（无撤销按钮），清 lastWrite；失败：不乐观回滚，notice「撤销失败：{reason}」bad，保留 lastWrite 与通知条 [撤销] 供手动重试（不自动重试、不产生新 lastWrite）；若撤销期间有新写排队，FIFO 执行，后写以服务端最终状态为准。

### 8.5 失败/未知结果恢复表
| 场景 | state/选择 | 通知/焦点 | 后续 |
|---|---|---|---|
| 单条 refused/HTTP 拒绝 | 开关保持旧值 | error 本地化+raw；焦点留 switch | 可重试 |
| 单条网络/未知 | 不乐观更新；重读 state；以服务端为准 | 未知结果提示；焦点留 switch（行消失按 8.2.5） | 不自动重试 |
| 批量部分 refused / 含未生效 | 已处理项（applied 含未生效、unchanged）移出 selected，refused 保留；publishState | 按 §8.3 聚合键（resultPartialIneffective / resultPartial / resultIneffective）+ 首原因；warn；焦点通知/批量栏 | 对保留选择再次关闭 |
| 批量网络/未知 | 保留全部 selected；重读 state；无 undo | 未知结果错误；焦点批量栏 | 用户确认重试 |
| 撤销失败 | 当前状态不回滚，保留 lastWrite | 撤销失败：reason；焦点通知 | 手动重试撤销或放弃 |
| 409 并发 | PanelApi 重读后带新 revision 重试一次；仍失败按 HTTP 失败 | 现有 409/冲突错误映射 | 以服务端 state 为准 |
| 静默刷新在写/确认/输入中 | shouldRefreshOnFocus 扩展：pending/bulkConfirmOpen 阻止；rootsDraft 允许刷新但保留 draft 并显示 serverChanged | 不抢焦点 | 用户继续/重载 |

## 9. 来源目录编辑器保存模型与 dirty 守卫

**模型**：`ui.rootsDraft = {baseline:string[], roots:string[], error?, serverChanged?} | null`（统一用 spec 字段名）；仅在首次修改来源列表时从 doc.config.roots 复制 baseline/roots；所有编辑只改 `roots`（共享 store 内存），不发请求；validateRootsDraft 每次派生错误。

**校验（客户端基础校验，host 最终权威）**
- 非空：trim 后不允许空行；
- 绝对路径：仅接受 `/...` 或 `X:/...`；`~`/相对路径一律拒绝并提示绝对路径，不做客户端展开；host 仍为最终权威；
- 去重：trim+去尾 /（根 / 保留）严格比较，定位后出现行；
- 至少保留 1 个来源：最后一行移除按钮 aria-disabled+提示；
- 软保护：>100 行/单行 >2048 提示；host 仍最终权威。

**保存/取消/漂移/守卫时序**
1. 编辑：beginRootsDraft 记录 baseline；add/remove/move/edit 更新 roots；dirty = draft.roots 与 doc.config.roots 不同；保存条仅在 dirty 或保存中/失败时显示；「未保存的修改」+ [保存来源目录]（无 dirty/校验失败 aria-disabled，不 disabled 保焦点）+ [取消]（丢弃 draft）。
2. 保存：校验通过且 dirty → pending roots（aria-busy/aria-disabled）→ 一次 config.set roots=draft.roots（保留顺序；host normaliseRoots 可去重/解析）；成功 applied/unchanged → 记录 `lastWrite{kind:'roots', previous=保存前 roots}`、publishState、以新 doc.config.roots 重置/清 draft、清 error、notice「来源目录已保存」+ [撤销]（撤销一次 config.set roots previous→成功「已撤销」；与冲突换源共用一层撤销，下一次写/关闭/离开失效）、焦点保存按钮/状态；失败 → 保留 draft.roots+error（「保存失败，修改已保留：{reason}」本地化 detailCode+raw），焦点错误行，可重试；409 走现有一次重试。
3. 服务器漂移：文档刷新（手动/静默/他处）导致 doc.config.roots != draft.baseline 且 draft 存在 → 保存条上方「来源目录已在别处更新。」+ [重新载入]（丢弃草稿回服务端顺序，清 dirty/error，焦点编辑器）/ [保留我的修改]（保留 draft.roots，baseline 更新为当前 server roots，关横幅；后续保存覆盖）；不自动覆盖草稿，也不静默丢弃。
4. 取消/放弃：draft=null、error=null；如需防误点可二次确认（UI 决定，不阻塞）；焦点回来源区。
5. 离开设置/切页面：草稿留在共享 store ui.rootsDraft（内存），不丢；dirty 离开设置时通知/轻提示「来源目录的修改尚未保存，已为你保留。」；页头“来源与设置”按钮显示 ▸未保存（aria-label 含“有未保存的修改”）；再次进设置仍见 draft 与保存条；切页面/子导航不清 draft。
6. beforeunload：rootsDraft dirty 时 window.addEventListener('beforeunload', handler)（preventDefault/returnValue=''），dirty false/取消/保存成功/卸载移除；测试环境 guard。
7. 刷新页面：draft 仅内存（不写 sessionStorage），刷新后丢失（符合 spec 草稿存共享 store 内存）。

**简单字段保存模型**
- 下拉/复选（duplicatePolicy/includeHidden/includeFlatRootFiles/watch/writeAccess/entryMode）：onChange 比较规范化新值与 doc.config[key]；相同不发请求；不同 pending config:<key> 一次 config.set；不乐观更新（显示服务器值直到返回）；pending aria-busy/aria-disabled+守卫，不原生 disabled（保焦点）；失败字段下内联错误（detailCode/raw），可重试；成功清错。
- 文本/数字（maxDepth/watchDebounceMs/rank/providerName）：本地 draft；blur/Enter 校验 → 与当前值相同则不写（未修改失焦 0 请求）；非法显示内联错误不写、保留输入；合法才 config.set；pending aria-busy；失败保留草稿+「保存失败：{reason}」，Esc 放弃草稿还原；成功切回服务器值/清草稿；焦点保持字段。
- 高级选项：details 默认折叠（watch/watchDebounceMs/providerName/rank/writeAccess）；字段行为同上；展开状态不写 state。
- 恢复默认：仅除 roots 外的 9 个可 unset 字段（maxDepth/rank/watchDebounceMs/duplicatePolicy/watch/includeHidden/includeFlatRootFiles/providerName/writeAccess），显式点击才发 `config.unset {key}`；roots 不提供恢复默认（由来源保存/取消/重新载入管理）；pending 同字段；失败内联错误；不因 blur/展开触发。
- 入口小节：独立 EntryModeField（radiogroup 两张单选卡/选项：侧边栏+插件页推荐 / 仅插件页；说明切换立即生效、关闭后仍可从插件页进入）；onChange 即写 config.set entryMode；独立 pending/错误；不参与 roots 保存条；host onState 同步侧边栏入口；无 skills 页时兜底区复用同一组件。

## 10. 焦点 / 键盘 / 无障碍

- **快捷键**：/ 在面板可见、非可编辑、无菜单/表单/批量确认/冲突预览时聚焦当前可见搜索（技能清单 skn-skills-search；冲突 skn-conflicts-search；设置不劫持）；沿用 document 监听限定 target 在面板或 body；输入框内不劫持。Esc 优先级：批量关闭确认取消（回焦“关闭所选”）→ 冲突预览取消（回焦“改用此文件”）→ 打开表单（MCP 现有）→ 文本/数字 draft 还原；不关闭设置/不触发浏览器返回。**MVP 不绑定 Ctrl/Cmd+Z**（PM 确认；P1 可选增强仅非可编辑且无确认/预览时，且不劫持输入）；Ctrl/Cmd+Enter 保留 MCP 表单提交。
- **Tab 路径**：搜索 → 状态 radiogroup（单 Tab 停靠）→ 分类 → 来源 → 表头全选 → 首行 checkbox → 首行 switch = 6 次 Tab（默认无清除筛选按钮）；展开详情复制按钮按文档顺序；详情仅展开时渲染，折叠时省略 aria-controls。
- **状态 radiogroup**：role=radiogroup + role=radio/aria-checked；roving tabindex（选中 0 其余 -1）；←→↑↓/Home/End 移动并即时过滤；单一 Tab 停靠；计数在 radio 文本/aria-label（全部 206、未生效 0）。
- **表格语义**：原生 table + caption class=skn_srOnly（技能清单，共 N 个，当前显示前 M 个）+ thead th scope=col（选择列 checkbox aria-label 全选当前筛选结果（N 个））；行 tr data-skn-skill data-skn-skill-state；名称单元格 th scope=row；展开详情 tr>td[colspan=5]；行 checkbox aria-label 选择「name」；switch input type=checkbox role=switch+aria-checked；全选 checkbox 的 indeterminate 通过 ref/effect 同步 DOM；表头全选点击规则按 spec §4.1.3。
- **高亮**：mark 仅包名称/描述命中片段；读屏连续；不注入 HTML。
- **焦点管理**（统一 focusRequest{id,token}+PanelPage effect；稳定 id）：
  - 初始加载不抢焦点；首次加载失败聚焦错误卡（tabIndex=-1）；重试成功不抢。
  - 单条 switch 成功/失败保持焦点原 switch；行因筛选消失按 §8.2.5。
  - 表头全选/行 checkbox 焦点保持；批量确认进入焦点 Cancel；取消/Esc 回“关闭所选”；确认成功焦点到 NoticeBar [撤销]（无则通知容器 tabIndex=-1）。
  - 批量栏/确认 pending 用 aria-disabled+守卫，不 disabled；选择框 pending 锁定（aria-disabled）。
  - 冲突预览打开焦点 Cancel；取消/Esc 回“改用此文件”；确认成功焦点通知 [撤销]；失败聚焦卡片错误行。
  - 设置返回关闭后焦点回页头“来源与设置”；保存 roots 成功焦点留保存按钮/状态；失败焦点错误行；移除来源行焦点落相邻行可用按钮或添加输入；添加校验失败焦点/aria-invalid 到添加输入；字段 pending 保焦点。
  - 展开/折叠焦点留名称按钮；显示更多后按钮消失焦点移 footer 状态（tabIndex=-1）并 aria-live。
- **实时/语义**：NoticeBar 固定于内容顶部 sticky（页头/工具栏之下、tabs/健康条之上），不遮页头按钮、不与健康条重叠；成功/警告 role=status、失败 role=alert，同一时刻一条、新通知替换旧通知、不自动消失；批量栏已选数量 aria-live=polite；失败 detail 折叠可展开；空态/无结果含清除筛选；加载骨架 aria-busy+sr-only；只读/刷新失败横幅保留；不用 ▢/⌕ 作为唯一空态图标（语义 SVG 或省略）。
- **命中区/动效**：桌面可点击 ≥24×24（主要按钮 28/36 高）；pointer:coarse 开关 wrapper 44×44、checkbox/按钮/复制 ≥36–44、批量栏/设置按钮 ≥44；prefers-reduced-motion 关闭过渡；focus-visible 用 Host focus ring token；关键操作常显不靠悬停。

## 11. 响应式

- 基准：.skn_page 仍 container: skn-page / inline-size；内容沿用 960px（所有表面，已对齐）；表格/工具栏/批量栏/设置列 min-width:0；box-sizing:border-box 全局；root 不超出宿主列，窄屏无横向滚动/裁切。
- 断点（先按 PM spec 的 ≤500 卡片行 + 经验定容器 760/520；如 ui-designer 确认 1100 宽体系可调）：
  - >760：完整 5 列表格（checkbox/技能/状态/来源/开关）；行高 ~60（两行描述）；工具条可换行；设置双列/分组。
  - 520–760（含 768 视口宿主列 ~712）：隐藏独立来源列；来源短标签/分类可合并进名称下方 meta（或按 spec 详情可见）；状态列保留或并入名称区；描述 2 行；命中区不变。
  - ≤520（含 390/320）：卡片式行（保持原生 table 语义 + CSS 响应式单元格）：第一行 checkbox+名称+状态+开关；第二行描述 2 行；来源/分类/详情字段仅展开详情；工具条换行（搜索整行、分类/来源并列或上下、清除筛选）；批量栏 sticky bottom + env(safe-area-inset-bottom)；设置单列；入口卡单列；NoticeBar sticky 不遮页头；键盘/Tab 顺序保持 DOM 顺序。
- 视口验收：1440/1280/1024/768/390/320 无横向溢出（root 及见子元素 scrollWidth<=clientWidth、控件不越界）；亮/暗通过 token；390 下批量栏/保存条/notice 不与宿主底栏重叠，安全区；粗指针命中区。
- 主题：仅 --dsw-alias-*/radius/font/elevation tokens；mark 高亮用 color-mix(... business 16%)+label-primary（或 ui-designer 指定 token 派生）；无硬编码 hex/rgb/hsl。

## 12. i18n 与测试变更（覆盖不降）

### 12.1 文案/i18n
- **新键域**（zh/en 成对，放 page.zh.js/page.en.js；card.* 不动）：skills.*（状态/计数/搜索/表头/行/详情/空态/显示更多/健康告警/搜索提示；**批量结果聚合键**（参数名按 spec §9.2）：`skills.bulk.resultOk`（已关闭 {count} 个技能）、`resultEnabled`（已启用 {count} 个技能）、`resultPartial`（已关闭 {ok} 个，{failed} 个失败；保留原键）、`resultIneffective`（已记录关闭 {ok} 个，其中 {ineffective} 个未生效）、`resultPartialIneffective`（已记录关闭 {ok} 个，{failed} 个失败，{ineffective} 个未生效）、**`resultPartialEnabled`（已启用 {ok} 个，{failed} 个失败；en: Turned on {ok}, {failed} failed；PM 补充新增，启用有 refused 时使用，不再复用 resultPartial）**；聚合优先级：关闭类 failed>0&&ineffective>0 → partialIneffective，仅 failed>0 → partial，仅 ineffective>0 → ineffective，否则 resultOk；启用全部成功 → resultEnabled（ok），启用有失败（refused）→ resultPartialEnabled（warn）；单条未生效键 `skills.uneffectiveNotice` 保持 warn）、bulk.*（栏/确认/失败原因/跳过）、undo.*、conflicts.*（搜索/策略/资格/预览/影响/错误/链接）、sources.*（设置标题/返回/保存/取消/漂移/校验/行状态/未保存点；来源保存通知「来源目录已保存」+撤销）、settings.*（区块/字段/高级/重置/保存失败/入口）、health.*（分类标题/raw/复制）、notice.*（已关闭/已启用/未生效/已撤销/撤销失败/写入未知/来源已保存）。MCP 现有 mcp.*/config.error.* 等保留；旧技能页键（分组菜单/openGroups/旧批量/旧 config 页脚入口键）删除。
- **术语**：主界面只用 启用/关闭/关闭未生效（en: On/Off/Off — not applied）；不用隐藏；未生效仅作筛选 chip 短文案（aria-label=关闭未生效）；provider/rank/writeAccess 等只在详情/高级配人话；raw detail 放 details；冲突/设置解释按 spec 键。
- **detailCode**：MCP 映射保持；新增技能/config/来源错误本地化模板（selectors/errors 里新增映射如 sources.saveFailed）；未知 code 回退 raw detail；不把 wire code 当用户文案。
- **docs/copy-zh-en.md**：更新到新 page 键集合与真实计数（替换 264；键清单与 UI_EN 精确一致）；test/i18n-keys.mjs 断言：zh/en 键集合相等、无空值、占位符逐键一致、copy doc 列表/计数一致、merged 包含 page 表、新域关键键存在、旧废弃键不存在、card 不重叠；保留原 15 条核心断言并扩展。

### 12.2 测试覆盖映射（旧 30 块 → 新行为级）
| 旧 test/ui-page.mjs 覆盖块 | 新测试位置（建议） | 新断言（行为级，不绑旧 DOM） |
|---|---|---|
| 1 注册契约/1b 页面目录/1c-1d 入口位置 | ui-page（壳与入口） | 5 槽位、id/inject、标签、pages tabs、entryMode 设置位置与兜底、旧页脚入口卡移除、每表面标题层级 |
| 2/3 N3 无 settings scope | ui-page（N3） | 真实 bundle+无 settings scope 渲染并 toggle；同源 JSON；no-loopback/session 降级 |
| 5 三态/6 关闭未生效/7 冲突 | ui-skills + ui-conflicts | 三态文案/计数相加=全部、关闭未生效说明/可操作、冲突 chip 仅赢家、冲突列表/空态/搜索 |
| 8 MCP 段 | ui-mcp（或 ui-page 区） | 现有 MCP 行为全部保持 |
| 9 错误/重试/409 | ui-page + panel-api | 加载错误卡焦点、刷新失败保留旧数据、409 重试、未知结果重读/保留选择 |
| 11/12 i18n/中文 | i18n-keys + ui-page zh smoke | zh/en 键集合、占位符、copy doc、中文渲染与关键新文案 |
| 13 不支持 state version | ui-page | 仍拒绝并显示错误 |
| 14-17 配置编辑/写入/boolean-select-reset/只读 | ui-settings | 未改失焦 0 请求、只改才写、roots 草稿保存/取消/失败保留、简单字段、entryMode 即时、只读禁用 |
| 18-20c MCP 增/改/删/导入/重注册/行操作/详情 | ui-mcp | 原有 MCP 行为断言完整迁移（表单/refused 保留/两步行内删除/工具渐进/detailCode 本地化） |
| 21 详情页组件 | ui-page | 5 槽位 detail 渲染/ownership；不重复标题；row detail 正常 |
| 22 子导航/筛选/清除 | ui-skills | 新子导航仅技能清单/冲突、状态 radiogroup、分类/来源、清除筛选重置选择/limit |
| 23 批量菜单 | ui-skills + selectors | 移除菜单；多选/全选（含未渲染）/三态、关闭确认不发请求→确认一次 skill.bulk、启用即写、选择/焦点 |
| 24 非法配置 | selectors + ui-settings | maxDepth 越界不写/内联错误、roots 校验（非空/绝对/重复/最后一项）、字段校验 |
| 25 无 skills 页/未知页 | ui-page | fallback 设置入口可达、无 skills 时兜底入口、未知页空态 |
| 26-29 错误映射/工具/详情 | ui-mcp + selectors | MCP refused 保留、工具渐进、detailCode 映射、未知 code 回退 |
| 30 键盘/焦点/P2 | ui-skills + ui-settings + E2E | / 聚焦、radiogroup 键盘、批量确认 Esc/焦点、焦点保持、展开/aria-controls、Esc 层级 |
| 新增（初版没有） | selectors | 搜索评分/多词 AND/排序/高亮分段；状态计数 scope；来源短标签/选项；冲突资格矩阵/预览/受影响；错误分类；roots 校验/dirty；批量结果映射 |
| 新增（E2E skills-ui） | oneshot | 真实浏览器：单条 toggle 焦点/撤销、批量确认→1 请求→撤销、refused 保留选择、roots 草稿保存/未改失焦 0 请求/漂移横幅、冲突改用此文件预览→config.set roots→撤销、entryMode 即时、无 console/pageerror |

**门禁**（文件名按 PM spec §6.7）：node scripts/build-client.mjs --check；node test/all.mjs（含 selectors-skills/conflict/settings、行为级 ui-page、保留 client/backend-*/tests-verify/build-check）；node test/e2e/run.mjs --mode sandbox（只读 smoke/subnav/entries/errors 新 IA）与 --mode oneshot（write/api/mcp-ui/errors-ui/perf + 新增 skills-manage）。要求：旧 30 块每块对应行为断言；不删除 MCP/N3/只读/错误/409/i18n/detail 覆盖；最终断言总数 ≥ 现有 273 + 新功能断言；批量结果聚合测试覆盖全部 6 个键/分支（resultOk、resultEnabled、resultPartial、resultPartialEnabled、resultIneffective、resultPartialIneffective）及计数/选择/撤销/tone；E2E perf 增测 206/500 DOM/首屏/搜索/6-Tab 指标。

## 13. 分阶段实施与验收门

| 阶段 | 内容 | 验收门 |
|---|---|---|
| Phase 0（当前） | 方案评审（本文件）；与 PM/设计对齐 960/断点、reset 元数据、applied-ok=false 文案 | lead/用户批准后开工 |
| Phase 1：基座 | 新 selectors（skills/conflict/settings）+ actions 核心（lastWrite/undo/rootsDraft/queue）；PanelPage 壳（settings 模式/标题层级/入口卡移除/NoticeBar）；新 page i18n 骨架；测试 harness 迁移/selector 单测 | selectors 新纯函数全绿；build-check；旧 MCP 测试仍过 |
| Phase 2：技能工作台 | SkillsWorkbench/HealthBar/Toolbar/Table/Row/BulkBar；50 行切片/搜索评分高亮/筛选/选择/批量确认/单条 toggle/撤销；删除旧 SkillsPage/SkillRow；空态/错误/只读迁移 | 行为级 UI 测试全绿；E2E 只读 smoke 新 IA；DOM ≤1500、Tab ≤6、搜索 tita 2 行 |
| Phase 3：冲突+设置 | ConflictsView/Preview/quick fix；SettingsView/HealthPanel/SourcesEditor/ConfigFieldRow/EntryModeField；roots 草稿/dirty/beforeunload/漂移横幅；删除旧 ConflictsSection/ConfigSection/EntryModeSection | 新 UI/selector 测试；oneshot skills-ui 写流程全绿；E2E smoke/entries 新 IA；i18n/copy doc 同步 |
| Phase 4：加固与迁移 | 响应式 320–1440/粗指针/减少动效；键盘/焦点/读屏走查；旧 30 块覆盖核对；MCP 回归；全量 test/all + sandbox/oneshot E2E；性能/预算；README/架构文档；独立 reviewer | 24 suites failed=0（f44 环境 blocked）；sandbox/oneshot E2E 全过；无 console/pageerror；build --check；无新依赖/无后端改动 |
| Phase 5（可选 P1/P2） | 分组（分类/来源）、结构化 errors 后端、虚拟化评估、行级 roving/Shift 区间、拖拽、多级撤销 | 视审核资源单独计划 |

**迁移/删除顺序**：先新增模块与测试 → PanelPage 切换新视图（旧组件保留至 Phase 2/3 切换点便于回退）→ 行为测试通过后删除旧组件/旧键/旧 prefs 字段 → 清理旧 CSS 类（保持 skn_ 前缀与 token 审计）→ 更新 README/架构文档；回退只需在 PanelPage/字典层切回旧视图（旧文件删除前可恢复）。

## 14. 风险与缓解

| 风险 | 影响 | 缓解 |
|---|---|---|
| PM spec PART2 未落盘/与 ui 概念（宽度、断点、选择跨筛选、保存条）不一致 | 返工 | 以 PM spec+lead 裁决为准；Phase 1 前冻结对齐表；CSS 宽度/断点变量化；标注待确认项 |
| 重写测试降低覆盖/掩盖回归 | 质量风险 | 旧 30 块逐项映射表；MCP/N3/409/只读/i18n/detail 断言完整迁移；新增行为测试与 E2E；reviewer 检查断言数/删除理由 |
| 焦点丢失（原生 disabled/unmount/筛选移行/确认/预览） | 无障碍缺陷/体验 | 统一 focusRequest、pending 用 aria-disabled+守卫；行消失焦点转移；E2E 焦点断言；除只读外不设原生 disabled |
| 批量/撤销/409/静默刷新竞态 | 状态错乱/误撤销 | 单 FIFO 队列；不乐观更新；lastWrite 令牌；新写清旧撤销；撤销仅 applied；未知结果重读 state；测试 409/network/partial refused |
| 结果映射错误（applied ok=false、unchanged、缺失、skipped） | 用户误解/错误撤销 | 结果分类表固化；单测覆盖每类；通知计数/选择落点按 §8.3；撤销只含 applied；失败保留选择 |
| roots 草稿丢失/服务器漂移/覆盖 | 配置错误/丢失编辑 | draft 存共享 store；beforeunload；baseline 对比+横幅（重新载入/保留我的修改）；保存失败保留；不静默覆盖；测试漂移与失败 |
| 搜索/排序边界（大小写/多词/高亮重叠/XSS/1 字宽泛） | 结果错误/安全 | 纯函数分词/AND/score/tie-break；文本分段 mark 无 HTML 注入；单字 >100 提示；单测特殊字符/大小写/空查询 |
| 206/500 规模性能/DOM 预算 | 首屏慢/卡顿 | 固定 50 切片；useMemo 派生；详情按需；E2E 性能断言；>1000 再评估虚拟化；无后端分页需求 |
| 冲突预览与真实胜者不一致（外部 provider/rank/root 不在 roots） | 错误承诺修复 | 严格资格五条；仅模拟同类可解冲突；预览实时重算并在状态变化校验/禁用；不可解/其他解释+设置链接；测试矩阵 |
| 入口位置变化导致侧边栏卸载/当前表面失效 | 导航迷失 | 复用 entryStore/onState；设置页面入口即时写后提示“立即生效；关闭后仍可从插件页进入”；测试 4 表面与入口切换 |
| 标题/入口重复、4 表面不一致 | 设计/无障碍问题 | PanelPage 按 surface 渲染标题（panel h1；tab/detail/settings 从 h2；detail 不重复 host 标题）；入口卡只设置/兜底；entries E2E 断言 |
| 新 i18n 键与 copy doc/test 漂移 | 测试失败/中文缺失 | 新键成对+测试强制键集合/占位符/copy 计数；raw detail 折叠；review 检查 |
| config.unset reset 元数据缺失 | 无法精准显示 reset | MVP 仅除 roots 外 9 个可 unset 字段提供恢复默认（显式点击才写）；roots 无恢复默认；记录 P2 可选后端元数据；不阻塞 |
| 构建产物/宿主契约破坏 | 插件无法加载 | 不改 5 槽位/inject/单 style/仅 react/无新依赖；build-check；test/client.mjs；lib/client.js 只由构建生成并与源同步 |

## 15. 交付检查清单（实施后）

- [ ] node scripts/build-client.mjs --check 通过；无新增运行时/构建依赖；5 槽位/inject/id/单 style 契约测试通过。
- [ ] node test/all.mjs 全绿（含 f44 环境 blocked 仅既有项）；selectors/i18n/client/panel-api/新 UI 行为测试/既有 MCP、N3、409、只读、错误覆盖不降。
- [ ] node test/e2e/run.mjs --mode sandbox（只读 smoke/subnav/entries/errors 新 IA）与 --mode oneshot（含新增 skills-ui）通过；无 console/pageerror；未污染 3090。
- [ ] 206 验收：首屏 ≥8 行、默认 DOM ≤1500、搜索 tita 2 行、搜索→首行开关 ≤6 Tab、单条 toggle 后焦点留开关；亮/暗与 1440/1280/1024/768/390/320 无横向溢出。
- [ ] 批量/确认/撤销、冲突预览+roots 重排+撤销、roots 草稿 dirty/漂移/失败保留、未改失焦 0 请求全部有行为/E2E 证据。
- [ ] docs/copy-zh-en.md、README、frontend-architecture.md 同步；无旧 UI 残留（SkillsPage/SkillRow/ConflictsSection/ConfigSection/EntryModeSection、旧分组批量菜单/页脚入口卡/旧 264 键）；未 commit。

## 16. 参考

- 产品：docs/design/skills-page-product-review.md、docs/design/skills-page-product-spec.md（全文 §0–§12，含 PART2；基线 273、reset 9 字段、来源保存撤销等已按 PM 最新确认更新）。
- 视觉：docs/design/skills-page-concepts.md（最终版 324 行；§2.2/§4.5/§6/§8/§9 已与 spec 对齐）与 skills-page-concept-a-listtable.svg、skills-page-concept-components.svg、skills-page-concept-b-rail.svg；实现/验收以该最终版与 PM spec 为准。
- 现有契约：docs/design/frontend-architecture.md、lib/contract.js、lib/state.js、lib/operations.js、test/ui-page.mjs、test/e2e/README.md。
- 审核：docs/design/ui-review.md/ui-review-recheck.md（旧 UI 历史）、code-review.md、acceptance-report.md。
