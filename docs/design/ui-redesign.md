# 技能与 MCP 管理页 UI/UX 重构设计（ui-redesign）

> 版本 v1 · 作者：ui-designer（task-2）· 日期：2026-12-26
> 对象：`@lstions/dsh-skill-mcp-panel@1.14.0` × DeepSeek Harness `0.4.0-alpha.1`
> 范围：只做设计，不改实现代码。实现分工见 `docs/design/frontend-architecture.md`（frontend-arch）与 `docs/design/backend-redesign.md`（backend-arch）。

## 0. 输入、环境与证据

- 需求：`docs/requirements.md`（F1–F8、N1–N6）、`docs/copy-zh-en.md`（设计时页面字典 141 键/语种；最终实现 264，见 §9.3/§15）、`docs/acceptance.md` §13（用户反馈的两条 MCP 问题）。
- 代码：`lib/client.js`（2498 行，含 CSS 15–165、locale、页面组件）、`lib/contract.js`、`lib/state.js`、`lib/mcp.js`、`test/ui-page.mjs`。
- 宿主设计：`packages/client/ui-theme/src/styles/design-platform.css`（`--dsw-alias-*` 亮/暗）、`base.css`（radius/motion）、`gradient-shadow-text.css`（elevation/shadow）、`ui-primitives`（Button/Input/Checkbox/Switch/Modal）。
- 实机观察（只读，未产生任何 `/apply` 请求）：沙箱实例 `http://100.64.0.9:3090/`，DSH `0.4.0-alpha.1-e018ed8`，插件 1.14.0，34 个技能/5 分类/1 冲突/4 个 MCP server；1440×900 与 390×844 亮色、1600×1000 亮/暗基线。
- 基线截图（sandbox 产出）：`.sandbox/evidence/baseline/`（`skills-light-1600x1000.png`、`skills-dark-1600x1000.png`、`mcp-light-1600x1000.png`、`mcp-dark-expanded-sandbox-echo.png`、`entry-plugins-tab-light-1600x1000.png`、`entry-plugin-detail-light-1600x1000.png`、`ui-metrics.json` 等）；本设计另做了 390/820 宽度的只读检查（/tmp/ui-shots，未入库）。
- 真实规模口径：需求文档记录本机真实树 139 技能 / 24 分类（沙箱 fixture 为 34 技能）。

## 1. 核心决策摘要（给 lead 与实现方）

| # | 决策 | 结论 |
|---|---|---|
| D1 | 视觉方向 | DSH 原生：沿用宿主 plugin-manager 的 960px 内容列、下划线式标签、0.5px 发丝边框、`--dsw-radius-*`、`--dsw-elevation-*`；所有颜色只用 `--dsw-alias-*` 或 `color-mix(alias)`；CSS 仍单 `<style data-plugin-css>` 注入、`skn_` 前缀（`test/client.mjs` 断言恰好 1 个 style 标签）。 |
| D2 | 顶层导航 | 主标签继续完全由宿主页面目录 `pages` 驱动（现有 `skills`/`mcp` 两个页面组件，role=tab 共 2 个）；Skills 页内新增 `<nav>` 子导航：技能清单 / 冲突 / 发现配置。子导航不用 `role=tab/tabpanel`，用按钮 + `aria-current`（保住现有 tab 计数与 test 1b/1d）。 |
| D3 | 配置归属 | 发现配置在 Skills 子导航内；当目录不含 `skills`（仅 mcp、仅未知页、`pages=[]`）时，在主内容之后、入口卡片之前渲染独立「发现配置」卡片（`page.section.config` + `config.fallbackHint`）。入口「入口与外观」卡片永远渲染。 |
| D4 | 深链 | v1 不改 `location.hash`、不监听 `hashchange`；用 `sessionStorage('skn.ui.v1')` 做会话内保持 + 页内动作深链（查看冲突 / 调整根目录顺序 / 清除筛选）。 |
| D5 | MCP 删除 | 两步行内确认（非 `window.confirm`、非 portal）：首点 Remove 不发请求；行头变确认条，默认焦点 Cancel，Escape 取消并还原焦点；再点确认按钮才发 `mcp.remove`。改 test 20/20b。 |
| D6 | 新增/编辑保留 | Add/Edit 表单在请求返回前不关闭；仅 `applied`/`restart-required`/`unchanged` 关闭并清空；`refused`/HTTP 错误保留输入并把焦点移到表单内错误条。Import 保持现有约定（18/18b 不改）。 |
| D7 | 开关实现 | 保留 `<input type="checkbox" role="switch">`（保住 test 的所有 `inputs(role=switch)`/`props.checked`/`onChange` 断言），只替换视觉为 Host Switch 36×20（`appearance:none` + 视觉 track/thumb 兄弟节点），命中区 ≥44×44。 |
| D8 | 批量操作 | 技能分组头 = 展开按钮 + 「批量」菜单按钮（`aria-haspopup=menu`），菜单两项「启用本组全部 / 关闭本组全部」，走 `skill.bulk` 一次写入；结果用 `skills.bulk.result`。不引入 role=switch 的分组三态开关。 |
| D9 | 工具列表 | 保留 `.skn_toolList` 独立限高 300px；>10 个工具显示过滤输入；>20 个初始渲染 20 条，每次「显示更多（剩余 N 个）」+40 条；过滤时显示全部匹配。头部主文案仍是 `mcp.tools.count`，仅渐进/过滤时追加 `mcp.tools.showing`。 |
| D10 | 异常与反馈 | 通知条仍渲染在页面 React 树内（放页面头部下方 sticky，不放 portal），保住 test 5/9/13/20c 的文本断言；错误用 `role=alert`（assertive），成功用 `role=status`（polite）；不乐观更新服务端状态；409 自动重读重试一次；网络写失败不盲目重试，先重读 `/state` 对账。 |
| D11 | 文案 | 现有 141 个页面键**文本全部不改**（保住精确断言），新增键按域扩展并两语成对；`docs/copy-zh-en.md` 顶部 141 正确、第 179 行「139」为陈旧数字，需一并改为最终总数 **264**（实现新增 123 键，其中 5 个为 detailCode 扩展键，见 §9.3/§15）；legacy card 40 键保留。 |
| D12 | 响应式 | 容器查询：page 根 `container: skn-page / inline-size`；≥721 宽版、≤720 紧凑、≤500 窄版；viewport ≤767 时 panel 内边距降到 20px；粗指针输入 16px、按钮/开关命中区 ≥44px。 |

## 2. 现状审计与问题清单

### 2.1 审计口径

以下行号均指 `dsh-skill-mcp-panel/lib/client.js`（除非另注）。截图证据路径相对 `.sandbox/evidence/baseline/`。问题按 P0（错误决策/数据丢失/不可逆风险）、P1（核心效率/可理解性）、P2（打磨）分级。

### 2.2 问题清单

| ID | 级别 | 问题与证据 | 影响 | 本设计对应 |
|---|---|---|---|---|
| I-01 | P0 | **MCP 删除一键直删，无确认、无撤销**：行头 Remove 的 `onClick: () => onRemove(server)`（1441–1453）直接触发 `mcp.remove`（1783–1786）；`mcp.confirmRemove` 键在字典中存在但全文件 0 次引用；test 20b 还断言「点一次 Remove 就发 mcp.remove」（1186–1189）。密钥在 state 里是掩码，删掉后无法靠界面还原原配置。 | 误点即永久丢失服务器声明、备注与工具，且不可恢复。 | §7 F-06、§8.4、D5、§8.9 |
| I-02 | P0 | **只读部署交互不一致**：`writable=false` 时配置字段禁用（2241）、MCP 开关直接**不渲染**（1465–1474）、添加/导入按钮隐藏（2108–2109），但技能开关仍可点（`SkillRow` 只收 `busy`，2012；switch 只 `disabled: busy`，924），点击必然被宿主拒绝；入口位置与配置都禁用。 | 用户在只读宿主上仍能改技能开关，得到拒绝；MCP 开关凭空消失而非说明原因。 | §5.9、§7 F-05、§10 |
| I-03 | P0 | **写失败/被拒时表单先关闭，输入丢失**：新增提交前 `setAddingServer(false); setNewServerName('')`（2141–2142）；编辑的 `onSubmit` 先 `setEditing(false)` 再 `onConfigure`（1503–1504）；配置字段 `commit()` 先 `setDraft(undefined)` 再写（953–954）。HTTP 错误/拒绝后用户需重新输入。Import 反而保留了输入（1828）。 | 命令写错被 PATH 预检拒绝、凭据未配置被拒时，整份 MCP 配置（args/env/headers/URL）都要重填。 | §7 F-02/F-03、§8.4、D6 |
| I-04 | P0 | **编辑 MCP 会静默丢失高级配置键**：`McpServerForm.submit` 只构造 `transport` 与 transport 字段 + note（1091–1106）；`toolCallTimeoutMs`、`failOnStartupError`、`reconnect`、`expandTemplates` 未预填也未回传。宿主 `normalizeConfig` 对 `mcp.configure` 是**全量替换**（backend-redesign §3.4/§4.9 已确认），导入时写入的这些键会在一次「改备注再保存」后消失。`mcp.field.timeout`/`mcp.field.failOnStartup` 键存在但 0 引用。 | 数据丢失且无提示；凭据模板靠 `expandTemplates=true` 才能工作，丢失后模板会被字面发出去。 | §6.2、§8.4、§9.3、D6 |
| I-05 | P0 | **窄容器布局崩坏**：`@media` 只有一条粗指针字号（84）；`.skn_pagePanel` 固定 `padding:28px 40px 80px` 与 `max-width:920px`（60）；MCP 行头 4 个按钮 + 16px 开关全部 `flex-wrap`（109–113）。390px 实测：刷新按钮被压成竖排「刷/新」，MCP 开关独自掉到下一行、与服务器名分离，工具名在 60px 列里逐词断行（tools 4 行）。 | 移动/窄侧栏不可用，操作与对象失去关联。 | §10、§5.6、§5.2 |
| I-06 | P1 | **信息架构：冲突与发现配置没有位置**：页面只有「技能 / MCP」两个 tab（1920–1940），但冲突与发现配置作为 `<h4>` 区块塞在 Skills 面板内（1954–2065、2224–2246），MCP 面板又出现「入口位置」（2251–2273）；在 MCP tab 下发现配置不可见；标题在同屏重复出现两次「技能」（tab + 区块）。 | 用户不知道冲突/配置属于哪一页；配置入口在 MCP 页脚突然出现，层级混乱。 | §5.1、§5.2、D2/D3 |
| I-07 | P1 | **`plugins.tab` / `detail` / `settings` 上搜索框与根目录下拉被拉成整行**：基础 `.skn_input{width:100%}`（35）；只有 `.skn_pagePanel .skn_filters` 里覆盖了 flex/max-width（72–73）。1600px 的 tab 表面实测搜索框 956px、下拉 956px，计数被挤到第三行（`entry-plugins-tab-light-1600x1000.png`、08 截图）。 | 三个非 panel 入口的首屏控件占用大量纵向空间，与宿主 960px 版式不协调。 | §5.2、§6.2 |
| I-08 | P1 | **发现配置是 10 个字段平铺的一张长表单**：无分组、无字段内校验反馈（`commit` 对空数字 `Number('')=0` 会尝试提交、非数字直接静默回退，964；没有使用 `min/max` 校验）；`config.rootsMissing`/`roots` 状态（`exists`/`skillCount`）与 `state.errors` 未在根目录字段附近呈现；`config.rootsHint`/`rootsMissing` 0 引用。 | 页面总高 1882px；错误只在页顶以英文出现，改错要来回滚动；根目录是否存在不直观。 | §5.7、§8.5、§6.2 |
| I-09 | P1 | **未读到的信息**：`resolvable` 已由后端计算但 UI 未显示 `conflicts.resolvable/unresolvable`；`skills.disabledCount/ineffectiveCount`、`skills.bulk.*`、`mcp.count`、`conflicts.count`、`mcp.target`、`mcp.nameInvalid/nameDuplicate`、`error.load/unavailable`、`status.working/stale/staleRetry`、`skills.state.ineffective` 共 26 个页面键在源码中 0 引用。 | 已存在的后端能力与文案没有被用上：无批量开关、无未生效筛选、无冲突可解性、无 409 提示、无名称即时校验。 | §5.4–5.7、§9.1 |
| I-10 | P1 | **展开 MCP 后看不到配置事实**：`configEntries` 只要 `env`/`headers` 存在（宿主对所有 stdio 都返回空对象 `{}`）就只取这两个字典（1359–1362），于是 `command/args/cwd/url` 全部被跳过；实测展开 bing-search 只显示工具列表 + 一行「已隐藏（保存时保留原值）」，没有任何配置事实。 | 用户无法在列表里核对命令、URL、超时、凭据引用，只能点编辑。 | §5.6、§6.2、§9.1 |
| I-11 | P1 | **「已隐藏（保存时保留原值）」恒常显示**（1556）：即使该行没有任何掩码值（sandbox-echo、bing-search 均无密钥）也显示；同时真正的掩码字段没有就地标记。 | 误导用户以为配置里有密钥；噪音。 | §5.6、§6.2 |
| I-12 | P1 | **MCP 状态语义弱**：行内只显示「N 个工具 / 无工具」+ 原始英文 `状态: active`（1488–1490）；phase 可能是 `pending/loading/active/failed/unloading/null`（`lib/mcp.js:143–150`），失败/未连接/待重启没有状态色与恢复引导；broken-fixture（phase=null、已启用、0 工具）与健康但无工具的服务器看起来一样。 | 排障者看不出「没连上」还是「连上但没工具」；restart-required 结果无法在行上持续可见。 | §5.6、§7 F-07/F-08、§8.4 |
| I-13 | P1 | **契约可见性**：`SkillRow` 用 16px 原生 checkbox（102、919–927），无 focus-visible 样式（`.skn_switch` 仅 accent-color）；`.skn_button` 没有 focus-visible 样式（46–49，只有 groupHead/rowToggle/input 有）；按钮小号 28px、reset 是 12px 纯文字、组头 35px；`role=status` 的通知用于错误（1899）；load 失败时整页只剩错误+重试，标题/刷新消失（1840–1847）；`state.errors` 列表无 role/aria-live（1911–1917）；tab 无 `aria-controls`/键盘方向键（`ui-metrics.json`：tabs controls=null；tabs 8 个无名字可聚焦元素里含 group 内控件）。 | 键盘/读屏可用性弱；错误播报不可靠；与 Host Switch/Checkbox 视觉不一致。 | §6.3、§10、D7 |
| I-14 | P1 | **技能列表效率**：组头无展开指示（只是文字+计数，2000–2006）；无批量开关；无状态筛选/已关闭/未生效计数；搜索只匹配 name/description（不匹配 category/provider/path）；搜索或根筛选激活时组强制展开且用户点组头无效（1992：`open = openGroups[cat] === true || query !== '' || root !== ''`，但点击仍改 openGroups）；无展开全部/收起全部；筛选/折叠不持久化；没有 Escape 清搜索；长描述使行高 72px（02 截图），139 技能打开一组就很长。 | 139 技能规模下「找到并关掉一组技能」路径冗长；过滤态行为自相矛盾。 | §5.4、§8.2/8.3、§11 |
| I-15 | P2 | **冲突区可操作性弱**：无冲突搜索；不显示 `resolvable`；不显示每个文件在根顺序中的位置；长路径用 mono 12px 直接铺在行内（02 截图）；空态只有一句话（empty.conflicts），没有可做的下一步；策略说明重复且不可直达配置。 | 排障者看完仍不知道「能不能改、怎么改」。 | §5.5、§6.7、§8.3 |
| I-16 | P2 | **MCP 工具列表**：头部「已注册工具」+「2 个工具」重复计数，行 meta 再显示一次 `2 个工具`（1480–1490、1518–1533）；工具名与描述是两列 flex，长名 `mcp__bing-search__crawl_webpage` 被压成两行，390px 时压到 4 行；无工具过滤、无复制；120 工具时 120 个 DOM 节点全渲染。 | 工具多时难查、难复制；重复信息占空间。 | §5.6、§6.9、D9 |
| I-17 | P2 | **页头动作重复/错位**：`plugins.tab` 与 `detail` 表面宿主顶部已有「刷新」，插件页内又有一个「刷新」文本按钮（08/09 截图）；detail 表面 section 内再嵌一层 tabs（设置/概述 + 技能/MCP）；`settings.plugins.tab` 无 max-width 约束。 | 同级两个同名刷新按钮；多层 tab 无视觉区分。 | §5.2、§6.1 |
| I-18 | P2 | **文案/文档卫生**：`docs/copy-zh-en.md` 第 5 行写「各 141 个键」（正确），第 179 行仍写「必须各含以下 139 个键」（陈旧）；`mcp.import.placeholder` 在表中写「见实现」；部分错误 detail/phase 是英文原文直接混排在中文界面（如 `状态: active`、`HTTP 500`、`Refused: ...`）。 | 文档计数自相矛盾；中文界面中英混排。 | §9.1、§9.3、§7 |

### 2.3 现状关键数字（实测）

- 面板页总高 1882px（1440×900），首屏只能看到配置区开头；`plugins.tab` 高 1718px；插件详情页含本区块后整页 2571px。
- 技能行 72px（长描述），组头 35px；5 个分组；24 分类（真实树 139 技能时）仅组头即约 35×24 = 840px。
- MCP 行头：4 个文本按钮（重新注册工具/编辑/删除/展开分组）+ 1 个 16px 原生 checkbox；按钮高 28px、字 12px。
- tab 表面搜索框/下拉宽 956px（1600 视口）；panel 表面被限制为 360px/280px。
- 页字典：UI_EN/UI_ZH 各 141 键且集合相等；legacy card 各 40 键；合并后 181 键/语种；页面键中 26 个 0 引用（I-09）。

## 3. 设计目标与原则

1. **DSH 原生感**：结构与节奏对齐宿主 plugin-manager：960px 内容列、28px 顶部内边距、下划线式 tab（15px，active 500 + 2px `label-primary` 下划线）、0.5px 发丝边框、Host 的按钮/输入/checkbox/switch 尺寸与圆角。不引入新 UI 依赖、图标库或字体。
2. **信息密度与可扫读**：分组默认折叠；行内先给「名称 + 状态」，细节按需展开；次要操作弱化为小号描边/幽灵按钮；同一信息只出现一次（去掉重复标题、重复工具计数、重复「刷新」）。
3. **低认知负担**：主标签只表达「Skills / MCP」；冲突与配置收进 Skills 子导航；MCP 状态用「已连接 / 连接中 / 连接失败 / 未连接 / 待重启 / 已关闭」直白词，不再裸露 `active/pending`。
4. **可恢复性优先**：任何失败都保留用户输入、给出原因 + 下一步 + 是否可重试；破坏性操作（删除）必须确认；`restart-required` 与「未生效」绝不读作成功；只读部署统一禁用并解释。
5. **效率**：搜索即时无防抖；筛选/折叠/子视图会话内记住；行内动作常显；批量开关一次写入；键盘 `/`、Escape、Ctrl/Cmd+Enter、方向键操作 tabs；焦点管理可预期。
6. **可落地**：全部映射到当前 `lib/client.js` 单文件组件与 `lib/contract.js` 现有字段；后端可选增补（`detailCode/detailParams`、`lastError`）在 §14 标注，不阻塞实现；与现有 `test/ui-page.mjs` 契约逐条标注保持/变更（§8.9）。

## 4. 视觉系统（仅 Host token）

### 4.1 Token 映射表

亮/暗由宿主 `body[data-ds-dark-theme]` 自动翻转；组件 CSS 不得出现 hex/rgb/命名色/`--dsw-static-*`，只用下表 alias 或 `color-mix(in srgb, alias …)`。

| 语义角色 | Token / 派生 | 亮色实测语义 | 暗色实测语义 |
|---|---|---|---|
| 页面底色 | 透明（继承 `--dsw-alias-bg-base`） | 白 | 近黑 `#151517` |
| 卡片面（MCP 卡片、冲突卡、表单卡） | `--dsw-alias-bg-layer-2` | 白 | `#2c2c2e` |
| 分组头/次级面/Toast 内嵌块/徽章底 | `--dsw-alias-bg-module-platform` | `#f5f6f7` | `#353638` |
| 输入/只读框底 | `--dsw-alias-bg-layer-1`；只读用 `bg-module-platform` | 白 | `#232324` |
| 卡片/输入/分隔边框 | 卡片 `--dsw-alias-border-l3`；输入 `--dsw-alias-border-l4`；行内分隔 `--dsw-alias-border-l1/l2` | 黑 12–16% | 白 16–20% |
| 主文字 | `--dsw-alias-label-primary` | `#0f1115` | `#f9fafb` |
| 次文字/说明/hint | `--dsw-alias-label-secondary`（**不用 tertiary 承载正文提示**） | `#61666b` | `#cfd3d6` |
| 装饰图标/chevron/占位符可选 | `--dsw-alias-label-tertiary`（仅非必要信息） | `#81858c`（3.71:1，不用于正文） | `#adb2b8` |
| 主按钮 | 底 `--dsw-alias-button-primary-fill`，hover `--dsw-alias-button-primary-hover`，字 `--dsw-alias-label-primary-foreground` | 黑底白字 | 近白底近黑字 |
| 次按钮/幽灵 | 透明 + inset 0.5px `--dsw-alias-border-l3`；hover `--dsw-alias-interactive-bg-hover`；active `--dsw-alias-interactive-bg-active` | — | — |
| 危险按钮 | 文字 semantic 混色（见 4.3），描边色 `color-mix(in srgb, var(--dsw-alias-state-error-primary) 30%, transparent)`，hover 底 `--dsw-alias-interactive-bg-hover-danger` | — | — |
| 强调/选中/焦点 | 焦点环 `--dsw-alias-state-business-primary` + `--dsw-focus-ring-width`(2px)；active tab 下划线 `--dsw-alias-label-primary`；链接 `--dsw-alias-link` | 蓝环 / 黑下划线 | 浅蓝环 / 白下划线 |
| 信息/业务 | `--dsw-alias-state-business-primary`、`--dsw-alias-state-business-tertiary` | 蓝 | 浅蓝 |
| 成功 | `--dsw-alias-state-success-primary`（图标/边/点）；文字混色见 4.3 | 绿 | 绿 |
| 警告 | `--dsw-alias-state-warn-primary`；`--dsw-alias-state-warn-label` 仅暗色可读（亮色 2.79:1） | 琥珀 | 琥珀 |
| 错误 | `--dsw-alias-state-error-primary` / `--dsw-alias-state-error-secondary` | 红 | 浅红 |
| 完成/中性 | `--dsw-alias-state-done-primary`（冲突/完成不用）；中性状态用 label-secondary + bg-module-platform | — | — |
| 遮罩 | `--dsw-alias-bg-mask-1`（确认/浮层） | — | — |
| 浮层/Toast | `--dsw-alias-bg-layer-2` + `--dsw-elevation-prominent`；真 toast 可用 `--dsw-alias-toast-bg/label/action` | — | — |
| Skeleton | `--dsw-alias-bg-skeleton` | 黑 4% | 白 8% |
| 代码/路径 | 底 `--dsw-alias-bg-module-platform`，字 `--dsw-alias-label-secondary`，mono 12/18；暗色同样成立 | — | — |
| 开关轨道 | off: `--dsw-alias-border-l3`；on: `--dsw-alias-brand-primary`；thumb on: `--dsw-alias-label-primary-foreground`；thumb off: `--dsw-alias-switch-thumb`（Host Switch 原样） | — | — |
| 阴影/高度 | 卡片无阴影仅描边；sticky 条无阴影（仅底边）；菜单/确认浮层/Toast 用 `--dsw-elevation-prominent`；对话框用 `--dsw-elevation-prominent` + radius-panel | — | — |

### 4.2 阶梯（本地非颜色变量可定义在 `.skn_page` 上）

- **间距**：4（图标-文字、徽章内） / 8（控件间、行内） / 12（卡片内元素、按钮组） / 16（卡片 padding、块间） / 20（区块之间、panel gap） / 24（子视图/大区块） / 32（detail 分节、空态与内容分离）。行 padding：8px 12px（紧凑）/ 10px 12px（默认）/ 12px 14px（卡片头）。
- **字号/行高**：Panel 标题 20/28·600；页面级/详情节标题 14/20·600（panel 内 section）与 14/20·500（detail 标题，沿用）；子导航/标签 13/18·500；列表项名 13/18·500–600；正文/控件/按钮 md 14/22；列表描述 13/20；meta/hint/错误 12/18；徽章 11/16·500；工具名/路径 mono 12/18。Menu/Toast 文案 13/18。**不使用 12.5/10/9 等碎字号**。
- **圆角**：`--dsw-radius-xs` 4（徽章/checkbox/代码内联）、`--dsw-radius-sm` 8（小按钮/菜单项）、`--dsw-radius-md` 12（输入/按钮/确认条）、`--dsw-radius-lg` 16（卡片/分组/表单卡）、`--dsw-radius-xl` 20（空态插画框/浮层内块可选）、`--dsw-radius-panel` 28（对话框）；胶囊 999（徽章、开关、chips）。
- **阴影**：`--dsw-elevation-panel`（sticky 可选，非必须）、`--dsw-elevation-prominent`（菜单/Toast/确认浮层/对话框）。不用 `--dsw-alias-illustration-shadow`。
- **动效**：chevron 旋转 120ms；展开/折叠高度不做动画（保持 `hidden` 立即切换，避免列表跳动）；hover 背景用 `--ds-transition-duration-fast`(0.1s)；菜单/Toast 淡入 `--ds-transition-duration`(0.2s) + `--ds-ease-in-out`；spinner 旋转 0.8s linear；`@media (prefers-reduced-motion: reduce)` 下全部关闭（spinner 改为静态图标 + aria-busy）。
- **z-index**：sticky 头部/标签 5（同宿主 pageBar）；下拉菜单 20；Toast/反馈条 30；对话框/确认覆盖层 1000（同宿主 Modal）。
- **布局**：内容最大宽 960px（panel 居中，`margin-inline:auto`；tab 表面宿主已给 960 列；detail 用宿主列宽并保持 section 宽 100%）；panel 内边距 `28px clamp(24px,4vw,48px) 80px`；tab 表面底部 24px；detail 顶部 24px + `border-top: 0.5px solid var(--dsw-alias-border-l3)`（bundle 详情），row 详情不加。

### 4.3 语义色与对比度（按 design-platform.css 实际值计算）

| 前景/背景（亮色） | 对比度 | 判定 |
|---|---|---|
| label-primary / bg | 18.90:1 | AA/AAA |
| label-secondary / bg | 5.80:1 | AA（承载提示/说明/hint 的首选） |
| label-tertiary / bg | 3.71:1 | **不合格**：仅限装饰图标、chevron、占位符；不得承载正文/提示 |
| label-tertiary on bg-module-platform | 3.42:1 | 不合格（同上） |
| border-l4 / bg（输入边界） | 1.45:1 | 非文本边界不足 3:1；输入必须用可见 label + focus 蓝环 + 底/边对比补足，不能只靠边框 |
| state-business-primary / bg | 4.23:1 | 焦点环/图形 ≥3:1 合格；作为正文链接不足，链接用 `--dsw-alias-link` 并加下划线 |
| state-success-primary / bg | 2.28:1 | **不可作文字**（亮色） |
| state-warn-primary / bg | 2.15:1 | 不可作文字；state-warn-label 2.79:1 也不可 |
| state-error-primary / bg | 4.50:1 | 勉强；在 10% tint 上 3.80:1 不合格 |
| state-success/warn/error on 10–12% tint | 2.09 / 1.96 / 3.80:1 | 现行 badge（98–100 行）在亮色不达标 |
| 混色文字 50% label-primary + 50% semantic：success/warn/error | 6.55 / 6.26 / 10.59:1；在 tint 上 6.01 / 5.71 / 8.95:1 | AA 全过（暗色对应 11.65/12.09/9.78:1，tint 9.99/9.93/8.74:1） |

**强制规则**：
- 语义徽章/横幅/内联错误文字 = `color-mix(in srgb, var(--dsw-alias-label-primary) 50%, var(--dsw-alias-state-<tone>-primary))`；图标/圆点/左边线用纯 `--dsw-alias-state-<tone>-primary`；底 = `color-mix(in srgb, var(--dsw-alias-state-<tone>-primary) 10%, transparent)`（warning 12%），边 = 20% 语义色。纯语义色不得作为亮色正文。
- 所有提示文案（hint/说明/状态说明/计数次要文本）用 `--dsw-alias-label-secondary`；`label-tertiary` 只给装饰图标/chevron。
- 焦点环：`outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px`（密集行 1px；tab 用 -2px/2px 依宿主）。
- 禁用：`opacity: .45` + `cursor: not-allowed` + `aria-disabled`/`disabled` + `title` 原因；不靠颜色单独传达状态（徽章带文字/图标）。
- 状态不单靠颜色：启用/关闭/未生效/MCP 状态都同时有文字；不可逆动作（删除）用红色描边 + 文案「删除」+ 确认步骤。

## 5. 信息架构与布局

### 5.1 导航决策

- **主标签**：完全由 `state.pages` 目录渲染（保留 requirements F6.12 动态页面机制）。当前两个页面组件：`skills`（order 10）→「技能」、`mcp`（order 20）→「MCP」。`role=tablist/tab/tabpanel` 仅用于这一层；`role=tab` 恰好 2 个、`role=tabpanel` 恰好 2 个、两个 pane 都挂载、`hidden` 切换（保住 test 1b/1d）。tab 按钮**只含标签文字**（不加计数徽章进按钮文本，保住 `tabButtons.map(textOf) === ['Skills','MCP']`）；计数放子导航/工具栏。
- **Skills 页子导航**：`<nav aria-label={t('skills.subnav.label')}>` 内 3 个 `<button type=button>`：技能清单（`skills.subnav.list`）、冲突（`page.section.conflicts` + 冲突数徽章）、发现配置（`page.section.config`）；当前项 `aria-current="true"`，选中样式同下划线但 13px（active `label-primary` 500 + 2px 下划线，未选 `label-secondary`）。不用 `role=tab`/`aria-pressed`，不进入主 tab 计数，无箭头键要求，普通 Tab 可达。三个子面板（`<section>`，**不带 `role=tabpanel`**）全部保持挂载，`hidden` 属性切换（保住 test 7、14–17 无需先点子导航即可在树中找到冲突文本与 10 个配置控件）。默认子视图 = 技能清单；`sessionStorage` 记住上次子视图。
- **MCP 页**：无子导航；工具条依次为计数（`mcp.count`）、搜索、状态筛选、「添加服务器」「导入 JSON」。
- **入口与外观卡片**：`entryMode.label`（「入口位置 / Entry location」）为标题，包含现有 select（保持 `aria-label="Entry location"`，保住 test 2）与 `entryMode.hint`；**所有 surface、所有 pages 状态（含 pages=[]）都在最后渲染**，不放入任何子导航或 tabpanel。标题可用 `entryMode.section`（入口与外观）包一层卡片，select 的 aria-label 仍为 `entryMode.label`。
- **建议但不在本轮**：把 Conflicts/Settings 做成独立页面组件（4 个主标签）更「一等公民」，但会改 bundle 组件清单、`pages` 期望与验收 §12；本轮用子导航 + 计数徽章即可，保留后续升级路径。

### 5.2 四种宿主入口版式

| 入口槽位 | `surface` | 版式要点 | 保留/去掉 |
|---|---|---|---|
| 侧边栏 `main` + `sidebar.panellist` | `panel` | 自身是滚动容器（`flex:1 1 auto; min-height:0; overflow-y:auto; overscroll-behavior:contain`）；max-width 960 居中；padding 28px clamp(24px,4vw,48px) 80px；标题 20/28 + 副标题 13/20 + 右侧「刷新」描边按钮；间距 20。sticky：主 tab 行 + 子导航 + 反馈条（`position:sticky; top:0; z-index:5; background: var(--dsw-alias-bg-base)`，底部 0.5px 分隔）。 | 保留 `skn_pagePanel` 类（test/验收依赖滚动容器行为）；title 20px；去掉重复 `h4` 区块标题。 |
| 插件页标签 `plugins.tab` | `tab` | 宿主已给出标签名：**不渲染页面大标题**；顶部工具条一行：左副标题（`page.subtitle`，test 5/9 依赖 `Manage nested skill discovery` 文本）＋右「刷新」按钮（小号 28px/描边，仍带文字「刷新」）；随后主 tab 行 + 子导航/内容。不设自身滚动容器（宿主 `.pageBody` 滚动）；左右不额外加 padding（宿主已给 960 列）；底部 24px。 | 原 `.skn_toolbar` 保留；修复 `.skn_filters` 输入宽度（不再整行）；无页面标题。 |
| 插件详情 `plugins.detail.section` | `detail` | 窄列（宿主 ~852px）。bundle 详情：区块顶部 `margin-top:24px; border-top:0.5px solid var(--dsw-alias-border-l3); padding-top:24px`（保留 `.skn_pageDetail`，test 21）；row 详情不加分隔（`skn_pageDetail` 不出现）。标题 14/20·500 + 副标题 12/18 + 右侧「刷新」小按钮；随后 tab 行 + 内容；不做 sticky（避免与宿主详情头冲突）；底部 16px；内部不再重复宿主已有的大标题。 | 保留 `.skn_pageDetail` 仅 bundle 详情；标题字号 14；控件不拉满整行。 |
| 旧 `settings.plugins.tab` | `settings` | 无宿主标题时保留 15/22·600 标题 + 副标题 + 刷新；max-width 100%；padding `4px 0 24px`；其余同 panel 但无 sticky、无滚动容器（宿主设置页滚动）。 | 沿用 `.skn_pageSettings`。 |

工具栏与控制细节：
- 控件尺寸统一：input/select 高 32px、padding 0 10px、14/22、radius-md；按钮 md 36px / sm 28px；图标 16px；子导航高 32px；主 tab 高 36px（同宿主）。
- `.skn_filters`：`display:flex; flex-wrap:wrap; gap:8px; align-items:center;` 搜索框 `flex:1 1 220px; max-width:320px; min-width:160px`（**不再受基础 `.skn_input{width:100%}` 影响**：给 `.skn_filters .skn_input{width:auto}`），根下拉 `flex:0 1 220px; min-width:160px; width:auto`，计数 `margin-left:auto` 或随行，清除筛选为幽灵小按钮；窄容器搜索框占整行、下拉与状态筛选并排/换行。
- 首屏不重复标题：panel 有标题；tab/detail 不重复；MCP 主区不再出现 `h4` 的「MCP 服务器」；技能区不再出现 `h4` 的「技能」；冲突/配置子视图也不再加 `h4`（子导航即标题）；只有兜底「发现配置」卡片用 `h4` 标题。这样同屏把标题数从 6 个减到 1–2 个。

### 5.3 pages 边界与降级

| `state.pages` | 主 tab | 内容 | 入口卡片 | 配置入口 |
|---|---|---|---|---|
| 含 skills + mcp（默认） | Skills / MCP | Skills 子导航三视图；MCP 列表 | 页尾渲染 | Skills → 发现配置子视图 |
| 仅 skills | Skills | 子导航三视图 | 页尾渲染 | 同上 |
| 仅 mcp（无 skills） | MCP | MCP 列表 + 兜底「发现配置」卡片（`page.section.config` 标题 + `config.fallbackHint` + 10 个字段/Reset，id 仍为 `skill-mcp-panel-page-<key>`） | 页尾渲染（在配置卡之后） | 兜底卡片 |
| 含未知 page id（如 `foo`） | Skills / MCP / 未知页（标签文字用 `labelKey`，缺失时用 id） | 未知页显示空态卡：`page.unknown`（含 id）+ 返回首个可用 tab 的按钮；已知页仍可切；其下仍可渲染兜底配置（若无 skills 页） | 页尾渲染 | 无 skills 时兜底 |
| `pages=[]` | 无 tab（`role=tab` 数 0） | 说明 `page.empty` + `page.emptyHint`；不渲染子导航；渲染兜底「发现配置」卡片 | 页尾渲染（test 2 仍可达） | 兜底卡片 |
| 崩溃边界 | 保留宿主外壳 | 页面组件包一层 React ErrorBoundary：渲染 `page.crash` + `page.crashHint` + 「重新加载」按钮（`page.reload`，reload 或重置边界）；不白屏；控制台保留错误 | 入口卡片仍渲染（边界外） | 若边界内配置不可用，入口仍可达 |

未知 page 处理：`activePage` 不在目录中时回落到目录第一项；若第一项即未知 id，则显示未知页空态而非空白。

### 5.4 技能区布局

**工具栏**（Skills 子视图顶部）：`[搜索技能 320px] [根目录筛选 220px] [状态筛选 chips] [共 N 个技能] [已关闭 N / 未生效 N（>0 才显示）] [清除筛选（激活时）] [展开全部/收起全部]`。
- 状态筛选：4 个 chip 按钮（全部/已启用/已关闭/未生效），`aria-pressed`，非 tab；计数放 chip 内（`aria-label` 可含 count）；激活 chips 用 `border-l4 + bg-module-platform`，不用语义色底。
- 搜索：`<input type=search>`，aria-label `skills.search`，placeholder `skills.searchPlaceholder`；匹配 name / description / category / provider / path / root（不区分大小写）；即时过滤，无防抖。`/` 聚焦本输入。
- 根目录下拉：native select，aria-label `skills.filterRoot`（保住 test 10），首项 `skills.filterRootAll`；选项为 `state.roots[].path`（若 state.roots 为空退回 config.roots）。
- 计数：`skills.count` 原文（`{count} skills` / `共 {count} 个技能`，保住 `1 skills` 断言）；附加 `skills.disabledCount` / `skills.ineffectiveCount` 仅在 >0 时显示。
- 展开全部 / 收起全部：文字小按钮（无 aria-expanded），仅作用于当前过滤结果中可见的分组；过滤态点击「收起全部」影响的是过滤态的显式折叠集合。

**分组**：
- 默认全部折叠（`collapsed` 无记录 = 折叠），只在组头显示类别名 + 技能数（保留 `skills.uncategorised`）。
- 组头：`<div class=skn_groupHead>`：左侧 `<button class=skn_groupToggle aria-expanded aria-controls=groupId>` 含 chevron（14px，旋转 120ms）+ 类别名（13/18·500，`label-primary`）+ 数量（12/18，`label-secondary`，`skills.group.count`）；右侧 `<button class=skn_bulkTrigger aria-haspopup=menu aria-expanded=false aria-label=t('skills.bulk.menuLabel',{group})>`（文字「批量…」或 `⋯` 图标 28×28，幽灵；粗指针 40×40）。
- 展开指示必须可见（chevron），不再依赖 hover。组容器 `border:0.5px solid border-l3; radius-lg; background: bg-layer-2`；组头背景 `bg-module-platform`；展开内容无额外缩进，行之间 `border-top:1px solid border-l1`。
- 过滤/搜索激活时：匹配组默认展开；用户仍可点组头折叠任意组（记入 `collapsedInFilter` 集合，切换筛选条件时清空）；清空筛选恢复持久化的 `openGroups`。不再出现「点组头无效」。
- 批量菜单：role=menu + 两项 role=menuitem：`skills.bulk.disableGroup` / `skills.bulk.enableGroup`（分别 `skill.bulk` `enabled:false/true`，`names = group.skills.map(s=>s.name)`，一次写入）。菜单支持 ↑↓/Home/End、Enter、Escape 关闭回焦 trigger、点击外部关闭；菜单内显示不可用条件（只读/写中）为禁用项 + title 原因。结果反馈：`skills.bulk.result`（ok=applied+unchanged，failed=refused）+ 若存在未生效详情在反馈条技术行显示；失败项在对应行以 `skills.state.ineffective` 说明。

**技能行**（`<li class=skn_row>`）：
- 主区：`<button class=skn_rowToggle aria-expanded aria-controls>` 只包含名称（13/18·500）+ 短状态徽章（`skills.state.enabled` / `skills.state.disabled` / `skills.state.ineffective`）+ 小 chevron（14px，open 旋转）；下方描述 13/20 `label-secondary`，折叠时 `-webkit-line-clamp:2`，展开时不截断（`overflow-wrap:anywhere`）。点击名称/徽章/chevron 展开；不再把整行做成按钮。
- 右侧 `<span class=skn_switch>` 包裹 `<input type=checkbox role=switch>`：视觉 36×20 Host Switch；input `position:absolute; inset:-10px; opacity:0; cursor:pointer` 提供 ≥44×44 命中区；`aria-label` 保持 `skills.toggle.enable/disable`（带 name）；`disabled = busyRow || writable===false`；`aria-busy` 由外层 `span`/行标记；不做乐观翻转；待处理时行右侧显示 12px spinner + sr-only `status.working`。
- 未生效行（`enabled=false && effective=false`）：短徽章 `skills.state.ineffective`（warn）+ 行内状态行 `skills.state.shadowed`（{provider}，warn 混色文字，带 ⚠ 图标）+ `skills.state.shadowedHint`；warn 文字在说明行，不塞进 11px 胶囊；开关仍为 off（与现状一致，test 6 要求 checked=false）；动作链接「查看冲突」（切冲突子视图并高亮同名冲突，若存在）+「调整根目录顺序」（切配置子视图并聚焦 roots）。**绝不显示 `skills.state.disabled`**。
- 展开事实（`<dl class=skn_facts>`，仅 open 时渲染，保住 test 14 初始 `defs=0`）：path（mono + 复制按钮 aria-label `skills.copyPath`）、root、category、provider、rank、model/user（`common.yes/no`）。标签用现有 `skills.field.*`；值超长 `overflow-wrap:anywhere`；网格 96px + 1fr，紧凑容器单列。
- 行高：折叠默认 10px 12px padding，描述 2 行内；139 技能下仅展开的组有行 DOM。

### 5.5 冲突区布局

- 子导航「冲突」带数量徽章（`conflicts.count` 若为 0 仍显示入口，徽章只显示 >0 或隐藏）；顶部工具条：搜索框（`conflicts.search`，按 name/winner/loser path/provider 过滤）+ 计数 `conflicts.count`；空态用 `empty.conflicts` + `conflicts.emptyHint`。
- 冲突卡片（`<article class=skn_conflict>`，bg-layer-2 + border-l3 + radius-lg + padding 14/16，块间 12）：
  - 头行：技能名（14/18·600）+ 策略徽章（`conflicts.policy` 或 policy 文案短标签？保留 `conflicts.policy` 行）+ 可解性徽章（`conflicts.resolvable` ok / `conflicts.unresolvable` muted-warn）。
  - 策略行：`conflicts.policy`（`{policy}` = `conflicts.policy.firstWins` / `conflicts.policy.error`）。
  - 生效文件行：徽章 `conflicts.winner`（ok 混色）+ 根顺序（若能在 config.roots 找到：`conflicts.rootOrder`）+ provider（`label-secondary`）+ rank + 路径（mono code，可折行）+ 复制按钮（aria-label 复用 `skills.copyPath` 带冲突名）。
  - 被覆盖文件行（`losers`）：徽章 `conflicts.loser`（muted）；默认最多显示前 3 个，其余折叠为按钮 `conflicts.losers.more`（展开/收起，aria-expanded）；每行同样显示 provider/rank/path/复制。
  - 说明：`conflicts.explain.firstWins` 或 `conflicts.explain.error`；若 `resolvable===false` 追加 `conflicts.unresolvableHint`。
  - 动作（resolvable 时）：次按钮「调整根目录顺序」（`conflicts.action.reorder` → 切配置子视图并聚焦 roots）；次按钮「更改冲突策略」（`conflicts.action.policy` → 切配置子视图并聚焦 duplicatePolicy 下拉）。不可解时不显示动作，只解释原因。
- 全屏保留 test 7 所需文本：冲突名、winner/loser 路径、`The first file wins`、`In effect`、`Overridden`；空态 `empty.conflicts` 原文保留。

### 5.6 MCP 区域布局

**工具条**：`[搜索服务器（mcp.search，placeholder mcp.searchPlaceholder）] [状态下拉 mcp.filter.status：全部/已连接/需要关注/已关闭] [计数 mcp.count] [添加服务器（主按钮）] [导入 JSON（次按钮）]`。搜索匹配 serverName、note、target、工具名/描述；状态筛选：connected = enabled && active；problem = enabled && (failed || phase===null || tools.length===0)；disabled = enabled===false。空结果用 `mcp.emptyFilter` + 清除筛选；完全无服务器用 `empty.mcp` + `empty.mcpHint` + 主按钮「添加服务器」+ 次按钮「导入 JSON」。

**服务器卡片**（`<li class=skn_server>`，bg-layer-2 + border-l3 + radius-lg + padding 12/14，块间 8）：
- 头部网格（`display:grid; gap:8px 12px; align-items:center`）：
  - 宽容器（≥721）：`grid-template-columns: minmax(0,1fr) auto auto; grid-template-areas: "title actions switch"`。
  - 紧凑（≤720）：`grid-template-columns: minmax(0,1fr) auto; grid-template-areas: "title switch" "actions actions"`；switch 始终跟在名称右侧，动作整行放下。
  - `title`：`strong.skn_serverName`（13/18·600）+ 徽章组（`mcp.declared.own` / `mcp.declared.external`、transport、状态徽章）。状态徽章按 §8.4 派生：已连接（ok）/ 连接中（info + spinner）/ 连接失败（bad）/ 未连接（warn）/ 待重启（warn）/ 已关闭（muted）；不再显示原始 `phase` 作为主状态。
  - `actions`：`重新注册工具`（仅 enabled && writable；text 与 **aria-label/title 保持现有长 hint 精确不变**，test 20c；`mcp.unavailable`/manager 不可用时 disabled + title 原因）、`编辑`（aria `Edit: <name>`）、`删除`（aria `Remove: <name>`）、`展开详情/收起详情`（`mcp.expand`/`mcp.collapse`，aria `Show details: <name>` / `Hide details: <name>`，aria-expanded + aria-controls）。按钮 sm 28px、描边幽灵；删除为危险描边（红字混色 + 30% 红边，不用实心红）。顺序：重新注册、编辑、删除、展开。
  - `switch`：同技能 switch 的 36×20 Host 视觉 + 44px 命中区；aria-label 保持 `mcp.toggle.enable/disable`；不可寻址/只读时 `disabled` + `title`（`mcp.readonly.*` / `readOnlyDetail`），不再整颗消失（除非 should hide？改为 disabled 并保留说明更一致）。
- 第二行：target 路径（mono code，1–2 行，`overflow-wrap:anywhere`；右端 24px 复制按钮 aria-label `mcp.copyTarget`）——复制按钮只在 target 非空时出现；note（13/20 `label-secondary`，`mcp.note` 原样）；行 meta（`mcp.tools.count` / `mcp.tools.none`、连接状态说明短句）。
- 状态提示行（按派生状态显示，仅必要时）：`mcp.statusHint.failed`（+ 若有 `lastError` 显示为 mono 小字）、`mcp.statusHint.disconnected`、`mcp.statusHint.noTools`、`mcp.statusHint.pendingRestart`；错误/警告文字混色，左边线 2px 语义色。
- 展开区（`<div id=... hidden 由条件渲染>`，只在 open 时渲染）：
  - 编辑态时**不渲染**工具列表与配置事实（满足 F6.13(b)/test 20b）。
  - 非编辑态顺序：① 配置事实（`<dl>`：transport、target、command/url、args、env、cwd、headers、toolCallTimeoutMs、failOnStartupError、reconnect（有则显示「已保留」`mcp.field.reconnectPreserved`）、note；仅显示存在的键；空 env/headers 不显示；**绝不因 env 存在而跳过 command/url**，修复 I-10；标签用 `mcp.field.*` + `mcp.target`）；含掩码（`••••••` 或 `SECRET_MASK`）的字段用锁图标 + 仅此时显示 `mcp.secretMasked` 提示（修复 I-11）；凭据模板 `${credential:NAME}` 原样可见，不掩码。② 工具列表（`.skn_tools`：头行 `mcp.tools.list` + `mcp.tools.count`（`{count}` 取 `tools.length`），>20 或过滤时追加 `mcp.tools.showing`；>10 显示过滤输入 `mcp.tools.filter`；列表 `.skn_toolList` `max-height:300px; overflow-y:auto; overscroll-behavior:contain`；每项 `<li>`：mono 工具名（复制按钮 `mcp.tools.copyName`）+ 描述 13/20；宽容器两列 name 38% / desc 62%，≤500 单列；初始 20 条，按钮 `mcp.tools.showMore` 每次 +40；过滤无结果 `mcp.tools.noMatch`）。工具行不再是 `.skn_row` 的 72px 样式，而是紧凑 28–36px。
- 删除确认态（替代普通头部 actions 与 switch，仍保留名称/徽章）：行内确认条（`role=group aria-label=mcp.confirmRemove`）：`mcp.confirmRemove`（“Remove ‘name’?”）+ `mcp.remove.warning`（红/警告混色小字）+ 按钮「删除」（危险实心/描边强调，aria-label `mcp.remove.confirmLabel`）+「取消」（aria-label `common.cancelFor`）；默认焦点到「取消」；Esc 取消并回焦原「删除」；确认后 pending、禁止重复点击；成功后从 state 移除；失败则退出确认并在反馈条显示 `error.write` / 状态；不提供撤销（提示不可恢复）。

**添加/导入/编辑表单**：
- 表单卡片 `.skn_mcpForm`（bg-layer-2 + border-l3 + radius-lg + padding 14/16；**修复当前 add 外层与内层两个 `.skn_mcpForm` 嵌套双边框**：名称输入与连接字段在同一个 form 卡内，不存在双层边框；独立导入表单是另一个卡）。
- 添加：标题「添加服务器」（`mcp.add`）；名称输入 `id=skill-mcp-panel-mcp-new-name`（必填，aria-label `mcp.field.serverName`，下方 `mcp.form.nameHint`，blur/失焦即时校验 `^[A-Za-z0-9_-]{1,32}$` → `mcp.nameInvalid`；重复名由宿主拒绝 → 若 `detailCode=name-duplicate` 显示 `mcp.error.nameDuplicate`，否则反馈条显示宿主原文）；传输方式 select `id=...-new-transport`（保持 native select 与 id，test 18/19 依赖）；stdio：command（必填，placeholder `npx`，下方 hint：保存前检查 PATH，`enabled:false` 豁免）、args textarea（每行一个）、env textarea（KEY=VALUE，等号保留第一个）、cwd；http：url（必填，绝对 http(s)，`mcp.urlInvalid`）、headers textarea（KEY: VALUE，冒号保留第一个）；note 输入（`mcp.field.note`）；「高级连接选项」披露按钮（`mcp.form.advanced`，aria-expanded，默认折叠；`mcp.form.advancedHint`）：timeout number（`mcp.field.timeout`，placeholder `默认`，正整数校验，`mcp.timeoutInvalid`，hint `mcp.field.timeoutHint`）、failOnStartup checkbox（`mcp.field.failOnStartup`，hint `mcp.field.failOnStartupHint`）、若初始 config 有 reconnect 则显示只读行 `mcp.field.reconnectPreserved`（并在提交时原样带回 `reconnect` 与 `expandTemplates`）。凭据提示 `mcp.hint.credentials` 在 env/headers 下方显示。
- 编辑：标题 `mcp.form.editTitle`（{name}）；名称只读展示；其余字段与添加相同（预填完整 config，掩码值原样回显；`env/headers` 空对象仍按 stdio/http 正确预填 command/url，修复 I-04 基线）；提交按钮文字 `mcp.save`（Save/保存）；取消 `mcp.cancel`。
- 提交校验（客户端先行，宿主最终裁决）：名称为空或模式不符禁用 Add 但 **Cancel 永不禁用（仅请求中禁用）**；stdio 缺 command、http 缺/非法 url、timeout 非正整数时禁用提交并在对应字段下给内联错误；提交时只发送合法字段，高级键仅在存在时加入 config（timeout 数字、failOnStartup boolean、原 reconnect/expandTemplates 透传），不改 `note` 语义（`undefined` 保持，空串清空）。
- 提交中：Save/Add 显示 spinner + `aria-busy`，字段禁用，Cancel 禁用；不关闭表单。
- 结果：`applied`/`unchanged`/`restart-required` → 关闭表单、清空添加字段；`restart-required` 时在反馈条显示 `status.restartRequired` + detail，且该行状态徽章变「待重启」；`refused` → 保留表单与所有输入，在表单顶部显示内联错误块（`role=alert`）：图标 + `status.refused` + 本地化原因（若宿主提供 `detailCode` 映射 `mcp.error.*`）或 `mcp.error.generic`；**同时**在技术详情行保留宿主 `detail` 原文（例如 `command "npx" was not found on PATH`）；焦点移到错误块（tabIndex=-1）；HTTP/网络错误 → 保留表单，显示 `error.write` / `error.writeUnknown` 对应说明 + `error.retryAction`（直接重提）。
- 导入 JSON：保持现有单表单（textarea `skill-mcp-panel-mcp-import-json` rows 8 + 名称 `...-import-name` 必填 + 备注 `...-import-note` 可选，同屏一次提交，原文原样转发）；补充：名称模式即时校验、`aria-describedby` 串联 hint/错误、`mcp.import.hint` 折叠为可展开说明（默认显示 2 行摘要，点开完整 hint？为保留可见文案测试？test 18b 不检查 hint 文本，只检查字段；为简洁，hint 保留可见但字号 12/label-secondary，限宽；保持原文以利用户）；提交按钮 `mcp.import.submit` 仅当 text 非空且 name 合法；multiple server 文档被拒时若 `detailCode=import-multi` 显示 `mcp.import.multiError`；结果列表 `skn_importReport`（aria-live=polite）逐条状态徽章 + target + detail；落盘（applied/restart-required/unchanged）后关闭清空（保持 test 18b）；全部被拒保留输入并聚焦报告；取消关闭表单并回到 Import JSON 按钮。

### 5.7 发现配置分组

- 顶部说明：`state.writable !== false` 时显示 `config.editHint`（含 'need no restart'，保住 test 14）；只读时显示 `readOnly` + `readOnlyDetail`（保住 test 17 的 'read-only'）。
- 分组（3 个 `<section>` 卡片，不用 `<dl>`；每字段仍含 label/for、控件 id `skill-mcp-panel-page-<key>`、Reset 按钮，共 10 个 Reset；不新增带文字「Reset」的其他按钮）：
  - **发现范围**（`config.group.scope`）：技能根目录 roots（textarea，rows 自适应 ≥3，mono，`config.roots`/`config.rootsHintPage`）+ **根目录状态列表**（用 `state.roots`：每项路径 mono + 存在徽章 `config.rootSkillCount` / 不存在徽章 `config.rootMissingShort`；不存在用 `config.rootsMissing` 完整句作为提示，红色混色文字）；最大深度 maxDepth（number，1–12，hint 沿用 `maxDepthHint`）；包含隐藏目录 includeHidden；包含根目录下的平铺文件 includeFlatRootFiles。
  - **冲突与监视**（`config.group.conflicts`）：同名冲突策略 duplicatePolicy（select）+ `config.policyHint` + 当冲突数 >0 时链接按钮 `config.conflictsLink`（切冲突子视图）；监视文件变化 watch；监视防抖 watchDebounceMs。
  - **高级与安全**（`config.group.advanced`）：优先级 rank（hint `rankHint`）；Provider 名称 providerName；谁可以写入 writeAccess（select）+ `config.writeAccessHint`（安全相关，放在最后并加提示图标）。
- 字段行：label 12/18·500（`label-primary`）+ 右端 Reset 文字按钮（12/18，`label-secondary`，hover primary，focus 环，min 命中区 24×24/粗指针 44；无 padding 的视觉文字用伪元素扩热区）；控件；hint 12/18 `label-secondary`（不再用 tertiary）；内联错误 12/18 错误混色 + 图标 + `aria-describedby`，输入 `aria-invalid=true`；字段保存状态（保存中 spinner / 已保存 / 保存失败）12/18。
- 提交行为见 §8.5。字段间 12px，分组卡 padding 14/16，分组间 16px；根目录状态列表与 textarea 间距 8px。

### 5.8 空态、加载、骨架、错误、禁用、只读

- **首次加载**：保留 surface 外壳（panel/detail/settings 的标题+刷新；tab 的副标题+刷新），主内容显示骨架：1 条工具栏占位、tab 行占位、4 个 56px 行块（`--dsw-alias-bg-skeleton`，radius-md）；容器 `aria-busy=true`，sr-only 文本 `page.loading`（保留现有键；不放可见大段 loading 文本）；reduced-motion 下不闪动。
- **刷新中**：已有内容保持可见；刷新按钮显示 spinner + aria-busy（文字「刷新」保留），`page.refreshing` 作为 sr-only 状态；完成后更新时间戳 `page.updated`（本地 HH:mm:ss 或相对时间；提示：不要用会破坏测试实时性的定时器，时间戳只渲染为文本，不在测试断言中）。
- **刷新失败（已有数据）**：保留内容 + 顶部警告条 `error.refreshFailed` + 原因 + 重试按钮（`error.retry`）；不整页白屏。
- **首次加载失败**：保留 surface 外壳 + 错误卡（role=alert）：标题 `error.loadTitle`、正文 `error.loadDetail`（{reason} 含原始 reason，保住 test 9 'could not be read'）、重试按钮（`error.retry`）、技术详情（`error.technical`，展开显示原始 reason；版本错误时原文 `unsupported state version ...` 必须始终在树内，保住 test 13）；404 → `error.unavailable` + 说明；网络失败 → `error.network`；超时 → `error.timeout`；焦点移到错误卡（tabIndex=-1），不要自动抢焦点在页面首次渲染？可在加载失败后聚焦重试按钮。
- **空态**：统一空态组件（见 §6.8），图标（16–24px 装饰 SVG/字符，`label-tertiary` 或 `state-business-tertiary`），标题 14/20·500，说明 13/20 `label-secondary`，主动作（可选）。技能空：`empty.skills` + `empty.skillsHint`（点击去配置子视图）；搜索/筛选空：`empty.search`（保留 query 插值）/`empty.filter` + `empty.searchHint` + 清除筛选按钮；冲突空：`empty.conflicts` + `conflicts.emptyHint`；MCP 空：`empty.mcp` + `empty.mcpHint` + 添加/导入按钮；未知页：`page.unknown` + 返回技能页按钮；页目录空：`page.empty` + `page.emptyHint`。
- **只读**：页面顶部常驻提示（warning/info 混色，不遮挡内容）`readOnly` + `readOnlyDetail`；所有变更控件 `disabled`（技能开关、批量菜单、MCP 开关/重新注册/添加/导入/编辑/删除/确认、配置字段与 Reset、入口 select），并加 `title` 说明；信息仍可读、可搜索、可筛选、可展开、可复制；不隐藏控件（用户知道功能存在但被锁）。
- **无法写入的部分能力**：`mcpClientAvailable=false` 时页面顶部/工具条旁显示 `mcp.unavailable` 提示条；「添加/导入」仍显示但禁用并 title 说明；已有 server 的重新注册禁用；行仍可读。`managerAvailable=false` 时 `mcp.managerUnavailable` 提示条，外部行开关/重新注册禁用（可寻址声明行仍能通过本插件开关，按 addressable 判断）。
- **禁用状态**：原生 `disabled` + `aria-disabled=true` 同步；`title` 说明原因（如只读、无 MCP 客户端、无插件管理器、该行由宿主管理）；opacity .45；表格/卡片内保持行高。

## 6. 组件规范

所有类名以 `skn_` 前缀，CSS 单 `<style data-plugin-css="@lstions/dsh-skill-mcp-panel/...">` 注入。

### 6.1 按钮

| 层级 | 外观 | 尺寸 | 用途 |
|---|---|---|---|
| Primary | `button-primary-fill` / hover `button-primary-hover` / 字 `label-primary-foreground`，无描边 | md 36（padding 0 14）· sm 28（0 10，用于表单提交/确认） | 每屏一个主操作：保存/添加/确认删除/重试主按钮 |
| Secondary（描边） | 透明 + inset 0.5px `border-l3`；hover `interactive-bg-hover`；active 对应 active | md 36 / sm 28 | 刷新、添加服务器、导入 JSON、取消、重试、展开全部/收起全部 |
| Ghost（幽灵） | 透明无描边；hover `interactive-bg-hover`；active；默认字 `label-secondary`，hover `label-primary` | sm 28 / icon 28×28（图标 16） | 行头次级操作（编辑、展开详情、重新注册工具）、复制、批量触发、关闭提示 |
| Danger | 透明 + inset 0.5px `color-mix(error 30%, transparent)`，文字错误混色；hover `interactive-bg-hover-danger`；确认删除可实心错误描边优先保持轻量 | sm 28 | 删除、确认删除 |

- 状态：hover 仅在 `@media (hover:hover)`；active 底 `interactive-bg-active`；focus-visible 统一 2px business 环 offset 2（行内紧凑控件 offset 1，tab 依宿主）；disabled `opacity:.45; cursor:not-allowed`；busy：保留文字与宽度，左侧 12px spinner，`aria-busy=true`，disabled。
- 触控：sm 按钮在 `@media (pointer:coarse)` 提升到 min-height 36px 且 min-width 44px；icon 按钮 40×40；行头操作可换行，间距 8。
- 文案保持：Refresh/Add server/Add/Save/Cancel/Edit/Remove/Import/Retry/Reset/Re-register tools 的英文文本与现有测试精确匹配（注意 `Re-register tools` 的 aria-label/title 长 hint 不变）。

### 6.2 输入、Textarea、Select、Checkbox

- **Input**：高 32px，padding 0 10px，radius-md，border 0.5px `border-l4`，bg `bg-layer-1`，字 14/22，placeholder `label-tertiary`（搜索框可用 `label-secondary` 提升可读性；placeholder 仅作示例，必须有 aria-label 或可见 label）；focus-visible：边框 `state-business-primary` + 2px ring（offset 1）；invalid：边框错误色 + `aria-invalid=true` + 下方 `.skn_invalid` 12/18 错误混色文字（id 绑定 `aria-describedby`）；disabled：opacity .5 + not-allowed；readOnly：bg `bg-module-platform`；粗指针 16px 字号。搜索框左侧可放 16px 放大镜图标（装饰 aria-hidden）。
- **Textarea**：同输入，min-height 80px，padding 8px 10px，mono 12/18（roots/args/env/headers/JSON）；`resize:vertical`；行数按内容自适应（roots 至少 3 行，JSON 8 行）；编辑 MCP 时 `spellCheck=false`；Escape 恢复草稿为当前值并清除错误（见 §8.5）。
- **Select**：保留 native `<select>`（可访问性与测试 `selects()` 依赖）；高 32px、radius-md、border-l4、bg-layer-1、14/22；`appearance:auto`；focus 同输入；disabled/readOnly 同输入；过滤用 select 的 `aria-label` 保持 `Filter by root`（test 10）与 `Entry location`（test 2）。
- **Checkbox**（配置布尔、failOnStartup）：采用 Host Checkbox 视觉：16×16，radius-xs，border-l4，选中底 `button-primary-fill` + 勾 `label-primary-foreground`；label 可点（`<label for>`）14/20；focus-visible 2px business 环 offset 2；disabled opacity .5。保持 `id=skill-mcp-panel-page-<key>`（test 14/16 依赖）。
- **Switch**（技能开关、MCP 服务器开关）：DOM 结构保持 `<input type=checkbox role=switch checked onChange disabled aria-label>`，外包 `<span class=skn_switch>` + 兄弟视觉 `<span class=skn_switchTrack aria-hidden=true><span class=skn_switchThumb/></span>`；input 绝对定位覆盖并外扩 10px（命中区 56×40 至少 44×44），`opacity:0`，保留原生键盘 Space 与表单语义；视觉 36×20，radius 999，off 轨道 `border-l3`，on 轨道 `brand-primary`，thumb 16px 圆，on `label-primary-foreground`、off `switch-thumb`；transition transform 120ms；`input:focus-visible + track` 2px business 环 offset 2；disabled opacity .5；`aria-busy` 加在外层 span，pending 时 input disabled 但 checked 仍反映服务端值（不乐观）。**不改变现有 `inputs(role=switch)`/`props.checked`/`onChange` 测试契约。**

### 6.3 Tabs / 子导航

- **主 Tabs**（页面目录）：`<div role=tablist aria-label={t('page.directory')}>` + 每个页面一个 `<button role=tab id=skn-page-tab-<id> aria-controls=skn-page-panel-<id> aria-selected tabIndex={active?0:-1}>`；高 36px，padding 0 8px，间距 22px（同宿主 0.4.0 plugin-manager），字 15/22·400 未选（`label-secondary`，宿主用 tertiary；为对比度改 secondary）、选中 `label-primary`·500 + 2px 下划线（`label-primary`，绝对定位 bottom -1 或 -8？用页面内底部 -1 与边框对齐，避免溢出）；hover 仅改颜色；focus-visible 2px business 环 offset 2。键盘：←/→ 移动并激活（自动激活），Home/End 首尾；Enter/Space 激活；roving tabindex。面板：`<div role=tabpanel id=skn-page-panel-<id> aria-labelledby=skn-page-tab-<id> hidden={...} tabIndex={0}>`；恰好 2 个，均挂载。
- **Skills 子导航**：`<nav aria-label={t('skills.subnav.label')}>` + 按钮组（不要 role=tablist/tab、不要 aria-pressed），当前项 `aria-current="true"`；高 32px，13/18，未选 `label-secondary` 500，选中 `label-primary` 600 + 2px 下划线；间距 18px；可横向滚动（窄容器 `overflow-x:auto; white-space:nowrap`）；焦点环同上。子面板 `<section hidden={...}>`（**不带 role=tab**、不带 role=tabpanel；不要 `aria-labelledby` 指向按钮？可用 aria-label 设子视图名）。
- **Segmented**：本轮不引入（状态筛选用 chips，传输方式保留 select）；预留规范：同子导航下划线或 chip，不引入 pill 视觉以免偏离宿主。

### 6.4 徽章 Badge

高 20px（11/16·500），padding 0 8px，radius 999，`white-space:nowrap`；中性：bg `bg-module-platform` + 字 `label-secondary`；成功/警告/错误/信息：底 10–12% 语义 tint + 边 20% 语义（1px inset 或 border）+ 字 50/50 混色；可选 6px 圆点（纯语义色）+ 文字。徽章不单独承担关键状态（配合文字/说明行）；长句不得放进徽章（未生效全句放说明行，徽章用短词 `skills.state.ineffective`）。

### 6.5 反馈条 Notice / Banner / Toast

- **反馈条（FeedbackStrip）**：放在 sticky 头部区域下方（panel/tab）或页头下方（detail/settings），始终在 React 树内；`role=status`（applied/unchanged/working 信息）或 `role=alert`（refused/error/restart-required 警告可 priority? restart-required 用 status 但视觉 warn；错误用 alert）；内容 = 状态徽章（或图标）+ 主文案（现有 status.* / error.* 键）+ 可选 target（“serverName”）+ detail 文本（换行/截断展示，长 detail 可展开）；右侧关闭按钮（aria-label `common.dismiss`）。同屏仅保留最新一条（新操作替换旧条）；不自动消失（除后续操作替换），避免测试竞态与读屏漏读。
- **页级持续横幅**：只读（warning/info）、MCP 不可用/管理器不可用（info/warning）、发现错误（`error.discoveryTitle`，列出 `state.errors` 原文，`role=status` 或非 live 详情列表）、刷新失败（`error.refreshFailed`）。位置在工具栏下方/内容上方，不与反馈条重叠（反馈条优先）。
- **Toast**：本轮不使用 portal toast；若后续需要，规范：底部居中 32px 上方，bg-layer-2 + `--dsw-elevation-prominent`，radius-md，padding 10 14，role=status/alert，4–6s 自动消失，可 Esc 关闭，带一个 action 按钮（`--dsw-alias-toast-action` 在深色 toast 上；浅色主题用 bg-layer-2 则不使用 toast token 白字）。
- **内联错误**：字段下方 12/18 错误混色 + 图标，`aria-describedby`；表单级错误块放在表单顶部（role=alert）含错误标题 + 原因 + 可选「重试保存」按钮。

### 6.6 卡片 / 行 / 分组

- 卡片：bg-layer-2，border 0.5px `border-l3`，radius-lg 16，padding 14/16（行卡 12/14）；hover 不抬升卡片，仅操作/行 hover 背景变化；无阴影。
- 分组：外框同卡片但头用 bg-module-platform，radius-lg，overflow hidden；展开行列表在内部，行间 1px `border-l1`；组头高 36px（compact 40）。
- 行：min-height 44px（粗指针 48），padding 10/12；左侧名称+描述，右侧操作；不整行 hover 变色（仅行内按钮/组头 hover），避免误以为整行可点；行内可展开 button 有 hover 背景圆角 sm。
- 事实列表 `<dl>`：grid 96px 1fr，gap 4/12；dt 12/18 `label-secondary`；dd 12/18 `label-primary`（路径用 mono code）；`overflow-wrap:anywhere`；仅展开态渲染。

### 6.7 复制 / 代码路径 / Tooltip / 进度 / Skeleton

- **Code/路径**：mono 12/18，底 `bg-module-platform`，padding 1px 5px，radius-xs，字 `label-secondary`，`overflow-wrap:anywhere`；长路径可独占一行；不把整段命令塞进按钮。
- **复制按钮**：行内 24×24（粗指针 32×32）幽灵图标按钮，aria-label 具体（`skills.copyPath` / `mcp.copyTarget` / `mcp.tools.copyName`）；点击后 `navigator.clipboard.writeText`（失败回退 `document.execCommand('copy')` 不引入依赖）；成功后图标短暂变勾 1.2s + 反馈条 `common.copied`（role=status），失败 `common.copyFailed`；不改变行高。
- **Tooltip**：最小实现用原生 `title`；需要视觉 tooltip 时：bg `tooltip-bg`、字 `tooltip-label`、12/18、padding 6 8、radius-sm，hover/focus 延迟 500ms，role=tooltip，Escape 关闭；图标按钮必须同时有 `aria-label`（tooltip 不能是唯一名称）。
- **进度/Spinner**：12px 旋转环（border 1.5px `border-l3` + top `state-business-primary`），用于按钮/行 pending 与刷新；配 `aria-busy` + 可见或 sr-only `status.working`；reduced-motion 下静止但仍显示。批量/导入多结果不用进度条，用逐项结果列表。
- **Skeleton**：条/块 `bg-skeleton`，radius-sm/md，高度 14/32/56，间距 12；首屏 4–6 块；不做 shimmer 渐变（减少 CSS 体积与动效）；`prefers-reduced-motion` 无影响。

### 6.8 空态 EmptyState

结构：`<div class=skn_empty>`：装饰图标（24px SVG：搜索/冲突/服务器/根目录；aria-hidden）、标题（14/20·500 `label-primary`）、说明（13/20 `label-secondary`，最多 2 行）、动作按钮组（主 1 + 次 1）。居中或左对齐？列表空态左对齐卡片（bg-layer-2 + border-l3 + radius-lg + padding 24），在内容列内宽 100%；不放大插画。所有空态文案成对（§9）。

### 6.9 工具列表与分页

见 §5.6；阈值：>10 显示过滤框，>20 渐进展示（20 初始，+40/次），过滤激活时忽略渐进（渲染全部匹配，匹配项通常少）；`mcp.tools.showing` 仅在渐进或过滤时出现在工具列表头；分页按钮高度 28px、文字 `mcp.tools.showMore`，点击后焦点留在按钮（若按钮消失则移到工具列表容器 tabIndex=-1）；工具数 0 显示 `mcp.tools.none`；无匹配 `mcp.tools.noMatch` + 清除过滤。

### 6.10 对话框 / 行内确认 / 菜单 / 确认规则

- **本轮不新增模态对话框**；删除用行内确认条，批量用行内菜单，添加/编辑/导入用行内表单卡（不与宿主 Modal portal 冲突，无焦点陷阱负担）。
- **行内确认**：见 §5.6；`role=group` + aria-label；首点不发请求；默认焦点 Cancel；Escape 取消；确认按钮需再次明确点击；不提供撤销。
- **菜单（批量）**：见 §5.4；`role=menu` + `role=menuitem`；`position:absolute` 相对 trigger，z-index 20；bg-layer-2 + elevation-prominent + radius-sm；焦点管理：打开聚焦首项，↑↓ 循环，Home/End，Escape/Tab 关闭并回焦 trigger，点击外部关闭；不可用项 `aria-disabled=true` + title。
- 若未来用对话框：遵循宿主 Modal（radius-panel、bg-layer-2、elevation-prominent、bg-mask-1、焦点陷阱、Escape 关闭、返回触发元素）。

## 7. 异常与状态反馈设计

### 7.1 错误/异常分类与恢复矩阵

| 类别 | 触发/判定 | 用户可见解释（本地化键） | 下一步动作 | 可重试 | 展示位置 |
|---|---|---|---|---|---|
| F-01 首次加载失败 | `GET /state` 非 2xx / 网络 / 超时 / version 不匹配 | `error.loadTitle` + `error.loadDetail`（{reason} 原文；404 用 `error.unavailable`、网络 `error.network`、超时 `error.timeout`、版本 `error.version` + 原文 `unsupported state version`） | 「重试」`error.retry`；技术详情可展开 | 是（重新 GET） | 主内容错误卡（role=alert），保留 surface 头部 |
| F-01b 刷新失败（已有数据） | 同上但 state 已存在 | `error.refreshFailed`（显示的是上次读取的状态） | 重试刷新 | 是 | 顶部警告横幅，保留旧数据 |
| F-02 写请求 HTTP 失败 | `POST /apply` 非 2xx（409 单独处理） | `error.write`（{reason}：HTTP 状态/宿主错误） | 保留表单/草稿；重试提交；技术行显示原文 | 是 | 表单内错误块（role=alert）+ 反馈条；配置字段内联 |
| F-03 写被宿主拒绝 | 200 响应 results[i].status=`refused` | `status.refused` + 本地化原因（若有 `detailCode`：`mcp.error.commandNotFound/credentialMissing/nameDuplicate/importMulti` 等）或 `mcp.error.generic`；技术行显示 `detail` 原文 | 按原因：安装命令/写完整路径/配置凭据/换名/拆分为单台导入/改配置；表单保留输入可改后重提 | 是（修正后） | 表单内错误块 + 反馈条；配置字段内联；不改 state 展示为成功 |
| F-04 409 状态过期 | POST 返回 409 | 自动重读 revision 并重试一次；成功时反馈条追加 `status.staleRetry`（信息）；第二次仍 409 → `error.stale` | 重读状态后重试操作；始终不把旧 state 当新 state | 是（自动一次 + 手动） | 反馈条（warn/error）；字段/行保持 pending 直到完成 |
| F-04b 写结果未知（网络中断/超时） | fetch 异常且无 HTTP 响应 | `error.writeUnknown`（可能已生效，已重新读取状态核对） | 自动静默重读 `/state`；用户核对行/配置后再决定是否重试；不自动重发写 | 手动确认后 | 反馈条（alert）+ 表单保留 |
| F-05 只读部署 | `state.writable === false` | `readOnly` + `readOnlyDetail`（test 17 需包含 'read-only' 原文） | 说明为何不能改；所有写控件 disabled + title；仍可查看/搜索/展开/复制 | 否（除非宿主恢复可写并刷新） | 页顶常驻横幅 + 控件 disabled |
| F-06 拒绝/未生效 | 技能关闭但更近层仍提供（`enabled=false && effective=false`） | 短徽章 `skills.state.ineffective`；状态行 `skills.state.shadowed`（{provider}）+ `skills.state.shadowedHint`；**绝不显示已关闭** | 「查看冲突」「调整根目录顺序」（可解时）；说明本插件无法改变 | 尝试其他根/策略后刷新 | 行内状态行 + 反馈条（操作结果 detail） |
| F-07 MCP 连接失败 | enabled && phase==='failed'（或 `lastError` 存在） | 徽章 `mcp.status.failed` + `mcp.statusHint.failed`；有 lastError 显示脱敏原因 | 「重新注册工具」；编辑配置检查命令/URL/凭据；查看展开工具数（0） | 是 | 行内状态徽章 + 提示行（error 混色）+ 展开区 |
| F-08 MCP 无工具 / 未连接 / 待重启 | enabled && active && tools=0 → noTools；enabled && (phase null) → declared 且做过保存可能是待重启（按 feedback 最近结果或固定文案 `mcp.status.pendingRestart`）；external phase null → disconnected | 徽章 + 对应 hint（`mcp.statusHint.noTools` / `mcp.statusHint.disconnected` / `mcp.status.pendingRestart`） | 待重启：重启宿主；未连接/无工具：重新注册工具；注意「重连后 0 工具不是失败」（宿主 detail 为准） | 是 | 行内徽章 + 提示行 + 反馈条展示 detail |
| F-09 MCP 客户端缺失 / 无管理器 | `mcpClientAvailable=false` / `managerAvailable=false` | `mcp.unavailable` / `mcp.managerUnavailable` 提示条 | 禁用添加/导入/重连（title 说明）；列表仍可读；管理器缺失时外部行开关禁用 | 否（需装依赖/宿主能力） | 工具条下方常驻 info/warn 条；按钮 disabled |
| F-10 命令不存在 / 凭据未配置 | 宿主 `refused` detail（有 `detailCode` 时直接映射；无则保留原文） | `mcp.error.commandNotFound` / `mcp.error.credentialMissing` + 技术行原文 | 安装命令/写绝对路径/配置凭据，或先关闭服务器（`enabled:false` 豁免）再保存 | 是（修正后） | 表单内错误块；保留全部输入 |
| F-11 未知页面 id / pages=[] | 目录边界（§5.3） | `page.unknown` / `page.empty` + `page.emptyHint` | 切回可用页；兜底配置可用；入口卡片可达 | — | 主内容空态卡；入口卡片保留 |
| F-12 组件崩溃 | 渲染抛错 | `page.crash` + `page.crashHint` + 「重新加载」`page.reload` | 重新加载页面/重置边界；控制台保留堆栈 | 是（刷新） | ErrorBoundary 卡片（主内容区），入口卡片仍在边界外 |
| F-13 发现错误（根不存在/不可读/无 SKILL.md） | `state.errors.length>0` | `error.discoveryTitle` + 逐条 `state.errors` 原文（目前英文，保留；根状态列表另有本地化缺失提示） | 检查根目录、修正 roots、刷新 | 是 | 页级可折叠列表（默认展开，role=status 或静态区） |
| F-14 配置非法输入 | 客户端校验（number range/空/provider 空） | `config.error.range/min/number/integer/required` | 修正字段后自动/失焦重试；不发请求 | 是 | 字段下方内联错误 + aria-invalid/describedby |
| F-15 状态版本不支持 | state.version !== 1 | `error.version` + 原文 `unsupported state version`（始终在树内） | 重试/升级插件/宿主 | 是（重试） | 错误卡；技术详情 |

### 7.2 成功反馈与乐观更新边界

- **不乐观更新任何服务端状态**：技能开关、MCP 开关、配置字段、增删改、重连、批量都等服务端响应；pending 期间只禁用对应控件/行并显示 spinner + `aria-busy`，checked/值保持服务端值。原因：写可能被拒、`restart-required`、`shadowed`、409 重试；乐观翻转会出现「看起来关了但实际没关」。
- **乐观/立即的只有本地 UI 状态**：搜索/筛选、展开折叠、子导航、表单草稿、打开菜单、确认态、复制反馈。
- **成功反馈**：每次写的结果（`status.applied` / `restart-required` / `refused` / `unchanged`）进入反馈条（含 target 与 detail 原文）；若 `outcome.retried` 为真，结果前/后追加 `status.staleRetry` 信息；成功不自动消失（下一条操作替换或手动关闭）；行/字段若有 pending 成功则清除并显示新的服务端值；`applied` 与 `unchanged` 都视为 ok（`skills.bulk.result` 里 ok）；`restart-required` 用 warn 样式，**绝不复用 `status.applied` 文案**（test 5 断言）。
- **写队列**：同一页面串行化写请求（避免 revision 竞争与乱序 state 覆盖）；不同行可连续点击，各自进入 pending，队列依次执行并逐个更新 state；某个失败不阻塞后续，但每次结果都更新反馈条与对应行/字段；批量/添加/导入/删除/配置整组提交在队列中单独占一项并全局禁用同表单其他提交。
- **导入部分成功**：`mcp.import` 结果逐条渲染（`skn_importReport`，aria-live=polite），状态的徽章用 `status.*`；只要有 persisted（applied/restart-required/unchanged）就关闭并清空表单（test 18b 要求），全 refused 则保留输入并聚焦报告；单表单只允许一台，多台文档按拒绝处理（本地化 `mcp.import.multiError`，若 host 有 code）。

## 8. 关键流程与交互效率

### 8.1 加载、刷新、自动刷新

- 挂载后 `GET /state`；成功后渲染内容并记录 `lastLoadedAt`；首次加载显示骨架（§5.8）。
- **刷新按钮**：所有 surface 保留，文字「刷新/Refresh」（test/可发现性）；点击后按钮 busy + `aria-busy=true`，内容保留；成功替换 state 并更新时间戳；失败保留旧数据 + `error.refreshFailed` 横幅；若当前有打开的表单（编辑/添加/导入/确认）则刷新不会重置表单（state 更新映射到行但表单本地 state 保留；若服务器被删则提示行已消失并关闭编辑？实现：刷新后若编辑目标不在 state，关闭编辑并提示 error.write？简单：刷新成功不主动关闭表单，提交时由宿主裁决）。
- **自动刷新**：无定时器轮询。仅在 `window` `focus` 或 `document.visibilitychange`（可见）触发时，若 `Date.now() - lastLoadedAt > 10000` 且当前无写请求正在执行且没有打开的表单（添加/编辑/导入/确认/批量菜单），静默 GET `/state`；成功则更新（不打断过滤/折叠/滚动）；失败静默保留旧数据并显示 stale 标记（`page.stale` 或 error.refreshFailed 轻量版；不弹错误条、不抢焦点）。测试环境（无 window/document 或 jsdom 无 visibility）安全跳过。
- **刷新后保持**：搜索词、根筛选、状态筛选、子视图、分组折叠、MCP 筛选、展开的 MCP 行（按 serverName）、滚动位置（浏览器自然保持；若列表高度变化尽量保持）、当前主 tab/子导航（state，不因 pages 顺序变化丢失）。新增/删除服务器后展开行集合按 serverName 清理不存在项。
- **更新于**：页头工具条右侧/副标题旁小字 `page.updated`（{time} 为本地 HH:mm:ss）；不每秒刷新。

### 8.2 搜索与筛选（即时、持久化）

- 输入即过滤（React state 更新，无防抖/无网络）；过滤逻辑纯函数 `filterSkills(skills, query, root, status)` 与 `filterServers(servers, query, status)`；计数 `skills.count` 随过滤结果变化（test 10 断言 `1 skills`）。
- 搜索匹配：技能 name、description、category、provider、path、root；MCP serverName、note、target、tools[].name/description（工具多时只做字符串 includes，120 个低成本）。空 query 去除首尾空格后视为空。
- 状态筛选：技能 全部/已启用/已关闭/未生效；语义：enabled = enabled!==false；disabled = enabled===false && effective!==false；ineffective = enabled===false && effective===false。MCP：全部/已连接/需要关注/已关闭（见 §5.6）。
- 筛选激活时显示「清除筛选」（`skills.filters.clear`），一键重置 query/root/status/filter-collapse；`Escape` 在搜索框聚焦时清空 query（若已有筛选则同时保留其他筛选？规范：第一次 Esc 清空搜索文本并保持其他筛选；若搜索已空再 Esc 则清除全部筛选；点击清除按钮清全部）。
- **持久化**：sessionStorage 键 `skn.ui.v1`，JSON：`{ version:1, skills:{query,root,status,openGroups:[...]}, conflicts:{query}, mcp:{query,status,openServers?:no(不持久化展开行)}, activePage?:id, activeSubnav:'list'|'conflicts'|'config' }`。恢复规则：仅当前会话；`activePage` 若不在当前目录忽略并用第一项；`openServers` 不持久化（避免每次进入展开 120 工具）；读写包 try/catch，`sessionStorage` 不可用或测试环境静默退化为内存；版本不匹配丢弃。跨入口（panel ↔ tab ↔ detail）共享同一存储（同一 tab 会话），所以筛选/子视图一致；不同浏览器 tab 各自独立。
- 搜索框 `aria-label=skills.search`、placeholder `skills.searchPlaceholder`；`type=search`（保住 test 10 的 `props.type === 'search'` 选择器）。

### 8.3 分组折叠与批量

- 无筛选：`open = openGroups[category] === true`，默认 false（全部折叠，test 4）；点击组头切换并写入 sessionStorage；展开全部/收起全部一次更新 map（看不到的分组不写，只写当前过滤可见分组或全部分组？全部分组，简单可预期）。
- 筛选激活（query 非空或 root/status 过滤生效）：`open = !collapsedInFilter[category]`，默认展开；点击组头把 category 加入/移出 `collapsedInFilter`，立即生效；任何筛选条件变化时清空 `collapsedInFilter`；清空筛选后恢复 `openGroups` 持久值。
- 可视化：chevron 旋转；`aria-expanded`；`aria-controls` 指向 `ul id=skn-group-<index>`（id 用稳定 hash/序号，避免中文/空串 id；例如 `skn-group-` + encodeURIComponent? 用 category 的 base64? 简单用递增索引 key 但折叠状态按 category，DOM id 可用 `skn-group-`+index）。
- 批量：见 §5.4；一次 `skill.bulk` 包含 group 全部技能（即使部分已关闭也传全部 enabled 目标值，宿主会返回 unchanged/applied/refused 每行）；pending 时菜单项禁用 + trigger aria-busy；结果反馈 `skills.bulk.result` + 失败详情；行内 shadowed 状态随新 state 更新。
- 展开/收起动画：无（立即），chevron 120ms 旋转。

### 8.4 MCP 流程

**行派生状态**（函数 `serverView(server)`，纯函数便于测试）：

| 条件（按优先级） | 状态 key | 徽章色调 | 说明/hint | 操作 |
|---|---|---|---|---|
| `enabled === false` | `skills.state.disabled`（已关闭；保留现有复用键） | muted | — | 编辑/删除（可编辑时）；无重新注册（test 20c） |
| `phase === 'failed'` | `mcp.status.failed` | bad | `mcp.statusHint.failed`（+ lastError） | 重新注册（enabled+writable）、编辑 |
| `phase === 'pending' \| 'loading'` | `mcp.status.connecting` | info | —（spinner） | 重新注册禁用（连接中）；编辑仍可 |
| `enabled && declared && phase === null` | `mcp.status.pendingRestart`（若最近结果为 restart-required）或 `mcp.status.disconnected` | warn | `mcp.statusHint.disconnected` | 重新注册；编辑；重启宿主提示 |
| `enabled && !declared && phase === null` | `mcp.status.disconnected` | warn | `mcp.statusHint.disconnected` | 重新注册/开关（按 addressable） |
| `phase === 'active' && tools.length > 0` | `mcp.status.connected` | ok | meta `mcp.tools.count` | 展开看工具/配置；重新注册 |
| `phase === 'active' && tools.length === 0` | `mcp.status.connected` + `mcp.tools.none` | ok/neutral | `mcp.statusHint.noTools` | 重新注册；编辑 |
| 其他（unloading 等） | `mcp.status.disconnected` | warn | `mcp.statusHint.disconnected` | 重新注册 |

- 行 meta 保持 `mcp.tools.count`（`2 tools`）与 `mcp.tools.none`（`No tools`）——test 8 依赖；不再显示英文 `状态: active`，展开区事实里用 `mcp.phase.*` 本地化展示 phase（active→`mcp.phase.active` 等，null→`mcp.phase.none`）。
- **添加**：点「添加服务器」→ 关闭导入表单、清空确认/错误、打开添加卡，焦点到 name 输入；填写→内联校验→提交（Add）→pending（Cancel 仍可点？提交后 Cancel disabled）→按结果：persisted 关闭清空并反馈；refused 保留 + 错误块 + 焦点错误块；HTTP/网络按 F-02/F-04b。与 test 18 兼容（Add 按钮文本 `mcp.create`='Add'；提交 op 仍是 `mcp.add`，字段为 config+note+serverName）。
- **导入**：见 §5.6；与 test 18b 兼容（同一表单、名称必填、原文原样、落盘关闭清空、被拒保留）。
- **编辑**：点行头「编辑」→ 直接展开行并在行头下方显示编辑表单（不要求先展开，满足 F6.13b/test 20b）；工具列表/事实隐藏；焦点到第一个可编辑字段（transport 或 command/url）；Cancel 退出编辑并回焦 Edit 按钮；Save 提交 `mcp.configure`（含完整 config 与 note）；persisted 退出编辑并更新行；refused 保留表单与输入 + 错误块 + 焦点错误块；编辑期间 `open` 保持 true（表单在行内）。
- **删除**：见 §5.6 行内确认；首点不发请求；确认后 op `mcp.remove`；结果 applied/unchanged → 行消失，焦点移到下一服务器的首操作（或「添加服务器」按钮，若列表空）；refused/restart-required → 行保留/反馈；HTTP 错误 → 退出确认 + 保留行 + 错误反馈 + 可重试。**无 window.confirm**。
- **重新注册**：仅 `enabled !== false && writable !== false` 行显示（test 20c 的 disabled 行不显示）；外部行同样有（需 addressable/manager 可用？test 20c 的 outer 需要出现，即使 addressable false 也出现！注意测试 fixture outer: `addressable:false, readOnlyReason:'management-required'`，test 20c 仍要求 `controls.some(aria-label endsWith ': outer')`。所以重新注册的显示条件不能依赖 addressable，保持现有条件 `enabled !== false && writable !== false`，仅当 `mcpClientAvailable === false` 时禁用并说明；managerAvailable false 时不因此隐藏（宿主前端重连可能仍可? 以业务为准，按现有继续显示，如果后端拒绝则反馈）。点击后 pending（保留文本，spinner，aria-busy），结果反馈含 detail（工具数原文），state 更新；不会悄悄把关闭的服务器连上。
- **导入/添加对已存在同名**：宿主拒绝/unchanged；UI 保留表单并显示原因（unchanged 视为持久化但提示 `status.unchanged` + detail？F6.8 说同名已声明不得覆盖，报 unchanged；对添加表单，unchanged 不是成功新增——应关闭表单并提示 unchanged + detail，或保留？按“persisted 三态关闭表单”规则，unchanged 关闭但反馈条明确“No change needed”+ detail（如已存在）；用户不会误以为新增成功。文档说明这一点）。

### 8.5 发现配置编辑与重置

- 字段控件保持现有 ID（`skill-mcp-panel-page-<key>`）与 Reset 文案（Reset/重置）和数量 10（test 14/16 依赖）；分组只做视觉容器，不隐藏字段（全部始终渲染在配置子面板或兜底卡片中）。
- **文本/数字字段**：本地 draft；onChange 只更新 draft 和本地校验状态（不写）；onBlur 或 Enter 触发 commit；Escape 放弃 draft 回当前值并清错误（textarea 同样处理 Escape）；校验规则：maxDepth 整数 1–12；rank 整数（允许负数？宿主可能允许；校验整数即可，若宿主 schema 有范围则以后端为准，客户端至少整数）；watchDebounceMs 整数 ≥50；providerName 非空（trim）；roots → 行数组（trim、去空行），空数组 → `config.unset`（保持现有“清空恢复默认”语义）；number 空字符串 → 校验失败，不当作 0（修复 I-08）。校验失败：字段内联错误（`config.error.*`）、`aria-invalid`、不发送；修正后 blur/Enter 再提交。
- **复选框/下拉**：立即提交（test 16 断言）；提交期间禁用该字段并显示保存中；失败时回滚到服务端当前值（draft 清空）+ 字段内联错误/反馈条（由于控件无草稿，失败后显示 state 原值 + 错误）。
- **提交**：`config.set`（value）/ `config.unset`（Reset 或清空 roots）；pending 只锁该字段（及关联保存状态），不锁整页；成功后用响应 state 更新、字段显示「已保存」`config.fieldSaved`（可保留为 12px 小字 2s 后消失？无定时器也可清空于下次编辑；规范：成功状态显示至该字段下次编辑或刷新，不自动消失，避免测试计时问题）；失败：保留草稿（文本/数字）并显示错误 + `config.fieldFailed`；HTTP 错误同 F-02；409 重试成功追加 `status.staleRetry`。
- **Reset**：每字段一个；触发 `config.unset`，禁用条件 writable false/busy；成功反馈 `config.fieldSaved`（detail 原文在反馈条技术行）；Reset 后 state.config 返回组合行默认值。
- **根目录状态**：渲染 `state.roots`（path/exists/skillCount）而非只渲染 config.roots；无效根用 `config.rootsMissing` 完整文案；与 `state.errors` 不重复堆叠（errors 在页级发现错误区，根列表显示本地化短状态）。
- **字段级 pending 与全局队列**：按 §7.2 串行提交；连续修改两个字段会排队，各自状态独立；如果前一个失败，后一个仍可提交。

### 8.6 键盘快捷键

| 快捷键 | 条件 | 行为 |
|---|---|---|
| `/` | 焦点不在 input/textarea/select/contenteditable，且无菜单/表单模态 | 聚焦当前 tab 对应的搜索框（Skills→技能搜索；MCP→服务器搜索）；preventDefault |
| `Escape` | 任意 | 依优先级关闭：菜单 → 行内删除确认（回焦 Remove）→ 打开的表单（取消并回焦触发按钮）→ 若有搜索文本且焦点在搜索框则清空（有筛选则第二次再清筛选）→ 文本/数字 draft 恢复为当前值（若焦点在该字段）→ 清除当前子视图筛选；不关闭页面/不触发浏览器返回 |
| `Ctrl/Cmd + Enter` | 焦点在添加/编辑/导入表单内 | 提交表单（等同点击 Add/Save/Import；校验不通过不提交，聚焦首个错误） |
| `Enter` / `Space` | 按钮/组头/开关/标签 | 原生激活；组头/行展开按钮切换；switch Space 切换 |
| `←` `→` `Home` `End` | 焦点在主 tab（role=tab） | 移动焦点并激活对应页（roving tabindex；循环或止于两端？按 WAI-ARIA 自动激活并循环可选；规范：到两端停止） |
| `↑` `↓` `Home` `End` | 批量菜单打开 | 菜单项间移动；`Escape` 关闭回焦 trigger |
| `Tab` / `Shift+Tab` | 全局 | 正常顺序；隐藏面板不参与；展开事实里的复制按钮在 Tab 顺序中紧跟行内容 |

不劫持浏览器刷新快捷键（F5/Ctrl+R）、不设单字母 j/k 导航（本页是表单/管理页，避免与输入冲突）。

### 8.7 焦点管理

- 初始加载：不抢焦点；加载失败时焦点移到错误卡（tabIndex=-1）；成功不改变焦点。
- 主 tab 切换：焦点留在被点 tab（aria-selected/tabIndex 更新）；面板 `tabIndex=0`，Tab 进入内容。箭头切换自动激活，面板内容更新。
- 子导航切换：焦点留在按钮；`aria-current` 更新；隐藏 panel 中元素不可 Tab。
- 打开添加表单：焦点到名称输入；取消/成功关闭后回焦「添加服务器」；打开导入：焦点到 textarea；取消/成功关闭回焦「导入 JSON」。
- 打开编辑：焦点到 transport 或 command/url；取消/成功退出后回焦该行「编辑」；删除确认：焦点到「取消」，取消/Escape 回焦「删除」；确认成功后焦点到下一行首操作或「添加服务器」，被删行消失不丢焦点到 body。
- 展开行/组：焦点留在触发按钮；内容渲染在按钮后（DOM 顺序）方便 Tab 进入；折叠后若焦点在内部（例如复制按钮已折叠）移到触发按钮。
- 反馈条：role=status/alert 自动播报；不抢键盘焦点；带关闭按钮可 Tab 到；技术详情用 `<details>`/按钮 aria-expanded，展开后焦点保持。
- 菜单：打开聚焦首项，关闭回焦 trigger；确认错误（refused）表单错误块获得焦点（tabIndex=-1）。

### 8.8 减少点击与状态保持（对照）

- 关闭一组技能：2 次点击（组头「批量」→「关闭本组全部」），原来不可达；单技能 1 次点击开关（无需展开）。
- 编辑 MCP 配置：行头「编辑」1 次点击直达表单（无需先展开；保持 F6.13）；不再丢高级键。
- 删除 MCP：2 次点击（Remove → 确认 Remove）替代 1 次危险点击；取消 1 次/Escape。
- 导入 MCP：1 个表单 1 次提交（保持 F6.9）；无预览中间步骤。
- 搜索/筛选/折叠/子视图在会话内记住；切 tab/入口不丢失；刷新后不丢。
- 展开的 MCP 行在 current session 内按 serverName 保持；新增/删除清理。
- 展开全部/收起全部 1 次点击。
- 行内复制路径/目标/工具名 1 次点击。
- 只读时控件禁用但仍可读/展开/复制/筛选。

### 8.9 与现有 `test/ui-page.mjs` 契约的保持/变更表

| 现有断言（行号） | 处理 | 说明 / 需更新的测试 |
|---|---|---|
| tab 数=2、tabpanel 数=2、只挂载两个 pane、tab 文本 ['Skills','MCP']（527–540） | **保持** | 主 tab 不变；子导航不使用 role=tab/tabpanel（用 nav + aria-current + section[hidden]）。 |
| 组件注册 5 槽位、inject `slots,locale`、无 settingsScope（469–522） | **保持** | 不改注册。 |
| 入口 select `aria-label='Entry location'`、写 config.set（545–557） | **保持** | 保留 select 与 id；入口卡片仍在页尾。 |
| pages=[] 无 tab、显示 `No page components`、Entry location 可达（559–563） | **保持 + 增强** | 同时会渲染兜底配置卡与 `page.emptyHint`；无 role=tab。 |
| N3 渲染/开关、`Manage nested skill discovery` 文本、scope 未读取（567–612） | **保持** | 副标题仍在所有 surface 渲染；开关仍是 input role=switch + onChange。 |
| 组默认折叠、无技能 switch、组头 aria-expanded=false、展开单组只出 1 个 switch（583–612, 614–624） | **保持** | 组头仍是 button[aria-expanded]（在 div 内）；其他新增 aria-expanded 按钮初始均为 false；批量按钮不带 alpha/beta… aria-label；无 role=switch 的分组控件。 |
| 状态三态文案 Applied / Saved — … / Refused、restart-required 不含 Applied（626–642） | **保持** | 反馈条文本仍在树内；`restart-required` 文案不改；不把响应放 portal。 |
| 未生效行包含 `still served by skill-filesystem`、`nearer registry layer`、`Hidden here, but still served`、delta switch checked=false（646–661） | **保持** | 短徽章用 `skills.state.ineffective`；状态行用 `skills.state.shadowed`；hint 用 `skills.state.shadowedHint`；switch checked=false。 |
| 冲突文本：名称、winner/loser path、`The first file wins`、`In effect`、`Overridden`；空态 `No duplicate skill names`（663–677） | **保持** | 冲突卡与空态保留这些文案；子面板默认挂载（hidden）。 |
| MCP 列表文本：github/outer、`Configured by an outer layer`、`only be toggled`、`harness manages this row`、`2 tools`、`No tools`、note `公司 GitHub`；展开后 `••••••`、`the stored value is kept on save`（680–710） | **保持** | 折叠态 meta 保留 count/none；note/external 提示仍常显；secret hint 在该 state 有掩码时显示。 |
| 空 MCP `No MCP servers are configured yet`；MCP 缺失/管理器缺失提示（700–708） | **保持** | 空态与提示条保留原文。 |
| load 失败包含 `could not be read` + Retry 按钮；state.errors 原文显示（713–720） | **保持** | `error.loadDetail` 保留；错误卡含 Retry 按钮文本。 |
| 409 自动重试 1 次且 revision 更新（722–733） | **保持** | PageApi 逻辑不变；新增 `status.staleRetry` 文本可附加，不影响断言。 |
| 写失败包含 `did not succeed`（735–746） | **保持** | `error.write` 文案保留。 |
| 搜索 description、排除、`1 skills` 计数（748–760） | **保持** | `skills.count` 文案不改；过滤立即生效；扩展字段不破坏该 fixture。 |
| 根筛选 select aria-label `Filter by root`（762–769） | **保持** | 保留 aria-label 与原生 select。 |
| 字典键集合相等、copy doc 列表=UI 键、文档声明数量=实现数量（779–806） | **变更（按新键更新文档）** | 新增键成对加入 `UI_ZH/UI_EN` 与 `docs/copy-zh-en.md` 计数校验区；修正第 179 行 139→264（已修正）；测试断言逻辑不变。 |
| zh locale 渲染中文标题（812+） | **保持** | 所有新键提供中文；页面标题中文不变。 |
| 配置 10 个控件按 id、hint 含 `need no restart`、有 Reset、无 dl（851–876） | **保持** | 控件 id/文案不变；配置区仍无 `<dl>`（根状态用 div/ul）；折叠态事实不渲染 dl。 |
| 配置 draft 只在 blur 写、数值为 number（882–899） | **保持** | 校验通过后行为一致；新增无效值不写。 |
| checkbox 立即写、Reset 写 unset、Reset 数=10（904–917） | **保持** | 保持 10 个 `Reset` 文本按钮；不加其他文字为 Reset 的按钮。 |
| preview 相关旧测试（如仍有 mcp.preview 断言） | 保持/按现状 | 本设计不删除 preview op；UI 不新增预览步骤。 |
| 只读字段 disabled + 文本含 `read-only`（919–925） | **保持 + 增强** | 所有写控件 disabled；readOnly 原文保留。 |
| 添加：`Add server`、name/transport/command 字段 id、空名 Add disabled、Cancel 在空名时可用、提交 mcp.add/note（930–985） | **保持** | 字段 id 与文案不变；新增加高级字段、名称 hint、内联校验；表单在结果显示前不关闭（mock applied 时随后关闭，不影响断言）。 |
| 导入 18b：同一表单、名称必填、提交 disabled 条件、原文原样、落盘关闭清空、被拒保留（986–1068） | **保持** | 不改约定；新增名称格式校验与多台提示。 |
| 展开/编辑 19：`Expand group` 文本、Edit/Save、预填 command、mcp.configure（1070–1094） | **变更（文案）** | MCP 行展开按钮文案改 `Show details`/`Hide details`（`mcp.expand`/`mcp.collapse`）；5 处 `textOf==='Expand group'`（693/1074/1121/1141/1161）改为 `Show details`；其余 Edit/Save 保留。 |
| 19b HTTP 预填 transport/url/headers，模板保留（1097–1135） | **保持** | 预填逻辑扩展为完整 config + 高级字段，原断言不变。 |
| 20 删除：`Remove` 文案、点击写 mcp.remove；外层无 Remove（1138–1148） | **变更（两步行内确认）** | 首点 Remove 不发请求并进入确认态；再次点确认按钮（文本仍 `Remove/删除`，aria-label `Confirm remove: <name>`）才发 `mcp.remove`；test 20/20b 需更新并新增「首点不写」断言；外层无 Remove 保持。 |
| 20b 行级操作常显：折叠态无 toolList、rowActions 2 个（Edit/Remove）及 aria-label `Edit: github`/`Remove: github`、点 Remove 直接删除、Edit 打开表单并隐藏工具列表、Cancel 后 toolList 恢复（1172–1208） | **变更（删除确认）+ 其余保持** | Edit/Remove 仍常显且 aria-label 不变；折叠态仍不渲染 `skn_toolList`（`.skn_toolList` 只在展开态）；删除改为两击（同 test 20）。若新增关闭按钮等不会影响 rowActions 过滤（只匹配 /^(Edit|Remove)$/）。 |
| 20c 重新注册：2 个 enabled 服务器各一个、aria-label 长 hint+`: github`、title=长 hint、mcp.reregister、detail 可见、外部行也有、关闭行无（1210–1257） | **保持** | 显示条件与 aria-label/title 文本完全不变；按钮仍文本 `Re-register tools`；detail 在反馈条显示。 |
| 21 详情：`skn_pageDetail` 仅 bundle、标题 `Skill & MCP management`、他人 subject 返回 null、row 详情不带 `skn_pageDetail`（1264–1300） | **保持** | 保留类与返回 null 逻辑、标题文案。 |
| 未知 state version 文本含 `unsupported state version`（841–847） | **保持** | 原始错误文本始终在技术详情/正文中渲染。 |

**新增测试（建议 test/ui-page 增补）**：分组批量菜单调用 `skill.bulk` 并显示 `skills.bulk.result`；未生效/已关闭状态筛选；搜索/筛选/子导航 sessionStorage 恢复；只读下技能开关与 MCP 开关 disabled；MCP 添加/编辑被拒保留输入并聚焦错误块；编码编辑保留 `toolCallTimeoutMs`/`failOnStartupError`/`reconnect`；两步行内删除与 Escape 回焦；导入多台被拒提示；工具 >20 渐进 20/+40、>10 过滤；冲突 resolvable/不可解说明；pages=[] 兜底配置与未知页空态；host 详情失败刷新横幅；首次加载骨架。

## 9. 双语文案（i18n）

### 9.1 现有 141 键审计

- 实现：`UI_EN`/`UI_ZH` 各 141 键、集合相等、占位符成对（已用脚本核对 `{...}` 集合无差异）；legacy card `en`/`zh` 各 40 键仍合并注册（共 181 键/语种）；`docs/copy-zh-en.md` 计数校验区列表与实现完全一致，但顶部写「各 141」、第 179 行写「139」→ **文档自相矛盾**（I-18）。
- 0 引用的 26 个页面键：`status.working`, `status.stale`, `status.staleRetry`, `error.load`, `error.unavailable`, `skills.disabledCount`, `skills.ineffectiveCount`, `skills.state.ineffective`, `skills.bulk.disableGroup`, `skills.bulk.enableGroup`, `skills.bulk.result`, `conflicts.count`, `conflicts.resolvable`, `conflicts.unresolvable`, `mcp.count`, `mcp.confirmRemove`, `mcp.field.timeout`, `mcp.field.failOnStartup`, `mcp.target`, `mcp.nameInvalid`, `mcp.nameDuplicate`, `config.rootsHint`, `config.rootsMissing`, `config.save`, `config.saved`, `config.dirty`。
- 处置：**全部保留**（测试与文案表依赖），其中 22 个在本次设计中接回（§1 D8/D9、§5、§7、§8）；`config.save/saved/dirty` 因自动提交设计仍不使用（标为废弃候选，待后续统一清理，不在本轮删键）；`config.rootsHint` 仍不使用（用 `rootsHintPage`），同样暂留。
- 现有 141 个键的**文本一律不改**（避免 test 5/6/7/8/9/10/13/15/16/20c 等精确断言变动）；仅新增键；`docs/copy-zh-en.md` 更新：顶部数字、计数校验区追加新键列表、第 179 行修正；`test/ui-page.mjs` 第 12 节的文档计数断言会自动校验新数量（无需改断言逻辑）。

### 9.2 修改/废弃

- 修改文本：无（0 条）。
- 新增 → 废弃候选（保留渲染不用）：`config.save`、`config.saved`、`config.dirty`、`config.rootsHint`；legacy card 40 键（已无 UI）待单独清理，不在本轮动（test 11 断言 `table.en.save` 仍存在）。

### 9.3 新增文案键（两语成对；所有新键需同时加入 `UI_ZH`/`UI_EN` 与 `docs/copy-zh-en.md` 计数列表）

| 键 | 中文 | English |
|---|---|---|
| `common.copy` | 复制 | Copy |
| `common.copied` | 已复制 | Copied |
| `common.copyFailed` | 复制失败 | Copy failed |
| `common.dismiss` | 关闭提示 | Dismiss |
| `common.yes` | 是 | Yes |
| `common.no` | 否 | No |
| `common.cancelFor` | 取消：{name} | Cancel: {name} |
| `page.updated` | 更新于 {time} | Updated at {time} |
| `page.refreshing` | 正在刷新… | Refreshing… |
| `page.unknown` | 该页面组件没有提供界面（{id}）。 | This page component provides no interface ({id}). |
| `page.emptyHint` | 页面组件重新启用后标签会恢复；仍可在这里调整入口位置和发现配置。 | Tabs return when a page component is enabled again; the entry location and discovery settings stay available below. |
| `page.crash` | 此部分渲染失败。 | This section failed to render. |
| `page.crashHint` | 请刷新页面；若仍然失败，请查看浏览器控制台。 | Refresh the page; if it persists, check the browser console. |
| `page.reload` | 重新加载 | Reload |
| `skills.subnav.label` | 技能子视图 | Skills views |
| `skills.subnav.list` | 技能清单 | Skill list |
| `skills.filters.clear` | 清除筛选 | Clear filters |
| `skills.filterStatus` | 按状态筛选 | Filter by status |
| `skills.filterStatus.all` | 全部状态 | All statuses |
| `skills.filterStatus.enabled` | 已启用 | Enabled |
| `skills.filterStatus.disabled` | 已关闭 | Disabled |
| `skills.filterStatus.ineffective` | 未生效 | Not effective |
| `skills.expandAll` | 展开全部 | Expand all |
| `skills.collapseAll` | 收起全部 | Collapse all |
| `skills.bulk.menu` | 批量… | Bulk… |
| `skills.bulk.menuLabel` | 批量操作：{group} | Bulk actions: {group} |
| `skills.bulk.menuList` | 批量操作 | Bulk actions |
| `skills.viewConflicts` | 查看冲突 | View conflicts |
| `skills.copyPath` | 复制文件路径：{name} | Copy file path: {name} |
| `empty.skillsHint` | 可在「发现配置」中添加或修正根目录，然后刷新。 | Add or fix a root under Discovery settings, then refresh. |
| `empty.searchHint` | 清除搜索或筛选后再试。 | Clear the search or filters and try again. |
| `empty.filter` | 没有符合当前筛选的技能。 | No skills match the current filters. |
| `empty.mcpHint` | 添加服务器，或粘贴现有客户端的 JSON 配置。 | Add a server, or paste an existing client's JSON configuration. |
| `conflicts.search` | 搜索冲突技能 | Search conflicts |
| `conflicts.emptyHint` | 多个根目录提供同名技能时会列在这里，并说明谁生效及原因。 | When several roots provide the same skill name, it is listed here with the winner and why. |
| `conflicts.rootOrder` | 根目录 #{index} | Root #{index} |
| `conflicts.action.reorder` | 调整根目录顺序 | Reorder roots |
| `conflicts.action.policy` | 更改冲突策略 | Change policy |
| `conflicts.unresolvableHint` | 该名字由更近的注册表层提供，调整本插件的根目录或策略不会改变结果。 | A nearer registry layer owns this name; changing this plugin's roots or policy will not change the outcome. |
| `conflicts.losers.more` | 还有 {count} 个被覆盖的文件 | {count} more overridden files |
| `mcp.expand` | 展开详情 | Show details |
| `mcp.collapse` | 收起详情 | Hide details |
| `mcp.search` | 搜索服务器 | Search servers |
| `mcp.searchPlaceholder` | 按名称、备注、目标或工具搜索 | Search name, note, target, or tools |
| `mcp.filter.status` | 按状态筛选 | Filter by status |
| `mcp.filter.all` | 全部服务器 | All servers |
| `mcp.filter.connected` | 已连接 | Connected |
| `mcp.filter.problem` | 需要关注 | Needs attention |
| `mcp.filter.disabled` | 已关闭 | Disabled |
| `mcp.emptyFilter` | 没有符合当前筛选的服务器。 | No servers match the current filters. |
| `mcp.status.connected` | 已连接 | Connected |
| `mcp.status.connecting` | 连接中 | Connecting |
| `mcp.status.failed` | 连接失败 | Connection failed |
| `mcp.status.disconnected` | 未连接 | Not connected |
| `mcp.status.pendingRestart` | 已保存，待重启生效 | Saved — restart required |
| `mcp.statusHint.failed` | 连接失败。可点「重新注册工具」重试；若仍失败，请编辑配置检查命令、地址或凭据。 | The connection failed. Try Re-register tools; if it still fails, edit the configuration to check the command, URL, or credentials. |
| `mcp.statusHint.disconnected` | 已启用，但宿主里没有运行中的实例。若保存时提示需要重启，请重启宿主。 | Enabled, but no live instance exists in the host. If saving said a restart is required, restart the host. |
| `mcp.statusHint.noTools` | 已连接，但这个服务器没有发布任何工具。 | Connected, but this server published no tools. |
| `mcp.phase.pending` | 启动中 | Starting |
| `mcp.phase.loading` | 加载中 | Loading |
| `mcp.phase.active` | 运行中 | Running |
| `mcp.phase.failed` | 失败 | Failed |
| `mcp.phase.unloading` | 卸载中 | Unloading |
| `mcp.phase.none` | 未运行 | Not running |
| `mcp.form.editTitle` | 编辑服务器：{name} | Edit server: {name} |
| `mcp.form.nameHint` | 名称会成为 mcp__<name>__ 工具前缀；只能包含字母、数字、下划线或连字符，长度 1–32。 | The name becomes the mcp__<name>__ tool prefix: letters, digits, underscores, or hyphens, 1–32 characters. |
| `mcp.form.advanced` | 高级连接选项 | Advanced connection options |
| `mcp.form.advancedHint` | 不常用，留空即使用客户端默认值。 | Optional; leave blank to use the client defaults. |
| `mcp.field.timeoutHint` | 单次工具调用的超时时间（毫秒）。 | Timeout for one tool call in milliseconds. |
| `mcp.field.failOnStartupHint` | 保存后用于下次宿主启动；对本次运行中的挂载，宿主始终按启动失败即报错处理。 | Saved for the next host start; for live mounts this session the host always treats a startup failure as an error. |
| `mcp.field.reconnectPreserved` | 已保留导入配置中的自动重连设置 | Keeps the reconnect settings from the imported configuration |
| `mcp.hint.credentials` | 值里可用 ${credential:NAME} 引用宿主凭据；保存前会检查凭据已配置。 | Use ${credential:NAME} to reference a host credential; each reference is checked before saving. |
| `mcp.urlInvalid` | 地址必须是完整的 http(s) URL | URL must be an absolute http(s) URL |
| `mcp.timeoutInvalid` | 超时必须是正整数（毫秒） | Timeout must be a positive whole number (ms) |
| `mcp.remove.confirmLabel` | 确认删除：{name} | Confirm remove: {name} |
| `mcp.remove.warning` | 删除后该服务器的工具会立即消失，它的配置与备注也会删除，且无法撤销。 | Removing it takes its tools away immediately and deletes its configuration and note; it cannot be undone. |
| `mcp.tools.filter` | 过滤工具 | Filter tools |
| `mcp.tools.filterPlaceholder` | 按名称或描述过滤工具 | Filter tools by name or description |
| `mcp.tools.showMore` | 显示更多（剩余 {count} 个） | Show more ({count} remaining) |
| `mcp.tools.showing` | 已显示 {shown} / 共 {total} 个工具 | Showing {shown} of {total} tools |
| `mcp.tools.noMatch` | 没有匹配的工具 | No matching tools |
| `mcp.tools.copyName` | 复制工具名：{name} | Copy tool name: {name} |
| `mcp.copyTarget` | 复制目标：{name} | Copy target: {name} |
| `mcp.import.multiError` | 一次只能导入一台服务器；含多台的文档请拆开逐台导入。 | Import one server at a time; split a multi-server document into separate imports. |
| `mcp.error.commandNotFound` | 找不到命令「{command}」。请安装它、在命令里写完整路径，或先关闭服务器再保存。 | Command “{command}” was not found. Install it, use its full path, or disable the server before saving. |
| `mcp.error.credentialMissing` | 凭据「{name}」尚未配置。请先在宿主凭据库中配置它，或先关闭服务器再保存。 | Credential “{name}” is not configured. Store it in the host credential store, or disable the server before saving. |
| `mcp.error.nameDuplicate` | 名称「{name}」已被占用，请换一个名称。 | The name “{name}” is already in use; choose another. |
| `mcp.error.generic` | 未保存，请查看下方原因。 | Not saved — see the reason below. |
| `config.group.scope` | 发现范围 | Discovery scope |
| `config.group.conflicts` | 冲突与监视 | Conflicts & watching |
| `config.group.advanced` | 高级与安全 | Advanced & security |
| `config.rootsStatus` | 根目录状态 | Root status |
| `config.rootSkillCount` | {count} 个技能 | {count} skills |
| `config.rootMissingShort` | 不存在或不是目录 | Missing or not a directory |
| `config.error.number` | 请输入数字。 | Enter a number. |
| `config.error.integer` | 请输入整数。 | Enter a whole number. |
| `config.error.range` | 请输入 {min}–{max} 之间的整数。 | Enter a whole number from {min} to {max}. |
| `config.error.min` | 不能小于 {min}。 | Must be at least {min}. |
| `config.error.required` | 不能为空。 | This field is required. |
| `config.error.invalid` | 值无效。 | Invalid value. |
| `config.fieldSaving` | 保存中… | Saving… |
| `config.fieldSaved` | 已保存 | Saved |
| `config.fieldFailed` | 保存失败 | Not saved |
| `config.conflictsLink` | 查看 {count} 处冲突 | View {count} conflicts |
| `config.fallbackHint` | 当前没有启用「技能」页面组件，发现配置在这里单独显示。 | The Skills page component is disabled, so discovery settings are shown here on their own. |
| `config.entrySection` | 入口与外观 | Entry & appearance |
| `error.loadTitle` | 无法读取宿主状态 | Could not load the host state |
| `error.refreshFailed` | 刷新失败，显示的是上次读取的状态。 | Refresh failed; showing the last loaded state. |
| `error.network` | 无法连接到宿主。请确认宿主仍在运行后重试。 | Could not reach the host. Check that it is running, then retry. |
| `error.timeout` | 宿主响应超时，请重试。 | The host took too long to respond. Retry. |
| `error.version` | 宿主状态版本不受支持（{version}）。 | The host state version {version} is not supported. |
| `error.technical` | 技术详情 | Technical details |
| `error.stale` | 状态再次过期，已重新读取，请重试刚才的操作。 | State changed again and was re-read; retry the action. |
| `error.writeUnknown` | 写入结果未知；已重新读取宿主状态，请确认后再决定是否重试。 | The write outcome is unknown; the state was re-read — check it before retrying. |
| `error.discoveryTitle` | 发现过程中的问题 | Discovery problems |
| `error.retryAction` | 重试操作 | Retry action |
| `readOnlyDetail` | 宿主没有可写的设置提供方。可以查看状态，但不能修改开关、服务器或配置。 | The host has no writable settings provider. You can view state, but cannot change switches, servers, or settings. |
| `entryMode.section` | 入口与外观 | Entry & appearance |

合计（已与最终实现核对）：现有 141 + 实现新增 123 = **264** 个页面键/语种 = 本文档表列 118 键 + 实现为 detailCode 增补的 5 键（`mcp.error.mcpClientUnavailable`、`mcp.error.providerUnwritable`、`mcp.error.configInvalid`、`mcp.error.templateInvalid`、`mcp.error.importUnnamed`）；legacy card 40 键不变，合并 304 键/语种。已核对：`src/client/i18n/page.en.js` / `page.zh.js` 各 264 键且集合相等；`docs/copy-zh-en.md` 顶部「各 264」、第 179 行「264」及计数校验列表均与实现一致；`test/ui-page.mjs` 的文档计数断言通过（273/273）。

### 9.4 文案规范

- 中文为主，英文自然、动词开头（按钮）；不出现硬编码可见英文（宿主 detail/错误原文、原始路径、tool 名、phase 数据值除外；原始错误放技术详情）。
- 插值占位 `{name}/{provider}/{count}/{reason}/{time}/{min}/{max}/{shown}/{total}/{command}/{index}/{shown}/{group}/{id}/{version}` 两语必须都存在且语义一致（同 9.3 表）。
- `restart-required` 文案不得读作成功；`shadowed` 不得读作已关闭；错误标题不把“重试”写成“保存成功”。
- 新增键命名沿用现有域：`common.* / page.* / skills.* / conflicts.* / mcp.* / config.* / error.* / empty.* / entryMode.* / status.* / readOnly*`；不新建平行域。

## 10. 响应式与无障碍

### 10.1 响应式

- 断点：容器查询以 `.skn_page` 为容器（`container: skn-page / inline-size`）；为避免容器查询不能选自身，padding 用 viewport media：`@media (max-width: 767px)` 时 panel `padding: 20px 20px 48px`、title 18/24、tab 间距 16、toolbar 换行；`@container skn-page (max-width: 720px)`：头部/工具栏/行头切紧凑布局（MCP 两行网格、filter 控件换行、facts 单列、工具行单列）；`@container skn-page (max-width: 500px)`：子导航横向滚动、行 padding 10、动作按钮换行、搜索框整行、描述 clamp 2、按钮 min-height 34、复制/图标按钮 32×32。
- 粗指针：`@media (pointer: coarse)` 输入/select/textarea 字号 16px（防 iOS 缩放）；按钮/开关/tab 命中区 ≥44px；hover 样式只在 `@media (hover: hover)`。
- 不出现横向滚动（`overflow-x: hidden` 或严格换行）；长路径/工具名 `overflow-wrap:anywhere`；test：1440/1024/820/390 宽下 `documentElement.scrollWidth <= clientWidth`、panel 内无元素溢出。
- 四入口宽度来源：panel 可用宽度 = 视口 − 侧栏（280 或 60 图标栏）；tab = 960 列；detail = 宿主详情列（~852）；settings 窄栏；容器查询自动响应，不写死视口假设。

### 10.2 无障碍清单

- 标题层级：每个 surface 1 个标题（panel h1/h2? 现有 h3 可改为 h2 但 test 不查 tag；建议页面标题用 `h1` 或 `h2`，子区块 `h2/h3`；don't skip levels；子导航/nav aria-label；MCP 列表用 `ul/li`，工具列表 `ul/li`，事实 `dl` 仅展开。
- 键盘可达：所有交互控件原生 button/input/select/textarea（自定义菜单用 button + role=menuitem + 键盘管理）；无 div onClick；Tab 顺序 = 视觉顺序（MCP 行头在紧凑布局用网格改变视觉位置时，保证 DOM 顺序 title→actions→switch 或明确 CSS 不改变焦点预期；若网格重排导致视觉顺序变化，请以 DOM 顺序为可访问顺序并让视觉匹配：紧凑用 title + switch 行、actions 行，可把 switch 放 DOM 在 actions 之后但用 grid-area 放到右上，焦点顺序略异——规范：DOM 顺序 title → switch → actions，宽版 grid 视觉 title actions switch 需谨慎；**最终采用 DOM：title、switch、actions**，宽版 grid-area 设为 `"title actions switch"`（switch 在 DOM 中位于 actions 前但视觉最右），这样紧凑时 Tab 顺序 title→switch→actions 与视觉 title/switch 行 → actions 行一致；宽版键盘顺序 title→switch→actions 与视觉 title/actions/switch 略异但可接受，或宽版也用 `"title switch actions"`？建议宽版按钮顺序为 重新注册/编辑/删除/展开 后接开关（视觉操作在左、开关最右）；为一致的键盘顺序，使用 DOM：title → actions → switch，宽版视觉一致；紧凑视觉 title/switch 行 + actions 行但焦点顺序 title→actions→switch，读屏/键盘仍可用，文档注明。或紧凑也用 title → actions → switch（三行/两行）不把 switch 提前。为简单与一致：**DOM 与视觉顺序统一为 title → actions → switch；紧凑时 actions 换到下一行时 switch 同行居右？** 这无法同时满足，因此决定：紧凑时 switch 仍在 actions 之后（同一行或换行），不单独提前；通过 CSS `grid-template-areas: "title title" "actions switch"` 让开关与动作同行靠右，标题占满第一行。这既保证视觉关联又保持 DOM 顺序 title→actions→switch。宽版：`"title actions switch"`。就这么定。
- `aria-live`：反馈条单一区域（成功 polite、错误 assertive），不要多个 live region 重复播报；导入报告 `aria-live=polite`；骨架 `aria-busy` + sr-only loading；状态徽章无需 live（行更新由反馈条播报）。
- 可访问名称：所有图标按钮有 `aria-label`（复制、关闭、菜单 trigger、图标化时的展开/编辑/删除）；tab 文本；checkbox/switch 有 label 或 aria-label；搜索/筛选有 aria-label；图像/装饰 SVG aria-hidden。
- 状态：aria-expanded + aria-controls（组头、行展开、高级选项、详情）；aria-selected（主 tab）；aria-current（子导航）；aria-pressed（状态 chips）；aria-invalid + aria-describedby（错误）；aria-busy（pending 区域/按钮）；disabled 原生属性。
- 对比度：所有正文/提示用 label-primary/secondary，语义文字 50/50 混色（≥6.26:1 亮 / ≥9.78:1 暗），焦点环 4.23:1（亮）/7.83:1（暗）≥3:1 非文本；禁止纯绿色/琥珀色作亮色文字；禁用态除外。
- 减少动效：`prefers-reduced-motion: reduce` 关闭 chevron/thumb transition、spinner 旋转、菜单/toast 淡入；不影响功能与 aria-busy。
- 触控：命中区最小 24×24（WCAG 2.2 AA），设计目标 44×44（按钮/开关/复制/行内操作通过 padding/pseudo 扩展）；粗指针字号 16px。
- 颜色不单独表意：状态都有文字/图标；选中 tab 有下划线 + aria-selected；开关有 aria-checked/checked；错误有文本 + 图标。

## 11. 性能与规模

- 139 技能 / 24 分类：初始只渲染 24 个组头（约 840px），不渲染行/事实；搜索过滤是纯数组过滤，139 项 <2ms；仅在过滤/展开时渲染匹配行；React 行组件轻量、key 用 skill.name；批量更新后一次性替换 state。
- 120+ 工具：折叠态不渲染工具 DOM；展开后工具列表独立滚动且初始只渲染 20 条，+40 渐进；过滤输入在 >10 时出现；不因工具数线性撑高卡片。
- 写操作：响应自带 `state`（ApplyResponse），不额外 GET；串行队列避免 revision 竞争；409 最多自动重试一次；失败/网络异常才重读 `/state`。
- 轮询：无定时器；focus/visibility 条件刷新（>10s 空闲）；避免后台负载和测试干扰。
- 渲染稳定性：切换 tab/子导航/筛选不重建输入焦点；隐藏 pane 保持挂载（test 要求）；表单草稿保存在本地 state 不随父级刷新丢失。
- 与后端目标：`/state` P95 < 500ms（N5 后端保证），前端不新增请求；首次加载只 1 次 GET；写请求 1 次 POST（409 时 2 次）。

## 12. 验收清单（可截图 / 可自动测）

**A. 视觉与 Token**
1. CSS 中颜色字面量（hex/rgb/hsl/命名色/`--dsw-static-*`）计数 = 0（只允许 `var(--dsw-alias-*)` / `color-mix(alias)` / `transparent` / `currentColor`）——静态扫描测试。
2. 仍只有 1 个注入 `<style data-plugin-css>` 标签、类名全 `skn_` 前缀——`test/client.mjs`/新增扫描。
3. 亮/暗截图（1440 与 390）下正文/提示对比度达 AA（用脚本按 §4.3 计算）；badge/warn/ok/error 文字 ≥4.5:1。
4. 主按钮文字用 `label-primary-foreground`，亮/暗均清晰（无白底白字）；按钮 focus-visible 有 2px 蓝环（键盘截图/自动化）。

**B. 信息架构 / 四入口**
5. panel：title 20px + 副标题 + 刷新；内容最大宽 960 居中；无重复 h4「技能」；tab 行 + 子导航 sticky。
6. tab 表面：无插件大标题、无重复刷新标签（仅一个「刷新」）；搜索框 ≤320px、根目录下拉 ≤220px（不再 956px 整行）；副标题仍含 `Manage nested skill discovery`。
7. detail：仅 bundle 详情有 `.skn_pageDetail` 顶部分隔；row 详情无；标题 14px；第三方插件详情不渲染本区块。
8. 子导航 3 项（aria-current）切换，`role=tab` 仍恰好 2 个、`role=tabpanel` 仍恰好 2 个；默认技能清单。
9. `pages=[]`：无 tab、显示 `page.empty` + `page.emptyHint` + 兜底发现配置卡（10 字段）+ 入口卡；`pages=[mcp]`：仅 MCP tab + MCP 列表 + 兜底配置卡 + 入口卡；含未知 id：标签出现，点开显示 `page.unknown` 空态且可切回；`pages` 仅 skills：子导航三视图可用。
10. 入口卡片在所有 pages 状态和四种 surface 末尾可见，select aria-label 仍为 `Entry location`，写 `config.set entryMode`。

**C. 技能**
11. 默认全组折叠，无技能 switch 渲染；点组头（chevron 可见）展开；展开只出本组行；组头 aria-expanded/controls 正确。
12. 搜索（名称/描述/类别/提供方/路径/根之一命中）即时过滤并自动展开匹配组；过滤态可手动折叠/展开；清空筛选恢复之前折叠状态。
13. 状态筛选（全部/已启用/已关闭/未生效）与根筛选组合生效；计数 `skills.count` 随结果更新（1 skills 断言）；已关闭/未生效计数 >0 时显示。
14. 未生效行：短徽章 `未生效` + 状态行包含 `Hidden here, but still served by <provider>`（zh 对应）+ hint；不显示 `已关闭`；switch checked=false；点「查看冲突」切到冲突子视图并高亮同名冲突（或提示无冲突）。
15. 批量菜单：打开聚焦首项、方向键/Home/End/Escape；选「关闭本组全部」发一次 `skill.bulk`（names=该组全部技能，enabled=false），反馈条显示 `skills.bulk.result`；只读时菜单项禁用。
16. 展开全部/收起全部生效；折叠/展开状态、搜索/筛选/子导航在切换入口或刷新后从 sessionStorage 恢复；无 sessionStorage 时降级不报错。
17. 行展开事实：path 可复制（写入剪贴板并反馈 `已复制`）、provider/rank/model/user 显示；折叠态无 `<dl>`（defs=0）；`/` 聚焦搜索，Escape 清搜索/清筛选。

**D. MCP**
18. 服务器卡片：名称/声明来源/transport/状态徽章/工具数（2 tools / No tools）可见；aria-label `Edit: github`、`Remove: github` 不变；折叠态无 `.skn_toolList`。
19. 状态派生：enabled=false → 已关闭且无重新注册；active+tools>0 → 已连接；active+0 tools → 已连接 + 无工具提示；failed → 连接失败 + hint；declared enabled phase null → 待重启/未连接 + hint；不把原始 `active` 作为主状态显示。
20. 展开详情：看到 command/url/args/env/cwd/headers/timeout/reconnect 等配置事实（env 为空也不丢 command/url）；只有含 `••••••` 的行才显示 `mcp.secretMasked` 提示；`${credential:...}` 原样可见；点复制 target/工具名成功反馈。
21. 工具列表：>10 个出现过滤框；>20 个初始 20 条 + `Show more (N remaining)` 每次 +40；过滤时全部匹配；头显示 `Showing X of Y tools`；无匹配显示 `No matching tools`；列表最大高 300px 独立滚动、卡片高度不随 120 工具线性增长。
22. 添加：打开表单焦点在名称；空名 Add 禁用、Cancel 可用；名称格式即时错误；stdio 无 command / http 无 URL 禁用提交；成功关闭清空；**被拒（refused）保留所有输入、表单不关闭、焦点到错误块、宿主 detail 原文可见**；网络/HTTP 错误保留表单。
23. 编辑：行头 Edit 直接出表单（无需先展开），工具列表隐藏；预填完整 config（stdio/http）、高级字段与原始 reconnect/expandTemplates；保存发 `mcp.configure` 含完整 config；被拒保留编辑表单；Cancel 退出并回焦 Edit。
24. 删除：首点 Remove **不发任何 `/apply`**；出现确认条，焦点在 Cancel；Esc/取消回焦 Remove；再点确认按钮才发 `mcp.remove`；成功后行消失、焦点到下一行或「添加服务器」；外部层行没有 Remove。
25. 重新注册：仅 enabled+writable 显示（关闭行没有；外层行有），文本/aria-label/title 与现有测试完全一致；点击发 `mcp.reregister`，返回 detail（含工具数原文）显示在反馈条；mcpClientAvailable=false 时禁用说明。
26. 导入：单表单（文档+名称必填+备注可选）一次提交；名称空/格式错禁用 Import；文本原样发送；多台文档被拒提示（有 code 时 `mcp.import.multiError`）；落盘关闭清空，全被拒保留；报告 aria-live。
27. 删除/编辑/导入/添加与本地状态：刷新不打断表单；刷新失败显示旧数据 + `error.refreshFailed` 横幅；focus 静默刷新只在 >10s、无写、无表单时发生。

**E. 异常与只读**
28. 首次加载显示骨架 + sr-only loading；加载失败保留 surface 头部，错误卡含 `could not be read` 文案 + Retry + 技术详情；未知 version 时 `unsupported state version` 仍在树内；Retry 重新 GET。
29. 写失败显示 `did not succeed` / 本地化原因 + 表单保留 + 可重试；409 自动重发一次且 revision 更大；第二次 409 显示 `error.stale`；写结果未知（网络异常）自动重读 `/state` 并显示 `error.writeUnknown`，不自动重发。
30. `restart-required` 反馈条用 warn 样式 + `Saved — takes effect after the host restarts`，不出现 `Applied`；行显示待重启徽章。
31. `writable=false`：只读横幅 + 所有写控件 disabled（技能 switch、MCP switch/actions、添加/导入、配置字段/Reset、入口 select），title 说明；文本含 `read-only`；读取/搜索/折叠/复制仍可用。
32. `mcpClientAvailable=false` / `managerAvailable=false` 提示条与按钮禁用；不崩溃。
33. 组件渲染抛错时 ErrorBoundary 显示 `page.crash` + `重新加载`，入口卡片仍在；不白屏。

**F. 配置**
34. 10 个字段按 3 组显示，控件 id 仍为 `skill-mcp-panel-page-<key>`，恰好 10 个文本为 `Reset` 的按钮；hint 含 `need no restart`；初始页面 defs=0。
35. 无分组：按下拉/复选框立即写；文本/数字仅 blur/Enter 写（输入不写）；非法值（空数字、越界、小数、空 provider）不发送、显示内联错误 `aria-invalid`、Esc 恢复草稿；修正后可提交。
36. 根目录状态列表显示每个根的 path/exists/skillCount；缺失根显示 `config.rootsMissing`；`state.errors` 原文在页级发现错误区可见。
37. Reset 发 `config.unset`；roots 清空发 `config.unset`；字段 pending 只锁本字段；成功显示已保存；失败保留草稿 + 错误提示。

**G. 双语 / 无障碍 / 回归**
38. zh/en 键集合相等、计数校验区列表=实现、文档声明数量=实现（最终 264）、占位符成对；切 zh 渲染中文（标题、按钮、aria-label、空态、错误）；新增键无硬编码英文。
39. 主 tab 键盘 ←/→/Home/End + roving tabindex + aria-controls/labelledby；子导航 aria-current；组头/行 aria-expanded+controls；chips aria-pressed；菜单键盘可达。
40. 所有图标按钮有 aria-label；所有 input/select/textarea 有可见 label 或 aria-label；反馈条 role=status/alert；错误关联 aria-describedby；focus 可见（截图）。
41. 快捷键 `/`（输入框内不触发）、Escape（按层级关闭/回焦）、Ctrl/Cmd+Enter（表单提交）；焦点管理（添加/编辑/删除确认/错误/成功关闭）符合 §8.7。
42. 390×844、820×900、1440×900 亮/暗：无横向溢出；刷新按钮不竖排；MCP switch 与动作同排/合理换行；工具名不逐词断行；对比度达标；reduced-motion 下无动画。
43. 现有 15 个测试套件全绿；仅按 §8.9 变更 test 20/20b 与 5 处 MCP `Expand group`→`Show details`，其余保持；新增测试清单（§8.9 末尾）覆盖并全绿。
44. 性能抽检：139 技能首次渲染只 24 组头；过滤 <50ms；120 工具展开初始 DOM 工具项=20；无定时请求（除 focus 条件刷新）。

## 13. 线框与流程示意

（另见 `docs/design/ui-redesign-wireframe.svg`：panel 版式与 MCP 卡片解剖彩色线框；以下为 ASCII 结构与流程。）

### 13.1 Panel — Skills 子视图（宽版）

```
| 技能与 MCP 管理                                         [刷新] |
| 管理分层技能发现、技能开关、同名冲突与 MCP 服务器。                |
| ─────────────────────────────────────────────────────────────── |
| 技能        MCP                                                   |
| ─────────────────────────────────────────────────────────────── |
| 技能清单   冲突 (1)   发现配置          ← 子导航（aria-current）  |
| [🔍 按名称或描述搜索        ] [全部根目录 ▾] [全部|已启用|已关闭|未生效] 共 34 个技能 |
| ─────────────────────────────────────────────────────────────── |
| ▸ （根目录直接层）                         10 个   [批量…]        |
| ▾ data-viz                                  1 个   [批量…]        |
|   ┌──────────────────────────────────────────────────────────┐   |
|   │ 名称   [已启用]                                  [switch] │   |
|   │ 描述描述描述描述（两行截断）                                │   |
|   └──────────────────────────────────────────────────────────┘   |
|   │ 名称   [未生效 ⚠]                               [switch] │   |
|   │ 描述…                                                     │   |
|   │ ⚠ 已隐藏但未生效，仍由 skill-filesystem 提供                │   |
|   │ 该技能由更近的注册表层提供… [查看冲突] [调整根目录顺序]       │   |
| ▸ diagramming                               1 个   [批量…]        |
| … 其余组头（默认折叠，仅组头渲染）                                 |
| ─────────────────────────────────────────────────────────────── |
| 入口与外观（永远在最后）                                           |
| [侧边栏 + 插件页 ▾]  当前占位提示…                                 |
```

### 13.2 Panel — MCP 子视图与卡片解剖

```
| 技能        MCP                                                   |
| [🔍 搜索服务器            ] [全部服务器 ▾] 4 个服务器 [添加服务器] [导入 JSON] |
| ┌────────────────────────────────────────────────────────────────┐ |
| │ bing-search  [本插件配置] [stdio] [已连接]                        │ |
| │                              [重新注册工具][编辑][删除][展开详情] [switch] │ |
| │ `pnpm dlx bing-cn-mcp`                                   [复制]  │ |
| │ 复用主配置的真实 MCP（可能受网络影响）                              │ |
| │ 2 个工具 · 已连接                                                │ |
| └────────────────────────────────────────────────────────────────┘ |
| ┌─ 展开后 ───────────────────────────────────────────────────────┐ |
| │ 配置事实：transport stdio · command pnpm · args dlx bing-cn-mcp │ |
| │           超时 默认 · 启动失败即报错 关 · 备注 …        [复制]    │ |
| │ 已注册工具   [显示 2 / 共 2 个工具]                              │ |
| │ ┌ max-height:300px 独立滚动 ──────────────────────────────────┐ │ |
| │ │ mcp__bing-search__bing_search [复制]  描述…                 │ │ |
| │ │ mcp__bing-search__crawl_webpage [复制] 描述…                │ │ |
| │ └────────────────────────────────────────────────────────────┘ │ |
| └────────────────────────────────────────────────────────────────┘ |
| ┌─ 删除确认态 ───────────────────────────────────────────────────┐ |
| │ 删除「sandbox-echo」？                                          │ |
| │ 删除后该服务器的工具会立即消失，它的配置与备注也会删除，且无法撤销。 │ |
| │                                       [取消(默认焦点)] [确认删除] │ |
| └────────────────────────────────────────────────────────────────┘ |
| 入口与外观 [侧边栏 + 插件页 ▾]                                     |
```

紧凑（≤500px）行头网格：`title` 占第一行，第二行 `actions` + `switch` 同行靠右；不再出现 switch 单独一行。

### 13.3 加载 / 失败 / 只读状态

```
首次加载:  [标题+刷新] [tab] [子导航] [骨架条×4] aria-busy=true
加载失败:  [标题+刷新] ┌ 无法读取宿主状态                              ┐
                       │ The host state could not be read: HTTP 500  │
                       │ [重试]  技术详情 ▸ unsupported…            │
                       └─────────────────────────────────────────────┘
刷新失败:  [旧内容保持]  ⚠ 刷新失败，显示的是上次读取的状态。[重试]
只读:      ⚠ 本部署的设置为只读。宿主没有可写的设置提供方…  [全部写控件禁用]
写被拒:    [表单保留] ┌ 已被拒绝：找不到命令「npx」…              ┐
                       │ 技术详情：command "npx" was not found on PATH │
                       └─────────────────────────────────────────────┘
```

### 13.4 MCP 行派生状态机

```
enabled=false ─────────────────────────────► [已关闭 muted]（无重新注册）
enabled=true
  phase=failed ────────────────────────────► [连接失败 bad]  hint + 重新注册/编辑
  phase=pending/loading ───────────────────► [连接中 info]   spinner
  phase=active & tools>0 ──────────────────► [已连接 ok]     N 个工具
  phase=active & tools=0 ──────────────────► [已连接 ok]+无工具 hint
  phase=null & declared ───────────────────► [待重启 warn]   hint + 重新注册（enabled+writable）
  phase=null & external ───────────────────► [未连接 warn]   hint + 重新注册（若 enabled）
  其他 ────────────────────────────────────► [未连接 warn]
任一写结果: applied/unchanged/restart-required → 反馈条 + 更新 state；refused → 保留表单/行 + 错误块/反馈条
```

### 13.5 技能 toggle 与配置字段时序

```
点击/空格 switch → pending(row)（disable 该 switch，aria-busy）→ 入串行写队列
  → POST /apply {revision, ops:[skill.toggle]}
  → 200: state=body.state → 反馈条 status(tone + detail) → 清除 pending → 行按新 state 重算
  → 409: GET /state 或使用响应 state 的 revision → 重发一次 → 成功追加 status.staleRetry；再 409 → error.stale
  → 4xx/5xx: 反馈条 error.write(reason)，state 不变，控件回原状态（可重试）
  → 网络异常: error.writeUnknown + 静默 GET /state 对账，不自动重发

配置文本字段: onChange(draft, validate) → blur/Enter(valid?) → 无效: inline error 不发送
  → 有效: field pending(保存中) → POST config.set/unset（串行）
  → 成功: state 更新 + 字段「已保存」；失败: 保留草稿 + inline error + fieldFailed；409/网络同上方
```

### 13.6 删除确认时序

```
[删除] 点击（不发请求）→ confirm 条入树，焦点移 Cancel
   ├─ Cancel / Escape → 退出确认，焦点回「删除」
   └─ 确认删除 → pending（确认按钮 disabled，aria-busy）→ mcp.remove
        ├─ applied/unchanged → 行移除；焦点到下一行首操作/「添加服务器」；反馈条
        ├─ refused/restart-required → 行保留/反馈条 detail；退出 pending
        └─ HTTP 错误 → 反馈条 error.write；退出确认，焦点保留/可重试
```

### 13.7 Skills 子导航与深链

```
子导航: [技能清单] [冲突 (n)] [发现配置]  (nav + aria-current)
  技能行「查看冲突」 ──► activeSubnav='conflicts'; 若有同名冲突 → 高亮/滚动到该卡；否则提示无冲突
  冲突卡「调整根目录顺序」──► activeSubnav='config'; 聚焦 roots textarea
  冲突卡「更改冲突策略」──► activeSubnav='config'; 聚焦 duplicatePolicy select
  配置卡「查看 N 处冲突」──► activeSubnav='conflicts'
  sessionStorage skn.ui.v1: {activeSubnav, skills.query/root/status/openGroups, conflicts.query, mcp.query/status, activePage?}
```

## 14. 实现映射与依赖

- **模块/组件映射**（详见 frontend-architecture.md）：`PageApi` 增加错误归一（status/网络/409/版本），`normalizeError`；`SkillNestingPage` 拆为 shell（头部、反馈条、tab、子导航、ErrorBoundary、入口卡）+ SkillsView（筛选、组、行、批量、冲突、配置）+ McpView（筛选、行、表单、导入、确认）；纯函数 `serverView(server)`、`filterSkills`、`deriveMcpCounts` 便于单测与 UI 测试。
- **与 backend-redesign 对齐**（已完成，见 backend-redesign.md §4.9）：① 可选 `detailCode`/`detailParams`（保留 detail 原文，参数白名单）——UI 映射 `mcp.error.*` / `mcp.import.multiError`，无 code 时回退原文；② 可选 `McpServerRow.lastError`（脱敏、运行时）用于 F-07；待重启由 `enabled && phase===null && declared` 推导，不要求新字段；③ `mcp.configure` 为全量替换，UI 必须提交完整 config（含原 `toolCallTimeoutMs/failOnStartupError/reconnect/expandTemplates`）；④ 409 仅表示未执行；其他超时/断连/500 无法区分是否已应用 → UI 重读对账；⑤ 不新增 `generatedAt`，客户端记录读取时间。
- **与 frontend-architecture 对齐**（§15.3 待确认项裁决）：
  1. 子导航 ARIA：`nav` + 按钮 `aria-current="true"`；`role=tab`/`role=tabpanel` 只给页面目录（2 个 tab、2 个 pane），子面板为 `<section hidden>`；test 1b/1d 不改。
  2. 仅 mcp / 无 skills 时配置归属：兜底独立配置卡（`page.section.config` + `config.fallbackHint`，位置在主内容之后、入口卡之前，含 10 字段与 Reset）；入口卡永远渲染（含 pages=[]）。
  3. 深链：v1 不改 hash、不监听 hashchange；sessionStorage `skn.ui.v1` + 页内动作深链；预留未来扩展。
  4. 工具计数：主文案保持 `mcp.tools.count`/`mcp.tools.none`（test 8 687–688 不改）；仅渐进/过滤时追加 `mcp.tools.showing`；`mcp.tools.noMatch` 用于过滤空。
  5. 子面板挂载：技能清单/冲突/发现配置三面板全部默认挂载 + `hidden` 切换；默认子视图=技能清单；test 7、14–17 不改。
  6. 删除确认：两步行内确认（无 window.confirm），焦点管理如 §5.6/§8.4；test 20/20b 按 §8.9 更新。
  7. 开关：保留 `<input type=checkbox role=switch>`，只改视觉（§6.2），不改 445–448/591–620/654/699/728/739 的测试选择器。
  8. 其他：MCP 行展开文案 `mcp.expand/mcp.collapse` 影响 5 处测试（693/1074/1121/1141/1161）；`Re-register tools` 的 aria-label/title 长 hint 不变（test 20c）；test 14 defs=0 → 折叠态不渲染 `<dl>`，事实只在展开区；test 5 的状态文案保留在页面树；test 13 的 `unsupported state version` 原文保留在错误详情；test 10 的 `1 skills` 与 `Filter by root` 不变。
- **文件清单（实现阶段，供参考）**：`lib/client.js`（或拆分后的 client 源码/构建产物 `lib/client.js` 保持 `window.__ModuleLoader__.load` 契约）；`docs/copy-zh-en.md`（新增键/计数）；`test/ui-page.mjs`（§8.9 变更 + 新增断言）；`docs/design/ui-redesign-wireframe.svg`（本设计附图）。不改 `lib/contract.js` 的必需字段；`detailCode`/`lastError` 为可选增量。
- **不在本轮范围**：不做技能内容编辑、不代理 MCP 工具调用、不做技能市场；不改宿主 built-in provider/preset；不改 `settingsScope` 使用（本页仍不依赖它）；不引入任何新 npm UI 依赖。

## 15. 待确认项与推荐默认值

| 项 | 状态 | 推荐默认值 / 裁决 |
|---|---|---|
| 子导航用 role=tab 还是 nav？ | 已裁决（告知 frontend-arch） | nav + aria-current，保住 2 个 role=tab 测试与宿主单层 tab 语义；未来若升级为 4 个页面组件再评估。 |
| 仅 mcp 时配置放哪？ | 已裁决 | MCP 页尾独立配置卡（`page.section.config` + `config.fallbackHint`），入口卡永远最后；pages=[] 同样显示兜底配置。 |
| 深链？ | 已裁决 | v1 sessionStorage + 页内动作；不碰 location.hash/hashchange。 |
| 工具头计数？ | 已裁决 | 保留 `mcp.tools.count` 主文案，仅渐进/过滤追加 `mcp.tools.showing`。 |
| 子面板是否隐藏挂载？ | 已裁决 | 三子面板全部挂载 + hidden；保住 test 7/14–17。 |
| 新增文案键数量 | 已核对（最终 264） | 实现新增 123 键（本文档表列 118 键 + 为 detailCode 增补的 5 键：`mcp.error.mcpClientUnavailable` / `providerUnwritable` / `configInvalid` / `templateInvalid` / `importUnnamed`），141+123=**264** 页面键/语种（+legacy card 40 = 304）；与 `src/client/i18n/page.{en,zh}.js`（各 264、集合相等）及 `docs/copy-zh-en.md`（264）一致；文档/实现计数已统一为 264，不再存在计数不一致。 |
| `detailCode`/`lastError` 是否本轮落地 | 依赖后端排期（backend-redesign §4.9 已纳入，建议 Phase 1/3） | 不阻塞 UI：无 code 时保留宿主 detail 原文并显示通用本地化标题；有 code 时映射 `mcp.error.*`/`mcp.import.multiError`。`lastError` 缺失时 hint 使用通用说明。 |
| 是否保留双 `刷新` 按钮（宿主与页内）？ | 可后续优化 | 本轮保留插件页内文字「刷新」（测试/可发现性需要），在 tab/detail 用 sm 描边，与宿主顶部刷新视觉区分；若后续宿主提供页面级刷新事件可合并。 |
| 旧 legacy card 40 键与无用的 4 个页面键 | 待清理 | 本轮不删（字典合并注册/test 11 断言 `save` 存在）；在后续版本统一清理并同步 copy 文档/test。 |
| 动画细节 | 待实现 | 默认无折叠高度动画（防列表跳动），仅 chevron/thumb 120ms 与 spinner；reduced-motion 全关。 |
