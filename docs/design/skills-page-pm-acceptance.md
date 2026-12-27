# 技能页产品验收（skills-page-pm-acceptance）

> 验收人：product-manager（task-16 / task-19）· 2026-12-26 17:50–18:45（初验与修复复验）；**2026-12-27 09:16–10:12 顶栏专项验收**（Asia/Shanghai）· 对象：沙箱 `http://100.64.0.9:3090/` 新技能管理台（初验 17:45→18:02；复验 302,838 B @18:11:36；303,853 B @18:18:42；304,913 B @18:36:06；顶栏 333,912 B @09:36:16 → 335,432 B @09:40:04 → 335,818 B @09:50:24；顶栏最终 `lib/client.js` 335,844 B @ 2026-12-27 10:01:29（§9）；**1.15.0 最终冻结 `lib/client.js` 337,762 B @ 2026-12-27 10:41:46**（P2 收敛 + 自定义复选框 + 390 coarse 6 整行；sha256 `a31c8d07…b36068`；package/README/CHANGELOG 1.15.0，version-check 21/21；见 §10））
> 数据：206 技能 / 27 分类 / 3 来源目录 / 1 冲突 / 1 发现错误 / 4 MCP；共享沙箱只读，写操作全部用 Playwright 路由 mock（未向 3090 落盘，`/state` revision 保持 1）。
> 依据：`docs/design/skills-page-product-spec.md`（AC-01..33）、`skills-page-product-review.md`；QA 证据 `.sandbox/reports/e2e/task15-*`（参考，不替代本验收）。
> 证据目录：`/home/bcat/workspace/dsh-plugins/.sandbox/reports/skills-pm-acceptance/`（`readonly.json`、`mockwrites.json`、`states.json`、`extra.json`、`entries.json` 与 A/B/C/D 截图；脚本 `readonly.mjs`、`mockwrites.mjs`、`states.mjs`、`extra.mjs`）。

## 1. 结论

**最终结论（顶栏重构冻结构建 335,844 B @ 2026-12-27 10:01:29 复验后）：通过——可交付用户体验。无 P0、无 P1；既有 P1-1/P1-2 保持关闭；顶栏 AC-C1..C15 全部通过（含 QA 修复 AC-C9 筛选面板焦点/Esc 与 AC-C11 coarse 44px；设计复验 390 P1 已修：紧凑全选 44×44 icon-only、Row3 状态可视宽 152/140 可读、Row1 无重叠；评审 task-23 P1 已修：设置模式 h2「来源与设置」在 1440/852/768/390 及 coarse 均可见 85×24、Row1 无重叠/溢出）；H1 完整不截断（1440/1280）；768/390 响应式、批量/撤销/冲突/来源设置/只读/MCP/设置模式等关键回归无退化；剩余 P2 记入 backlog，不阻塞。**

初验结论（18:02 构建）：有条件通过——无 P0；2 个 P1 必须修；其余为 P2。以下 §2 保留初验 P1 记录与修复复验结果。

- 产品目标基本达成：默认首屏直接是 50 条技能（9 行可见）、搜索/筛选/状态计数/行详情/多选批量/确认/撤销/冲突快捷修复/来源与设置全部按 spec 落地；206 技能下 DOM 1,287 节点、搜索 86ms（含 50ms 等待；QA 实测 29ms）、无横向溢出、亮暗正常、键盘从搜索到首行开关恰好 6 次 Tab。
- 两个 P1 不影响数据正确性（无数据丢失/无错误写入），但一个会产生**误导性撤销**、一个是**键盘焦点丢失**，都属于用户能直接感知的体验缺陷，建议本轮修复后再交用户审核。
- 其余 P2（搜索单字高亮噪声、部分失败通知文案、冲突徽章与可操作不一致、行高、触控目标、空态旧文案等）可记录 backlog，不阻塞。

**1.15.0 收尾最终结论（见 §10）：通过，可交付用户体验——冻结 `lib/client.js` 337,762 B @ 2026-12-27 10:41:46（P2 修复 + 自定义复选框 + 390 coarse 6 整行；无 P0/P1；接受/观察项不阻塞）。**

## 2. P0 / P1 问题（必须修）

### P0（阻断）
无。未发现数据丢失、错误写入、只读可写、核心任务不可用或安全回归。

### P1-1 来源目录草稿离开提示错误地附带「撤销」按钮（会回滚上一次无关写操作）
- **证据**：`B12-leave-draft.png`、`mockwrites.json → checks.leaveWithDraft`：在来源目录保存成功（`lastWrite.kind=roots`，通知“来源目录已保存 [撤销]”）后，再修改草稿（未保存）并点“← 返回技能”，通知变为“来源目录的修改尚未保存，已为你保留。”但**仍显示 [撤销]**（`undoOnDraftNotice: 1`）；`actions.js:715-729` 的 `closeSettings()` 把 `lastWrite` 的 token 挂到了 `sources.draftKept` 通知上。若上一次写是技能开关，这里点“撤销”会把那个技能切回去；若是来源保存，会把已保存的来源顺序回滚——与“保留草稿”语义完全无关。
- **期望**：草稿保留提示不提供撤销（或只提供“继续编辑/放弃草稿”），不得复用上一次写操作的撤销。
- **建议修复**：`closeSettings()` 的 `sources.draftKept` 通知不附 `undo`（保留 `lastWrite` 供原通知场景即可，或离开设置时清 `lastWrite`）；补一条单测：保存 roots → 改草稿 → 返回，通知无撤销按钮。
- **影响**：误导性破坏动作；用户可能无意回滚上一次保存/开关。**建议用户审核前修复。**

### P1-2 来源目录 ↑/↓ 移动后键盘焦点丢到 BODY
- **证据**：`extra.json → focusAndUnload.afterMove`（18:02 构建实测）：点击 `#skn-source-down-0` 后 `document.activeElement` 为 `BODY`；`SettingsView.js:113/122` 的 move 按钮只调 `actions.moveRoot`，没有焦点恢复（对比：移除行有 `requestFocus`，实测 `afterRemove` 焦点正确落在下一行移除按钮 `skn-source-remove-1`）。
- **期望**：移动后焦点留在被移动行对应的 ↑/↓ 按钮（或该行），连续调整顺序不需要每次从页面顶部重新 Tab。
- **建议修复**：`moveRoot` 成功后 `requestFocus` 到新索引的 `skn-source-up-<newIndex>` / `skn-source-down-<newIndex>`（或行容器 `skn-source-row-<newIndex>` 加 tabIndex=-1）；补键盘单测/E2E。
- **影响**：键盘用户调整来源顺序（冲突修复的关键路径）每步都丢焦点，效率与可达性明显受损。**建议用户审核前修复（改动很小）。**

## 3. P2（记录 backlog，不阻塞）

| ID | 问题 | 证据 | 建议 |
|---|---|---|---|
| P2-1 | 搜索单字符（如 `a`）在描述中高亮 392 处 `<mark>`，整屏像“打码”，视觉噪声大 | `A03-search-a.png`、`readonly.json → searchA.marks=392` | 单字符词不高亮（或只高亮名称）；≥2 字符再高亮描述 |
| P2-2 | 批量部分失败通知拼接了通用 detailCode 文案“未保存，请查看下方原因。”，但原因实际在“技术详情”里；成功通知也常驻“技术详情” | `B04-partial-fail.png`、`B06-combined.png`、`mockwrites.json → partialFail/combined` | 失败原因直接内联（或“查看原因”展开）；成功通知不显示“技术详情”；去掉“下方”措辞 |
| P2-3 | 冲突徽章显示“可解决”，但策略=error 或外部 provider 时没有“改用此文件”按钮（只有解释） | `states.json → conflict_policyError/conflict_external`、`C04-conflict-*.png` | 徽章按 quickFix 资格显示（如“需手动处理/本插件无法直接改判”），与可操作性一致 |
| P2-4 | 行高 81px（spec 目标 56–66px），1440×1000 首屏 9 行（仍满足 AC-01 ≥8 行） | `readonly.json → default.rowH=81, rowsInView=9` | 收紧行内上下留白/描述行高，可多显示 1–2 行 |
| P2-5 | 触控目标：390 下复选框 22×22、名称按钮高 22px（粗指针下开关 44×44、按钮/状态 chip 已提升，但这两项仍 <44） | `readonly.json → a11y.checkboxBox/nameBtnBox`、`v390`、CSS 粗指针规则 | 复选框/名称按钮在粗指针下加命中区（≥44 高） |
| P2-6 | `pages=[]` 空态文案仍写“调整入口位置和发现配置”（旧 IA 名称） | `states.json → pagesEmpty.empty`、`page.zh.js:153` | 改为“来源与设置” |
| P2-7 | “关闭未生效”解释可能显示内部回退词 `nearer-layer`（英文 token 混入中文句） | `C06-ineffective.png`、`states.json → ineffectiveDetail` | 回退值本地化（如“更近的注册表层”）或显示提供方名 |
| P2-8 | 健康检查标题“技能文件无法读取：path”（spec 示例为“已跳过”）；不影响理解 | `A10-settings.png`、`readonly.json → settings.health` | 可选统一文案 |
| P2-9 | 行详情“查看冲突”链接在冲突说明下方居中偏右，视觉对齐略怪 | `A07-row-detail.png` | 左对齐到详情列 |
| P2-10 | 设置页 390 下来源行高 100–119px、按钮较小（↑/↓/移除），无溢出但偏挤 | `C07-settings-390.png`、`states.json → settings390` | 可把操作按钮换行/加大命中区 |

## 4. AC-01..33 逐项核对（真实浏览器）

| AC | 结果 | 证据/说明 |
|---|---|---|
| AC-01 | ✅ | 206 技能默认 50 行、首屏 9 行可见；无分类折叠墙；无入口卡；状态 `全部 206/已启用 205/已关闭 1/未生效 0`；告警 `1 处同名冲突`、`1 个技能文件无法读取`（`readonly.json → default`、`A01-default-1440.png`） |
| AC-02 | ✅ | 默认 50 行、DOM 1,287 节点（≤1500）；显示更多→100 行（2,387 节点）；`已显示 50 / 206`（`readonly.json → default/showMore`） |
| AC-03 | ✅ | 名称 A→Z；`tita`→2 行且名称/描述 `<mark>`；`xag tita`→2 行（xag-tita 第一）；`a`→50 行+“结果较多（206 个）…”；无结果空态含“清除筛选”，点击恢复 206/50（`readonly.json → search*`） |
| AC-04 | ✅ | 计数=查询+分类+来源范围（`.archive` 109、来源 fixtures/skills-b 1）；切换状态不改计数；`已关闭` 仅 1 行；radiogroup 方向键切换、单一 Tab 停靠、aria-label 带“关闭未生效”（`readonly.json → statusArrow/category*/filter*`） |
| AC-05 | ✅ | 行内名称/状态徽章/来源短标签/分类/同名冲突 chip/开关；折叠行不含路径；展开后完整路径+复制路径+复制技能名（`readonly.json → conflictRow/detail`、`A07-row-detail.png`） |
| AC-06 | ✅ | `aria-expanded`/`aria-controls` 指向存在的详情节点；无悬空 `aria-controls`（`readonly.json → detail/a11y.deadControls=[]`） |
| AC-07 | ✅ | 单条 Space：1 次 `skill.toggle`；pending `aria-busy/aria-disabled` 且焦点留在开关；成功后焦点仍在开关、通知“已关闭「xag-tita」[撤销]”；未生效通知/徽章正确（`mockwrites.json → singleToggle/ineffective`、`B05-ineffective.png`） |
| AC-08 | ✅ | 通知条 2.8s 后仍在；[撤销]→反向 1 次写→“已撤销”且无撤销按钮；下一次写替换（`mockwrites.json → noticePersistence/singleUndo`） |
| AC-09 | ✅ | 选 2 行→“已选 2 / 当前筛选 206”；表头 indeterminate；全选→“已选 206 / 当前筛选 206”（仅 50 行渲染）；再点全不选（`mockwrites.json → selection/selectAll206`） |
| AC-10 | ✅ | 改搜索/分类→选择清空；显示更多不清空；分类变更重置 limit=50（`mockwrites.json → scopeClears/showMoreKeepsSelection/categoryResets`） |
| AC-11 | ✅ | 关闭所选→0 请求 + inline 确认条（默认焦点取消）；Esc 回焦“关闭所选”；确认→1 次 `skill.bulk`（仅 2 个 names）→选择清空+通知+撤销；焦点到撤销按钮（`mockwrites.json → bulkConfirm/bulkCancel/bulkConfirmApply`、`B02/B03`） |
| AC-12 | ✅ | 启用所选无确认；1 次 `skill.bulk enabled=true` 仅 `sandbox-only-a`；通知“已启用 1 个技能”；撤销恢复（`mockwrites.json → bulkEnable/bulkEnableUndo`）；启用部分失败分支由单测/QA 覆盖（未在浏览器单独 mock） |
| AC-13 | ✅ | 批量撤销 1 次 `skill.bulk enabled=true` 恢复 2 个；通知“已撤销”；焦点回通知（`mockwrites.json → bulkUndo`） |
| AC-14 | ✅（P2-2） | 1 refused+1 applied：通知“已关闭 1 个，1 个失败…”warn；失败项保留选中、成功项移出；未生效“已记录关闭 2 个，其中 1 个未生效”；失败+未生效组合“已记录关闭 2 个，1 个失败，1 个未生效”；撤销覆盖已处理项（`mockwrites.json → partialFail/ineffective/combined`） |
| AC-15 | ✅ | 409：2 次 POST、通知含“状态已过期，已重新读取并重试”；网络失败：1 次 POST、不重发、通知“写入结果未知…”并重读（`mockwrites.json → retry409/networkUnknown`） |
| AC-16 | ✅ | 只读：横幅；50 开关/50 行复选/全选 disabled；9 字段+2 入口 disabled；来源添加/保存 aria-disabled；0 次 `/apply`（`states.json → readonly/readonlySettings/readonlyApply`、`C01-readonly.png`） |
| AC-17 | ✅ | 冲突卡片无 `#N`；改用此文件→预览（新胜者/不影响其他/全局提示，默认焦点取消）；Esc 回焦；确认 1 次 `config.set roots`（skills-b 置顶）→通知+撤销；撤销恢复原顺序与胜者（`readonly.json → conflicts/conflictPreview/conflictEsc`、`mockwrites.json → conflictMove/conflictUndo`、`A08/A09/B08`） |
| AC-18 | ✅（P2-3） | 策略=error/不可解/外部 provider：均无“改用此文件”，显示对应解释与去设置链接（`states.json → conflict_*`、`C04-*`） |
| AC-19 | ✅ | 技能页与 MCP 页均有“来源与设置”；设置模式隐藏 tabs/子导航、显示“← 返回”；返回记忆来源页；四表面无重复大标题；入口卡只在设置；plugins.tab/detail 无页面标题、有设置按钮、50 行（`readonly.json → settings/settingsBack/mcpSettings/mcpBack`、`entries.json`、`A17-*`） |
| AC-20 | ✅ | 页头无 raw errors；告警 chip 仅 >0（含“1 个发现错误”“1 个来源目录不存在”）；设置健康检查本地化标题 + `<details>原始信息` + 复制路径；未知格式回退；MCP inventory 单独标题且不计入技能告警（`readonly.json → settings/healthRaw`、`states.json → healthAlerts/healthPanel`、`C05-health-errors.png`） |
| AC-21 | ✅ | 上移/下移/添加仅改草稿（0 请求）；相对路径报错；保存 1 次 `config.set roots` 新顺序→通知“来源目录已保存 [撤销]”；撤销恢复旧顺序；保存被拒保留草稿+错误+焦点错误行；取消还原（`readonly.json → sourceAddInvalid/sourceDraft/sourceCancel`、`mockwrites.json → sourceDraft/sourceSave/sourceUndo/sourceSaveFail`、`B10/B11`） |
| AC-22 | ✅（P1-1） | 草稿离开/切页保留 + 设置按钮未保存点 + 返回恢复；beforeunload 对话框触发；服务器变化横幅 [重新载入]/[保留我的修改] 且重载生效（`mockwrites.json → draftBeforeLeave/leaveWithDraft/returnToSettings/serverChanged/serverReload`、`extra.json → dialogSeen=true`）；**但离开提示误带撤销→P1-1** |
| AC-23 | ✅ | 未改失焦 0 次 `/apply`；改 maxDepth→1 次写；非法 99→内联错误不提交；恢复默认仅 9 个非 roots 字段且显式点击才 `config.unset`；复选即写；高级默认折叠、展开 5 字段；入口 radio 独立写（`mockwrites.json → blurNoWrite/fieldChange/fieldInvalid/resetDefault/checkboxWrite/advanced/entryMode`、`readonly.json → settings.resets`） |
| AC-24 | ✅ | 页面入口在设置内；切 settings→1 次 `config.set entryMode`、侧边栏图标即时卸载；切回 sidebar→恢复；技能/冲突/MCP 页脚无入口卡（`mockwrites.json → entryMode/entryModeRevert`、`readonly.json → default.hasEntryCard=false`） |
| AC-25 | ✅ | `/` 聚焦搜索；搜索→首行开关 6 次 Tab（分类、来源、全选、行复选、名称、开关）；状态 radiogroup 方向键；Esc 取消确认/预览；无未命名可聚焦元素（`readonly.json → slashFocus/tabsFromSearch/firstSwitchTab/statusArrow/a11y.unnamed=[]`） |
| AC-26 | ✅ | 原生 table + caption + th scope；三态全选；switch role/aria-checked/aria-label；notice role=status/alert；aria-controls 无悬空；标题 H1（panel）/H2+H3（设置）（`readonly.json → a11y/settings`） |
| AC-27 | ✅（P2-5） | 390/768/1280/1440 无横向溢出、0 裁切；390 行含名称/状态/开关、来源列隐藏（行内来源行保留）；粗指针下开关 44×44、按钮/chip 提升；复选框 22×22、名称按钮 22px 仍 <44（P2-5）（`readonly.json → v390/v768/v1280`、`states.json → settings390/conflicts390`、`A14/A15/A16/C07/C08`） |
| AC-28 | ✅ | 暗色截图正常（`A13-dark-1440.png`）；CSS 仅 Host token（QA/静态门禁；本轮未重跑颜色扫描） |
| AC-29 | ✅ | `node test/i18n-keys.mjs` 18/18；`node test/client.mjs` 30/30；copy doc 与字典同步；中文界面实测；英文切换由单测/QA 覆盖（本轮未切 locale 实测） |
| AC-30 | ✅ | 默认 DOM 1,287（≤1500）；搜索 86ms（含 50ms 等待；QA 29ms）；无“展开全部”；`/state` 字段未变（206 技能、revision 1）（`readonly.json → default/searchNone`） |
| AC-31 | ✅ | MCP 4 行、broken-fixture 失败原因可见、无入口卡、设置按钮可达；`test/client.mjs` 30/30；QA E2E 覆盖 MCP 回归（`readonly.json → mcp/mcpSettings/mcpBack`、`A12-mcp.png`） |
| AC-32 | ✅ | `node scripts/build-client.mjs --check` → up to date（298,849B）；`client.mjs` 30/30；`i18n-keys` 18/18；lead 通报 `test/ui-page.mjs` 638/638、`all.mjs` 24 suites 0 failed；未改后端；本验收未 commit |
| AC-33 | ✅ | 剧本 1（搜 tita→关→撤销）、剧本 2（`.archive` 109：全选→确认条“关闭所选 109 个技能？”→0 请求→确认 1 次 109 names→通知→撤销 109 enabled=true）、剧本 3（发现错误→设置健康检查→来源目录编辑/保存/失败保留/服务器变化）均完成（`extra.json → archiveBulk`、`mockwrites.json`、`states.json`） |

## 5. 与 QA 证据的关系

- 已查看 `.sandbox/reports/e2e/task15-sandbox-newui-3`（5 cases，349 pass / 1 fail：subnav 的 `#skn-settings-back` 超时，发生在 17:45 构建窗口）与 `task15-settings-4`（92/92，1 skip：beforeunload）、`task15-write-2`（83/83）。该 subnav 失败在本验收的 18:02 构建上**未复现**（设置返回、MCP 设置返回均通过；`readonly.json → settingsBack/mcpBack`）；QA 最新 `task15-subnav-10`（18:03）由 QA 侧确认。
- 本验收独立于 QA：所有 AC 结论来自我自己的浏览器脚本与路由 mock；QA 证据仅作交叉参考。

## 6. 交付建议（已按 2026-12-27 09:40:04 冻结构建更新）

1. **P1-1、P1-2 已修复并复验关闭**（§8）：`draftKept` 通知不再带撤销；来源 ↑/↓ 移动后焦点回到新位置按钮。
2. **可交付用户体验**：无 P0/P1；建议以 1.15.0 最终冻结构建 **337,762 B @ 2026-12-27 10:41:46**（顶栏方案 A + QA/设计/评审修复 + P2 收敛 + 自定义复选框 + 390 coarse 6 整行）交用户审核/发布；顶栏专项见 §9，1.15.0 最终验收见 §10。
3. 剩余 P2 backlog（不阻塞）：P2-1 单字高亮噪声、P2-2 部分失败通知拼接通用文案（成功通知的“技术详情”已移除）、P2-3 冲突徽章与可操作不一致、P2-4 行高 81px、P2-5 复选框/名称按钮触控目标、P2-8 健康标题措辞、P2-9 详情“查看冲突”对齐、P2-10 390 设置来源行偏挤；顶栏新增 P2：390 coarse 首屏 5 行、清除筛选按钮缺 `aria-label` 属性（文本可访问名正常，设计视觉复验记录）。已修：P2-6（pages=[] 文案指向“来源与设置”）、P2-7（`nearer-layer` 本地化为“更近的注册表层”）。

## 7. 证据索引

| 文件 | 内容 |
|---|---|
| `readonly.json` / `A01..A17-*.png` | 只读验收：默认/搜索/筛选/详情/键盘/a11y/冲突/设置/MCP/暗色/响应式/四入口 |
| `mockwrites.json` / `B01..B13-*.png` | 路由 mock 写：单条开关/撤销/批量确认/撤销/全选/部分失败/未生效/409/网络未知/冲突换源/字段/来源目录/未保存守卫/服务器变化 |
| `states.json` / `C01..C08-*.png` | 状态注入：只读/加载失败/刷新失败/冲突三态/缺失根+未知错误+MCP 错误/未生效/pages=[]/复制/390 设置与冲突 |
| `extra.json` / `D01-archive-confirm.png` | `.archive` 109 批量确认+撤销；来源移动/移除焦点；beforeunload |
| `entries.json` | plugins.tab / detail 表面一致性 |
| 脚本 | `readonly.mjs`、`mockwrites.mjs`、`states.mjs`、`extra.mjs`（可复跑；写操作均路由 mock，不落盘） |
| `.sandbox/reports/skills-chrome/chrome-recheck.json` / `final-*.png` | 顶栏专项验收：AC-C1..C15、1440/1280/768/390 与 coarse 实测、告警弹层、筛选面板、Tab、单条/批量/撤销/冲突/设置；脚本 `chrome-recheck.mjs` |
| `.sandbox/reports/skills-chrome/chrome-recheck2.json` / `final-entry-*.png` | 顶栏回归：冲突换源预览/确认/撤销、失焦不写、字段改/重置、来源保存/撤销、P1-1/P1-2、plugins.tab/detail 入口；脚本 `chrome-recheck2.mjs` |
| `.sandbox/reports/skills-chrome/chrome-a11y.json` / `rowcount.json`（`rowcount.mjs`） | 补充 a11y 与行数：告警 Esc/外点、状态 radiogroup 方向键、390 紧凑全选 aria-checked/indeterminate；768×900/390×900/1440×1000 完整可见行数 |
| `.sandbox/reports/skills-chrome/chrome-390-fix.json` / `final-fix-*.png`（`chrome-390-fix.mjs`、`diag-fix.mjs`） | 335,818 最终构建复验：390 fine/coarse 紧凑全选 44×44 icon-only、Row3 状态可视宽 152/140、Row1 无重叠、无溢出；compact 键盘/三态、单条开关/撤销、搜索、空态、console 0 |
| `.sandbox/reports/skills-chrome/final-390.png`、`final-390-coarse.png` | 335,432 构建 390 截图（保留为修复前历史对照：compact 174×36、状态 88、coarse Row1 重叠） |
| `.sandbox/reports/skills-chrome/settings-h2.json` / `final-settings-*.png`（`settings-h2.mjs`） | 335,844 复验：设置模式 h2「来源与设置」在 1440/852/768/390 + 390 coarse 可见 85×24、Row1 返回+h2+刷新无溢出/重叠、设置内容 6 区块+12 输入可见、退出回列表 50 行；390 列表 compact 44×44/状态 152/Row1 无重叠；console 0 |

## 8. 复验记录（冻结构建 302,838 B @ 18:11:36）

> 证据：`.sandbox/reports/skills-pm-acceptance/recheck.json`（P1 专项）、`recheck2.json`（关键 AC 回归 + P2 顺手修复）；脚本 `recheck.mjs`、`recheck2.mjs`；共享沙箱只读、写全部路由 mock。

| 项 | 结果 | 证据 |
|---|---|---|
| P1-1 草稿离开提示无撤销 | ✅ 关闭 | 保存 roots 成功（通知“来源目录已保存 [撤销]”）→ 再改草稿 → 返回：通知“来源目录的修改尚未保存，已为你保留。 ×”，`undo=0`、`applyDelta=0`、焦点回“来源与设置”按钮、按钮显示未保存点；重新进入设置草稿仍在（saveBar=1）（`recheck.json → p1_1_afterSave/p1_1_afterLeave/p1_1_reopen`、`E01-p1-fixed-leave.png`） |
| P1-2 来源移动焦点 | ✅ 关闭 | 点 `#skn-source-down-0` 后 active=`skn-source-down-1`；点 `#skn-source-up-1` 后 active=`skn-source-up-0`（`recheck.json → p1_2_down/p1_2_up`） |
| P2-2 成功通知不再常驻“技术详情” | ✅ 已验证 | 单条关闭成功通知“已关闭「xag-tita」 撤销 ×”，`details=0`（`recheck.json → p2_2_successNotice`）；部分失败通知的通用文案仍记 backlog |
| P2-6 pages=[] 文案 | ✅ 已修 | 空态改为“入口位置与发现规则可在「来源与设置」中调整。”（`recheck.json → p2_6_pagesEmpty`） |
| P2-7 nearer-layer 本地化 | ✅ 已修 | 注入未生效状态：详情“关闭未生效：仍由 更近的注册表层 提供…”，`hasRawToken=false`（`recheck2.json → p2_7`） |
| 关键 AC 回归（冻结版） | ✅ 无回归 | 默认 50 行/1,290 节点/状态计数/告警/无入口卡/H1；搜索 tita→2 行+4 处高亮；空态+清除；`/` 聚焦搜索；搜索→首行开关 6 Tab；单条开关焦点保留+通知+撤销；批量确认 0 请求→确认 1 次写→撤销；冲突预览/确认/撤销；未改失焦 0 写；maxDepth 改/重置；来源保存/撤销；只读 0 写（开关/复选/全选/9 字段/2 入口/添加均禁用）；console/page error 0（`recheck2.json`） |

### 最终构建 303,853 B @ 18:18:42（R1/R2 最小修复）复验

> 证据：`.sandbox/reports/skills-pm-acceptance/final-build.json`；脚本 `final-build.mjs`。

| 项 | 结果 | 证据 |
|---|---|---|
| R1 复选框/全选命中区 | ✅ | 行复选框 24×24 位于 `label.skn_checkHit` 28×28 内（桌面 28，粗指针 44）；表头全选同样 28×28（`final-build.json → r1`） |
| R2 全选 indeterminate/aria-checked | ✅ | 初始 `aria-checked=false`；选 1 行 → `aria-checked=mixed` + `indeterminate=true`；全选 → `aria-checked=true`、`已选 206 / 当前筛选 206`（`final-build.json → r2`） |
| P1-1 / P1-2 无回归 | ✅ | 离开草稿通知无撤销（undo=0、0 写、未保存点）；down→`skn-source-down-1`、up→`skn-source-up-0`（`final-build.json → p1_1/p1_2_*`） |
| 关键 AC 冒烟 | ✅ | 默认 50 行/1,341 节点（≤1500）/计数/告警；搜索 tita→2 行+4 高亮；单条开关焦点保留+通知+撤销；console/page error 0（`final-build.json`） |

### 最终构建 304,913 B @ 18:36:06（独立评审 P1 修复）复验

> 证据：`.sandbox/reports/skills-pm-acceptance/final-build2.json`；脚本 `final-build2.mjs`。

| 项 | 结果 | 证据 |
|---|---|---|
| MCP 页 → 来源与设置 → 健康检查「查看冲突」 | ✅ | 点击后退出设置模式、切回“技能”页、“冲突”子视图并显示冲突卡片（`final-build2.json → mcpHealthConflict`） |
| MCP 页 → 来源与设置 → 健康检查「查看未生效」 | ✅ | 注入未生效状态后点击：退出设置、切回“技能”页、“技能清单”子视图、状态筛选=未生效 1、仅显示 arxiv（`final-build2.json → mcpHealthIneffective`） |
| 搜索高亮覆盖名称+描述 | ✅ | `xag tita`：xag-tita 名称 mark `xag`/`tita` + 描述 2 处 `Tita`；xag-weekly-report 名称 `xag` + 描述 2 处；`tita`→2 行 5 处 mark（`final-build2.json → highlight/searchTita`） |
| reset 清非法草稿 | ✅ | maxDepth 输入 99 失焦报错后点“恢复默认”：错误消失、值回 4、`aria-invalid` 清除、1 次 `config.unset`（`final-build2.json → resetInvalid`） |
| 全 refused 焦点 | ✅ | 2 个全部 refused：通知 warn“已关闭 0 个，2 个失败…”，选择保留 2、行状态不变、无撤销；焦点回 `skn-bulk-disable`（`final-build2.json → allRefused`） |
| P1-1 / P1-2 无回归 | ✅ | 离开草稿通知无撤销（undo=0、0 写、未保存点）；down→`skn-source-down-1`、up→`skn-source-up-0`（`final-build2.json → p1_1/p1_2_*`） |
| 关键 AC 冒烟 | ✅ | 默认 50 行/1,341 节点/计数/告警；单条开关焦点保留+通知+撤销；批量确认 0 请求→确认 1 次写→撤销；冲突预览/确认/撤销；console/page error 0（`final-build2.json`） |

**304,913 构建复验结论：通过，可交付用户体验。** 无 P0/P1；P1-1/P1-2 关闭；R1/R2 与独立评审 P1 修复通过；关键 AC 无回归；剩余 P2 不阻塞，可进 backlog。

## 9. 顶栏专项验收（方案 A 双行工作台栏；task-19/20/21/22）

> 对象：**最终冻结构建 `lib/client.js` 335,844 B @ 2026-12-27 10:01:29**。演进：333,912 @09:36:16 初版 → 335,432 @09:40:04（QA 复核修复 AC-C9/C11，已复验）→ 335,818 @09:50:24（设计复验 390 P1 修复）→ **335,844 @10:01:29（评审 task-23 P1：设置模式 h2 窄屏被 sr-only）**：335,432 上 390 紧凑全选仍渲染整段文字（174×36），把 Row3 状态可视宽挤到 88px（只完整露出 1 项）、coarse Row1 tabs/subnav 重叠；335,818 将 <640 紧凑全选改为 **44×44 icon-only**（隐藏文字 span，保留 input `aria-label`/label `title` =「全选当前筛选结果（N 个）」，三态不变），并修正窄屏/coarse Row1 间距；335,844 把 sr-only 规则限定为 `.skn_chrome:not(.skn_chrome-settings) .skn_chromeTitle`，设置模式 h2 在 1440/852/768/390（含 coarse）均可见 85×24。两个 P1 均已复验关闭（§9.1–§9.4）。
> 方案依据 `docs/design/skills-page-chrome-redesign.md`（AC-C1..C15）、ui-designer `skills-page-chrome-concepts.md` + A/B SVG。共享沙箱只读（`/state` revision 保持 1），写操作全部 Playwright 路由 mock；本专项未改实现/测试、未 commit。
> 证据：主验收在 335,432 上完成并保留（`chrome-recheck.json`、`chrome-recheck2.json`、`chrome-a11y.json`、`rowcount.json`、`final-*.png`、`final-entry-*.png`；脚本 `chrome-recheck.mjs`、`chrome-recheck2.mjs`、`chrome-a11y.mjs`、`rowcount.mjs`）；**335,818 专项复验**：`chrome-390-fix.json`、`final-fix-1440.png`、`final-fix-390.png`、`final-fix-390-selected.png`、`final-fix-390-coarse.png`（脚本 `chrome-390-fix.mjs`、`diag-fix.mjs`）；**335,844 专项复验**：`settings-h2.json`、`final-settings-1440.png`、`final-settings-852.png`、`final-settings-768.png`、`final-settings-390.png`、`final-settings-390-coarse.png`（脚本 `settings-h2.mjs`）。各复验脚本 EXIT=0、console/page error 0、failed requests 0；`final-390.png`/`final-390-coarse.png` 保留为修复前对照。

### 9.1 各宽度实测

| 视口/表面 | 顶部 chrome（root→表顶） | 首屏完整技能行 | Row1/Row2 | 搜索 | 溢出 | 备注 |
|---|---|---|---|---|---|---|
| 1440×1000 面板 | **128**（≤130；表顶 y=128） | **11**（12 行相交） | 44 / 44（y20–64 / 72–116） | **523** | 无（docSW=1440） | h1 可见 132×24、17px、完整「技能与 MCP 管理」；Row1 10 项全可见至 x=1292=navRight；状态 4 项；旧 `[data-skn-health]`/`[data-skn-alert]`=0 |
| 1280×1000 面板 | **128** | **11**（335,818 同口径实测；335,432 的 10 为旧口径） | 44 / 44 | **523** | 无 | h1 可见完整（sw=cw=132）；Row1 全项可见、无重叠 |
| 768×900（内容 651） | **128**（≤140） | **8**（9 行相交；rowH≈103） | 44 / 44 | **310** | 无（docSW=768） | h1 转 sr-only（1×1，无半标题）；Row1 全项可见无溢出 |
| 390×900（335,818） | **154**（≤180；表顶 202、root 48） | **7**（8 行相交） | Row1 44 / Row2 32 / Row3 44 | **268** | 无（docSW=390） | h1 sr-only；compact 全选 **44×44**（span `display:none`，input 24×24，aria-label/title「全选当前筛选结果（206 个）」）；Row3 状态可视宽 **152**（cw 150、sw 265）完整露出「全部 206」「已启用 205」；「筛选」44×36；Row1 无重叠（技能 34 / MCP 37 / 技能清单 54 / 冲突 52 / 设置 36 / 刷新 36，均在同一行且不交叠） |
| 390×900 coarse（CDP touch，335,818） | **170**（≤180；表顶 218） | **5**（6 行相交；见 §9.4 已知 P2） | Row1 44 / Row2 44 / Row3 44 | **254** | 无（docSW=390） | 状态 chips 4 项均 **44**（67/79/66/66）；compact **44×44**（input 26×26）；statusGroup 可视 140（cw 138、sw 285，完整露出「全部 206」+「已启用 205」可读）；alert 49×44、filter 44×44、switch 44；Row1 无重叠（技能 44 / MCP 44 / 技能清单 54×44 / 冲突 1 52×44 / 设置 44 / 刷新 44，右缘 370 = 行右缘） |
| plugins.tab 入口（1440） | 108（root y73→表 y181） | 50 行 | 44 | — | 无 | surface=tab；h1 sr-only；tabs 2 + 子导航 2 + 状态 4 + 设置入口；itemsRight=navRight=1340 |
| plugins.detail 入口（1440，内容宽 852） | 133（root y768→表 y901） | 50 行 | 44 | — | 无 | surface=detail；h1 sr-only；itemsRight=navRight=1400 |

### 9.2 AC-C 结果（AC-C1..C15）

| AC | 结果 | 实测/证据 |
|---|---|---|
| AC-C1 双行与首屏 | ✅ | 1440×1000：chrome 128≤130、首屏完整 11≥10（批量栏出现时 ≥9）；1280：128 / 11 行（`v1440/v1280`、`rowcount.json`） |
| AC-C2 390 | ✅（含注） | 335,818：chrome 154≤180、首屏完整 7≥6、无横向溢出；compact **44×44**；Row3 状态可视 152、可横滚（`v390`）；coarse 下 44px 命中导致首屏完整 5 行（设计已知 P2，见 §9.4）；无横向溢出（`v390_coarse`） |
| AC-C3 768 | ✅ | 768×900：chrome 128≤140、首屏完整 8≥8、无溢出/裁切（`rowcount.json`、`v768`） |
| AC-C4 宽度利用 | ✅ | 1440：Row1 10 项全在 nav 内（right=1292=navRight）；搜索 523≥420；Row2 搜索+分类 128+来源 146 填满 428–1292；无整宽稀疏带；768 搜索 310≥250（`v1440/v1280/v768`） |
| AC-C5 间距 | ✅ | Row1 底 64 → Row2 顶 72 = **8**；Row2 底 116 → 表格顶 128 = **12**；无 0px 接触（`v1440`） |
| AC-C6 导航合并功能 | ✅ | 2 个 `role=tab`（技能/MCP）+ 子导航 2（技能清单/冲突 1，aria-current）；设置/刷新；状态 4 项（全部206/已启用205/已关闭1/未生效0）；搜索/分类/来源；冲突工具带、MCP 工具带、设置模式均正确（`v1440/conflicts/mcp/settings`） |
| AC-C7 告警 | ✅（含注） | 单按钮 `⚠ 1`；点击 `role=menu`、项「⚠ 1 个技能文件无法读取」，`hasConflict=false`（不含冲突）；Esc 关闭并回焦 `#skn-alert-button`；外点关闭；单条时方向键/Home/End 停留该项（多条导航由单测/E2E 覆盖）；N=0 隐藏由 `ui-page` 753/753 + QA E2E 覆盖（本次未构造 N=0 状态，见 §9.4） |
| AC-C8 重复消除 | ✅ | 默认清单无“1 处同名冲突”chip（旧 alert chips 数 0）；冲突数仅在子导航「冲突 1」与冲突页（`v1440/conflicts`） |
| AC-C9 窄屏筛选与全选 | ✅（两次修复后） | 335,432 已验：面板打开焦点 `SELECT#skn-filters-panel-category`、选 `.archive`→50 行、点「清除筛选」→焦点 **`BUTTON#skn-filters-done`**、Esc→面板关闭且焦点 `#skn-filters-button`、<640 表头全选不可见；335,818 复验紧凑全选：**44×44 icon-only**（span `display:none`，input `aria-label`/label `title`「全选当前筛选结果（206 个）」），键盘从搜索 Tab 首停 input、Space 全选；三态 false→mixed（aria-checked=mixed、indeterminate=true）→true；全选后「已选 206 / 当前筛选 206」（`c9_*`、`chrome-390-fix.json → v390/compactTab/compactMixed/compactAll`） |
| AC-C10 键盘 | ✅（注） | `/` 从 body 与从开关焦点均聚焦 `#skn-skills-search`；桌面搜索→首行开关 **6 次 Tab**（分类→来源→全选→行复选→名称→开关）；状态 radiogroup 4 radio 单停靠（tabindex 0/-1）+ ArrowRight 切到「已启用 205」并选中；390 搜索后首停紧凑全选 input、实测到首行开关 **5 次 Tab**（紧凑全选→筛选→行复选→名称→开关，≤6 目标）；`tabpanel tabIndex=-1` |
| AC-C11 无障碍/44px | ✅（修复后） | tabs/tablist 2 且独立于子导航 nav；h1：panel 1440/1280 可见、768/390/入口 sr-only、设置 h2；亮/暗截图正常；335,818：compact 44×44；coarse 下状态 chips 44×4（statusGroup 46）、alert 49×44、filter 44×44、search 高 44、compact 44×44、switch 44、tabs/subnav/settings/refresh 均 44；**Row1 无重叠**（`chrome-390-fix.json → v390_coarse`、`final-fix-390-coarse.png`） |
| AC-C12 回归/测试 | ✅ | 关键回归见 §9.3 全过；实现方报告（335,844）：`ui-page` 755/755（+1 设置 h2 断言）、`selectors` 224、`i18n` 18、`panel-api` 16、`client` 30、`all.mjs` 24 suites 0 failed/1 blocked（f44 环境项）、`build --check` 通过、无后端改动（335,844 改动仅 CSS 选择器 + 1 测试）；QA 最终 E2E 由 task-22/24 跟踪 |
| AC-C13 设置模式 | ✅（h2 修复后） | 335,844：1440/852/768/390（+390 coarse）进设置，`mode=true`、h2「来源与设置」**可见 85×24**（display block、position static、clip auto、overflow visible、sw=cw=85；Row1 back 83×28→coarse 83×44、h2、refresh 57×32/36×36→coarse 44×44），**overlaps=[]、outOfHeader=[]、无横向溢出**；设置内容 6 区块标题（来源与设置/健康检查/来源目录/发现规则/同名冲突/页面入口）+ 12 个可见输入/下拉 + 24 按钮；返回（← 返回技能）回列表 50 行（`settings-h2.json`、`final-settings-*.png`）。335,432 已验：从 MCP 进设置返回 MCP、tabs 0/子导航 0/ToolBand 0、健康检查、字段改/重置、来源保存/撤销、草稿保留（`settings/backMcp`、`chrome-recheck2`） |
| AC-C14 冲突/MCP | ✅ | 冲突：工具带 `conflicts`、「共 1 处同名冲突」、无状态/分类/来源、搜索+卡片在；MCP：工具带 `mcp`、4 个 radio「全部服务器 4/已连接 2/需要关注 1/已关闭 1」+「4 个服务器」、无技能控件（`conflicts/mcp`）；亮/暗截图在；返回技能页保持状态/筛选由 E2E 覆盖（本次未单独断言） |
| AC-C15 H1 完整/Row1 全项 | ✅ 硬检查通过 | 1440：`innerText="技能与 MCP 管理"`、rect 132×24、17px、`text-overflow: clip`、sw=132=cw=132、可见；Row1 10 项（h1+tabs2+子导航2+状态4+设置+刷新）全可见、maxRight=1292=navRight、高度 44；1280 同（sw=cw=132、allInNav）；768/390 h1 sr-only 1×1 无半标题；入口 tab/detail h1 sr-only（`v1440/v1280/v768/v390`、`entries`） |

### 9.3 关键回归（335,432 全量 + 335,818 印证）

- **335,818 复跑范围**（变更仅 CSS + label title + 测试，无逻辑/文案/行高）：1440×1000 / 1280×1000 / 768×900 / 390×900 fine 与 coarse 的布局、Row1 重叠、溢出、行数；compact 键盘可达（搜索 Tab 首停 input）+ Space 全选、三态 aria-checked/indeterminate；单条开关 1 次写 + 焦点保留 `#skn-skill-switch-xag-tita` + 通知 + 撤销；搜索 `tita`→2 行 5 marks；空态 `zzz-none` 文案正常；consoleErrors 0 / pageErrors 0 / failed 0。其余 335,432 复验项（批量/冲突/来源设置/只读/入口）未受本次 CSS/label 改动影响，沿用通过结论；QA 最终全量（task-22）进行中。
- **335,844 复跑**（变更仅 CSS 选择器 + 1 测试）：设置模式 1440/852/768/390 + 390 coarse 的 h2/Row1/内容/退出（详见 §9.4 设置 h2 条）；390 列表 compact 44×44、状态 152（cw150/sw265）、Row1 无重叠、docSW=390；390 coarse 列表 compact 44×44、状态 140、Row1 无重叠；1440 列表 h1 132×24/sw=cw=132、chrome 128、完整 11 行；diag consoleErrors 0 / pageErrors 0 / failed 0（`settings-h2.json`）。
- 数据/列表：默认 50 行、206 状态计数、告警 1、footer「已显示 50 / 206」；搜索 `tita`→2 行 5 处 mark（名称+描述）；`/` 聚焦搜索；空态（`zzz-none`）提示正常（清除按钮 304,913 已验，QA E2E 覆盖）。
- 写操作（路由 mock）：单条开关 1 次 `skill.toggle`、焦点保留 `#skn-skill-switch-xag-tita`、通知「✓ 已关闭「xag-tita」 撤销 ×」、撤销恢复；批量选 2 行→确认前 0 请求→确认 1 次 `skill.bulk`、通知「✓ 已关闭 2 个技能 撤销 ×」、批量栏收起；冲突预览（主动焦点 `skn-conflict-cancel`）→确认 1 次 `config.set roots`→通知+撤销→生效源恢复 `fixtures/skills-a`。
- 设置：未改失焦 0 写；maxDepth 改 6（1 次 `config.set`）；reset（1 次 `config.unset`、值回 4）；来源保存 1 次写+撤销；保存后改草稿离开：通知「来源目录的修改尚未保存，已为你保留。 ×」`undo=0`、0 写、按钮带未保存点（P1-1 无回归）；来源 ↓→焦点 `skn-source-down-1`、↑→`skn-source-up-0`（P1-2 无回归）。
- 入口：plugins.tab / plugins.detail 均无溢出、itemsRight=navRight、h1 sr-only、tabs 2/subnav 2/status 4/设置入口在。
- 诊断：335,432 主脚本与 335,818 复跑（`diag-fix.mjs`）均 consoleErrors 0、pageErrors 0、failed requests 0；`/state` revision 保持 1（无写落盘）。

### 9.4 备注与遗留

- **390 P1（335,432 → 335,818，已关闭）**：设计复验发现 335,432 上 compact 全选仍显示整段文字（174×36），把 Row3 状态可视宽挤到 88（只完整露出 1 项），coarse Row1 tabs/subnav 重叠。**我上一版 §9 将 compact 写成 44×44 有误**（当时仅高度 44、宽 174；`chrome-recheck.json → v390.layout` 可证），已在本版更正。335,818 修复后复验：fine chrome 154、compact 44×44（span 隐藏、input 24×24、aria-label/title 全称）、Row3 状态可视 **152**（完整露出「全部 206」「已启用 205」）、Row1 无重叠；coarse chrome 170、compact 44×44、状态可视 **140**（完整露出「全部 206」+「已启用 205」可读）、Row1 无重叠（技能/MCP/技能清单/冲突/设置/刷新 44px 命中，右缘 370 = 行右缘）；fine/coarse 均无横向溢出（docSW=390）。
- 重叠检测说明：`overlaps` 中仅出现状态滚动容器内被裁切的离屏 chip 与 compact 容器的几何相交（status 为 `overflow-x:auto`，可视区外不渲染；`final-fix-390.png` / `final-fix-390-coarse.png` 目检确认 Row1/Row2/Row3 无视觉重叠）。
- **设置模式 h2 P1（335,818 → 335,844，已关闭）**：评审 task-23 发现设置模式在 <860（768/390）h2「来源与设置」被通用 sr-only 规则隐藏，窄屏设置页无标题。335,844 将规则限定为非设置模式（`.skn_chrome:not(.skn_chrome-settings) .skn_chromeTitle`）；复验 1440/852/768/390 及 390 coarse 均可见 85×24、Row1 返回+h2+刷新无重叠/无溢出，设置内容区块与输入正常，退出回 50 行列表，390 列表 compact 44×44/状态 152/Row1 无重叠保持不变（`settings-h2.json`、`final-settings-390.png`）。
- **390 coarse 首屏 5 整行（6 行相交）**：低于 AC-C2 的 6 行目标（fine 7 行达标）。这是 44px 触控命中与 390×900 高度的权衡，前端/设计标为已知 P2，不阻塞；建议后续迭代压缩 Row1/Row2 或在 AC-C2 注明 coarse 例外。
- 390 Tab 实测 5 次（优于 spec 的 6 次目标，非缺陷）；建议 `ui-page`/E2E 或 spec 把 390 顺序同步为「紧凑全选→筛选→行复选→名称→开关（5 次）」，避免测试断言与实际不符。
- 告警弹层默认状态仅 1 条，方向键/Home/End 多项跳转与 N=0 隐藏由单测/E2E 覆盖；N=0 未在本次浏览器脚本中成功构造（state 拦截未命中，不影响结论）。
- 冲突/MCP 切回技能页后状态/筛选保持、AC-C14 亮/暗截图复核由 QA E2E 覆盖；本次验证工具带内容与设置往返。
- 顶栏专项新增 P2：① 390 coarse 首屏 5 行（见上）；② 清除筛选按钮缺 `aria-label` 属性（文本可访问名「清除筛选」正常；ui-designer 最终视觉复验 335,818：P0=0/P1=0/P2=2，记录 `.sandbox/reports/skills-chrome/final-visual-review.md`）；§6 的 P2 backlog（单字高亮噪声、部分失败通知通用文案、冲突徽章、行高 81px、名称按钮触控目标、健康标题措辞、详情“查看冲突”对齐、390 设置来源行偏挤）仍不阻塞。

**最终结论（335,844 B @ 2026-12-27 10:01:29 最终顶栏冻结构建）：通过，可交付用户体验。** 顶栏 AC-C1..C15 全过（含 AC-C9/C11 修复、AC-C15 H1 硬检查、设计复验 390 P1 修复复验：compact 44×44、Row3 状态 152/140 可读、Row1 无重叠、无溢出；设置模式 h2 在 1440/852/768/390+coarse 可见 85×24、Row1 无重叠/溢出）；无 P0/P1；P1-1/P1-2 保持关闭；关键回归无退化；剩余 P2（含 390 coarse 首屏 5 行、清除筛选按钮缺 aria-label 属性）进 backlog。

## 10. 1.15.0 P2 收敛与最终验收（冻结 337,762 B @ 2026-12-27 10:41:46）

> 用户确认「把剩余问题收敛了，发布一个新版本」+ 反馈「左边小方框太丑了」（`.sandbox/reports/checkbox/user-ugly-crop.webp`）；版本 **1.15.0**（2026-12-27）。**最终冻结构建：`lib/client.js` 337,762 B @ 2026-12-27 10:41:46**，sha256 `a31c8d07c738453010cbe055269e6e9f7dea8e9b43ec7aa72de7d3ac80b36068`；`package.json` 1.15.0；README 56/88/865→1.15.0 + Versioning；CHANGELOG `## [1.15.0]` 唯一、历史行已加；`node test/version-check.mjs` **21/21**；`node scripts/build-client.mjs --check` up to date。范围/P2 处置/发布说明/commit 粒度/发布清单见 `docs/design/release-1.15.0.md`（276 行）。

- **已修（保留证据）**：单字高亮（≥2 字符）、健康标题「已跳过」、`pages=[]` 文案、`nearer-layer` 本地化、checkHit 28/44 与名称按钮 coarse 44、设置窄屏 h2、390 紧凑全选 44×44 与 Row1 无重叠（§9）。
- **本轮修（冻结版已复验）**：自定义复选框（`docs/design/checkbox-restyle.md` 184 行；compact `> span:not(.skn_checkBox)`）；alertsOpen N→0；`/` 避让；设置初始焦点；清除筛选 3 处显式 `aria-label`（FilterButton 已有，不动）；部分失败通知去 generic；冲突徽章三态（新增 `conflicts.needsPolicy`「需调整策略」/「Policy change needed」）；详情「查看冲突」对齐；删除 `selecting`、CSS 去重（7 场景 `metrics-pre/post-dedupe.json` 逐字节 IDENTICAL）、`deriveSkillsView` 3→1 共享；390 coarse 首屏 padding 10→8。
- **接受（不阻塞）**：行高 83px（首行 82.5 亚像素观察项）；390 设置来源行（`p2-probe.json`：3 行无溢出/无重叠、间距 4/8px、coarse 44×44）；390×844 coarse 首屏 5 行（390×900 已 6 整行）。观察项：CSS 1.5px 边框 Blink 计算取整 1px（designer，不阻断）。

### 10.1 PM 独立验收（冻结 337,762，只读 + 路由 mock；`release-1150-pm.json`、`p2-verify-337762.json`、`p2-hit-check`）

- **复选框**：`.skn_checkBox` 18×18、圆角 5px、`label.skn_checkHit` 28×28；compact 44×44（box 18×18、文字隐藏）；coarse 可见行复选 50/50 均 44×44（表头隐藏）；Space → 选中且表头 `aria-checked=mixed` + `indeterminate=true`；只读 `disabled` + opacity 0.5 + 点击无效；亮/暗/选中行截图目检通过（`1440-light-checkbox-crop.png`、`1440-dark-checked-crop.png`、`compare-*`）；行高 1440 82.5/63/83、390 fine 90/91/117、coarse 106/107/133 未改；0 硬编码颜色。ui-designer 复验 **P0=0/P1=0**（观察项 2 不阻断）。
- **P2 修复**：N→0（打开弹层→刷新至 0：按钮/菜单均 0；恢复 N>0：按钮 1、菜单 0、`aria-expanded=false`）；`/`（弹层打开保持 `skn-alert-item-0`；390 面板打开保持 `skn-filters-panel-category`；关闭后聚焦 `skn-skills-search`）；设置焦点（1440/390 进入 active=`skn-settings-back`、h2 85×24；返回 active=`skn-settings-trigger`、50 行）；清除筛选 aria（工具栏 1 + 空态 2 个 `[data-skn-clear-filters]`、390 面板 `[data-skn-filters-clear]` 均「清除筛选」；FilterButton「筛选」/「筛选，1 项生效」）；通知（全拒绝 bulk：`⚠ 已关闭 0 个，2 个失败 技术详情 ×`，`hasGeneric=false`、技术详情在、apply 1 次 mock）；徽章（baseline 可解决/ok/按钮 1；policy=error 需调整策略/muted/按钮 0；unresolvable 与 external 本插件无法改变/muted/按钮 0）；详情对齐（pX=btnX=textLeft=436、offset 0、btnW=52=scrollWidth、padding `2px 4px 2px 0px`、container flex-start）；只读（行列 disabled、opacity 0.5、点击不选中）。
- **布局/回归**：390×900 coarse **6 整行**（第 6 行底 885、行高 106/107/133、表顶 170、44px 命中 7/7 + 50 可见行 44×44、docSW=390）；390×844 coarse 5 行；390 fine 7 行（compact 44、状态 152、表顶 154）；1440 11 整行、表顶 128、h1 132×24（sw=cw=132）；MCP 工具带「全部服务器 4 已连接 2 需要关注 1 已关闭 1 4 个服务器」；consoleErrors 0 / pageErrors 0；全 mock、`/state` 未写入。
- **未由 PM 重测（QA E2E 覆盖）**：768×900 8 行、852 设置页（frontend/designer 报告未变）。

### 10.2 结论与剩余

- **最终结论：通过，可交付用户体验（1.15.0，冻结 `lib/client.js` 337,762 B @ 2026-12-27 10:41:46）。** 无 P0/P1；P2 修复与自定义复选框独立实测通过；`version-check` 21/21、`build --check` up to date；接受/观察项不阻塞。
- **发布门（不属 PM 任务，由 lead 依门禁签收）**：QA task-28 最终门禁/E2E（frontend 报告 ui-page 787/787、selectors 224、i18n 18、panel-api 16、client 36/36、all.mjs 24 suites failed=0/blocked=1、behavior 33/33）；评审 task-29 `docs/design/release-1.15.0-review.md`；task-30 rebase/5 提交/tag v1.15.0/推送/npm；task-31 沙箱 1.15.0 部署（仅 .sandbox，3080 不动）。
- **证据**：`.sandbox/reports/skills-chrome/`（`release-1150-pm.json`、`p2-verify-337762.json`、`p2-hit-check`、`final-detail-conflict-337762.png`）；`.sandbox/reports/task27/`（`behavior-checks.json`、`metrics-pre/post-dedupe.json`、1440/390 light/dark/coarse 截图）；`.sandbox/reports/checkbox/`（`checkbox-review.md`、before/after、compare 11 张）；发布文档 `docs/design/release-1.15.0.md` §9。

*验收结束。*