# UI/UX 审核复验记录（ui-review-recheck）

> 复验人：ui-designer · 时间：2026-12-26 12:30–12:38 · 对象：`http://100.64.0.9:3090/` 上 frontend-arch 最终重建版 `lib/client.js`（12:33:32，203,230B，`scripts/build-client.mjs`）
> 依据：`docs/design/ui-review.md` §7 复验计划与 §4 必须修清单；同一浏览器证据口径（Chromium `/usr/bin/chromium` + playwright-core，1440×900，`zh-CN`，cookie 登录来自 `.sandbox/run/signin-url.txt`，每轮新开浏览器上下文加载最新客户端）。
> 证据：`.sandbox/reports/ui-review/recheck.json`、`recheck-slash.json`、`recheck-slash2.json`、`recheck-delta.json`、`shots/recheck-*.png`。复验未修改实现代码/测试；**所有 `/apply` 均在 Playwright 路由层 mock，无真实写请求**（`recheck.json totalPosts=2` 为批量+添加 mock；状态未改动）。

## 1. 结论

- **P1 4/4 全部关闭；无回归。** 首轮复验针对 12:27 构建发现的两条边缘（BODY 态按 `/`、批量动作后回焦）在 12:33 最新构建中均已修复并复测通过（`recheck-delta.json`）。
- **建议：可以进入用户体验终验/交付。** 剩余仅 P2 打磨项（见 §3），不含阻塞项。
- 自动化回归：`node test/all.mjs` → 24 suites / 0 failed / 1 blocked（仅 `verify:f44` 环境性：本机 `~/.agents/skills` 非 `~/.hermes/skills` 符号链接）；`node test/ui-page.mjs` → 273/273；frontend-arch 另报 smoke 71/71（`.sandbox/reports/e2e/p1fix-smoke/summary.json`）。

## 2. P1 逐项复验（最终构建 12:33）

| P1 | 复验动作与证据 | 结果 | 状态 |
|---|---|---|---|
| P1-1 批量菜单键盘 | 点「批量…」→ 焦点在首项 `role=menuitem`「启用该分组全部技能」；↓→「关闭该分组全部技能」；End 末项、Home 首项；Esc → 菜单关闭、`aria-expanded=false`、焦点回 `#skn-bulk-trigger-0`（aria「批量操作：（根目录直接层）」）、0 写请求；点击标题外部 → 菜单关闭；End+Enter（mock apply）→ 1 次 `skill.bulk`（names 10、enabled=false）、提示「成功 10 个，失败 0 个」、菜单关闭、**焦点回 trigger**（`recheck-delta.json: bulkAfterAction.active='批量操作：（根目录直接层）'`）。截图 `recheck-menu-open.png` / `recheck-menu-closed.png` / `recheck-bulk-done.png`。 | 焦点进入/移动/选择/Esc 回焦/点外关闭/触发后回焦全部符合；批量期间 trigger 用 aria-disabled 不丢焦点。 | ✅ 关闭 |
| P1-2 删除确认 Esc + 焦点恢复 | MCP 页点 playwright「删除」：确认条出现，默认焦点「取消：playwright」；Esc → 确认条关闭、焦点回 `#skn-remove-playwright`（aria「删除: playwright」）、0 次 `/apply`；点「取消」同样回焦删除按钮；编辑 sandbox-echo → 取消 → 回焦「编辑: sandbox-echo」；添加 → 取消 → 回焦「添加服务器」；导入 → 取消 → 回焦「导入 JSON」；**Esc 关闭打开的 Add/Edit/Import 并回焦对应触发按钮**（`recheck-delta.json: addEsc/editEsc/importEsc`，表单均已关闭）；以上无写请求。截图 `recheck-confirm-esc.png`。 | 全部符合 §8.7；未误发 `mcp.remove`。 | ✅ 关闭 |
| P1-3 `/` 与 Ctrl/Cmd+Enter | **Ctrl+Enter**：添加表单填 name=`recheck-ctrl`、command=`node`，Control+Enter（mock apply）→ 1 次 `mcp.add`、表单关闭、提示「已生效 — recheck-ctrl」，截图 `recheck-ctrl-enter.png`；Config 字段 Ctrl+Enter 已由源码实现（未单独实测）。**`/`**：从 BODY（点击页面标题后）按 `/` → 聚焦 `#skn-skills-search`（aria 搜索技能）；切到 MCP tab 后从 BODY 按 `/` → 聚焦 `#skn-mcp-search`（aria 搜索服务器）；焦点在 tab/刷新/组头时同样正确；输入框内输入 `x/y`、`a/b` 不被劫持（value 保留、焦点仍在输入框）。 | 最终构建已覆盖 BODY/宿主外壳场景；`/` 与 Ctrl/Cmd+Enter 均生效且不劫持输入。 | ✅ 关闭 |
| P1-4 chevron 方向 | 折叠分组（aria-expanded=false）：computed transform `matrix(0,-1,1,0,0,0)`（rotate -90°，▾ 指向右/折叠态）；展开：`matrix(1,0,0,1,0,0)`（指向下/展开态）；行 chevron 同样（折叠 -90° → 展开 identity）。截图 `recheck-group-open.png`。 | 视觉方向与 aria-expanded 一致（折叠向右、展开向下），分组与行统一。 | ✅ 关闭 |

## 3. 残留问题（均为 P2，不阻断交付）

**本轮新增两条已关闭**：R-1「BODY 态 `/` 无效」与 R-2「批量动作后焦点落 body」均在 12:33 构建中修复并复测通过（`recheck-delta.json`）。

| ID | 问题 | 状态/证据 | 建议 |
|---|---|---|---|
| P2-3 | 批量菜单项顺序固定「启用」在前，全启用分组这是 no-op 主操作 | 未改：`menuItems=['启用该分组全部技能','关闭该分组全部技能']`（`recheck.json`） | 按当前分组状态排序/隐藏 no-op 项，默认全启用时把「关闭…」置前。 |
| P2-5 | 未知页面 id 的 tab 显示原始 i18n key（`page.foo`） | 未改（源码 `PanelPage.js:299` 直接 `t(page.labelKey)`）；空态文案/返回正常 | 字典缺失时回退 id 或新增 `page.unknownLabel`。 |
| P2-6 | 空态图标 `▢` 像未勾选复选框/tofu | 未改（`EmptyState icon='▢'`） | 换语义化 SVG 或省略图标。 |
| P2-10 | 展开的工具区头重复计数（meta 已显示「2 个工具」） | 未改：`toolHead='已注册工具 2 个工具'`（`recheck.json`） | 默认只留标题，仅渐进/过滤时追加 `mcp.tools.showing`。 |
| P2-11 | 触控命中区未达设计目标（switch 44×32、复制 24×24；粗指针未复测） | 未复测/未改（保持记录） | 仅 `pointer:coarse` 提升 switch 命中高度 44、复制 32–36、行按钮 36–40。 |
| P2-12 | `aria-controls` 指向折叠态未渲染的节点 | 未复测/未改（保持记录） | 折叠态去掉 aria-controls 或始终渲染 hidden 容器。 |
| P2-13 | 标题层级跳级（可见 H3 页面标题 → H4 入口卡） | 未改 | 页面标题 h1/h2、区块 h2/h3 统一层级。 |
| P2-14 | 细节文案/宽度（未生效徽章与状态行短语重复；入口 select 830px 偏宽；配置区「查看冲突」链接对齐等） | 未改 | 可随迭代打磨。 |

**已修复确认（本轮 P2）**：P2-1 配置布尔项重复文案（`configBool=['重置','包含隐藏目录']` 单次）；P2-2 添加表单 pristine 不再报错（`addPristine.invalid=[]`）；P2-4 首次加载失败聚焦错误卡（源码 `errorRef` + tabIndex=-1）；P2-8 冲突路径独占一行、provider+复制同组；P2-9 MCP facts 跳过空值（无「工作目录」空行）、失败行 facts 状态「连接失败」与徽章一致。

## 4. 回归与稳定性检查

- **自动化**：`node test/all.mjs` → `SUMMARY suites=24 failed=0 blocked=1 skipped=0`；唯一 blocked 为 `verify:f44`（环境性，非本轮改动）；`node test/ui-page.mjs` → 273/273 checks passed（含新增的删除确认回焦、空工作目录不渲染、ghost/failed facts 状态、Esc 等用例）。
- **实时页**：初始面板 2 tab/2 tabpanel、分组折叠→展开、行展开、MCP 展开、添加/编辑/导入表单打开/取消/Esc、删除确认与 Esc/取消、批量菜单全键盘路径均实测；`recheck.json`/`recheck-delta.json` 的 `errors=[]`（无 console error/pageerror）；390×844 下 `docSW=vw=390`、可见控件裁切 0（`recheck-390-mcp.png`）。
- **写安全**：两轮复验所有 `/apply` 均为路由 mock（`recheck.json totalPosts=2`；`recheck-delta.json` 仅批量 mock 1 次），未真实写入；真实状态仍为 34 技能 / 4 MCP server，可正常读取。
- **限制**：重新注册、导入提交、ErrorBoundary、120 工具渐进、139 技能性能、粗指针命中区未手动重放（依赖单测/QA E2E）；Config 字段 Ctrl+Enter 仅源码确认，未单独键盘实测；`/` 在存在菜单/表单弹层时的优先级由源码确认（不劫持输入框）。

## 5. 交付判断

- **4 项 P1 全部关闭，无回归，剩余仅 P2 打磨项。建议进入用户体验终验/交付。**
- 若继续打磨，优先 P2-3（菜单排序）、P2-5（未知页标签）、P2-10（工具区重复计数）、R-1/R-2 已闭环无需再动。

