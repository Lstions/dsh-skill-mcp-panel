# 变更记录

本文件记录 `dsh-skill-mcp-panel` 的每个版本。

版本号遵循[语义化版本](https://semver.org/lang/zh-CN/)；每个已发布版本都对应一个
`vX.Y.Z` git tag，tag 指向的提交就是该版本的确定内容。

---

## 版本历史（含一次未能守住的记录）

| 版本 | 日期 | 提交 | 内容 |
|---|---|---|---|
| 1.15.3 | 2027-01-02 | 见下 | 兼容 DSH 0.4.1-alpha.2：`apply()` 不再返回普通对象（测试句柄由 `createSkillMcpPanel()` 提供）；版本 1.15.3 |
| 1.15.2 | 2026-12-27 | 见下 | 修复插件详情「设置」页组件块前多出的空白（宿主空槽位阻断首块去间距），设置首块与概述对齐；版本 1.15.2 |
| 1.15.1 | 2026-12-27 | 见下 | 复选框在行内垂直居中（桌面表格与 390 卡片）；插件详情「概述」接入精简中英文文档（`locale` `meta.detail` + npm 包内 `docs/DETAIL*.md`）；版本 1.15.1 |
| 1.15.0 | 2026-12-27 | 见下 | 后端重构（模块拆分/缓存/写队列/结构化错误/性能）；新技能管理台（清单/搜索高亮/行详情/状态筛选/批量与撤销/冲突视图/来源与设置/MCP/只读）；双行工作台顶栏；自定义复选框；P2 收敛与无障碍修复 |
| 1.14.0 | 2026-12-23 | 见下 | 适配 DSH 0.4.0 插件页 UI 改版：`engines.dsh` 扩到 0.4.0 线；详情/标签/面板三种版式分别适配，控件与标签样式改用当前 Host tokens |
| 1.13.0 | 2026-12-14 | 见下 | 适配 DSH 0.3.0：兼容性门禁放行（`engines.dsh` 扩到 0.3.0 线）、入口迁移到插件页 `plugins.tab`、MCP 工具数改读 `getAll()`、测试改为对照运行中的部署 |
| 1.12.1 | 2026-12-06 | 见下 | 工具数读取兼容 DSH 0.2.3 的注册表 API（`visible()`/`names()`），修复高版本宿主上所有 MCP 行显示「无工具」 |
| 1.12.0 | 2026-12-04 | 见下 | MCP「重新注册工具」（`mcp.reregister`）：声明行重挂、外层行 fiber 重启，工具数取自真实注册表 |
| 1.11.0 | 2026-11-14 | 见下 | 改名 `@lstions/dsh-skill-mcp-panel` 并补齐 npm 发布元数据（license/repository/engines.dsh/publishConfig） |
| 1.10.0 | 2026-11-14 | 见下 | MCP 行级操作常显（编辑/删除无需展开）、工具列表限高滚动、修复主面板无法滚动 |
| 1.9.2 | 2026-11-14 | 见下 | 修禁用态主按钮在深色主题下前景色被 `.skn_button:disabled` 覆盖（对比度 ≈1.9:1） |
| 1.9.1 | 2026-11-14 | 见下 | 组件 id 改为 `skill-mcp-panel-skills`/`-mcp`；侧边栏主面板整宽独立版式（限宽 920、标题行、间距） |
| 1.9.0 | 2026-11-14 | 见下 | bundle 分组多组件 + 动态页面目录 + 侧边栏入口（两个标签页）与 `entryMode` 开关 |
| 1.8.1 | 2026-11-13 | 见下 | 修「添加服务器」表单在名字为空时连取消按钮也被禁用（canSubmit 与 busy 分开） |
| 1.8.0 | 2026-11-13 | 见下 | 支持 `${credential:NAME}` 凭据模板：原样保存、自动展开、保存前解析并拒绝未配置的引用；模板不掩码 |
| 1.7.0 | 2026-11-13 | 见下 | 导入合并为一个表单（名称必填 + 备注可选）；保存前校验命令；挂载失败带真因；修主按钮对比度 |
| 1.6.0 | 2026-11-13 | 见下 | 导入改为两步：先预览，逐台**确认名称（必填）与备注（可选）**，再写入 |
| 1.5.0 | 2026-11-13 | 见下 | 新增 JSON 导入：粘贴 `mcpServers` 文档即可批量添加 MCP 服务器 |
| 1.4.4 | 2026-11-08 | 见下 | 澄清 MCP 面板的作用范围：只覆盖 DSH 组合层，不读其它客户端配置 |
| 1.4.3 | 2026-11-08 | `891f1a8` | 在 DSH 0.2.2-rc.1 上逐项验证；测试门禁不再依赖已删除的技能树 |
| 1.4.2 | 2026-11-08 | `036e8fb` | 源码移入插件集合目录的子目录；文档随之更新 |
| 1.4.1 | 2026-11-08 | `e4e215a` | 修复重启后已声明的 MCP 服务器不恢复、开关卡死 |
| 1.4.0 | 2026-09-28 | `1c56d5b` | 支持 DSH 0.2.0；修正 peer 范围；新增兼容性门禁 |
| 1.3.0 | 2026-09-22 | `48cc721` | 插件详情页注册；MCP 新增 / 修改 / 删除 |
| 1.3.0 | 2026-09-22 | `2aa18f3` | 迁移到 DSH 0.1.7 API；配置可编辑 |
| 1.2.0 | 2026-09-18 | `1735ed1` | 文档补充；`49ded37` 起重构为可安装 bundle 并改名 |
| 1.2.0 | 2026-09-18 | `8078ad3` | 技能开关、冲突报告、MCP 管理 |
| 1.1.0 | 2026-09-16 | `6a91986` | 初始版本：递归多根技能发现 + 设置卡片 |

### 这张表里有两行是同一个版本号 —— 这是缺陷，不是笔误

`1.3.0` 与 `1.2.0` 各自对应**两个内容不同的提交**：

- `2aa18f3` 与 `48cc721` 都写着 `1.3.0`，但后者多出 426 行，并且插件详情页的
  注册从 0 处变成 4 处 —— 也就是说 `2aa18f3` 的详情页是空白的，`48cc721` 才修好。
  用户报告「点进插件什么都没有」时，界面显示的正是 `1.3.0`。
- `8078ad3` 与 `1735ed1` 都写着 `1.2.0`，但 `49ded37` 把仓库从 `skill-nesting/`
  子目录改成了根目录包，包名也从 `dsh-skill-nesting` 改成 `dsh-skill-mcp-panel`。
  这是破坏性变更（安装路径与包名同时改变），按语义化版本应当升 major，实际却
  没有升版本号。

后果是：**在 1.4.0 之前，版本号无法唯一标识内容**。看到「1.3.0」无法判断拿到的是
修好的那版还是空白的那版。

因此：**可引用的版本从 `1.4.0` 开始**。更早的提交不补 tag —— 给一个本身有歧义的
版本号补 tag，只会把歧义固化成「官方发布」。历史保留原样，在此如实记录。

`test/version-check.mjs` 会阻止这件事再次发生：同一个版本号在下方出现两次即测试失败。

## [1.15.3] - 2027-01-02

### 兼容 DSH 0.4.1-alpha.2

- **插件入口不再返回 effect 值**：DSH 0.4.1-alpha.2 的 Cordis 4.3.1-alpha.3 会把函数插件的返回值按 effect 校验，普通对象会以 `Invalid effect` 让插件启动失败。`apply()` 现在只挂载并返回空值；原先供测试/探针使用的 live handle 改由 `createSkillMcpPanel()` 提供。
- 兼容性门禁与 README 兼容表加入 `0.4.1-alpha.2`；测试改为从 `createSkillMcpPanel()` 取 handle，并新增 `apply()` 返回空值的回归断言。
- 验证：`node test/all.mjs` 24 suites / 0 failed / 1 blocked（f44 本机环境），134/134 断言通过；在 DSH 0.4.1-alpha.2 的 Cordis 4.3.1-alpha.3 下加载插件为 ACTIVE。
- 版本号唯一来源为 `package.json`（README 安装示例与 Versioning 段同步 1.15.3；`lib/` 不写字面版本号）。

---

## [1.15.2] - 2026-12-27

### 插件详情「设置」页空白修复（用户反馈）

- 「设置」页在「包含的组件」前多出 **32px 外边距 + 32px 内边距**和一条分隔线；原因是 DSH 先渲染了一个空的 `plugins.bundle.settings` 槽位，导致宿主原定的 `.components:first-child` 去间距规则失效。「概述」没有这段槽位，因此没有空白。
- 在 `src/client/styles/client.css` 新增一条只作用于本插件详情页的规则：当空槽位是设置面板首块、且其后是宿主组件块时，去掉 `margin-top` / `border-top` / `padding-top`。设置页首块距标签栏由 **97px 降为 32px**，与概述内容起始位置对齐；若宿主以后在该槽位渲染真实设置项，规则不命中，保留原间距。
- 新增离线 CSS 断言（`test/client.mjs`）与浏览器 E2E 回归（`test/e2e/cases/entries.mjs`：设置页与概述页首块距标签栏差值 ≤1.5px）。
- 未修改 DSH 宿主；修复随插件 1.15.2 生效。

### 验证

- 构建 `lib/client.js` 338,306 B；`node scripts/build-client.mjs --check` up to date；`client` 38/38、`version-check` 21/21；沙箱 `entries` E2E 49/49；沙箱实测设置页首块距标签栏 32px（与概述一致）。
- 版本号唯一来源为 `package.json`（README 安装示例与 Versioning 段同步 1.15.2；`lib/` 不写字面版本号）。

---

## [1.15.1] - 2026-12-27

### 复选框垂直居中（用户反馈）

- 桌面表格的勾选列（`td.skn_colCheck`）改为 `vertical-align:middle`；390 卡片布局中让勾选列在跨两行的网格区域内 `align-self:center`。视觉框 18×18、命中区 28×28（fine）/44×44（coarse）、行高与表顶均不变。
- **实测**（真实浏览器）：1440（行高 83/63、表顶 128、首屏 11 行）、390 fine（行高 90、表顶 154、首屏 6 行@844 / 7 行@900）、390 coarse（行高 106、表顶 170、首屏 6 行@900）的复选框中心与行中心偏差均 ≤0.5px；表头全选保持居中；无横向溢出。

### 插件详情「概述」精简文档

- 新增 `docs/DETAIL.zh.md` 与 `docs/DETAIL.md`（精简中文/英文概述：定位、技能、冲突、MCP、来源与设置、入口），`locale/zh.json` 与 `locale/en.json` 的 `meta.detail` 分别指向它们；`package.json` 的 `files` 加入这两个文件，随 npm 包发布。
- 宿主插件详情的「概述」按显示语言读取 `meta.detail` 指定文档，不再回退为完整 README（沙箱本地 link 实测）。

### 验证

- 构建 `lib/client.js` 337,841 B；`node scripts/build-client.mjs --check` up to date；`ui-page` 787/787、`selectors` 224/224、`i18n-keys` 18/18、`panel-api` 16/16、`client` 37/37、`version-check` 21/21、`all.mjs` 24 suites / 0 failed / 1 blocked（f44 环境项）。
- 版本号唯一来源为 `package.json`（README 安装示例与 Versioning 段同步 1.15.1；`lib/` 不写字面版本号）。

---

## [1.15.0] - 2026-12-27

### 后端重构：模块化、缓存、并发与错误模型

- **按职责拆分 `lib/`，旧导出保持兼容**：原 `lib/index.js` 中的配置、provider、状态构建、写队列、掩码、MCP 管理与导入拆为 `config.js`/`provider.js`/`state.js`/`operations.js`/`concurrency.js`/`mask.js`/`mcp-manager.js`/`mcp-format.js`/`mcp-import.js` 等模块；`lib/index.js`、`lib/mcp.js` 保留为 facade 重新导出，既有 import 路径、包清单与配置/MCP 数据格式不变。
- **配置读取与扫描缓存**：`ConfigStore` 字段级缓存与 provider 扫描快照缓存，消除每次读取都 unwrap/`JSON.stringify` 整个配置的放大（实测 139 技能热 GET 约 145 次全量配置序列化）；技能开关等只改变发布投影的失效不再重扫整棵技能树，`state.invalidate()` 的强制重扫语义保留。
- **写操作串行与 revision fence**：HTTP 写队列串行、批量操作上限与 revision 推进；并发 `mcp.add` 不再丢更新；MCP 操作主动推进 revision。
- **MCP 生命周期与错误模型**：挂载/重连/启动超时与取消；`detailCode`/`detailParams` 结构化错误（原始 detail 保留）；`describe()` 结果深度掩码（嵌套 env/headers）；工具清单快照缓存，避免逐 server 全量工具枚举；`sanitizeResult` 脱敏；watcher 运行时开关、缺失根目录补齐、debounce maxWait 与错误重试修复。
- **性能门禁**：`DSH_PERF_STRICT=1 node test/backend-perf.mjs` 42 项通过——139 技能热 GET P95 ≈0.50ms（≤2ms）、50 MCP P95 ≈1.23ms（≤8ms）、`describe()` P95 ≈0.31ms（≤5ms）；热缓存 0 次文件扫描、0 次整份配置 stringify。

### 技能管理台（技能页新体验）

- **技能清单**：默认平铺 50 行、显示更多；名称与描述全文搜索（覆盖名称+描述高亮；**只在搜索词 ≥2 字符时高亮**，避免单字噪声）、相关度排序；状态/分类/来源筛选与真实计数（全部 206 / 已启用 / 已关闭 / 未生效）；行内展开详情（文件路径+复制、根目录、分类、提供方/优先级、模型/用户可调用、同名冲突入口）；空态可一键清除筛选。
- **选择与批量**：行选择与表头全选（当前筛选 N，含未渲染行）；全选三态 `indeterminate` + `aria-checked=mixed/true/false`；批量关闭需确认、启用无需确认；单次撤销（批量为一个撤销步）；部分失败/未生效/网络未知分别提示，`refused` 项保留选择。
- **冲突视图**：同名冲突列表（生效/被覆盖、来源与路径、当前策略解释）；「改用此文件」预览（移动来源顺序、受影响的其他冲突、新的生效者）→ 确认写入并撤销；「可解决 / 需调整策略 / 本插件无法改变」徽章与可自动修复资格一致；报错策略/外部来源/更近注册表层均解释原因。
- **来源与设置**：健康检查（不可读文件带「已跳过」、原始信息折叠、冲突/未生效/来源跳转）；来源目录草稿编辑（↑↓/移除/添加、校验、保存/取消、失败保留、未保存守卫、配置漂移横幅、离开保留草稿与「有未保存的修改」标记）；冲突策略、发现规则（maxDepth 等）、页面入口即时生效、MCP 服务器与高级字段；只读部署全部禁写；失焦不写、恢复默认清除非法草稿。
- **MCP 管理**：添加/编辑/删除服务器、启停、重新注册工具、工具清单、状态（已连接/需要关注/已关闭）、JSON 导入预览+两步确认、`${credential:NAME}` 凭据模板、结构化失败原因。
- **只读与恢复**：只读 provider 下写操作全部禁用并提示；加载失败可重试；刷新失败保留上次状态；`pages=[]` 空态指向「来源与设置」；渲染崩溃边界与复制反馈。

### 双行工作台顶栏（chrome）

- **5 条横带 → 2 条工作台带**（1440/1280 表顶 128px；此前 284px）：Row1（44px）= 标题（仅主面板可见 17px、完整不截断不省略；<860 及非 panel 表面 sr-only）+ 技能/MCP tabs + 子导航（技能清单 / 冲突 N）+ 状态分段（全部/已启用/已关闭/未生效，单 Tab 停靠+方向键）+ 来源与设置/刷新；Row2（44px）= ⚠ N 告警按钮（只计不可读/其他发现错误/缺失根/未生效，不含冲突；N=0 隐藏；`role=menu` 非 modal 弹层，Esc/外点/方向键/Enter/回焦）+ 弹性搜索（1440 523px、768 310px）+ 分类 + 来源；有活动筛选时「清除筛选」显示在搜索之前（桌面保持 6 次 Tab）。
- **上下文工具带**：冲突页 Row2 = 冲突搜索 + 共 N 处同名冲突；MCP 页 Row2 = MCP 搜索 + 服务器状态分段（4 项）+ N 个服务器；设置模式仅有 Row1（← 返回 + h2「来源与设置」+ 刷新，<860 仍可见）；副标题仅保留 sr-only 并通过 `aria-describedby` 关联。
- **窄屏（<640，390）三行网格**：Row1 tabs + 子导航 + 图标操作（44×44）；Row2 搜索 + ⚠；Row3 状态横向滚动 + 紧凑全选（44×44 仅复选框，`aria-label`/title 全称）+「筛选」按钮（活动筛选计数）；分类/来源收进非 modal 筛选面板（Esc/外点/完成关闭回焦，变更即过滤并清选择）。390 无横向溢出；fine 表顶 154px、首屏 7 整行；coarse 表顶约 170px、44px 触控命中、首屏 **6 整行**（390×900；390×844 为 5 行）。
- **可访问性与样式**：`role=tab`/`tablist` 与子导航 nav 分离；状态 radiogroup、告警 menu、筛选面板与 `aria-controls`/`aria-expanded`；`/` 快捷聚焦搜索；粗指针下新控件 ≥44×44（状态 chips、告警、筛选、紧凑全选、tabs/子导航/设置/刷新、开关等）；亮/暗全部 Host tokens，CSS 无硬编码颜色；删除旧 `[data-skn-health]`/`[data-skn-alert]` 条与重复冲突告警 chip。

### 自定义复选框（用户反馈「左边小方框太丑」）

- 表格行、表头全选与 390 紧凑全选统一为自定义复选框视觉（不再直接显示浏览器原生方框）：视觉框 18×18、圆角 5px、1.5px 描边，与表格基线对齐；状态覆盖未选、hover、checked（品牌填充+白色勾）、indeterminate（横线）、focus-visible 焦点环、disabled/只读、选中行高亮与暗色。全部使用 Host tokens，不引入硬编码颜色。
- 保留原生 `input` 语义：键盘 Space 切换、`aria-checked`（全选 `mixed`/`true`/`false`）、`indeterminate`、`label` 命中区（fine 28×28 / coarse 44×44）；不改变行高（1440 行 83px）与 390 首屏行数。规范见 `docs/design/checkbox-restyle.md`。

### P2 收敛与缺陷修复

- **告警弹层**：N 降为 0 时清理 `ui.alertsOpen`；`alertsOpen` 打开期间静默刷新视为打开态，N 恢复 >0 不再自动弹层。
- **`/` 快捷键**：告警弹层或筛选面板打开时不抢焦点。
- **设置初始焦点**：进入设置模式默认聚焦返回按钮；返回后仍回来源与设置触发按钮、从 MCP 进入返回 MCP。
- **筛选按钮可访问名**：390「筛选」按钮 `aria-label` 含活动筛选数（「筛选」/「筛选，N 项生效」）；清除筛选按钮（桌面、筛选面板、空态）补显式 `aria-label`。
- **部分失败通知**：不再拼接通用「未保存，请查看原因。」兜底文案，只显示成功/失败数量与行内状态；首条失败原始详情仍可展开「技术详情」；有具体结构化原因时照常本地化显示。
- **冲突徽章与操作一致**：徽章按可自动修复资格显示「可解决」（可移动来源）/「需调整策略」（策略=报错）/「本插件无法改变」（外部来源或更近注册表层），不再出现「可解决」但没有任何操作入口的情况。
- **详情「查看冲突」对齐**：链接与上方说明文本左对齐、命中区不再拉伸整行。
- **代码卫生**：删除未用变量；合并 chrome 段重复的容器查询/coarse 覆盖（7 场景几何指标逐字节一致）；`deriveSkillsView` 由每渲染 3 次收敛为 1 次（PanelPage 派生、子组件经 props 复用）。
- **390 coarse 首屏**：仅 coarse 窄屏行 padding 10→8，390×900 首屏由 5 整行提升为 6 整行（第 6 行底 885；390×844 仍 5 行；44px 命中、表顶 170、无溢出均不变）。
- **此前已修的 P2/P1**：单字高亮噪声（≥2 字符）、健康检查标题「已跳过」、`pages=[]` 文案、`nearer-layer` 本地化为「更近的注册表层」、复选框/名称按钮命中区、设置窄屏 h2 可见（1440/852/768/390 均 85×24）、390 紧凑全选 44×44 与 Row1 无重叠、390 筛选面板清除/Esc 焦点、coarse 44px 命中、H1 完整不截断。

### 验证与门禁（最终构建 337,762 B @ 2026-12-27 10:41:46）

- **全量单测**：`node test/all.mjs` 24 suites、0 failed、**2052 PASS**、1 blocked（f44 环境项）；`ui-page` **787/787**、`selectors` 224/224、`i18n-keys` 18/18、`panel-api` 16/16、`client` **36/36**；`node scripts/build-client.mjs --check` up to date（337,762 B）；`node test/version-check.mjs` 21/21。
- **E2E（串行）**：只读沙箱 6 cases / **650 checks** 全 PASS（`chrome` 228 pass + 3 notes）；oneshot 7 cases / **331 pass + 1 skip**（beforeunload，单测覆盖）；无 405/残留。
- **性能**：严格后端性能 `DSH_PERF_STRICT=1 node test/backend-perf.mjs` **42 PASS**（139 技能热 GET P95 ≈0.50ms、50 MCP ≈1.23ms、describe ≈0.31ms）；无新运行时依赖。
- **独立评审（task-29，`docs/design/release-1.15.0-review.md`）**：P0=0 / P1=0 / P2=6（发布流程/文档/轻微依赖项）；可交付/可提交，提交前按 P2-1（rebase 保留许可）、P2-2（旧 CHANGELOG 占位确认）、P2-3（QA 数字已回填）清单执行。

### 已知取舍（不阻塞）

- 行高 61–83px 由名称行 + 两行描述（clamp 2）+ 单元格留白决定；1440 首屏 11 整行、768 首屏 8 整行、390 fine 首屏 7 整行均达标，不再压缩描述行。
- 390 coarse（触屏）以 44px 触控命中优先；390×900 已 6 整行，390×844 仍 5 行（AC-C2 以 fine ≥6 为准并记录 coarse 口径）。
- 390 设置来源行信息密度偏高但无溢出/无重叠，coarse 按钮 44×44；本轮不改设置布局。

### 兼容性与升级

- 语义化版本按 minor 升级：新增技能管理台与顶栏等用户可见能力，无破坏性安装/包名/配置变更；`engines.dsh` 与 1.14.0 相同（0.1.7–0.4.0 各分段）、无新增运行时依赖。
- 旧 `[data-skn-health]`/`[data-skn-alert]` DOM 锚点移除（外部脚本如依赖请改用新结构）；后端 `/state`、`/apply` 兼容既有字段（新增结构化错误 `detailCode`/`detailParams` 与 `skill.bulk` 等操作）。
- 版本号唯一来源为 `package.json`（README 安装示例与 Versioning 段同步 1.15.0；`lib/` 不写字面版本号）；发布检查见 `docs/design/release-1.15.0.md`。

---

## [1.14.0] - 2026-12-23

### 适配 DSH 0.4.0 插件页 UI 改版

- **0.4.0 线可以安装并启用**：`engines.dsh` 增加 `>=0.4.0-alpha.1 <0.5.0-0`
  （0.1.7–0.3.0 各段保留），`@deepseek-ai/dsh-settings` peer 上限同步到
  `<0.5.0-0`。此前在 0.4.0-alpha.1 上整个 bundle 被判不兼容而跳过，
  插件页里的一切入口都不会出现。
- **三种入口版式分别适配宿主新 UI**：
  - `plugins.detail.section` 在 0.4.0 不再由宿主包 `.detailSections` 间距容器，
    条目需要自己画分节样式。bundle 详情页现在带 32px 顶部间距、l3 顶部分隔线与
    32px 内边距；row 详情页仍由宿主容器负责间距，不重复边框；标题字号对齐
    当前 Host 的分节标题（14px/20px/500）。
  - `plugins.tab` 的宿主标题栏已经显示标签名，标签页内不再重复大标题和分隔线，
    改为一句说明 + 刷新按钮的紧凑工具行（对齐 Discover 标签页的做法）。
  - 侧边栏主面板保留整宽页面壳；旧宿主的 `settings.plugins.tab` 保留原设置页版式。
- **样式对齐当前 Host 控件与 tokens**：
  - 按钮改用 Host 当前的 outline/primary 尺寸与 token：36px 主按钮、28px 小按钮，
    `--dsw-radius-*` 圆角、`--dsw-alias-button-primary-fill/hover`、
    `--dsw-alias-interactive-bg-hover/active`，禁用态用透明度；
    hover 规则包进 `@media (hover:hover)`，触屏不再滞留 hover 态。
  - 输入框改用 `--dsw-alias-bg-layer-1` 背景、`--dsw-radius-md`、业务色聚焦边框；
    触屏指针下字号 16px。
  - 状态标签改用与 Host Tag 一致的胶囊形与 10%/12% 色调背景；
    `--dsw-alias-state-warning-primary` 已不存在，改用
    `--dsw-alias-state-warn-primary`（这个旧 token 从引入起就没生效过）；
    错误文本/invalid 边框改用 `--dsw-alias-state-error-primary`。
  - 卡片/表单/工具列表的边框与圆角统一用 Host 的 l3 边框和 radius tokens。
- **入口文案跟随页面结构**：`entryMode` 的两档改为「侧边栏 + 插件页」/
  「仅插件页」，提示说明关闭侧边栏入口后仍可从插件页标签与本插件详情页进入。
- 门禁同步：兼容版本表加入 0.4.0-alpha.1（明确拒绝 0.3.1 空档与 0.5.0）；
  UI 测试断言标签页不再重复标题、bundle 详情页自己画分节间距、row 详情页不重复；
  客户端样式测试断言新警告 token 与详情版式类存在、旧警告 token 已移除。

---

## [1.13.0] - 2026-12-14

### 适配 DSH 0.3.0

- **0.3.0 线上可以安装并启用**：`engines.dsh` 由 `<0.3.0-0` 扩到
  `>=0.3.0-alpha.1 <0.3.1-0`（0.1.7–0.2.x 一段保留），0.3.0-alpha.1、0.3.0-rc.1
  与 0.3.0 都在范围内。此前在 0.3.0-alpha.1 上安装会被判「与 DSH 不兼容」并拒绝，
  插件在插件列表里也不会出现。
- **入口跟随宿主的页面结构**：DSH 0.2.2-rc.3 移除了「设置 → 内置插件」整节，
  随之消失的 `settings.plugins.tab` 不再有声明方。本版本把同一页面注册到插件页
  的 `plugins.tab` ——「插件」页现在有「技能与 MCP」标签；旧槽保留给
  0.2.2-rc.2 及更早宿主，在那里它仍是设置页里的入口。
- **MCP 工具数读新的注册表接口**：0.3.0 的工具注册表公开读接口是
  `get(name)` / `getAll(scope)`，`visible()` / `names()` 变成内部方法。读取顺序改为
  `getAll()` → `visible()` → `names()`，宿主换了接口时不再把已连通服务器的工具数
  报成 0。
- **测试对照运行中的部署**：新增 `test/deployment.mjs`，从 profile 的
  `node_modules` 锚点解析 `@deepseek-ai/*`，不再写死某台机器的全局 pnpm store
  路径与用户目录。`mcp-live`、`mcp-probe` 与独立验收套件随之使用部署自带的
  Cordis 与 MCP client，在 0.3.0 上真正执行而不是 SKIP。
- 门禁同步：兼容版本表加入 0.3.0-alpha.1（0.3.1 及以后明确拒绝）；槽位断言由
  4 个改为 5 个（新标签页与旧标签页并存）；真实技能树的预期值改为本机现算，
  不再沿用另一台机器的技能计数。

---

## [1.12.1] - 2026-12-06

### 修复：DSH 0.2.3 宿主上 MCP 工具数恒为 0

- `dsh-tools` 0.2.3 移除了 `schemas()` / `definitions()`，改用作用域感知的
  `visible()` / `names()` / `registered()` / `getAll()`，候选本身就是定义。
  面板原来只读 `schemas()`，于是在 0.2.3 宿主上**每个已连接、工具已注册的 MCP
  行都显示「无工具」**——「重新注册工具」返回 applied 但计数仍是 0。
- `toolsFor` 现在按宿主实际暴露的 API 枚举：0.2.2 及更早仍走 `schemas()`；
  0.2.3 优先 `visible()`，退而 `names()` + `registered()`；描述优先取定义自身，
  老宿主再回退到 `get(name)`。无法枚举时仍按 0 降级，不抛异常。
- 新增 `mcp-inventory` 门禁：分别用仅实现 `visible()` 和仅实现
  `names()`/`registered()` 的假注册表断言工具计数与描述，防止回归。

---

## [1.12.0] - 2026-12-04

### 新增：MCP「重新注册工具」（`mcp.reregister`）

- 每个**启用中**的 MCP 行新增「重新注册工具 / Re-register tools」操作：行级常显，
  `aria-label` 带服务器名，关闭的行不提供（不会借此悄悄连上）。
- **本插件声明的服务器**：先 dispose 旧实例，再按同一配置重新挂载，工具从真实
  `ctx.tools` 复读；同一 `serverName` 只保留一份注册，旧实例不残留。
- **外层 composition 层插入的行**（profile `cordis.patch.yml` 等）：用该行
  **自己的 fiber** `restart()` 在内存中重建客户端 —— 不重写用户的组合文件、
  不需要重启宿主；没有可重启 fiber 时如实 `refused` 并提示重启宿主。
- 结论只用注册表能证明的事实：重连后零工具**不是失败**（服务器可能本来就没有工具），
  detail 写明「N 个工具」或「当前无工具」；失败时带真实原因。
- 状态提示条现在显示 host 返回的 `detail`（拒绝原因、重连后的真实工具数），
  不再只有 Applied / Refused 两个词。
- 门禁：`mcp-live` 用真实 Cordis + 真实 stdio 子进程证明重注册发布的是**新一代**
  注册（注册表计数器）；`mcp-inventory` 覆盖拒绝路径与两条重连路径；
  `ui-page` 覆盖按钮常显与 `mcp.reregister` 提交；`host-http` 覆盖新操作经
  HTTP 路由到 MCP manager。

---

## [1.11.0] - 2026-11-14

### 发布：改名为 scoped 包并补齐 npm 元数据

- 包名改为 **`@lstions/dsh-skill-mcp-panel`**（`dsh-skill-mcp-panel` 已被另一位
  作者的同类插件占用）。bundle patch 的四个模块名、客户端 bundle id、
  `PACKAGE_NAME`（插件详情页归属判断）与 README 安装命令同步更新；内部
  composition id / 设置命名空间 `skill-mcp-panel` 不变，已有设置继续有效。
- 补齐发布元数据：去掉 `private`，新增 `license: MIT` 与 `LICENSE`、
  `repository`、`engines.dsh`（`>=0.1.7-alpha.1 <0.3.0-0`，让兼容门禁按运行时
  版本判定，而不是借 `dsh-settings` 的 peer 范围）、
  `publishConfig: { access: public }`；`@deepseek-ai/schemastery` 保持
  `dependencies`（运行时 import，与 `dsh-mnemon` 一致）。
- README：标题与安装段改为 registry 形式，去掉机器相关的绝对路径示例，补
  「不要与同名包混淆」说明。

---

## [1.10.0] - 2026-11-14

### 优化：MCP 行级操作常显 + 上百个工具不再撑爆页面

- **编辑/删除不再需要先展开**：行头现在常显「编辑 / 删除 / 展开 / 开关」四个控件，
  `aria-label` 带服务器名（如 `Remove: many-tools`）。外部层声明的服务器仍然只有开关。
- **编辑表单上提**：从行头点「编辑」时表格直接出现在行头下方，工具列表与配置事实让位
  隐藏——120 个工具不会再把表单顶到页面底部。
- **工具列表独立限高滚动**：`max-height:300px` 的内层滚动区，行头显示工具数与阶段；
  上百个工具不再把整张卡片撑到 4000px 高。
- **修复主面板页面无法滚动**：宿主的 `main` 槽位是 `display:contents`，页面直接成为
  `overflow:hidden` 列容器的 flex 子项，页面自己不滚就会被裁掉。`.skn_pagePanel`
  现在是滚动容器（`flex:1 1 auto; min-height:0; overflow-y:auto`）。实测 120 工具时
  页面 1020px 可滚动，工具列表自身可滚 4322px。

---

## [1.9.2] - 2026-11-14

### 修复：禁用态主按钮在深色主题下对比度不足

- `.skn_button:disabled`（特异性 0,2,0）压过 `.skn_buttonPrimary`（0,1,0），把品牌底
  上的前景色改回 `label-tertiary`：深色主题即「近白底 + 浅灰字」，实测对比度约
  **1.9:1**，几乎看不清。新增 `.skn_buttonPrimary:disabled` 保住品牌前景色，只用
  `opacity:.55` 表达禁用。
- 亮/暗 × 中/英四组合实测：面板 920px 居中、无横向溢出；标题、标签页、表单、入口
  开关文案均为对应语言；主按钮亮色主题为白字深底、深色主题为深字浅底（约 17:1），
  禁用态同色 55% 透明度；未出现缺翻译的原始 key。

---

## [1.9.1] - 2026-11-14

### 调整：组件命名 + 侧边栏主面板版式

- 组件 id 简化为与功能一一对应：`skill-mcp-panel`（引擎）、`skill-mcp-panel-skills`、
  `skill-mcp-panel-mcp`；模块入口相应改为 `dsh-skill-mcp-panel/skills` /
  `dsh-skill-mcp-panel/mcp`（旧的 `pages/*` 导出移除）。
- 侧边栏主面板改成整宽独立版式：内容限宽 920px 居中，标题行改为「标题块 + 刷新按钮」
  一行，区块/标签间距与筛选输入宽度按宽屏重新调整；设置页与插件详情页保留原来的窄栏
  版式（由 `surface` 属性区分）。此前主面板直接把设置页的整宽输入框拉成一条长条。

---

## [1.9.0] - 2026-11-14

### 结构：bundle 分组多组件 + 动态页面目录 + 侧边栏入口

- `cordis.patch.yml` 从单行改为 **group**（`dsh-skill-mcp-panel/bundle`），三个组件：
  - `skill-mcp-panel` —— 引擎（设置、HTTP 通道、技能 provider、MCP 管理器）；
  - `skill-mcp-panel-page-skills` —— 技能页面组件；
  - `skill-mcp-panel-page-mcp` —— MCP 页面组件。
  引擎的 composition id 仍是 `skill-mcp-panel`，已有的 roots / skills / mcpServers
  设置继续有效。
- **动态页面目录**：页面组件把描述符（id / labelKey / order）注册进引擎提供的
  `skillMcpPanelPages` 服务；`/state` 带出 `pages`，客户端按目录渲染标签页
  （技能 / MCP）。组件被禁用则对应标签消失；目录为空时页面显示说明，入口开关仍可见。
- **一个入口，两个标签页**：客户端注册 `main` 主面板 + `sidebar.panellist` 图标行
  （id 都是 `skill-mcp-panel`，order 40），主面板里是技能 / MCP 两个标签；
  两个标签都保持挂载、用 `hidden` 切换，切换不丢表单与滚动位置。
- **入口开关**：新增 `entryMode`（`sidebar` | `settings`，默认 `sidebar`）。开关在页面
  底部「入口位置」，写入宿主配置；客户端小 store 订阅后**即时**挂/卸侧边栏图标行，
  无需刷新。关掉后页面仍可从「设置 → 插件」进入。
- 旧宿主若没有 `main` / `sidebar.panellist` 槽位，`ctx.slots.inject` 的回调不会执行，
  自动退回原有的两个入口 —— 不需要额外的能力探测。
- 引擎对 `ctx.provide` 做了防护：没有该 API 的宿主/测试上下文仍能挂载引擎。

---

## [1.8.1] - 2026-11-13

### 修复：新增服务器表单无法取消

点「添加服务器」打开表单后，名字还是空的；表单把「名字为空」折进了 `busy`，
于是**取消按钮也被禁用**，用户被困在表单里（只能先随便输个名字才能退出）。
现在把「能不能提交」（`canSubmit`）与「请求进行中」（`busy`）分开：空名字只禁用
提交按钮，取消按钮、输入框和表单始终可用。回归测试覆盖：空名字时取消可点、点击后
表单关闭、入口恢复。

---

## [1.8.0] - 2026-11-13

### 新增：`${credential:NAME}` 凭据模板（F6.11）

MCP 的传输字符串（stdio 的 `command` / `args` / `env` 值 / `cwd`，HTTP 的
`url` / `headers` 值）现在支持宿主的凭据模板：

@@@json
{
  "mcpServers": {
    "magpie": {
      "url": "http://100.64.0.7:3425/mcp/magpie/hub",
      "headers": { "Authorization": "Bearer ${credential:SUN_MAGPIE_API_KEY}" }
    }
  }
}
@@@

- 模板**原样保存**，并自动打开客户端的 `expandTemplates` —— 不要求用户再写第二个
  开关（否则字面 token 会被当成请求头发出去）。
- 保存前按宿主的 `credentials` 服务逐个解析引用：未配置的引用 `refused` 并点名
  （`credential "X" is not configured — store it in the harness credentials and retry`），
  **不写盘**；宿主没有 credentials provider 时同样拒绝并说明。禁用条目豁免。
- 语法在保存前校验：任何 `${…}` 出现都必须是合法模板，否则拒绝并指出是哪个值。
- 模板是**引用不是秘密**：列表里直接显示 `Bearer ${credential:...}`，不再显示成
  掩码点；真实秘密仍按 key 掩码。解析后的值不会进入声明或状态接口。
- 挂载失败时 detail 带上客户端 `cause` 链。

- 修复一个被视觉复核暴露的既有 bug：`McpServerRow.config` 以前只回 `env`/`headers`
  字典，行内编辑表单因此默认回 stdio、丢掉 URL。现在回**完整**的（掩码后）传输配置；
  URL 在状态里脱敏（userinfo 与秘密查询参数），把脱敏后的 URL 原样保存会还原真实值。
- 修复启动顺序竞态：宿主启动时 `credentials` 服务可能还没就绪，带模板的服务器在
  `restoreDeclared` 阶段会被跳过、重启后一直离线。`mount` 现在最多等 5 秒等服务出现。

### 测试

- `test/mcp-inventory.mjs`：模板自动开启 expansion、原样保存、掩码豁免、非法语法
  拒绝、已解析凭据 applied、未配置凭据 refused 不写盘、无 provider 拒绝、禁用豁免、
  导入路径同样预检、启动时 credentials 服务延迟出现仍能挂载。
- `test/ui-page.mjs`：19b 用真实载荷形状（完整 config）驱动编辑表单，确认
  transport / url / headers 预填且模板原样保存。

### 测试
- 真实活体：临时 DSH 实例 + 真实 `.credentials.yaml` 里的 `SUN_MAGPIE_API_KEY`，
  导入用户给的 magpie 配置 → applied、工具注册；未配置引用被拒（
  `docs/acceptance.md` §11）。

---

## [1.7.0] - 2026-11-13

### 修复：主按钮在暗色主题下白底白字

`--dsw-alias-brand-primary` 在暗色主题里是**近白色**（`neutral-bluish-50`），而
`.skn_buttonPrimary` 把文字写死成 `#fff` —— 于是「解析预览 / 导入」变成了一个
没有文字的白色方块（用户截图可见）。改用主题自己的 on-brand 令牌
`--dsw-alias-label-primary-foreground`：暗色下近黑、亮色下近白，两种主题都可读。

### 导入：一个表单、名称必填、备注可选（去掉中间步骤）

上一版把导入拆成「贴文档 → 预览 → 逐台确认」两步，多了一次点击，而且预览里的
名称输入框让人以为还要再确认一遍。现在只有一个表单：

@@@
MCP JSON        [textarea]
名称（必填）      [input]
备注（可选）      [input]
                [导入] [取消]
@@@

- `mcp.import` 新增 `name` / `note` 字段：页面把文档原文、名称、备注一次发过去，
  主机解析后把名称/备注应用到**那一台**服务器。
- **一份文档只导入一台**（名称/备注只能描述一台）。多台文档会被 `refused` 并提示
  「一次导入一台」；脚本仍可用 `entries` 形式批量导入。
- 名称必填且校验字符集；备注可选、≤200 字符。名称决定 `mcp__<name>__` 工具前缀。
- **落盘后表单关闭并清空**（`applied` / `restart-required` / `unchanged` 都算写入
  成功）；全部被拒时保留输入，方便就地修改。之前"已保存，重启后生效"之后表单还挂着
  上一轮内容，被误以为没创建。
- 备注仍随声明持久化、显示在列表、可随时编辑。

### 新增：保存前校验命令（F6.10）

stdio 服务器的 `command` 现在在**写入之前**按宿主的 PATH 解析：

- 裸命令（`npx`、`node`）→ 在 `process.env.PATH` 的各目录里查找可执行文件；
- 绝对/相对路径 → 检查存在且可执行；
- 找不到 → `refused` 并说明（`command "npx" was not found on PATH`），**不写盘**。
- `enabled: false` 的条目豁免（现在不 spawn，命令可以以后装）。

这正是用户遇到的「创建后无工具」的根因：宿主 PATH 里没有 `npx`，旧行为先写声明、
连接失败后只留下一行「已保存，重启后生效」，永远不会有工具。

### 修复：挂载失败的说明带上了真正的原因

MCP 客户端只抛出包装句「initial connection or tool synchronization failed」，真正原因
在 `error.cause` 里（spawn ENOENT、握手失败、连接被关闭）。现在 `describeFailure()`
遍历 cause 链并把每层消息拼进结果 detail：

@@@
"dies" was declared but cannot be mounted live (mcp-client(dies): initial connection
or tool synchronization failed: Connection closed); it takes effect after a restart.
@@@

### 契约

- `mcp.import`：新增可选 `name` / `note`（页面使用）；`json` / `servers` /
  `entries` 形式保留。
- `mcp.preview` 保留给脚本（页面不再调用）。
- 新增导出 `resolveCommand()`、`describeFailure()`，供主机与测试共用。

### 测试

- `test/ui-page.mjs`：一个表单里贴文档 + 填名称 + 填备注 → 提交；名称为空时禁用
  导入；提交后表单关闭并清空；被拒时保留输入；按钮样式走主题令牌（键表 130）。
- `test/mcp-inventory.mjs`：名称/备注解析与落盘、多台文档拒绝、名称/备注校验、
  命令预检（真解析器）、disabled 豁免、cause 链。
- `test/mcp-live.mjs`：缺失命令 → refused 且不写盘；命令存在但进程即退 →
  restart-required 且 detail 带 "Connection closed"。
- `tests/verify/cases/f63.mjs`：区分「缺失命令不落盘」与「不可达端点保留重试」。

---

## [1.6.0] - 2026-11-13

### 新增：导入时命名、可选备注（F6.9）

**问题**：1.5.0 能粘贴 JSON 了，但“原始格式”常常是一个裸的 `{command,args}` 对象 ——
它**没有名字**，而 MCP 的工具命名空间正是 `mcp__<name>__`。自动编号（`server-1`）
或拿命令名凑一个，都会在列表里留下分不清的行；两台相似的 `npx` 服务器更是只能靠猜。

**做法**：导入改成两步，命名与备注是硬要求。

1. **粘贴 → 解析预览**（新 op `mcp.preview`）。解析仍在主机侧，预览返回每台服务器的
   名字、配置，以及名称/配置各自的问题；**不写盘、不启动进程**。
2. **逐台确认名称（必填）+ 备注（可选）→ 导入**。名称预填文档里的键、可改：
   - 裸 `{command,args}` 对象现在会解析成一条**无名字**的条目，由这一步补名字；
   - 名称清空则提交按钮禁用；API 直接收到空名字则 `refused`；
   - 备注 ≤ 200 字符，随声明持久化、显示在列表里，之后可编辑或清空；
   - 已有名字不覆盖（`unchanged`），外部层占用报 `refused`。

新增与编辑表单也加了**备注**字段；没有备注的行不占位。备注只存在于设置文档，
**不会**进入 MCP 客户端的连接配置（工具/命令行为完全不变）。

### 契约变化（向后兼容）

- 新 op `mcp.preview`：入参与 `mcp.import` 的文档形式相同，返回**每台一条**结果，
  每条携带 `preview: { serverName, note, config, enabled, nameError, configError }`。
- `mcp.import` 新增 `entries: [{ serverName, note, config, enabled }]` 形式（页面走
  这条路径）；原有的 `json` / `servers` 形式保持不变。
- `parseMcpServers()` 的返回从 `{entries, servers, errors}` 收窄为 `{entries}`，每条
  为 `{serverName, config, enabled, nameError, configError}` —— 名称问题不再让整条
  解析失败，因为它正是 review 步骤要修的东西。
- 声明与服务器行新增可选 `note`；`mcp.add` / `mcp.configure` 接受 `note`。

### 测试

- `test/mcp-inventory.mjs`：预览不写盘、裸对象无名字、名称必填、备注裁剪/上限/
  保留语义、同一批重复名字、一次写盘。
- `test/ui-page.mjs`：贴文档 → `mcp.preview` 原样转发 → 逐行名称/备注 → 清空名称
  时禁用提交 → `mcp.import` 带 `entries`；全部成功才收起；新增/编辑的备注字段与
  列表显示。
- `test/host-live.mjs`：真实插件管线 + 真实 HTTP 路由上的 preview / entries /
  备注落盘。
- `test/mcp-live.mjs`：reviewed 条目挂载**真实子进程**并注册工具，备注出现在 describe。
- `tests/verify/cases/f68.mjs`：27 条断言（预览、命名、备注、不覆盖）。

### 版本说明

`1.5.0`（同日）是这件事的第一半（JSON 导入本身），从未推送；`1.6.0` 交付完整的
「导入 + 命名 + 备注」。两者各有自己的提交与 tag，历史保留原样。

---

## [1.5.0] - 2026-11-13

### 新增：粘贴 JSON 导入 MCP 服务器

**问题**：MCP 服务器只能一台一台手填表单。用户手上通常已经有一段现成的
`mcpServers` 配置（Claude Desktop / Claude Code / Cursor / VS Code），逐项重填
既慢又容易抄错参数。

**做法**：MCP 分区新增「导入 JSON」。粘贴一段文档即可，解析在主机侧完成：

```json
{
  "mcpServers": {
    "bing-search": { "command": "npx", "args": ["-y", "bing-cn-mcp"] }
  }
}
```

- 接受 `mcpServers`（Claude / Cursor）与 `servers`（VS Code）两种外层键，也接受
  直接以服务器名为键的裸映射；一次可导入任意多台。
- `stdio`（`command` / `args` / `env` / `cwd`）与 `streamable-http`
  （`url` / `headers`）都支持；`type: "http"` 与 `type: "streamable-http"` 等价。
- **`sse` 明确拒绝**，不会偷偷映射成 streamable-http：宿主没有 SSE 传输，
  假装接受只会把失败推迟到连接时。
- `disabled: true` / `enabled: false` 的条目照常声明，但不立即连接。
- 整个文档**一次写入**，然后逐台挂载。任一名字非法、或已存在，只影响它自己：
  每台服务器各自一条结果（`applied` / `restart-required` / `refused` /
  `unchanged`），页面逐行显示，不做「一句话汇总」。
- 已由本插件声明的同名服务器**不会被覆盖**（报 `unchanged`）；要改配置仍走
  「编辑」或 `mcp.configure`。由外部层挂载的同名服务器报 `refused` 并说明原因。
- 新操作 `mcp.import`（`{kind: "mcp.import", json: "…"}` 或 `servers: {…}`）走同一条
  `/skill-mcp-panel/apply` 通道，因此脚本也能用；它是唯一返回**多条**结果的
  操作，顺序与文档一致。

### 实现

- `lib/mcp.js` 新增纯函数 `parseMcpServers()`：不抛异常，每条拒绝都带可执行的
  原因（哪个名字、哪个字段、为什么）。它复用 `normalizeConfig()` 作为唯一的
  模式校验，因此导入能存下的东西与等价表单提交完全一致。
- `lib/contract.js` 新增 `OP.MCP_IMPORT`；`lib/index.js` 在派发处把数组结果展平，
  线上契约保持「一个扁平结果列表」。

### 测试

- `test/mcp-inventory.mjs`：两份用户给的示例文档逐字段断言；14 类非法文档；
  一次写盘、部分成功、外部层冲突、写盘失败、禁用条目、批量结果展平。
- `test/ui-page.mjs`：表单 → 提交 → **原样**转发文本 → 逐行结果；
  有失败项时表单保持打开。
- `test/host-live.mjs`：真实插件管线 + 真实 HTTP 路由上跑一次导入，断言
  **一次**设置写入、重复导入 `unchanged`、坏 JSON 被拒绝。

### 顺手修掉的两个缺陷

- **测试夹具**：`ctx.plugin` 引用了不存在的 `options`，错误被 `mount()` 吞成
  `restart-required`，于是离线夹具从来没有真正走过「挂载成功」分支。现在
  `onMount` 是夹具的真实参数，`dispose()` 也会撤销它注册的工具。
- **文案表**：`docs/copy-zh-en.md` 声明「110 个键」，实现里已是 122 个，清单
  还漏记了 `mcp.hint.stdio`、`mcp.hint.http`、`mcp.save`、`mcp.create`。
  现在清单与实现逐键相等、数量也一致，并由 `test/ui-page.mjs` 断言
  （此前没有任何东西执行这个声明）。

---

## [1.4.4] - 2026-11-08

### 文档

- README 的「MCP servers」一节原文写的是 “every server from every layer”，
  实际范围是 **Cordis/DSH 组合层**（bundle → profile → preset → session plugin），
  只包含本插件自己声明的服务器与外部层插入的 `@deepseek-ai/dsh-mcp-client` 行。
  这句话被读成“机器上所有 MCP 服务器都会出现在这里”，从而在面板为空时被误判
  为丢配置。现改为明确写出边界：本面板**从不读取其它客户端的 MCP 配置**
  （`~/.codex/config.toml`、Claude 等），每个产品各自维护自己的 MCP 注册表；
  想让 DSH 用某个服务器，需要在本面板里显式添加。

无行为变更，仅措辞。

## [1.4.3] - 2026-11-08

### 兼容性验证（DSH 0.2.2-rc.1）

在本机真实部署（DSH 0.2.2-rc.1 + Cordis 4.1.0）上逐项核对，未发现需要适配的
API 变更，但验证过程本身暴露了三处**测试门禁**的问题，一并修掉：

- `test/compat-check.mjs` 的已支持矩阵补入 `0.2.2-rc.1` 与 `0.2.2`。此前矩阵
  停在 `0.2.0-rc.1`，虽然 peer 范围（`>=0.1.7-alpha.1 <0.3.0`）本来就能接受
  0.2.2，但「已验证」这件事没有记录，下一个人无从判断。
- `tests/verify/lib/real-harness.mjs`：`dsh-tool-skill` 在 0.2.2 的 `inject` 列表
  里**新增了 `workingDirectory`**。缺这个服务时该插件根本不进入 apply()，
  `ctx.tools.get('skill')` 恒为 `undefined`，于是 f31 / f3strategy / f3competitor /
  f3cache 四条通过**真实 skill 工具**测量的用例全部报「工具没注册」——看起来像
  API 不兼容，其实是脚手架少 provision 了一个服务。补上后四条全部通过。
- 真实技能树的用例不再写死回答：本机 `~/.hermes/skills` 的 164 个技能已于
  2026-11-07 被删除，而 `host-live.mjs` / `f44` / `scale` / `perf` 里写死的
  「至少 100 个技能」「24 个分类」「恰好一处 github 冲突」在空树上必然失败。
  `host-live.mjs` 改成**先统计磁盘上真实的 SKILL.md 数量**再按这个分母断言
  （任何规模下都成立，并支持 `SKILL_MCP_PANEL_TEST_TREE` 指向别的树）；
  另外三条在树为空时改为 `BLOCKED`——空树上的比例断言不构成任何证据。

### 验证

- `node test/all.mjs`：suites=14、failed=0、blocked=3（f44 / scale / perf，原因
  是真实技能树为空，不是功能缺失）。
- 真实部署上的功能实测：技能开关（勾选→`applied`→读回 `modelInvocable:false`
  →恢复）、`config.set`/`config.unset` 写回 profile patch 且读回一致、
  MCP 新增真 stdio 服务器（1 个工具 `mcp__compatprobe__ping` 进入注册表）→
  关闭→删除（无残留子进程）、跨站 origin 与 text/plain 写入均 403、陈旧
  revision 写入 409。
- 浏览器实测（headless Chromium）：Settings → Built-in plugins → 「Skills & MCP」
  渲染出两个技能根、12 个技能、devops/xag 分类、MCP 空态文案与全部发现设置项；
  展开分类后 10 个 xag 技能逐个列出；点击技能开关返回 `Applied`；
  「Add server」弹出 Transport / Command 表单；控制台无错误。

## [1.4.2] - 2026-11-08

### 变更

- **仓库位置**：本包不再位于 `dsh-plugins/` 根，而是 `dsh-plugins/skill-mcp-panel/`。
  `dsh-plugins/` 是**插件集合目录**（多插件并列 + 本机技能库），不是某个插件的
  源码根；它自己不构成仓库，也不参与任何 profile 安装。包内容与包名未变，
  变的是 checkout 路径，因此按 patch 发布。
- README 的 Layout 与 Install 示例按新位置改写，并说明父目录是容器；
  `docs/skills-layout.md` 明确技能库与各插件项目并列。
- `docs/acceptance.md`、`tests/verify/README.md` 与取证脚本里写死的绝对路径
  更新为新的 checkout 路径。

### 验证

在新位置重跑：包结构引用检查（138 处引用 0 断）、`version-check`、`ui-page`、
`client`、`mcp-live`，并用 `dsh --profile web --dump-config` 确认组合树正常。

## [1.4.1] - 2026-11-08

### 修复

- **宿主重启后，已声明的 MCP 服务器不再启动，而面板仍显示「已启用」。**
  声明存在设置文档里，宿主不会自己实例化它；旧代码只在 add / toggle /
  configure 时挂载，启动路径（`lib/index.js` 的 apply）没有任何 reconcile。
  结果：配置还在、开关是绿的、工具是空的。现在启动后调用
  `mcpManager.restoreDeclared()` 把每条 `enabled: true` 的声明重新挂载；
  挂不上的留下并逐个告警，不会因为一个死服务器拖垮整行插件。
- **开关卡死：`mcp.toggle` 只比较 `mounts`，不比较持久化的意图。**
  重启后 `mounts` 为空而声明仍是 `enabled: true`，于是浏览器发
  `enabled: false`、服务端回 `unchanged「already disabled」`、界面继续显示开启，
  再点还是 `unchanged` —— 点多少次都关不掉，只能靠「编辑并保存」绕开。
  现在 no-op 判定以声明里的意图为准：意图与请求一致才算 `unchanged`，
  「声明为开但没在跑」的关闭请求按 `applied` 处理并落盘。

### 文档

- 新增 `docs/skills-layout.md`：本机技能库 `skills/` 的目录约定、
  `SKILL.md` front matter 要求（`name`/`description` 必填）、以及在
  profile patch 里改根目录的位置。

### 验证

- `test/mcp-live.mjs` 增补 10 条断言覆盖这两条缺陷：启动 reconcile 真的挂载、
  死服务器不谎报 applied、重启后的关闭请求真的落盘。
- 在真实宿主上复现并验证：杀掉已挂载的子进程后触发一次 profile recomposition，
  插件重新实例化并重新拉起子进程（说明修复在运行中的宿主里已生效，无需重启服务）。

## [1.4.0] - 2026-09-28

### 修复

- **DSH 0.2.0-rc.1 把插件标成「异常」并拒绝启用。** 逐项核对 0.2.0 源码后确认，
  插件用到的每个 API 都还在、签名未变；真正的原因是 peer 范围写法：npm 预发布
  语义下 `^0.x.y` 锁定次版本号，`^0.1.7-alpha.1` 等价于 `>=0.1.7-alpha.1 <0.2.0`，
  永远匹配不到 0.2.0。改为显式区间 `>=0.1.7-alpha.1 <0.3.0`。

### 新增

- `test/compat-check.mjs`：调用**部署里那一份** `evaluatePluginCompatibility`
  校验 peer 范围，断言哪些 DSH 版本必须被接受、哪些必须被拒绝，并单独禁止对
  `0.x` 版本使用 caret 范围（即本次事故的写法）。
- README 增补「DSH version compatibility」章节：判定规则、`0.x` caret 陷阱、
  支持矩阵，以及新增 DSH 支持时「先验证 API 再放宽范围」的做法。

### 验证

在隔离安装的真实 DSH 0.2.0-rc.1 上端到端验证：安装后自动选入 bundles 且无异常
标记，`/skill-mcp-panel/state` 返回 200，客户端模块图包含本插件，浏览器打开
「主页 → Plugins → 插件详情页」渲染出完整管理界面且控制台无错误。

## [1.3.0] - 2026-09-22

### 新增

- **插件详情页入口**（提交 `48cc721`）。此前只注册了 `settings.plugins.tab`
  （设置 → 插件），而用户实际走的是「主页 → Plugins → Installed → 本插件」，那个
  页面的扩展点是 `plugins.detail.section`，于是详情页只有 harness 自己渲染的插件
  信息、没有任何设置项。现在两处都注册同一个管理页，并按 `subject` 形状自行判断
  归属，避免出现在别的插件页面上。
- **MCP 新增 / 修改 / 删除**（提交 `48cc721`）。主机端 `lib/mcp.js` 一直实现了
  `mcp.add` / `mcp.configure` / `mcp.remove`，客户端却从未发出过这三种操作，所以
  页面只能切换已有服务器。补齐连接表单：`stdio` 填 `command` / `args` / `env` /
  `cwd`，`streamable-http` 填 `url` / `headers`；密钥始终不明文往返。

### 修复

- **插件详情页空白**（提交 `48cc721`）。归属判断函数定义在 `apply()` 内部，而页面
  组件声明在模块顶层，渲染时抛 `ReferenceError`。该错误只在渲染期出现：模块照常
  激活、设置页照常工作，只有详情页一片空白。修复方式是把 helper 提到顶层作用域，
  并让测试直接渲染详情页组件 —— 此前所有断言都基于设置页标签，碰不到这个组件。

### 变更

- **迁移到 DSH 0.1.7 的插件 API**（提交 `2aa18f3`）。`settings.installSection`
  被移除，改用 `settings.configure({ auto: false })`；可编辑字段必须带
  `.volatile()`（schemastery ≥ 3.18.3）；`settingsScope` 客户端服务被移除。
  上述 API 的移除都是静默失败，因此补了 `test/namespace-check.mjs` 直接对真实包
  做断言。

## [1.2.0] - 2026-09-18

### 新增

- **技能开关、冲突报告、MCP 管理**（提交 `8078ad3`）。开关通过 rank-0 抑制候选
  实现：同名技能被本插件以
  `invocation={modelInvocable:false,userInvocable:false}` 占位，`get()` 返回
  `undefined`，因此名字仍在 `list()` 中但不可调用；变更后必须调用
  `control.invalidate()` 让注册表缓存失效。
- **可安装 bundle 形态**（提交 `49ded37`）。仓库根目录即包：`cordis.patch.yml`
  声明插入行，`locale/*.json` 提供插件显示名与描述，`icon.svg` 提供图标。

### 变更（破坏性，但当时未升版本号 —— 见上文说明）

- 包名从 `dsh-skill-nesting` 改为 `dsh-skill-mcp-panel`。
- 仓库从 `skill-nesting/` 子目录改为根目录即包。

## [1.1.0] - 2026-09-16

### 新增

- 初始版本（提交 `4c9522d` → `6a91986`）。递归、多根的技能发现 provider，可配置
  深度、rank、重复策略、隐藏文件处理与监听；附带一张设置卡片。
