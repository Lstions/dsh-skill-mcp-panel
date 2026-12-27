# 前端实现架构与构建方案（frontend-architecture）

> 任务：task-4『设计前端实现架构与构建方案』；Timeline tree：tree-47ce26465bbc9c1f；任务板任务：design-ui（与 ui-designer 协作）。
> 范围：仅设计文档，不修改实现代码。现状行号基于插件仓库 1.14.0、master 提交 2c90f50；宿主源码基于 /home/bcat/workspace/deepseek-harness（0.4.0-alpha.1）。
> 状态：2026-12-26 已与 ui-designer 对齐最终 6 点（见 §12/§15），文档按最终决策重写完整版。

## 0. 结论摘要（TL;DR）

**推荐方案 A：引入 src/client/** 分模块源码 + 使用现有宿主 checkout 的 esbuild 构建 lib/client.js，产物提交入库；不新增运行时依赖，只 require('react')，不 require 宿主 UI 包，保持包名 id 与 5 个槽位/注入面。**

理由（证据见 §2）：
1. 插件自身无构建工具（node_modules 仅 cordis/dsh-settings/schemastery；.bin 仅 cordis）；宿主 checkout 的 .pnpm/esbuild@0.28.2 CLI 与 JS API 实测可用（已用 ESM+CSS text/format=cjs/external=react 原型验证），tsx 4.23.13、tsc 7.1.0-beta、tsdown 0.22.2 也在该 checkout；注意 .bin/esbuild 不存在，脚本须从 .pnpm/DSH_ESBUILD/DSH_CHECKOUT 解析。
2. 产物入库后 CI/发布/消费方无需构建；开发时本机重建；可分模块、直接 import 纯函数做单测，并在构建期内联 lib/contract.js 消除契约手抄漂移。
3. 方案 B（单文件无构建）仅作回退：零工具链但 3000+ 行、不可模块级单测、契约仍手抄、不能用 JSX；若被否决则按 B 执行但内部仍按 A 的边界组织。
4. 已否决：require 宿主 UI 包（违反约束/旧宿主与测试假 require 只有 react）；接入宿主 tsdown/TS 项目（依赖宿主管线与 CSS modules/meta，打破单 style 标签测试）；新增运行时依赖；CSS modules/宿主 meta stylesheets（class 哈希破坏测试与既有契约）。

**硬约束**：注册 id === @lstions/dsh-skill-mcp-panel；CJS factory 只 require('react')；无静态 import/无相对 require；client inject = ['slots','locale']；5 个槽位注册（plugins.detail.section、plugins.tab、settings.plugins.tab、main(key=skill-mcp-panel)、sidebar.panellist）与 entryMode 动态挂卸保持；旧宿主缺槽位由 slots.inject 不回调自然降级；恰好注入 1 个 style 标签（skn_ 前缀、宿主 --dsw-alias-* 等 token），保留 .skn_page/.skn_configRow/.skn_pageDetail 与 --dsw-alias-state-warn-primary，且不含 .skn_card{ 与 --dsw-alias-state-warning-primary。

**与 ui-designer 对齐后的关键最终决策（详见 §12/§15）**：
- 开关保持 `<input type=checkbox role=switch>`（checked/onChange/aria 不变），只包视觉层 span；配置布尔仍 input+label；分组批量用组头 div + 展开 button + 「批量」button 菜单（skill.bulk），不占 role=switch。
- 顶部页面目录仍恰好 2 个 role=tab/role=tabpanel（skills/mcp）；Skills 子视图导航用 `<nav aria-label="Skills views / 技能子视图">` + 3 个 button（技能清单/冲突/发现配置），当前项 aria-current="true"，普通 Tab 顺序，13px 下划线式；三个子面板保持挂载 hidden，默认技能清单。
- 目录不含 id="skills"（仅 mcp/仅未知页/pages=[]）时，在主内容后、入口卡前渲染独立「发现配置」卡片（page.section.config，10 字段 + Reset，沿用 skill-mcp-panel-page-<key> id）；含 skills 时配置只在 Skills 子导航「发现配置」，不重复；入口「入口与外观」卡永远最后渲染。
- 深链 v1 不改 location.hash、不监听 hashchange；只做 sessionStorage skn.ui.v1 + 页内动作深链（技能行查看冲突→冲突子视图高亮；冲突卡调整根目录顺序→发现配置聚焦 roots；重置筛选清空 query/root/status），预留扩展点。
- 不做定时轮询；manual Refresh + window focus/visibilitychange（>10s、无写、无打开表单）静默刷新；失败保留旧数据 + stale 标记；Refresh aria-busy + 旋转图标（reduced-motion 静止）。
- MCP 删除改为两步行内确认（首点不发请求、行头 confirmRemove 提示 + 危险 Remove + Cancel、默认焦点 Cancel、Escape 取消还原焦点、第二次才发 mcp.remove）；不用 window.confirm。
- 新增/编辑/导入保持一步式、Cancel 永不禁用、name 必填、导入原文原样；结果返回前不关闭表单，仅 applied/restart-required/unchanged 关闭/清空，refused 保留并在表单内显示错误（本地化标题 + host detail 原文）+ 焦点移入错误条。
- 工具列表保留 .skn_toolList 300px；>10 显示过滤输入；>20 初始 20、每次 +40；过滤时展示全部匹配；保持 mcp.tools.count 为主文案（'2 tools'/'No tools' 断言不变），仅 >20 渐进展示或过滤激活时追加 mcp.tools.showing；过滤无匹配用 mcp.tools.noMatch。
- MCP 行展开/收起文案改 mcp.expand/mcp.collapse（en Show details/Hide details，zh 展开详情/收起详情；aria-label 如 Show details: <name>），技能分组仍用 Expand group。
- 精确文案保持：Edit/Remove/Add server/Add/Save/Cancel/Import/Filter by root/Entry location/'1 skills'/Edit: github/Remove: github；status.restartRequired 不读作成功、shadowed 不显示为已关闭；re-register 的 aria-label/title 保持现有长 hint 原文；test 14 defs=0（折叠态不渲染 dl，facts 只在展开区）；test 5 状态文案仍在页面树内（不只 portal toast）；test 13 保留 'unsupported state version' 原文。

**测试变更（最终收窄，详见 §11.2）**：
1. test/ui-page.mjs 的 UI_EN 取键改为 import 源码字典（或放宽 const/var 正则）。
2. 假 React 运行时补 class/错误边界、useSyncExternalStore、useEffect cleanup（若用 JSX 补 Fragment）。
3. ui-designer §8.9 已确认：MCP 删除 20/20b 改两次点击（首点不发请求）；MCP 行 'Expand group' 5 处（693/1074/1121/1141/1161 行）改 Show details；新增 refused 保留表单断言；开关/顶部 tabs/配置与冲突子面板/工具计数/'1 skills' 断言不变。
4. 新增：子视图导航、分组批量菜单、sessionStorage 持久化/清除、页内深链、focus 静默刷新/stale、工具过滤/渐进展示（>20 显示 more 与 showing）、错误边界、409 重试失败恢复、keyboard/a11y、i18n 键校验等。
5. 新键 zh/en 成对、同步 docs/copy-zh-en.md 计数（并修复该文件第 5 行 141 与第 179 行 139 的不一致）。

---

## 1. 当前实现的问题（带取证）

### 1.1 基线规模

| 指标 | 当前值 | 取证 |
|---|---|---|
| lib/client.js | 108,999 bytes / 2,499 行单文件 | wc / node |
| 内联 CSS | 约 14.9KB；96 个不同 skn_ 类；规则出现 107 次 | 源码统计 |
| 页面字典 | UI_EN/UI_ZH 各 141 键；卡片 en/zh 各 40 键 | 源码 + test/ui-page 第 790-800 行 |
| Hooks | useState 27、useCallback 12、useMemo 1、useEffect 1（页面内） | 源码统计 |
| 槽位 | 5 个注册；inject ['slots','locale'] | test/client 第 86/138 行；ui-page 第 494/521 行 |
| 基线测试 | client 30/30；ui-page 201/201；bundle 22/22 通过 | node test/client.mjs 等（已实测） |

### 1.2 问题清单

**P1 单文件、职责混杂、死代码**
- 一个文件混含 CSS 与 style 注入（15-177）、两套字典（185-276 卡片；444-730 页面）、卡片遗留组件 Chevron（281-300）与 Field（307-335）、字段表（339-437）、契约副本（743-753）、PageApi（762-805）、纯函数（808-868）、5 个 UI 组件（874-1564）、整页壳 SkillNestingPage（1590-2274）、entry store（2297-2315）、槽位注册（2340-2492）。
- 死代码：Chevron/Field 只定义未渲染；卡片字典 40 键中 36 键无人使用（仅因 test/ui-page 第 807 行要求 table.en.save 为字符串保留）；CSS 死类包括 .skn_headText/.skn_name/.skn_description/.skn_pending/.skn_body/.skn_footer/.skn_failed/.skn_field/.skn_head/.skn_label/.skn_badges/.skn_chevron(.skn_chevronOpen)/.skn_inputInvalid/.skn_checkRow/.skn_importRows/.skn_importRow 等。
- README 第 632-644 行说明 lib/client.js 为手写无构建、契约副本与字典内联，均靠测试兜底而非构建期保证。

**P2 样式内联重复、冲突、缺失、HMR 失效**
- .skn_input 基础规则在第 35、82 行各一次；.skn_hint 在第 41、76 行各一次（字号/行高/margin 冲突）；.skn_field/.skn_pageTitle/.skn_section/.skn_tab/.skn_config/.skn_entryMode/.skn_filters/.skn_switch/.skn_mcpForm 等 11 个选择器多次出现（部分是上下文覆盖，部分是基础重复）。
- JS 使用但 CSS 无定义：.skn_serverTarget（1478）、.skn_mcpAdd（2112）、.skn_serverOpen（1371）。
- style 注入 guard（167-177）只判存在不更新，HMR 后旧 CSS 不更新；data-plugin-css 仍写不存在的 SkillNestingCard.module.css；无卸载清理；缺 button/tab/reset 的 :focus-visible、prefers-reduced-motion；无 fallback token。test/client 第 91-111 行把 1 个 style 标签+指定类/token 钉成契约，因此不能改用宿主 meta stylesheets（会变 0 个标签）。

**P3 组件粒度与状态分散**
- SkillNestingPage 约 685 行（1590-2274）内联页面头、目录 tabs、skills、conflicts、MCP、config、entryMode；页面级 useState 约 20 个；全局 busy 冻结整页所有控件；行展开/编辑状态局部（SkillRow 877、McpServerRow 1352-1353），切入口即丢；ConfigRow/ McpServerForm 各自维护草稿；每个 surface 各自创建 PageApi/state，apply() seed GET（2388-2396）与页面首次 GET 重复；entryMode 壳同步依赖 onState（1623-1629、2382-2383）；每个动作重复 setBusy/publish/notice 样板（1663-1838 约 170 行）。

**P4 数据层与并发控制**
- 已有正确基础：read() 校验 version=1；apply() revision 未读先 read()；409 用 body.state.revision 或重新 read() 后仅重试一次（783-791）；成功用响应 state 作新 revision；被 ui-page 第 724-742 行钉住，必须保留。
- 不足：① 非 2xx 直接 throw HTTP status（772、792），丢弃宿主错误体 results[0].detail 与 state（lib/http.js 133-186 的 403/400/409/500 都带 state/results）；② 无 Abort/请求序号，重复点击/focus 刷新/乱序响应可覆盖新 state；③ 无写队列，并发写同 revision 必 409，重试失败不刷新；④ useMemo(() => new PageApi(props.fetchImpl), [])（1615）忽略 fetchImpl 变化；⑤ 无过期检测，watcher 变化不自动更新，status.stale/staleRetry 未实现；⑥ pages 动态目录脱节：仅硬编码 skills/mcp（1854-1860、1942-2220），未知 page 点开空白；仅 mcp 时 configBlock（2226 行 hidden 条件 currentPage!=='skills'）不可达；⑦ 乐观更新边界未定义；⑧ PAGE_CONTRACT（743-753）是 lib/contract.js 手抄子集。

**P5 可测试性与测试脆弱性**
- ui-page 覆盖强但假 React（33-177）有结构限制：hooks 按组件类型缓存（slotsByComponent），同类型多实例共享 state；不支持 class/错误边界（122、142 跳过）、useSyncExternalStore、Fragment；useEffect cleanup 被忽略（167-168）。
- UI_EN 键从 bundle 源码文本截取（790-800），与打包格式强耦合；大量断言绑定精确 DOM 文案/aria-label/ID/class（见 §14.2）。
- 纯函数（groupByCategory/filterSkills/stateOf/statusOf/dictToLines/linesToDict）无法单独测试；缺边界、错误边界、并发/取消、409 重试失败、aria 键盘、i18n 未使用键/占位符测试。

**P6 i18n**
- 两套字典分散且浅合并（2347-2350）；t('readOnly')（2229）来自卡片字典，copy 文档不含；页面字典约 25 个键从未被引用（status.working/stale/staleRetry、error.load/unavailable、skills.disabledCount/ineffectiveCount/state.ineffective、skills.bulk.*、conflicts.count/resolvable/unresolvable、mcp.count/confirmRemove/field.timeout/field.failOnStartup/nameInvalid/nameDuplicate、config.rootsMissing/save/saved/dirty/rootsHint 等）；宿主已支持 skill.bulk、mcp.preview、toolCallTimeoutMs/failOnStartupError 未接。
- docs/copy-zh-en.md 第 5 行 141、第 179 行 139 自相矛盾（列表实际 141）；skills.count '{count} skills' 单数显示 '1 skills' 且 test 10 精确断言；动态键（'config.'+key、host page labelKey）；t() 缺键返回键名；宿主 detail 英文原文不翻译。

**P7 无障碍与键盘**
- 顶部 tabs 缺方向键/roving/aria-controls，tabpanel id/aria-labelledby 硬编码 skills/mcp（1946-1947、2074-2075）；分组/行展开缺 aria-controls；开关 checkbox role=switch 可用但缺 aria-busy（ui-designer 决定保持 input，仅加视觉层）；焦点样式不统一；新增/编辑表单无焦点进入/返回，无 Escape 关闭；加载态仅纯文本无 aria-busy/骨架；ConfigRow 数字非法静默丢弃（964）且无 aria-invalid；删除一键直删无确认（mcp.confirmRemove 未用）——ui-designer 已定改两步行内确认；.skn_buttonSmall 28px 触摸目标偏小；无 reduced-motion；工具滚动区无键盘标签。

**P8 性能与长列表**
- 技能默认折叠正确；搜索/root 筛选强制展开全部命中，每次输入重算+重渲染整树；行未隔离，busy 变化重渲染全部；工具展开一次性渲染 120+ li 并 ...spread 到 createElement；仅 max-height:300px 限高；无性能预算；重复 GET（seed+page）；HMR 样式不更新。

**P9 槽位崩溃与规则风险**
- 宿主 SlotErrorBoundary（ui-renderer scoped-slots.tsx 452-473/466）只显示占位并 console.error；插件自身无边界。SkillNestingPage 在 hooks 前 early return subject（1594），subject 切换可能改变 hook 数（Rules of Hooks 风险）。payload 缺字段防御不完整（未知 page、losers/tools 非数组等）。

**P10 兼容面**
- 5 槽位+surface+pages 兜底+旧 settings tab；package.json dsh.client.inject 声明 locale、ui-settings、ui-plugin-manager；README 649-654 解释 inject 顺序；缺 surface 维度 data 标记；seed fetch 仅 catch 静默；未来 timer/事件需统一清理。

---

## 2. 模块化方案与构建评估

### 2.1 环境实测（2026-12-26）

| 检查项 | 结果 | 结论 |
|---|---|---|
| 插件 node_modules | 仅 cordis/dsh-settings/schemastery；.bin 仅 cordis | 无可用构建器 |
| 插件 pnpm-lock | importer 仅 3 个依赖 | 无 devDependencies |
| 宿主 .bin | tsx、tsc、tsdown、vite、vitest 等存在；.bin/esbuild 不存在 | 可借用；esbuild 从 .pnpm 解析 |
| 宿主 .pnpm esbuild | 0.21.5/0.25.12/0.28.1/0.28.2；0.28.2 CLI 与 JS API 实测可用；原型打包成功（format cjs/external react/CSS loader text/charset utf8/minify false；输出无静态 import、只有 require('react')；顶层 const UI_EN 被写为 var UI_EN，键行与 '\n};' 保留） | 可行；须更新 UI_EN 抽取测试 |
| 宿主 tsx/tsc/tsdown | tsx v4.23.13（node v26.15.0）；tsc 7.1.0-beta；tsdown 0.22.2 | 备选；tsdown 配置重、依赖宿主体系，不必要 |
| pnpm store | /home/bcat/.local/share/pnpm/store/v11 存在，无散装 esbuild 可确认 | 不假设离线 pnpm add 可用 |

### 2.2 方案 A（推荐）：src/client/** + esbuild，lib/client.js 提交入库

#### 2.2.1 目录结构

    dsh-skill-mcp-panel/
      src/client/
        index.js                 # 只做装配：apply(ctx)、inject、5 槽位注册、共享 runtime/entry store
        runtime.js               # createPanelRuntime：共享 api/store/entry seed/onState（无 React）；props.fetchImpl 时独立 runtime
        contract.js              # 构建期 re-export ../../lib/contract.js（内联，不手抄）
        dom.js                   # h = react.createElement 等极小工具
        api/panel-api.js         # PanelApi：read/apply/409 一次重试/信号/错误归一
        api/errors.js            # PanelError + normalizeFailure + 状态码→文案键
        store/panel-store.js     # createStore（getState/setState/subscribe）
        store/actions.js         # load/refresh/applyOps/写队列/bulk/深链动作/表单结果处理
        store/selectors.js       # 纯函数：normalizeState/filterSkills/groupByCategory/stateOf/statusOf/...
        store/ui-prefs.js        # sessionStorage skn.ui.v1 读写（测试/隐私模式静默降级）
        i18n/index.js            # NS、合并、注册辅助、键校验辅助
        i18n/page.en.js / page.zh.js   # 141+ 页面键（纯 ESM，无 React，测试可直接 import）
        i18n/card.en.js / card.zh.js   # 40 卡片遗留键（兼容期保留）
        components/              # PanelPage/PageTabs/ErrorBoundary/SkillsPage/SkillGroup/SkillRow/ConflictsSection/McpPage/McpServerRow/McpServerForm/McpImportForm/McpToolList/ConfigSection/ConfigRow/EntryModeSection/atoms
        styles/                  # 按 base/layout/skills/mcp/config/forms/a11y 拆分 CSS，构建时按序拼为单字符串
      scripts/build-client.mjs   # 零 npm 依赖构建脚本（Node 内置 + 解析 esbuild）
      scripts/check-client-bundle.mjs  # 可选：产物约束自检
      lib/client.js              # 提交入库的产物（头注释标明 built from src/client — do not edit）
      test/                      # 现有测试 + 新增 unit/构建/键校验测试

构建期复用契约：src/client/contract.js 写 `export * from '../../lib/contract.js'`（或按需 re-export），esbuild 内联纯 ESM 的 lib/contract.js。运行期产物仍是自包含 CJS，不违反加载器“运行期不能相对 require”的限制；README 第 640-644 行的说明需更新为“源码可相对 import，构建期内联，产物自包含”。

#### 2.2.2 构建脚本契约（scripts/build-client.mjs）
1. 读 package.json 的 name/version；断言产物注册 id === name，否则失败。
2. 解析 esbuild（离线）：DSH_ESBUILD 环境变量 → 插件本地 node_modules/esbuild → DSH_CHECKOUT 或默认 ../deepseek-harness 的 node_modules/.pnpm/esbuild@*/node_modules/esbuild（取合适版本，如 0.28.2）→ PATH 中 esbuild；都没有则打印明确提示并非 0 退出，不自动联网安装。
3. esbuild.build：entryPoints ['src/client/index.js']；bundle:true；write:false；format:'cjs'；platform:'browser'；target:'es2022'（或 chrome110/safari16/firefox110）；external:['react']（唯一）；loader:{'.css':'text'}；charset:'utf8'；minify:false；legalComments:'none'；sourcemap:false。
4. 包装为宿主格式：

    window.__ModuleLoader__.load({
      id: "@lstions/dsh-skill-mcp-panel",
      factory: (require) => {
        var module = { exports: {} };
        var exports = module.exports;
        /* esbuild CJS 输出（内部可用 module.exports / require('react')） */
        Object.defineProperty(module.exports, Symbol.toStringTag, { value: "Module" });
        return module.exports;
      },
    });

   注意：esbuild 的 __toCommonJS 会替换 module.exports，toStringTag 必须打在替换后的对象上。
5. 产物自检：以 __ModuleLoader__.load 包裹；id 正确；无静态 import/export；无 require('./')；只出现 require('react')；恰好一处 style 注入逻辑；头注释。
6. 原子写入 lib/client.js（临时文件+rename），失败不覆盖旧产物。
7. package.json scripts 增："build:client": "node scripts/build-client.mjs"；可选 "check:client": "node scripts/build-client.mjs --check"（--check 构建到内存与现有产物比对；CI 无 esbuild 不跑）。

#### 2.2.3 对现有测试的影响
- test/client.mjs 不需改（id/inject/style/槽位/无静态 import/无相对 require/只 react 全部满足；包装保留 id 字面量）。
- test/ui-page.mjs 只需改 UI_EN 去处（改为 import src/client/i18n/page.en.js 键集合，或放宽 /(?:const|var) UI_EN = \{/），并按 §11.2 修改/新增断言；另需扩展假 React（§10.2）。
- test/namespace-check.mjs 扫 lib/client.js 中无未保护的 installSection 调用，产物不含该类代码；tests/verify/check-refs.mjs 会扫 src 的相对 import（均真实存在）与 lib/client.js id，满足。

#### 2.2.4 优缺点
优点：模块边界清晰、文件 100-300 行、并行开发冲突少；纯函数/契约/字典可直接 Node import 单测；构建期内联契约；可用 JSX（classic：jsxFactory:'h'、jsxFragment:'Fragment'，仍只 require react；假运行时需补 Fragment）或保持显式 h()；零运行时依赖、CI 无构建。
缺点：本机重建依赖宿主 checkout esbuild（或环境变量/PATH）；产物与源码可能漂移（靠流程/可选 --check）；改 UI_EN 抽取测试与假运行时；esbuild 输出可读性略低（minify:false 仍可调试）；体积预计持平或略增（预算 ≤160KB）。

### 2.3 方案 B（回退）：保持单文件 lib/client.js，无构建
1. 文件内用明确虚拟模块区段（沿用 //#region，补充 index/api/store/selectors/i18n/components/styles），禁止跨区段读内部变量。
2. 样式：单个 CSS 字符串按区段拆多个常量数组按序拼接；删重复基础规则与死样式；补缺失类；统一 focus-visible/reduced-motion；guard 改为“存在则比较文本按需更新”。
3. 状态：文件内 createPanelStore/createPanelRuntime（无 React）；SkillNestingPage 拆为函数组件；为测试导出 exports.__test = { groupByCategory, filterSkills, stateOf, statusOf, dictToLines, linesToDict, normalizeState, ... }（宿主只读 apply/inject；test/client 未禁止额外导出）。
4. 字典保留 UI_EN/UI_ZH 单对象，避免改 ui-page 源码抽取；新键同步 copy 文档。错误边界/useSyncExternalStore 仍需扩假运行时（同方案 A）。
优点：零工具链、源码即产物、CI 不变、ui-page 源码抽取不用改。缺点：3000-4000 行、无构建期契约复用、纯函数只能 __test、无模块边界强制、多人冲突严重、无 JSX。适合过渡而非终态。

### 2.4 已否决方案
- C1 require 宿主 UI 包/平台模块：违反约束；旧宿主/测试假 require 只有 react（test/client 182-184、ui-page requireFn 只认 react）。
- C2 宿主 tsdown/TS 项目引用：依赖宿主管线与 workspace；CSS modules/meta 会破坏 style 单标签测试。
- C3 新运行时依赖（虚拟化库/状态库）：违反只 require react 与不新增不可用依赖。
- C4 CSS modules/宿主 meta stylesheets：class 哈希破坏大量测试/契约；style 标签断言变 0。

### 2.5 决策矩阵
| 维度 | 方案 A | 方案 B |
|---|---|---|
| 工具链可用 | 已实测宿主 checkout 可用、离线 | 无 |
| 运行时依赖 | 无变化 | 无变化 |
| CI/发布影响 | 无（产物入库） | 无 |
| 可维护性/模块化 | 高 | 低-中 |
| 纯函数单测 | 直接 import | 仅 __test |
| 契约复用 | 构建期内联 | 仍手抄 |
| 测试改动 | 取键来源 + 假运行时 + §8.9 交互变更 | 假运行时 + __test 约定 |
| 构建漂移风险 | 有（流程/--check） | 无 |

**建议：采用方案 A；若 lead 否决构建脚本则按方案 B，但内部边界/store/样式/测试设计相同。** package.json files 仍只发布 lib/（是否发布 src 由维护者定，非必须）。

---

## 3. 组件树、模块职责与接口

### 3.1 模块职责表
| 模块 | 职责 | 接口 | 依赖 |
|---|---|---|---|
| src/client/index.js | apply(ctx)、inject、5 槽位注册、entry store、共享 runtime 创建/释放、样式确保 | apply(ctx)、inject | runtime/i18n/components/styles |
| runtime.js | 每 apply 闭包共享 PanelRuntime（api/store/entryMode/seedPromise/onState）；props.fetchImpl 时本地 runtime 隔离测试 | createPanelRuntime({fetchImpl,onState}) -> {store,api,seedPromise,publish} | api/store |
| api/panel-api.js | GET /skill-mcp-panel/state、POST /skill-mcp-panel/apply；版本校验、revision fence、409 重试一次、AbortSignal、非 2xx 解析 | new PanelApi({fetchImpl,routes})；read({signal})；apply(ops,{signal}) -> {results,state,retried} | contract/errors |
| api/errors.js | 归一 network/http/version/conflict/aborted/read-only/refused；状态码+宿主 detail→文案键 | PanelError；normalizeFailure(error,phase) | contract |
| store/panel-store.js | 极小外部 store（getState/setState/subscribe），无 React | createStore(initial) | 无 |
| store/actions.js | 异步动作、写队列、pending、notice/error、load/refresh、bulk、深链动作、refused 表单处理 | createActions({api,store,onState}) | api/errors/selectors/ui-prefs |
| store/selectors.js | 纯函数：normalizeState/filterSkills/groupByCategory/stateOf/statusOf/pageDirectory/selectSkillView/toolView 等 | 可直接单测 | contract |
| store/ui-prefs.js | sessionStorage skn.ui.v1 读写/清除；测试/不可用静默降级 | loadUiPrefs/saveUiPrefs/clearUiPrefs | 无 |
| i18n/* | 字典纯 ESM、NS、合并注册、键校验辅助 | NS/en/zh/pageKeys | 无 |
| components/PanelPage.js | surface 壳、头、顶部 tabs、notice、错误、配置兜底、entryMode；仅顶层订阅 store 一次 | {t,surface,subject,runtime,fetchImpl?} | store/components |
| components/ErrorBoundary.js | class 根/区段错误边界，fallback + Retry/Refresh | <ErrorBoundary> | react |
| components/SkillsPage.js | Skills 顶部 tabpanel：子视图 nav + 三子面板（默认 hidden 挂载），技能清单/冲突/发现配置 | {t,store,actions} | SkillGroup/Conflicts/Config |
| components/SkillGroup.js / SkillRow.js | 分组头 div（展开 button + 批量 button 菜单）；行 facts 仅在展开区渲染；input role=switch（视觉包装） | {t,group,open,pending,bulk...}；{t,skill,open,pending,onToggle,onOpenChange} | atoms |
| components/ConflictsSection.js | 冲突卡片、政策说明、查看冲突高亮、调整根目录顺序动作 | {t,conflicts,highlight,actions} | atoms |
| components/McpPage.js | MCP tabpanel：能力提示、工具栏、服务器列表、新增/导入、导入报告 | {t,store,actions} | McpServerRow/Form/Import |
| components/McpServerRow.js | 行头/徽章/行级操作（编辑/删除两步行内确认/重注册/展开/开关）、展开体 | {t,server,pending,writable,open,editing,confirming,...} | McpServerForm/McpToolList |
| components/McpServerForm.js | 连接表单（transport/command/args/env/cwd/url/headers/note），busy/Cancel/保存结果由父处理 | {t,initial,busy,canSubmit,submitLabel,onSubmit,onCancel,error} | atoms |
| components/McpImportForm.js | 一步式 JSON 导入（text/name/note）；被拒保留+错误 | {t,busy,text,name,note,...,error} | atoms |
| components/McpToolList.js | .skn_toolList 滚动区；>10 过滤输入；>20 初始20+more+40；头保留 count，>20/过滤追加 showing；noMatch | {t,tools,shown,query,...} | atoms |
| components/ConfigSection.js / ConfigRow.js | 10 配置行（draft/blur/Enter/Escape/Reset/校验/禁用/roots focus 请求） | {t,spec,config,disabled,pending,onSet,onReset,focusRequest} | atoms |
| components/EntryModeSection.js | entryMode select + hint | {t,value,disabled,onChange} | atoms |
| components/atoms.js | Button/Switch（input 包装视觉层）/Badge/InlineError/EmptyState/Skeleton | 纯展示 | react |
| styles/*.css | token 化、skn_ 前缀；构建拼为单字符串 | 由 build 内联 | 无 |

### 3.2 槽位注册与 surface（保持不变）
- apply(ctx)：`const t = ctx.locale.bind(NS)`；`ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'skill-mcp-panel: dictionaries')` 一次注册；保留 5 个注册选项/id/key/locale/order/label 与当前一致（test/client 138-166、ui-page 481-523）。
- plugins.detail.section（id NS+'.detail'，order 20，locale NS，label pageT('tab.label')，surface 'detail'，传 subject）；plugins.tab（id NS，order 20，surface 'tab'，不画大标题）；settings.plugins.tab（旧宿主回退，surface 'settings'）；main（key NS，locale NS，surface 'panel'；内部动态注册/卸载 sidebar.panellist：id NS，order 40，locale NS，label pageT('sidebar.label')，组件 SidebarEntryIcon）。
- 每个注册组件用无 hook 包装处理归属/降级：

    function DetailSection(props) {
      if (props.subject !== undefined && !isOurs(props.subject)) return null;
      return h(PanelPage, { ...props, surface: 'detail' })
    }

  isOurs 保留现有逻辑（subject?.pkg?.name === PACKAGE_NAME 或 subject?.id === NS；subject undefined 视为本插件），对 bundle/row/item 三种 subject 与异常形状安全（test 21）。
- surface 类保留：panel -> skn_page skn_pagePanel；tab -> skn_page（subtitle+Refresh 工具栏）；detail bundle -> skn_page skn_pageDetail；detail row/其它 -> skn_page；settings/旧宿主 -> skn_page skn_pageSettings（标题+subtitle+Refresh）。
- entryMode：保留 createEntryStore 与 sidebar.panellist 动态挂卸；共享 runtime seed 读取只发一次 GET，page 复用同一 in-flight promise（测试 window.fetch 不存在时不发 seed，readFails 正常报错）。

### 3.3 权威组件树（最终版）

    PanelPage
      ├─ ErrorBoundary（根）
      ├─ SurfaceHeader / PageTabs（顶部页面目录；恰好 2 个 role=tab/tabpanel 对应 skills/mcp；箭头/Home/End + roving + aria-controls/aria-labelledby；tabpanel tabIndex=0）
      ├─ NoticeBar（单一 aria-live：成功 polite / 错误 assertive；test 5 文案在页面树内）
      ├─ DiscoveryErrors
      ├─ SkillsPage（顶部 role=tabpanel；内部子视图导航）
      │    ├─ SkillsSubnav：<nav aria-label="Skills views / 技能子视图"> + 技能清单 | 冲突(带计数) | 发现配置 三个 button（当前项 aria-current="true"，普通 Tab 顺序，13px 下划线式；不占 role=tab）
      │    ├─ 技能面板：SkillsToolbar（搜索/根筛选/状态筛选/计数/重置筛选）+ SkillGroups + EmptyState
      │    │    └─ SkillGroup：组头 div = 展开 button(aria-expanded, aria-controls) + 「批量」button(aria-haspopup=menu, aria-expanded=false) 菜单（启用/关闭本组全部，调用 skill.bulk，菜单项用 skills.bulk.* 键）
      │    │         └─ SkillRow（行 facts/dl 仅展开区渲染；input role=switch 包视觉层）
      │    ├─ 冲突面板：ConflictsSection（默认 hidden 挂载；卡片含「调整根目录顺序」；支持同名项高亮）
      │    └─ 发现配置面板：ConfigSection + ConfigRow×10（默认 hidden 挂载；roots 文本域可被冲突卡动作聚焦；id 沿用 skill-mcp-panel-page-<key>）
      ├─ McpPage（顶部 role=tabpanel；无子导航）
      │    ├─ CapabilityNotices
      │    ├─ McpToolbar（搜索/筛选/计数/清除，持久化 sessionStorage）
      │    ├─ McpServerList → McpServerRow（行头 + 两步行内删除确认 + 展开/收起按钮 mcp.expand/mcp.collapse + input role=switch 视觉包装）
      │    │    └─ 展开体：McpServerForm（保存成功/持久化才关闭）或 McpToolList（>10 过滤，>20 初始20+40，头保留 mcp.tools.count，>20/过滤追加 showing）+ ConfigFacts + secret hint
      │    ├─ McpAddActions + McpImportForm + McpImportReport
      │    └─ EmptyState
      ├─ 配置兜底：页面目录不含 id="skills"（仅 mcp/仅未知页/pages=[]）时渲染独立「发现配置」卡片（标题 page.section.config，10 字段 + Reset，沿用 skill-mcp-panel-page-<key> id；含 skills 时不重复）
      └─ EntryModeSection（“入口与外观”卡，永远最后渲染，任何 pages 状态都可见可操作；不放进 Skills 子导航）

说明：顶部两页保持挂载 hidden（test 1b）；Skills 三子面板默认技能清单、均挂载 hidden（保 test 7/14-17）；行级展开/编辑/确认状态上移 store（按名称 key），表单草稿留在组件本地；面板不隐藏时也会被 store selector 裁剪。

### 3.4 页面目录、未知页面、配置兜底与深链（最终确认）
- pages 来源：state.pages（host 注册表 lib/pages.js）；字段不存在（旧宿主）回退 [{id:'skills',labelKey:'page.skills',order:10},{id:'mcp',labelKey:'page.mcp',order:20}]（保留 1854-1860 逻辑）。
- 客户端页面注册表 PAGE_COMPONENTS={skills:SkillsPage,mcp:McpPage}；未知 page id 标签照常渲染，选中后显示空态“该页面组件未提供界面”（新增键如 page.unknownTitle/page.unknownHint，zh/en 成对）；已知 pane 仍可切换。
- 页面 tabs aria：tab id `skn-page-tab-<id>`、aria-controls=`skn-page-panel-<id>`；tabpanel 同 id/aria-labelledby；tablist 左右箭头/Home/End+roving+tabIndex 0；tabpanel tabIndex=0。
- Skills 子视图导航（最终）：`<nav aria-label="Skills views / 技能子视图">` + 3 个 button（技能清单/冲突/发现配置，冲突带计数），当前项 aria-current="true"，不用 aria-pressed，不用 role=tab/role=tabpanel；普通 Tab 顺序（不要求 roving/箭头）；13px 下划线式。三个子面板保持挂载、hidden 切换，默认技能清单；仅切换子视图时改变 hidden。
- 配置兜底（最终）：目录含 id="skills" 时配置只在 Skills 子导航「发现配置」；不含 id="skills"（仅 mcp、仅未知页、pages=[]）时，在**主内容之后、入口卡片之前**渲染独立「发现配置」卡片（标题 page.section.config，10 字段+各自 Reset，沿用 skill-mcp-panel-page-<key> id）；入口「入口与外观」卡永远最后。pages=[] 的 tabs=0/空目录说明/Entry location 可达断言保持；test 14-17 配置控件在兜底或常规路径都唯一存在。
- 深链 v1（最终）：不改 location.hash、不监听 hashchange（宿主拥有路由）；仅 sessionStorage `skn.ui.v1` + 页内动作深链：① 技能行「查看冲突」→ 切到冲突子视图并高亮同名项（ui.conflictHighlight，切换后滚动可见）；② 冲突卡「调整根目录顺序」→ 切到发现配置并聚焦 roots 文本域（ui.rootFocusRequest，渲染后 focus+滚动可见）；③ 「重置筛选」→ 清空 query/root/status（并按设计清 mcp 筛选）。预留 window 事件/未来 query 参数扩展点（文档记录，本期不实现）。
- 冲突区归属：Skills 子视图“冲突”（带计数）；host 不新增 page id。MCP 页无子导航；MCP 展开文案 mcp.expand/mcp.collapse（不借用技能分组）。

### 3.5 错误边界
- ErrorBoundary 为 class（React 仅 class 可做边界）：static getDerivedStateFromError -> {failed:true,error}；componentDidCatch 用 console.error('[skill-mcp-panel] slot render crashed',{surface,error})，不渲染堆栈；fallback 本地化（新增 error.boundary/error.boundaryHint，zh/en 成对、同步 copy 计数）+ Retry（重置 failed）/ Refresh（store.refresh）。
- 根级包住 PanelPage 内容；skills/conflicts/mcp/config 各区段各包 SectionBoundary，fallback 仅影响该区并提供重试。
- 宿主已有 SlotErrorBoundary（ui-renderer scoped-slots.tsx 452-473/466），只显示占位并 console.error；本插件边界在其内部提供可恢复 UI。
- 测试：新增注入抛错子组件/坏 payload 触发边界，断言其余区仍显示、fallback 出现、Retry 恢复；假运行时需支持 class 边界（§10.2）。

---

## 4. 状态 store 设计

### 4.1 总体模型
- 每个 apply 闭包一个共享 PanelRuntime（state/revision/entryMode/seed/onState）；多槽位切换不重复 GET、不丢筛选/展开/子视图状态。
- 测试隔离：组件收到 props.fetchImpl（ui-page 全部如此）时创建独立 runtime/store；浏览器无 fetchImpl 时用共享实例。
- 外部 store 用 useSyncExternalStore（顶层 PanelPage 订阅一次，向下传 state/actions；假运行时补该 hook）。
- 无乐观更新（本阶段）：写操作只维护 pending 覆盖层（按 target key），响应后才更新 doc/notice；三态如实（applied/restart-required/refused）、shadowed 不可关闭、MCP 生命周期副作用都不适合乐观 UI。未来若对 skill.toggle 乐观，须仅限 writable 且非 shadowed、立即 pending、拒绝/错误/restart-required 回滚；MCP/config/import 永不乐观。

### 4.2 store 状态形状

    {
      doc: null | { version, revision, writable, writeAccess, roots, skills, conflicts, errors, mcp:{servers,managerAvailable,mcpClientAvailable}, pages, config },
      load: { status: 'idle'|'loading'|'ready'|'error', error: NormalizedError | null },
      pending: { [targetKey]: { opId, kind, target, startedAt } }, // skill:alpha / server:github / config:maxDepth / import
      writeQueue: { length, current: null | {opId, kinds, targets} },
      ui: {
        query: '', rootFilter: '', statusFilter: 'all', // 持久化
        openGroups: { [category]: true },            // 持久化
        collapsedInFilter: { [category]: true },      // 筛选激活时手动折叠；清空筛选恢复 openGroups
        subnav: 'skills' | 'conflicts' | 'config',    // Skills 子视图（会话内保留/持久化按设计）
        conflictHighlight: null | string,             // 查看冲突高亮
        rootFocusRequest: 0,                          // 调整根目录顺序→聚焦 roots 的 token
        bulkMenuGroup: null | string,                 // 组头批量菜单展开分组
        activePage: undefined,                        // 顶部 page tab（不持久化）
        mcpQuery: '', mcpFilter: 'all',               // MCP 筛选（持久化）
        expandedSkills: { [name]: true },
        expandedServers: { [serverName]: true },
        editingServer: null | string,
        addingServer: false, newServerName: '',
        importOpen: false, importText: '', importName: '', importNote: '',
        importReport: [],
        confirmRemove: null | string,                 // 两步行内删除确认的目标 serverName
        toolsShown: { [serverName]: number },         // >20 渐进展示已显示数量（默认 20，+40/次）
        toolsQuery: { [serverName]: string },         // >10 工具时的过滤输入（不持久化）
        openFormCount: 0,                             // 抑制 focus 刷新
      },
      notice: null | { key, tone:'ok'|'warn'|'bad'|'muted', params, detail, name },
      lastLoadedAt: 0,
    }

说明：
- doc 只存服务端不可变快照；派生（filtered/groups/toolView）由 selector 计算。
- pending 按 targetKey 隔离，不同行可并行；同 target 重复操作被忽略/禁用。
- notice 存 key/params/detail，不存翻译结果；locale 切换重新 t()；detail 为宿主英文原文。
- 行展开/编辑/确认/工具分页/子视图放 store ui；表单草稿留组件本地（避免输入触发全局重渲染）。
- 持久化（ui-designer 最终）：sessionStorage 单键 `skn.ui.v1`，保存 skills.query/root/statusFilter/openGroups、mcp.query/filter、subnav；不持久化表单草稿、展开的 MCP 行、当前 page tab；测试/隐私模式/无 sessionStorage 静默降级；同 session 跨 tab/入口通过共享 runtime 内存保留；提供“重置筛选/清除筛选”。

### 4.3 store API 与 React 绑定
    export function createStore(initial) {
      let state = initial; const listeners = new Set()
      return {
        getState: () => state,
        setState(updater) { const patch = typeof updater === 'function' ? updater(state) : updater; state = { ...state, ...patch }; for (const l of [...listeners]) l() },
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
      }
    }
    const state = react.useSyncExternalStore(store.subscribe, store.getState, store.getState)
PanelPage 顶层订阅一次并向下传 props（不依赖每个子组件自身订阅），假运行时按组件类型缓存 hooks 也稳定。

### 4.4 动作（actions）与数据流
| Action | 请求 | 成功 | 失败/特殊 |
|---|---|---|---|
| load({fresh}) | GET /state；若 seed in-flight 复用 | 校验 version；set doc+revision；load ready；lastLoadedAt；onState(doc)；entryStore set entryMode | 归一错误→load error；已有 doc 时保留 |
| refresh() | 等写队列空/或直接读；GET /state；readSeq+Abort | 同 load；加载中保留旧 doc（stale-while-revalidate） | 已有 doc 时保留旧数据并显示刷新错误 + Retry |
| applyOps(ops,{targets,label}) | 入 FIFO 写队列；POST /apply 带当前 revision | 用响应 state 更新 doc/revision；results→notice（或 importReport）；清 pending；onState | 409 用 body.state.revision 或 read() 更新 revision，恰好重试一次；重试失败报错并用 body.state 刷新；非 2xx 尽量解析 body.state/results；网络错误→notice error.write |
| toggleSkill(skill) | applyOps([{kind:'skill.toggle',name,enabled: skill.enabled===false}], target skill:<name>) | notice=statusOf(results[0])+name | 同上；不乐观改 doc |
| setConfig(key,value)/resetConfig(key) | config.set / config.unset（value===undefined） | notice=statusOf(results[0])+name | 失败保留草稿/读回 doc |
| toggleServer(server) | mcp.toggle | notice+name | 同上 |
| bulkToggleGroup(category,enabled) | 单次 applyOps([{kind:'skill.bulk',names:[...],enabled}])（宿主 lib/index.js 1135-1241 已支持 SKILL_BULK，结果按行返回） | 更新 state；notice 用 skills.bulk.result {ok}/{failed} 或逐行汇总；清 bulkMenuGroup | 部分拒绝逐行统计；失败报错 |
| addServer/configureServer/removeServer/reregisterServer/importServers | mcp.add / mcp.configure / mcp.remove / mcp.reregister / mcp.import | **结果返回前不关闭表单**；仅 applied/restart-required/unchanged 关闭/清 draft（导入按 persisted 判断）；notice detail 保留；import 展示 importReport | refused 保留表单与输入（导入保持打开与文本/名称/备注），表单内显示错误（本地化标题 + host detail 原文）并把焦点移到错误条；删除需先两步行内确认（ui.confirmRemove）才发 mcp.remove |
| viewConflicts(skillName) | 无 | ui.subnav='conflicts'; ui.conflictHighlight=skillName | 切换子视图/再次点击时清 highlight |
| adjustRoots() | 无 | ui.subnav='config'; ui.rootFocusRequest++（roots ConfigRow 渲染后 focus+scroll） | — |
| resetFilters() | 无 | 清空 skills query/rootFilter/statusFilter（并按设计清 mcp 筛选）与 collapsedInFilter；写 sessionStorage | — |
| setUi(patch) | 无 | 更新 ui；必要时写持久化 | — |
| clearNotice() | 无 | notice=null | 可选超时清理（默认不清 restart-required 等；测试依赖文本） |

写队列：所有 apply 串行 FIFO；发起取 api.revision（未读先 read）；响应更新 revision/doc；同 target pending 忽略重复；批量操作合并为一次 POST 的 ops 数组（或 skill.bulk）；读不进入写队列，用 readSeq+AbortController 防乱序；写成功后旧读响应丢弃；卸载 abort 讀、清 timer/监听/订阅，写请求不 abort 但忽略结果。

### 4.5 状态机
    [idle] --load--> [loading] --ok--> [ready]
                        |                 |--refresh--> [ready(refreshing)] --ok--> [ready]
                        |                 |                            \--fail--> [ready + refreshError]
                        \--fail--> [error] --retry--> [loading]
    ready 下写：pending(target) --response--> ready + notice + 新 doc
                     \--409--> 新 revision 重试一次 --> 成功 / 冲突失败(刷新+报错)
                     \--其他失败--> ready + notice(error.write) + 清 pending
三态/四态始终由 results[].status 映射（statusOf），restart-required 绝不显示为 applied。

### 4.6 刷新/过期检测（最终：v1 不做定时轮询）
- manual Refresh 始终存在（“Refresh/刷新”）；Refresh 按钮 aria-busy + 旋转图标（prefers-reduced-motion 静止）。
- 不做 setInterval。仅 window focus / document visibilitychange 回到可见时：距上次成功读取 >10s 且无写入进行中、且无打开表单（ui.openFormCount===0）才静默刷新。
- 静默刷新失败：保留旧数据、不整页报错；显示 stale 标记（复用 status.stale 或新增键）+ 可点 Refresh；手动刷新失败才显示错误提示。
- 测试环境：仅在 `typeof window !== 'undefined' && typeof window.addEventListener === 'function'` 时绑定 focus/visibility；ui-page 的 window 无这些 API，不绑监听/无定时器；抽纯函数 shouldRefreshOnFocus({lastLoadedAt,now,writing,openForms,visible}) 供单测。
- 卸载移除监听、abort 读、清空订阅；未来 push/ETag 封装到 StateSource 接口后替换实现。

---

## 5. 数据层设计

### 5.1 端点与契约（lib/contract.js，构建期内联）
| 项 | 值/形状 | 来源 |
|---|---|---|
| 路由 | GET /skill-mcp-panel/state；POST /skill-mcp-panel/apply | contract.js 25-28；http.js |
| State | {version:1,revision,writable,writeAccess,roots,skills,conflicts,errors,mcp:{servers,managerAvailable,mcpClientAvailable},pages,config} | contract.js 293-306 |
| Apply 请求 | {revision:number, ops:Array<{kind,...}>}；host 仅当 revision 为 number 时校验（客户端必须传） | http.js 147-169 |
| 200 | {results:ApplyResult[], state:State} | http.js 168-171 |
| 409 | {results:[refusal unknown...], state:current}，HTTP 409 | http.js 160-167 |
| 其它非 2xx | 400/403/500 也带 results 与 state（safeState） | http.js 133-201 |
| ApplyResult | {kind,ok,status:'applied'|'restart-required'|'refused'|'unchanged',detail,target?,preview?}；mcp.import 每服务器一条 | contract.js 309-330；mcp.js |
| OP | skill.toggle、skill.bulk、config.set、config.unset、mcp.toggle、mcp.reregister、mcp.configure、mcp.add、mcp.preview、mcp.import、mcp.remove | contract.js 109-132 |
| 掩码 | 服务端已 maskDict；客户端不展示/回写真实 secret，只提交掩码（服务端 unmaskDict）与 ${credential:NAME} 模板（源码中注意转义） | contract.js 171-207；mcp.js |
客户端目前只用了部分 OP；skill.bulk（本次分组批量用）、mcp.preview、MCP toolCallTimeoutMs/failOnStartupError（mcp.js COMMON_KEYS 140 行；copy 键存在）尚未全部接 UI；applyOps 通用，后续开放不改数据层。

### 5.2 PanelApi 接口（建议）
    export class PanelError extends Error { constructor(message,{kind,status,body,phase,cause}={}) }
    // kind: 'network'|'http'|'version'|'conflict'|'aborted'|'invalid'
    export class PanelApi {
      constructor({ fetchImpl, routes = { ROUTE_STATE, ROUTE_APPLY, STATE_VERSION } } = {})
      get revision(); set revision(v)
      async read({ signal } = {}) { /* GET；!ok 解析 body 后抛 PanelError(http,status,body)；version 不符抛 Error('unsupported state version '+version)（保留原文，test 13）；成功更新 revision */ }
      async apply(ops, { signal } = {}) { /* 未读先 read；POST；409 用 body.state.revision 或 read().revision 后恰好重试一次；非 2xx 解析 body 后抛 PanelError（附 body.state/results）；成功返回 {results,state,retried} */ }
    }
兼容要求：fetchImpl 调用形式保持不变（GET headers:{accept:'application/json'} 可加 signal；POST headers content-type/accept、body JSON.stringify({revision,ops})；额外 signal 字段不影响 ui-page makeFetch）；409 恰好 2 次 POST 且第二次 revision 更大（test 9 第 730-732）；read 失败显示 'could not be read' + Retry（test 9），version 99 显示 'unsupported state version'（test 13）；默认 fetch 延迟绑定 globalThis.fetch。

### 5.3 错误归一
| 情况 | kind | load 展示 | write 展示 | 额外动作 |
|---|---|---|---|---|
| AbortError | aborted | 忽略 | 忽略 | — |
| fetch TypeError/断网 | network | error.loadDetail {reason} + Retry | error.write {reason} | 保留 doc，清 pending |
| HTTP 404/405 | http | error.unavailable（接线） | error.write/unavailable | — |
| HTTP 401/403 | http | error.loadDetail/只读 | error.write；body.state 只读时同步 writable=false/doc | body.state 可用则发布 |
| HTTP 400 | http + host detail | — | error.write；优先 body.results[0].detail | — |
| HTTP 409（重试后仍 409） | conflict | — | error.write/status.stale + 刷新 | 用 body.state 刷新 doc/revision |
| HTTP 500 | http | error.loadDetail {reason} | error.write {reason} | — |
| version 不符 | version | error.loadDetail {reason:'unsupported state version N'}（原文保留） | — | — |
| results[0].status=refused | result（非异常） | — | notice.refused + detail 原文 | 不重试；state 照常发布 |
| restart-required | result | — | notice.restartRequired（绝不显示 applied） | — |
| applied/unchanged | result | — | notice.applied/unchanged（detail 附加） | — |
非 2xx body 解析：`const body = await response.json().catch(() => undefined)`；body?.state 通过 version 校验则带出更新 store；body?.results?.length 取首条 detail 拼 reason（无 detail 用 'HTTP '+status；test writeFails body={} 仍 error.write 'did not succeed'）。

### 5.4 状态规范化
normalizeState(raw)（api.read 校验 version 后、store 写入前）：数组字段 Array.isArray 兜底（skills/conflicts/roots/errors/pages/mcp.servers/tools）；mcp 缺省 {servers:[],managerAvailable:true,mcpClientAvailable:true}（仅 false 时显示不可用提示）；config 缺省 {}；writable 默认 true；writeAccess 原样；pages 校验 id 字符串/order 有限数/labelKey 字符串；不修改服务端对象（只读快照）。pageDirectory：有 pages 数组用其（空数组=全禁用，保留不显示 tabs）；无 pages 字段回退内置两页。

### 5.5 并发/取消/恢复测试点
1. 两次快速写：队列串行、总在最新 revision 发送、无 409（模拟 409 时最多重试一次）；pending 仅影响对应行。2. 读乱序：旧 read 后到不得覆盖新 doc（seq）。3. 409 重试失败：报错且 doc 由 body.state 刷新/触发 read。4. 卸载：AbortSignal 触发、不再 setState、无 unhandled rejection。5. 非 2xx 带 body.state/results：原因优先 detail、state 同步。6. focus 刷新：仅浏览器事件存在时绑定；>10s/无写/无表单才触发；失败保留旧数据+stale；卸载移除监听。

---

## 6. 样式组织

### 6.1 源文件 vs 内联常量
推荐 src/client/styles/*.css（base/layout/skills/mcp/config/forms/a11y），esbuild text loader 读取后在 JS 按固定顺序拼接为单一 CSS 字符串，模块求值时一次 style 标签注入。不用 CSS modules（哈希破坏测试/契约）；不用宿主 meta stylesheets（styleTags 会变 0）。方案 B 用多个 CSS 常量数组 concat 等价。

### 6.2 注入/去重/HMR
- 保持模块求值时注入（test/client 在调用 apply 前检查 styleTags=1）。
- guard 升级：查找 style[data-plugin-css="@lstions/dsh-skill-mcp-panel/client.css"]（或延长旧 id）；不存在则创建并 append；存在且 textContent 不同则更新 textContent（HMR 更新，不叠加）；dataset.plugin/data-plugin-css 继续设置。
- 卸载清理：可选在 apply(ctx) 内 ctx.effect 清理，但注意 HMR 顺序（新 bundle 先更新文本、旧 ctx dispose 不能误删新标签）；本阶段建议只做“存在则更新”，不卸载删除（文档标注为已知小残留）。
- 不使用 CSS-in-JS 运行时/逐元素 createElement。

### 6.3 Token 与主题
宿主 token 在 packages/client/ui-theme/src/styles/design-platform.css（亮 :root 与暗 body[data-ds-dark-theme] 自动翻转，约 90/331 行）；插件只用变量，不写死颜色。已核对存在：
| 类别 | token | 用途 |
|---|---|---|
| 文本 | --dsw-alias-label-primary/secondary/tertiary/primary-foreground | 主/次/弱/主按钮前景 |
| 背景 | --dsw-alias-bg-layer-1/2/3、--dsw-alias-bg-module-platform | 输入/卡片/分组头/徽章底 |
| 边框 | --dsw-alias-border-l1/l2/l3/l4 | 行/卡片/输入 |
| 状态 | --dsw-alias-state-business-primary、success-primary、warn-primary、error-primary | 焦点/成功/警告/错误；是 warn 不是 warning（test/client 断言旧警告 token 已删） |
| 品牌/交互 | --dsw-alias-brand-primary、--dsw-alias-button-primary-fill、--dsw-alias-button-primary-hover、--dsw-alias-interactive-bg-hover/active | 主按钮/悬停/激活 |
| 开关 | --dsw-alias-switch-thumb（另用 border-l3、brand-primary、label-primary-foreground） | 已核对宿主存在；开关视觉见 §8.1 |
| 圆角/字体 | --dsw-radius-sm/md/lg、--dsw-font-markdown-code-block-small | 圆角/代码字号 |
| 阴影/过渡/层级 | --dsw-shadow-lv1/lv2/lv3、--ds-transition-duration/-fast/-slow、--dsw-elevation-panel/prominent/soft/stroke/stroke-color | 已核对宿主存在；ui-designer 允许 |
规范（对齐 ui-designer §4/§6）：颜色只用 --dsw-alias-* 或 color-mix(alias)，也可用 --dsw-radius-*/--dsw-font-*/--dsw-shadow-*/--ds-transition-*/--dsw-elevation-*；禁止硬编码 hex/rgb；自定义属性只用于非颜色阶梯（间距/字号/z-index）。语义色文字禁止直接用 state-success/warn-primary（亮 2.15-2.79:1），统一 `color-mix(in srgb, var(--dsw-alias-state-<tone>-primary) 50%, var(--dsw-alias-label-primary))`（亮 ≥6.2:1、暗 ≥9.8:1）；图标/圆点用纯语义色，底 10-12% tint，边 20% 语义色；辅助文字用 --dsw-alias-label-secondary（5.8:1 亮），不再用 label-tertiary 当正文。旧宿主兼容可写 var(--token, var(--fallback-token))（fallback 仍为 token）；保留 test/client 检查的 --dsw-alias-state-warn-primary 字面串。焦点样式统一 :focus-visible outline 2px solid business-primary；reduced-motion 下关闭 transition/动画；粗指针输入 16px。

### 6.4 前缀、命名、响应式
- 类名全部 skn_ 前缀（保留现有命名，新增沿 skn_<block>/skn_<block>Head/Row；状态修饰沿用 skn_badge-ok/warn/bad/on/off/muted、skn_tabActive 等）；不用元素裸选择器（所有选择器以 .skn_ 开头）；@keyframes 加 skn_ 前缀；尽量不自定义 CSS 变量（非颜色可用 --skn-*）。
- 响应式（ui-designer 最终）：page 根启用容器查询 `container: skn-page / inline-size`；≥721 宽版、≤720 紧凑（行头换行、按钮可换行）、≤480 窄版（panel padding 20px、整行动作折行、tab 横向滚动、粗指针 16px 输入）；viewport ≤767 时 panel padding 20/24。页面宽度仍受宿主容器（main max-width 920px、settings 窄栏）约束。
- 控件视觉：Switch 保持 `<input type=checkbox role=switch>`，外层 span.skn_switch：input 绝对定位 opacity:0 覆盖 36×20 轨道并向外扩 10px 命中区（coarse pointer 命中 ≥44px）；兄弟 span 画 Host Switch 外观——轨道 36×20、radius 999；off：border-l3 + --dsw-alias-switch-thumb 圆点；on：--dsw-alias-brand-primary 轨道 + --dsw-alias-label-primary-foreground 圆点；:focus-visible 时轨道 2px business 环；disabled 透明度 .5。配置布尔用 Host Checkbox 视觉 16×16 + label（保留 input+label）。按钮/徽章/卡片对齐宿主 primitives 的 token/圆角/高度（不可 require，仅自建 atoms）。
- 清理重复基础规则（skn_input/skn_hint）与死样式，补齐 .skn_serverTarget/.skn_mcpAdd/.skn_serverOpen；预算：CSS ≤18KB raw，bundle ≤160KB 未压缩。

---

## 7. 长列表渲染策略与性能预算

### 7.1 技能（139 技能、24 分类）
- 分组默认折叠（test 4）；搜索/root 筛选强制展开命中分组（test 10）；筛选激活时用户仍可手动折叠该组（collapsedInFilter），清空筛选后恢复持久化折叠状态（openGroups）。
- 只渲染展开分组行；行 facts（dl）仅在行展开时渲染（契约：test 14 defs=0、折叠态不渲染 dl）。
- 大分组阈值：单分组技能 >100 或可见行 >300 时初次渲染前 100 行 + “显示更多（剩余 N）”（+100/次）；139 规模不触发。
- 不做虚拟滚动（139 行 DOM 约 1500-2500 节点可接受；虚拟化增加键盘/焦点/a11y 复杂度且不能用第三方）；未来 >1000 再窗口化。
- 渲染隔离：PanelPage 顶层订阅一次向下传；SkillRow 纯函数，doc 行对象引用未变则跳过不必要计算（不引入 React.memo，假运行时无需扩）。搜索同步（139 条 <1ms；不防抖，保 test 10 同步断言）。

### 7.2 MCP 工具（120+）与服务器
- 服务器行默认折叠，工具列表只读体仅在展开时渲染（test 20b 折叠不渲染 skn_toolList；编辑时隐藏工具列表；取消后 1 个 skn_toolList 容器且 li 数=工具数）。
- 展开态工具列表（最终）：保留 .skn_toolList max-height:300px 滚动 + overscroll-behavior:contain；工具数 >10 显示过滤输入（mcp.tools.filter）；>20 渐进展示：初始 20 个，点“显示更多（剩余 N 个）”（mcp.tools.showMore，参数 {remaining}）每次 +40；过滤激活时展示全部匹配（无匹配 mcp.tools.noMatch）。**列表头保持 mcp.tools.count 为主文案**（collapsed meta 与展开区头均 '2 tools'/'No tools'，test 8 687-688 不变）；仅当 >20 渐进展示或过滤激活时追加 mcp.tools.showing（Showing X of Y tools / 已显示 X / 共 Y 个工具，{shown}/{total}）。
- 夹具工具数 1-2（≤10）：无过滤输入、不追加 showing、全部渲染；20b 断言保持。
- 滚动区 tabIndex=0 + aria-label；用 tools.slice(0,shown).map(...) 传子数组（不用 ... 变长参数）；工具过滤/已显示数量存 ui.toolsShown[serverName]/ui.toolsQuery[serverName]（不持久化）；服务器删除后清理。

### 7.3 性能预算（建议验收口径）
| 场景 | 预算 | 测量 |
|---|---|---|
| lib/client.js 未压缩 | ≤160KB；CSS ≤18KB raw；gzip 后 ≤50KB 参考 | wc/gzip |
| 首屏（139 技能/24 分组，全折叠）ready→绘制 | ≤80ms（测试机） | Playwright/测试 harness 计时 |
| 搜索输入→结果（139 技能） | P95 ≤16ms/键（同步） | Performance |
| 展开 ≤20 技能分组 | ≤30ms | 同上 |
| 全展开 139 技能 | ≤150ms；DOM ≤3000 节点 | 同上 |
| 展开 120 工具服务器首屏（初始 20，渐进+40） | ≤50ms；DOM ≤300 | 同上 |
| 切换 tab（挂载 hidden 切换） | ≤16ms（无重新请求/无重挂载） | 同上 |
| 点击开关 pending 反馈 | ≤50ms（不等网络） | 同上 |
| 写响应→notice 更新 | 一次渲染（≤50ms 额外） | 同上 |
| 内存/泄漏 | 卸载后无 timer/监听/订阅/进行中读 | 审查+E2E |
| 网络 | 首次打开仅 1 次 /state（seed 与页面读共享；测试注入 fetchImpl 保持现有契约）；v1 无定时轮询；focus/visibility 距上次成功读 >10s 且无写/无打开表单才静默刷新；写入仅用户操作 | Playwright/fetch 记录 |
---

## 8. 无障碍与键盘策略

### 8.1 语义结构（最终）
- 顶部页面目录 WAI-ARIA Tabs（仅此一处）：tablist aria-label=t('page.directory')；每个按钮 role=tab、id=`skn-page-tab-<id>`、aria-selected、aria-controls=`skn-page-panel-<id>`，tabIndex 仅当前项 0；ArrowLeft/ArrowRight/Home/End 切换并移动焦点；面板 role=tabpanel、id、aria-labelledby、tabIndex=0、hidden。所有 pane 挂载 hidden 切换。pages=[] 不渲染 tablist，显示 page.empty + 配置兜底 + 入口卡。
- Skills 子视图导航：`<nav aria-label="Skills views / 技能子视图">` + 3 button（技能清单/冲突/发现配置），当前 aria-current="true"；普通 Tab 顺序，不要求 roving/箭头；三个子面板挂载 hidden，默认技能清单；不占 role=tab/role=tabpanel（test 1b 保持 2 个 role=tab/2 个 tabpanel）。
- 折叠分组/行：button aria-expanded + aria-controls 指向列表/详情容器；列表/详情 id 唯一（下标或名称转义防特殊字符）。分组头是 div（不是按钮），含展开 button + 「批量」button(aria-haspopup=menu, aria-expanded=false) 打开菜单（启用/关闭本组全部，菜单项用 skills.bulk.* 键，选择后 skill.bulk）；菜单打开时焦点在首项、Escape 关闭还原焦点；不进入 role=switch 断言、不命中 /alpha|beta|gamma|delta/ aria-label。
- 表单：label htmlFor/id 或 aria-label；aria-invalid + aria-describedby；aria-required；提交按钮 disabled 原因由 hint/错误说明；Cancel 永不禁用。
- 开关（最终）：技能行与 MCP 行保持 `<input type=checkbox role=switch>`（checked/onChange/aria-label 不变），外层 span.skn_switch：input 绝对定位 opacity:0 覆盖 36×20 轨道并外扩 10px 命中区（coarse ≥44px）；兄弟 span 画 Host Switch 外观（轨道 36×20 radius 999；off border-l3 + --dsw-alias-switch-thumb 圆点；on brand-primary + label-primary-foreground 圆点；:focus-visible 轨道 2px business 环；disabled 透明度 .5）。pending aria-busy=true 并禁用同 target；readOnly/writable=false 禁用并显示只读说明。配置布尔保留 input checkbox + label。相关测试（445-448/591-620/654/699/728/739）无需改。
- 状态与反馈：首次加载骨架/aria-busy（保留 page.loading 文本）；单一 aria-live 区域：成功/提示 polite、错误 assertive；导入报告复用/纳入该区域或保持 polite（注意现有 aria-live=polite 断言）；重连/写结果含 name 参数；Refresh aria-busy + 旋转图标（reduced-motion 静止）；**test 5 的状态文案必须仍在页面树内（NoticeBar 内联，不用 portal toast 替代）**。
- 焦点管理：打开 Add server/Edit/Import JSON 后聚焦第一字段；Cancel/持久化成功关闭后焦点还原触发按钮；删除成功焦点移列表容器/下一服务器/页面标题；两步行内删除首点后焦点默认 Cancel，Escape 取消并还原焦点到 Remove，失败保留确认态或按错误处理；refused 表单错误条出现后焦点移入错误条（role=alert/aria-live assertive）；页内深链动作（查看冲突→焦点/高亮同名冲突项并滚动可见；调整根目录顺序→聚焦 roots 文本域并滚动可见；重置筛选→清空并把焦点留在按钮/搜索框）均普通 button 键盘可达。全局 notice 不抢焦点；错误加载 Retry、边界 fallback Retry 可聚焦；不用 tabindex 正值。
- 长工具列表：滚动区 tabIndex=0 + aria-label=t('mcp.tools.list')；过滤输入有 label；显示更多按钮可聚焦。
- 验证约束：test 14 defs=0（折叠态不渲染 dl，facts 只在行展开区）；test 13 错误详情保留 'unsupported state version' 原文；test 20c 重注册 aria-label/title 保持长 hint 原文。

### 8.2 键盘快捷键（仅面板根容器 onKeyDown，不注册全局热键）
- `/`：焦点不在输入/文本域/下拉/可编辑元素时，聚焦技能搜索框（Skills 页）/MCP 搜索框（若存在）；阻止输入斜杠。
- Escape：表单/导入框未提交时关闭/取消（ConfigRow 输入还原草稿）；删除确认态取消并还原焦点到 Remove；批量菜单关闭并还原焦点；搜索框清空并留焦；展开行内不处理。
- Ctrl/Cmd+Enter：在 textarea（args/env/headers/JSON 导入）内提交对应表单（等价点击保存/导入）；普通 input Enter 保持提交/切换。
- 不占用其他单字符，不劫持浏览器/读屏快捷键；可用 title/aria-keyshortcuts 提示；不新增帮助弹窗（除非设计另有要求）。
- 子视图导航普通 Tab 顺序，不需要方向键处理；顶部 tabs 的箭头/Home/End 由 tablist 自己处理。

### 8.3 可访问性验收
- 所有按钮有可访问名；所有表单控件有 label；角色/属性正确；键盘完成：切 tab→子视图→搜索→展开分组→批量菜单→开关→新增/编辑/删除（两步）/重注册→导入→配置 Reset→入口模式→页内深链。
- 对比度只用宿主 token（亮/暗都验证），语义色文字用 color-mix 规则；disabled 不只靠纯颜色（opacity + 文本说明）。
- prefers-reduced-motion；触摸目标 ≥32px（Switch 命中 ≥44px）；隐藏 pane 不读；live region 正确。

---

## 9. i18n 组织

### 9.1 拆分与注册
- NS='skill-mcp-panel'；纯 ESM 无 React：i18n/page.en.js/page.zh.js（导出 UI_EN/UI_ZH，141+ 键，测试可直接 import）、i18n/card.en.js/card.zh.js（导出 en/zh，40 遗留键）、i18n/index.js 合并 `{...cardZh,...pageZh}` 与一次 `ctx.locale.register(NS,{zh,en})`。两套字典键不得冲突（当前交集空；readOnly 目前来自卡片字典，迁移时需同步测试第 807 行与 copy 表）。短期保留 card 字典与测试断言以减少一次变更面。

### 9.2 键命名与最终新增键
- 命名域保持 page.*/skills.*/conflicts.*/mcp.*/config.*/status.*/error.*/empty.*/entryMode.* 等；参数占位符 `{name}`：{count}/{name}/{reason}/{query}/{provider}/{policy}/{path}/{shown}/{total}/{remaining}；t 只做文本替换，不注入 HTML。
- 新键（最终键名/值以 ui-designer §9 为准；每项 zh/en 成对 + copy 计数 + i18n-keys 校验）：
  - mcp.expand / mcp.collapse：MCP 行展开/收起（en Show details / Hide details；zh 展开详情 / 收起详情）；aria-label 如 "Show details: <name>"；技能分组仍用 skills.group.expand/collapse。
  - mcp.tools.showMore（{remaining}）/ mcp.tools.filter / mcp.tools.showing（{shown}/{total}，仅 >20 渐进展示或过滤激活时追加）/ mcp.tools.noMatch；mcp.tools.count 保留主文案。
  - Skills 子视图导航：aria-label（Skills views / 技能子视图）与三个视图标签（可复用 page.skills / page.section.conflicts / page.section.config 或新增 skills.views.*）；冲突计数复用 conflicts.count。
  - 页内深链：技能行「查看冲突」（如 skills.viewConflicts）、冲突卡「调整根目录顺序」（如 conflicts.adjustRoots）、「重置筛选」（如 skills.resetFilters）；以 ui-redesign §9 为准。
  - 分组批量菜单：复用已有 skills.bulk.disableGroup / skills.bulk.enableGroup / skills.bulk.result（已存在未接线），菜单按钮如 skills.bulk.menu。
  - 两步行内确认：复用 mcp.confirmRemove、mcp.remove、mcp.cancel；行头确认态。
  - error.boundary / error.boundaryHint：错误边界 fallback；page.unknownTitle / page.unknownHint（或设计命名）：未知页面空态；stale 复用 status.stale；表单 refused 可复用 error.write 或新增 mcp.form.failed；MCP 新状态：phase 本地化（mcp.phase.* 或复用现有）与 lastError 展示（mcp.lastError / 未连接/等待连接文案）、可复用 mcp.unavailable 等；新增键按 ui-designer §9。
  - mcp.form.validation.* 可复用卡片 invalidNumber/invalidDepth/invalidDebounce。

### 9.3 t() 与键校验
- 组件只用传入 t（props.t ?? ctx.locale.bind(NS)）；store 存 key/params 不存翻译；缺失键宿主返回键名；可选开发模式 console.warn（默认静默，测试兜底）。
- 新增 test/i18n-keys.mjs（纳入 test/all.mjs）：① import 源字典：zh/en 键集合相等、值非空、占位符集合一致；② 扫描 src/client/** 字面量 t('key') 与字符串键表（CONFIG_ROWS labelKey/hintKey、stateOf/statusOf、MCP 表单字段键、页面 labelKey 等）全部存在（动态拼接键用 allowlist/行为测试）；③ 未使用键报告（区分保留与死键，新增死键不允许）；④ docs/copy-zh-en.md 列表与 page.en 键集合一致且数字声明一致（修复 141/139）；⑤ 与 ui-page 合并注册测试（762-810）共同保证运行时表完整；原第 790-800 行改为 import 源模块。

### 9.4 已知文案问题
- skills.count 在 1 个时显示 '1 skills'，test 10 第 752 行精确断言；ui-designer 已定保持不改（避免复数改造）。
- 宿主 detail 英文原文不翻译，以本地化句子 + ' — detail' 显示（现有行为）；phase 必须本地化（消除中文界面混入 'active'），新增映射键；lastError 原文可显示但要本地化标签。
- 页面 labelKey 可能来自 host 注册表；t(key) 返回 key 时至少显示 key/id 不崩溃；未知页面用 page.unknown*；中英文占位符/全角标点保持现有值（测试依赖若干英文值，见 §14.2）。

---

## 10. 可测试性、测试钩子与 E2E hooks

### 10.1 导出以便测试
- 方案 A：纯函数模块（i18n/*、api/errors.js、api/panel-api.js、store/selectors.js、contract.js）可直接 Node import：
  - groupByCategory（空/null、排序、空 category 在前、多分类）；filterSkills（大小写/trim/root/状态过滤/null 字段）；stateOf（enabled/disabled/shadowed/effective/provider 回退 '?'）；statusOf（四态+未知）；skill/phase/lastError 状态映射；dictToLines/linesToDict（空/注释/首个分隔符/值含分隔符/非法 dict）；normalizeState（缺字段/非数组/未知 version 由 Api 抛错）；pageDirectory（无 pages 回退/空数组/未知 id/排序）；toolView（>20 分页/过滤/noMatch）；shouldRefreshOnFocus。
  - PanelApi 单测注入 fetchImpl：正常 read/apply、409 恰好一次且新 revision、409 重试后仍 409、非 2xx 带 body.state/results、version 不符、网络错误、AbortSignal 取消、非 2xx 非 JSON。
  - i18n 键校验（9.3）、构建产物校验（test/client + 可选 scripts/check-client-bundle.mjs）。
- 方案 B：bundle 额外导出 exports.__test（见 §2.3）。组件测试继续走 test/ui-page.mjs 真实 bundle 渲染路径。

### 10.2 假 React 运行时升级（test/ui-page.mjs）
| 能力 | 现状 | 最小补充 |
|---|---|---|
| class 组件+错误边界 | 跳过（122/142） | 支持 isReactComponent/getDerivedStateFromError：实例化、render、捕获子渲染抛错→static getDerivedStateFromError/componentDidCatch、渲染 fallback；setState 触发 dirty；重试由重挂载/实例 reset 支持 |
| useEffect cleanup | 忽略（167-168） | 记录 cleanup 并在 reset()/卸载时调用（测卸载清监听/取消读）；现有 effect 返回 undefined 不受影响 |
| useSyncExternalStore | 无 | 实现 subscribe/getSnapshot，订阅回调触发重渲染；或组件用 useState+useEffect 替代（不推荐） |
| Fragment | 无 | 若用 JSX 片段补 Fragment: Symbol.for('react.fragment')；不用则不需要 |
| 多实例局部 state | 按组件类型共享（slotsByComponent） | 行级展开/编辑/确认/子视图状态上移 store 后影响面缩小；PanelPage 顶层只一个实例；必要时按树位置 key 化（较大改动，避免） |
| 开关控件 | inputs(role=switch)+onChange() | **不变**（最终保持 input checkbox role=switch，仅包 span 视觉层）；不新增辅助函数；新增视觉/命中区断言 |
| 两步行内确认 | 单次 Remove 即写 | 辅助 removeServer(page,name) 点两次（首点不发请求；第二次才发）；新增首点不发请求断言与 Cancel/Escape 焦点还原断言 |
| MCP 行展开文案 | 找 'Expand group' | 找 'Show details'/mcp.expand（aria-label 含 Show details: <name>）；技能分组仍 Expand group |
| 子视图导航 | 无 | nav+3 button+aria-current；不增加 role=tab；默认三子面板 hidden 仍挂载可找到控件；新增切换/aria-current 断言 |
| 分组批量菜单 | 无 | 组头 div+展开 button+批量 button(aria-haspopup=menu, aria-expanded=false)；菜单项点选发 skill.bulk；确认不命中 role=switch/开关 aria-label；新增打开/关闭/Escape/发请求断言 |

### 10.3 浏览器 E2E hooks
保留现有 ID/aria/text 钩子，新增 data-*（不替换 text/aria）：根 `data-skn-root`/`data-skn-surface`/`data-skn-state`/`data-skn-revision`/`data-skn-writable`；页面 `data-skn-page`；技能行 `data-skn-skill`/`data-skn-skill-state`/`data-skn-pending`；分组 `data-skn-group`；MCP 行 `data-skn-server`/`data-skn-phase`/`data-skn-tool-count`/`data-skn-pending`/`data-skn-editing`/`data-skn-confirming`；工具列表 `data-skn-tool-list`、工具项 `data-skn-tool`；配置沿用 id + `data-skn-field`；子导航 `data-skn-subnav`/`data-skn-subnav-item`；notice `data-skn-notice`；错误边界 `data-skn-error-boundary`；骨架 `data-skn-skeleton`。不暴露 secret/全量 state 到 window；不新增全局调试对象。

### 10.4 E2E 场景（沙箱 100.64.0.9:3090）
1. 四个入口 surface 都能渲染；非本插件 detail 不占位；未知 page 空态；pages=[]/仅 mcp 时配置兜底卡片与入口卡顺序（入口卡最后）。
2. 139 技能真实树：默认折叠、搜索/root/状态筛选、筛选时手动折叠/清空恢复、Skills 子视图导航（aria-current，默认技能清单，冲突/配置 hidden 挂载）、分组批量菜单（skill.bulk）、展开分组、开关（input role=switch 视觉包装）三态/状态；shadowed 文案/不可关闭；查看冲突→冲突高亮；调整根目录顺序→发现配置聚焦 roots；重置筛选；sessionStorage skn.ui.v1 持久化与清除；预留精/英文与亮/暗主题。
3. 120+ 工具：折叠不渲染工具；展开首屏 20；>10 过滤输入；显示更多 +40 至全部；过滤全展示；head 保留 count、>20/过滤追加 showing；编辑隐藏工具列表；两步行内删除确认（首点不发请求、Escape 取消还原焦点）；重注册（长 hint 原文）/新增/导入；refused 保留表单+错误条焦点；phase 本地化与 lastError 展示、启用但 phase=null 且无 lastError 显示未连接/等待连接。
4. 409/403/500/断网：Playwright route 模拟；校验重试一次、错误文案、刷新恢复；表单 refused 保留；detailCode/detailParams 可选兼容（后端未合入时回退 detail/状态）。
5. 亮/暗主题、宽屏/窄屏（容器查询 ≥721/≤720/≤480，侧边栏面板 vs 设置窄栏）、中/英文切换；截图对比（与 task-1/task-2 证据）；检查无非预期中文/英文混入（phase 本地化）。
6. 键盘：顶部 tabs 方向键/Home/End+roving、Skills 子导航普通 Tab、批量菜单、Escape 关闭表单/取消确认/菜单、`/` 聚焦搜索、Ctrl/Cmd+Enter 提交、焦点进入/返回、refused 焦点移动；无 console error（错误边界注入时 console.error 仅预期一条）。
7. 样式：document 仅 1 个插件 style 标签；HMR/重载后文本更新不重复；无非 skn_ 类泄漏；语义色文字对比度（亮/暗）。
8. 网络：首次打开 /state 请求计数；无定时轮询；focus/visibility 距上次成功读 >10s、无写、无表单才静默刷新；失败保留旧数据+stale；Refresh aria-busy/旋转图标。

---

## 11. 迁移步骤、文件清单、风险与回滚

### 11.1 分阶段迁移（每阶段独立提交、测试全绿）
- 阶段 0 基线冻结：记录 client 30/30、ui-page 201/201、bundle 22/22（已实测）；记录 bundle 大小/CSS 统计；保留 1.14.0 提交/tag 供回滚。
- 阶段 1 构建骨架：新增 scripts/build-client.mjs（esbuild 解析+包装+自检+原子写）；搬迁源码到 src/client/**（逻辑/文案/DOM 等价）；CSS 搬到 styles；字典/i18n、纯函数/api/store 拆分；更新 README/package scripts；UI_EN 取键测试调整；client/ui-page/bundle 全绿。
- 阶段 2 样式清理：删除重复基础声明/死样式；补缺失类；统一 focus-visible/reduced-motion/coarse pointer；修 HMR guard；加 data-skn；运行 test/client 样式断言；沙箱亮/暗/窄屏截图。
- 阶段 3 数据层/store：PanelApi（错误归一/Abort/body.state/409 一次重试保持）、store/selectors/actions、写队列/pending、共享 runtime/seed 复用、focus 静默刷新、sessionStorage；组件改订阅 store；新单测；既有 client/ui-page 全绿。
- 阶段 4 组件/边界/a11y/i18n：拆组件；ErrorBoundary 根+区段与无 hook subject 包装；顶部 tabs 键盘/roving/aria-controls、子视图 nav、焦点管理、表单校验/aria-invalid、快捷键、两步行内确认、批量菜单、深链动作；按 ui-redesign 落地新键（zh/en 成对、copy 文档同步、计数修复）；扩假运行时（class/useSyncExternalStore/cleanup）；新测试。
- 阶段 5 长列表/性能：工具过滤/渐进（>10/>20/20+40/showing）、分组批量、阈值分页；实测预算（VS 阶段 0）；不达标则减重渲染/拆 selector/避免大对象重建。
- 阶段 6 E2E 交付：沙箱 10.4 全场景，中英/亮暗/窄屏截图、网络/故障注入证据；对照 ui-redesign 验收清单；整理未解决项。

### 11.2 测试变更清单（最终最小集合）
| 文件/断言 | 现状 | 变更 | 理由 |
|---|---|---|---|
| test/ui-page.mjs 790-800 行 | 从 bundle 源码截取 'const UI_EN = {' 抽键 | 改为 import src/client/i18n/page.en.js（或接受 var 的正则） | esbuild 输出 var 且字典拆分；源模块唯一真源 |
| test/ui-page.mjs 假运行时 33-177 | 无 class/错误边界/useSyncExternalStore/cleanup | 增加最小支持 | 新架构需要；不改业务断言 |
| test/ui-page.mjs 20/20b | 点一次 Remove 即 mcp.remove | 两步行内确认：首点不发请求 + 第二次才发；新增首点不发请求/Cancel/Escape 焦点断言（不用 window.confirm） | ui-designer 最终回复第 6 点 |
| test/ui-page.mjs 693/1074/1121/1141/1161 行 'Expand group'（MCP 行） | 借用技能分组文案 | 改 mcp.expand 'Show details' 及 aria-label 'Show details: <name>'；技能分组仍 Expand group | ui-designer 最终回复第 6 点附注 |
| test/ui-page.mjs 开关断言（445-448/591-620/654/699/728/739） | inputs(role=switch)+onChange() | **不改**（保持 input checkbox role=switch 仅包视觉层）；新增视觉/命中区断言 | ui-designer 回复第 6 点更正 |
| test/ui-page.mjs 1b/1d 顶部 tabs | 2 role=tab / 2 role=tabpanel | **保持**；Skills 子导航用 nav+button aria-current 不占 role=tab | ui-designer 回复第 1 点 |
| test/ui-page.mjs 7/14-17 冲突与配置 | 直接查找文本/控件 | **保持**；三子面板默认 hidden 挂载；无 skills 时配置兜底卡片同 id 唯一 | ui-designer 回复第 2/5 点 |
| test/ui-page.mjs 8 工具计数 '2 tools'/'No tools' | 直接断言 | **保持**；count 主文案，仅 >20/过滤追加 showing | ui-designer 回复第 4 点 |
| test/ui-page.mjs 新增 | 无 | refused 保留表单/错误焦点、两步确认、子视图导航、批量菜单 skill.bulk、sessionStorage 持久化/清除、页内深链、focus 静默刷新/stale、工具过滤/渐进（>20 more/showing）、错误边界、stale 401、phase/lastError/未连接状态等 | 新能力验收 |
| test/ui-page.mjs 保持约束 | 已存在 | 20c 长 hint 原文；14 defs=0；5 状态文案在页面树内；13 'unsupported state version' 原文 | ui-designer 回复补充 |
| docs/copy-zh-en.md | 第 5 行 141 / 第 179 行 139 不一致 | 统一为最终键数（含新增键） | 已有文档缺陷 + 新键计数 |
| test/client.mjs | 不变 | 不变（可选新增：无额外 require、构建产物头注释） | 契约保持 |

### 11.3 文件清单（预期）
新增：src/client/index.js、runtime.js、contract.js、dom.js、api/panel-api.js、api/errors.js、store/panel-store.js、store/actions.js、store/selectors.js、store/ui-prefs.js、i18n/index.js、i18n/page.en.js、i18n/page.zh.js、i18n/card.en.js、i18n/card.zh.js、components/*（约 15）、styles/*.css、scripts/build-client.mjs、可选 scripts/check-client-bundle.mjs、test/selectors.mjs、test/panel-api.mjs、test/i18n-keys.mjs（或统一新测试文件）。
修改：lib/client.js（构建产物提交）、package.json（scripts build:client/check:client，devDependencies 按 lead 指示尝试 esbuild@0.28.2；不新增运行时依赖）、README.md（布局/构建/测试说明）、docs/copy-zh-en.md（新键/计数）、test/ui-page.mjs（最小必要变更）、test/all.mjs（新套件）。
不动：lib/index.js、lib/state.js、lib/http.js、lib/mcp.js、lib/toggle.js、lib/contract.js、lib/bundle.js、lib/pages.js、cordis.patch.yml、locale/*.json；docs/design/ui-redesign.md 由 ui-designer 维护。

### 11.4 风险与回滚
| 风险 | 影响 | 缓解 |
|---|---|---|
| esbuild 不可用（无宿主 checkout/CI） | 无法重建产物 | 产物入库，CI 不构建；脚本多路径探测+报错；必要时 devDependency；回滚旧单文件 |
| 源码/产物漂移 | 运行旧行为 | PR 流程要求重建；可选 --check；client/ui-page 覆盖核心行为 |
| 假运行时/源码抽取测试变更 | 测试红或 vacuous | 最小改动+新增自证测试；qa 独立跑 |
| CSS/class/文案误改 | 界面回归 | §14.2 契约 + 截图对比 + 测试 |
| store 并发/状态 bug | 写丢/旧数据覆盖 | 写队列/seq/Abort 单测 + E2E 故障注入 + 保留 PageApi 409 测试 |
| 错误边界 class 在假运行时失真 | 覆盖不到真实 React | 沙箱真实浏览器注入崩溃 + 假运行时最小 class 测试 |
| a11y/键盘回归 | 可访问性下降 | §8.3 验收 + Playwright 键盘 + aria 快照 |
| i18n 键漂移/文档不一致 | 缺文案/测试红 | i18n-keys 门禁 + copy 文档校验 + 新键成对 |
| 交互改动（两步确认等） | 现有测试需改 | 与 ui-designer/qa 确认并列出变更的测试契约 |
| 共享 runtime 测试泄漏 | 测试互相污染 | 测试 fetchImpl 隔离 runtime；新增测试显式 dispose/重置 |
| focus/visibility 监听泄漏 | 多余请求 | 仅浏览器事件 API 存在时绑定；dispose 移除；测试不绑真实事件 |
回滚策略：运行期只依赖 lib/client.js（files 只发布 lib）；回滚=恢复 1.14.0 的 lib/client.js（git checkout/tag）即可，无后端/配置/数据/宿主 API 变更；源码与构建脚本可在后续重新引入；分阶段提交保证可单独回退；保留旧 bundle 快照对比；发布遵循 CHANGELOG/version-check（一次发布一个内容）。

---

## 12. 与 ui-designer 的接口约定与最终决策

### 12.1 已收到并采用的章节/决策（2026-12-26）
ui-designer 固定章节：§4 视觉与 Token、§5 信息架构与四入口、§6 组件规范、§7 异常分类与恢复矩阵、§8 关键流程与交互决策（含 §8.9 现有 test/ui-page 契约保持/变更表）、§9 文案与 i18n、§10 响应式与无障碍、§11 性能与规模、§12 验收清单、§13 线框/流程图、§14 边界与待确认。
- CSS：单 <style data-plugin-css>（test/client 断言 1 个）；skn_ 前缀；宿主变量 --dsw-alias-*/--dsw-radius-*/--dsw-font-*/--dsw-shadow-*/--ds-transition-*/--dsw-elevation-*；颜色只用 alias 或 color-mix；自定义属性只非颜色阶梯。
- 导航：顶部 tabs 完全由 pages 驱动（skills/mcp）；Skills 子视图导航 nav+3 button+aria-current（13px 下划线式，普通 Tab 顺序）；MCP 无子导航；Entry location 页尾常驻「入口与外观」卡，任何 pages 状态都渲染可操作；pages=[] 显示说明+入口卡；仅 mcp 无 skills 标签但入口卡仍在；未知 page id 空态；所有 page 组件禁用时只留说明+入口卡。
- 技能分组：默认折叠；搜索/根筛选激活自动展开；筛选期间可手动折叠（collapsedInFilter）；清空筛选恢复持久化折叠。
- 搜索/筛选持久化：sessionStorage `skn.ui.v1` 单副本，保存 skills.query/root/statusFilter/openGroups、mcp.query/filter、subnav；内存跨 tab/入口保留；带清除筛选；sessionStorage 不可用/测试静默降级；不持久化表单草稿、展开的 MCP 行、当前 page tab。
- 自动刷新：v1 不做定时轮询；仅 manual Refresh + focus/visibilitychange 且距上次成功读取 >10s、无写、无打开表单才静默刷新；失败保留旧数据 + stale 标记；Refresh aria-busy + 旋转图标（reduced-motion 静止）。
- MCP 删除：两步行内确认（首点 Remove 不发请求，行头 confirmRemove 提示 + 危险 Remove + Cancel，默认焦点 Cancel，Escape 取消还原焦点；再点 Remove 才发 mcp.remove）；Edit/Remove 常显且 aria-label 'Edit: <name>'/'Remove: <name>'；不用 window.confirm；20/20b 改两次点击。
- 新增/编辑表单：保持一步式、Cancel 永不禁用、name 必填、导入原文原样；Add/Edit 结果返回前不关闭，仅 applied/restart-required/unchanged 才关闭清空；refused 保留 + 表单内错误（本地化标题 + host detail 原文）+ 焦点错误条；18/19/19b 断言不变，新增 refused 保留测试。
- 工具列表：保留 .skn_toolList 300px；>10 过滤输入；>20 初始 20、点显示更多（剩余 N）每次 +40；过滤时全展示；head 保留 mcp.tools.count 主文案（'2 tools'/'No tools' 不变），仅 >20/过滤激活追加 mcp.tools.showing；过滤无匹配 mcp.tools.noMatch；新键 mcp.tools.showMore/filter/showing/noMatch。
- 标签文案：MCP 行展开/收起改 mcp.expand/mcp.collapse（en Show details/Hide details，zh 展开详情/收起详情；aria-label 'Show details: <name>'）；技能分组保留 Expand group；693/1074/1121/1141/1161 行改。
- 现有精确文案保持：Edit/Remove/Add server/Add/Save/Cancel/Import/Filter by root/Entry location/'1 skills'（skills.count 不改）/Edit: github/Remove: github；状态与 shadowed 措辞不变。
- 无障碍：顶部 tablist 左右箭头/Home/End + roving + aria-controls/aria-labelledby；tabpanel tabIndex=0；快捷键 /、Escape、Ctrl/Cmd+Enter；单一 aria-live（成功 polite/错误 assertive）；**开关保持 input type=checkbox role=switch（只加视觉包装 span；配置布尔 input+label）；分组批量用组头 div + 展开 button + 批量 button(aria-haspopup=menu, aria-expanded=false) 菜单（skills.bulk.*）**；MCP 展开文案改 mcp.expand/mcp.collapse；20/20b 只改删除两步；20c re-register aria-label/title 保持长 hint 原文；test 14 defs=0；test 5 状态文案在页面树内；test 13 'unsupported state version' 原文。
- 断点：容器查询 page 根 container: skn-page / inline-size；≥721 宽版、≤720 紧凑、≤480 窄版（panel padding 20、动作折行、tab 横向滚动、粗指针 16px）；viewport ≤767 panel padding 20/24。
- 语义色文字：禁止直接用 state-success/warn-primary 做亮色文本；统一 color-mix(50%, label-primary)；图标/圆点纯语义色，底 10-12% tint，边 20% 语义色；辅助文字 label-secondary。

### 12.2 深链与兜底（最终确认）
- 深链 v1：不改 hash、不监听 hashchange；sessionStorage + 页内动作（查看冲突/调整根目录顺序/重置筛选）；预留 window 事件/未来 query 参数扩展点。
- 配置兜底：目录不含 id="skills" 时主内容后、入口卡前渲染独立「发现配置」卡片；含 skills 时只在 Skills 子导航；入口卡永远最后。
- 实现承诺：组件按本文 §3 树与 props；自建 atoms 只用 skn_ 前缀/宿主 token；单一 style 标签；新文案键由设计给值，成对落地、更新 copy 文档与 i18n-keys 门禁。

---

## 13. 证据索引与复核命令

- 插件源码/基线：lib/client.js（108,999 bytes/2,499 行；CSS 15-177；卡片字典 185-276；页面字典 444-730；死组件 281-335；字段表 339-437；PAGE_CONTRACT 743-753；PageApi 762-805；纯函数 808-868；SkillRow 874-929；ConfigRow 940-1045；McpServerForm 1067-1259；McpImportForm 1273-1341；McpServerRow 1350-1564；isOurs 1582-1585；SkillNestingPage 1590-2274；inject 2287；entryStore 2297-2315；apply 2340-2492）。
- test/client.mjs（30/30：id/inject/1 style/5 槽位/无静态 import/无相对 require/只 react）；test/ui-page.mjs（201/201；假 React 33-177；mountPage 330-422；i18n 源抽取 762-810；409 724-733；配置 Reset 计数 902-920；MCP 增删改导入 930-1258；详情页 1259-1301）；test/bundle.mjs 22/22。
- lib/contract.js（路由/版本/OP/STATUS/掩码/类型）；lib/http.js 130-201（apply、409、非 2xx body state）；lib/index.js 1135-1241（skill.bulk 支持）；README 606-620/632-644/649-654/670-710；docs/copy-zh-en.md 第 5 行 141、第 179 行 139 不一致（列表 141）。
- 宿主机：packages/client/ui-plugin-manager/src/client/slot-contract.ts（PluginDetailProps 55、PluginTabProps 92、plugins.tab 311、plugins.detail.section 365）；ui-plugin-manager/src/client/index.ts 180-260；ui-slots/src/client/index.ts PropsLocale 91-93；ui-renderer/src/client/scoped-slots.tsx（t seat 612、SlotErrorBoundary 452-473、console.error 466）；ui-renderer/src/client/registry.ts（slots.inject 222-283）；client/modules/src/client/manifest.ts 1-4、system.ts register 252/materialize 447-472/makeRequire 482+；client/web/src/platform.ts PLATFORM_MODULES；locale/src/client/index.ts register 390-430/bind 452-460；ui-theme/src/styles/design-platform.css（亮/暗 token 90/331 等，--dsw-alias-button-primary-fill 218/373，--dsw-alias-switch-thumb、--dsw-shadow-*/--ds-transition-*/--dsw-elevation-* 均存在）；ui-primitives 视觉 token 参考（不可 require）。
- 环境实测：插件 node_modules 仅 cordis/dsh-settings/schemastery、.bin 仅 cordis；宿主 .pnpm/esbuild@0.28.2 CLI/JS API 可用（原型打包成功；const→var）；宿主 .bin tsx v4.23.13、tsc 7.1.0-beta、tsdown 0.22.2；node v26.15.0、npm 11.28.5。
- 结构审计：CSS 96 个 skn_ 类；使用未定义 skn_serverTarget/skn_mcpAdd/skn_serverOpen；定义未使用 11 死类；重复规则 11 个选择器（.skn_input 基础×2、.skn_hint 基础×2 等）；页面字典 141×2，约 25 键未引用；卡片 40 键中 36 未引用；t('readOnly') 来自卡片字典。
- 复核命令：

    cd /home/bcat/workspace/dsh-plugins/dsh-skill-mcp-panel
    node test/client.mjs
    node test/ui-page.mjs
    node test/bundle.mjs
    node /home/bcat/workspace/deepseek-harness/node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/bin/esbuild --version

---

## 14. 附录

### 14.1 五个槽位与 props 速查
| 槽位 | 注册选项 | 既有 props | surface | 备注 |
|---|---|---|---|---|
| plugins.detail.section | id NS+'.detail', order 20, locale NS, label pageT('tab.label') | subject（bundle/row/item），可能注入 t（locale:NS） | detail | 每个详情页都渲染，必须自判归属；宿主有 SlotErrorBoundary |
| plugins.tab | id NS, order 20, locale NS, label | PluginTabProps（install/update/openPackage/page/...）+ 可能 t | tab | 宿主页头已给标签名，不画大标题 |
| settings.plugins.tab | id NS, order 20, locale NS, label | 旧宿主传 t/fetchImpl | settings | 旧宿主回退；0.4.0 无此槽则 inject 回调不执行 |
| main | key NS, locale NS | 宿主 main owner props，可能 t | panel | 整宽面板，自身滚动；key 与 sidebar.panellist id 相同 |
| sidebar.panellist | id NS, order 40, locale NS, label | {size} | — | 按 entryMode 动态挂卸 |

### 14.2 现有测试契约核对清单（基线 1.14.0；⚠ 按 §11.2/ui-designer §8.9 变更）
来自 test/client.mjs（保持）：注册 id === '@lstions/dsh-skill-mcp-panel'（82）；inject === ['slots','locale'] 且无 settingsScope/*scope（86-88）；模块求值恰好 1 个 style 标签，含 .skn_page/.skn_configRow/.skn_pageDetail/--dsw-alias-state-warn-primary，不含 .skn_card{/--dsw-alias-state-warning-primary（91-111）；5 槽位（detail/tab/settings.plugins.tab/main/sidebar.panellist），无 settings.plugin.item，main.key===NS，sidebar.id===main.key，sidebar.order=40，tab.id=NS，tab.locale=NS，有 label（138-167）；源码无 ctx.settingsScope、无 slots.inject/register('settings.plugin.item')（174-179）；无静态 import、无 require('./')、只 require('react')（182-184）。
来自 test/ui-page.mjs（摘要）：
- 1b 目录：tabs 数=pages 数、label 来自 labelKey、默认选第一、两 pane 都挂载 hidden [false,true]、点击后 [true,false]（525-541）。
- 1c entryMode select aria-label='Entry location'、值 sidebar、选 settings 发 config.set entryMode=settings（543-555）。
- 1d pages=[]：无 role=tab、'No page components'、entry select 仍存在（557-563）。
- N3：无 settingsScope 读取；intro/Refresh/Skills/count 文本；展开分组后技能名；tab 表面不显示大标题（565-579）。
- 开关：全组展开后 4 个技能 switch；折叠 0 个；点击 alpha 发 skill.toggle、content-type application/json（581-609）——**保持 input role=switch/onChange**。
- 分组默认 collapsed/aria-expanded=false；打开一组只显示该组行（611-624）。
- 三态文案：applied→Applied；restart-required→Saved — takes effect after the host restarts；refused→Refused；restart-required 文本不含 Applied（626-643）。**状态反馈仍在页面树内。**
- shadowed：still served by skill-filesystem / nearer registry layer；delta checked=false；gamma Disabled 与 Hidden here, but still served（645-661）。
- conflicts：名称/winner path/loser path/policy/In effect/Overridden；空冲突文案（663-676）。
- MCP：declared/external 行、外部层说明、只读原因、'2 tools'/'No tools'、note 可见、展开后掩码 •••••• 与 secret 说明、声明行可开关、空态、客户端/管理器不可用提示（678-710）。**工具计数主文案保持；展开/收起文案改 mcp.expand。**
- 错误：读取失败含 'could not be read'+Retry；errors 数组显示；409 重试恰好 2 次 POST 且第二次 revision 更大；403 写失败 'did not succeed'（712-742）。
- 搜索：按描述过滤、'1 skills'；root select aria-label='Filter by root'（744-760）。
- i18n：zh/en 键集相同；页面键集==copy 列表（141）；count 数字一致；每键非空且非键名；table.en.save 为字符串（卡片字典保留）；tab.label 中英值（762-810）——**取键来源改 import 源字典。**
- zh 渲染：settings tab 组件在 zh 下 '技能与 MCP 管理' 与 '刷新'（812-839）。
- version 99：显示 'unsupported state version'（841-845）——**错误详情保留原文**。
- 配置可编辑：10 控件 id skill-mcp-panel-page-{roots,maxDepth,rank,watchDebounceMs,providerName,watch,includeHidden,includeFlatRootFiles,duplicatePolicy,writeAccess}；edits live 文案；Reset 按钮；无 dl 配置只读（847-880；**defs=0，折叠态不渲染 dl**）。
- 配置提交：输入不写；blur 写 config.set key=maxDepth value=7（数字）；checkbox 立即写 boolean；Reset 数量=10 且写 config.unset（882-920）。
- 只读：writable=false 时 maxDepth disabled 且显示 'read-only'（922-928）。
- MCP 新增：Add server→name id=...-new-name、transport select id=...-new-transport、command id=...-new-command；空名 Add disabled；Cancel 永不禁用；取消关闭再打开；填 name/command/note 后 Add 发 mcp.add 含 config.transport/command/note（930-985）。**结果返回前不关闭；applied 后关闭；refused 保留。**
- MCP 导入：Import JSON 打开含 id=...-import-json textarea、name/note input；空文本/缺 name 时 Import disabled 且 'Name is required'；原文原样发 mcp.import（json verbatim/name/note）；持久化后关闭清空；被拒保留表单与 name 且显示 detail（987-1069）。
- ⚠ MCP 编辑：展开行（文案改 Show details）→Edit→command id=...-mcp-github-command 预填；保存写 mcp.configure config.command；HTTP 服务器预填 transport/url/headers（凭据模板原样保留）；保存保留模板；refused 保留表单（1071-1136，按 §8.9 调整 + 新增 refused 测试）。
- ⚠ MCP 删除：两步行内确认（首点不发请求、行头 confirmRemove+危险 Remove+Cancel、默认焦点 Cancel、Escape 取消还原焦点；第二次 Remove 才写 mcp.remove）；外层声明无 Remove 且显示 outer layer 说明（1138-1166，按 §8.9 调整）。
- ⚠ 行级操作：折叠不渲染 skn_toolList；Edit/Remove 常显 aria-label 'Edit: github'/'Remove: github'；点 Remove 两次确认；点 Edit 直接显示 command 字段；编辑时隐藏工具列表；取消后工具列表 1 个容器且 li 数=工具数（1168-1210，按 §8.9 调整）。
- 重注册：每个 enabled server 有 Re-register tools；aria-label 为 hint 原文 + ': github'；title 为 hint 原文；点击写 mcp.reregister；notice 显示 detail '2 tool(s) are registered'；外层行也可重注册；禁用行不提供（1212-1258）——**长 hint 原文不得改短**。
- 详情页：bundle 本插件渲染且 className 含 skn_pageDetail；别的 bundle/item 返回 null；row 本插件渲染且 className 不含 skn_pageDetail；subject undefined 仍渲染（1259-1301）。

### 14.3 交付边界
- 本设计任务未改实现代码/测试/其它文档；仅 docs/design/frontend-architecture.md。实现阶段改动待 lead 下达任务后执行；测试变更（§11.2）随实现 PR 同步落地并保留基线证据。

---

## 15. 与 ui-designer 已定决策的对齐记录（2026-12-26）

### 15.1 已应用的对齐点（摘要）
| ui-designer 决策 | 本文落点 |
|---|---|
| CSS 单 style 标签 + skn_ 前缀 + 宿主 token（含 shadow/transition/elevation） | §6.2、§6.3 |
| 顶部页面目录 pages 驱动；Skills 子视图 nav+aria-current；MCP 无子导航；入口卡页尾常驻；未知 page 空态；无 skills 时配置兜底卡片 | §3.3、§3.4、§4.2、§10.4 |
| 技能分组默认折叠；筛选自动展开；筛选期手动折叠（collapsedInFilter）；清空恢复 | §4.2、§7.1 |
| sessionStorage skn.ui.v1 持久化字段；跨 tab 内存保留；清除筛选；测试静默降级 | §4.2、§9.2 |
| 不做定时轮询；manual Refresh + focus/visibility（>10s、无写、无打开表单）静默刷新；失败保留旧数据+stale；Refresh aria-busy+旋转图标 | §4.6、§5.5、§7.3 |
| MCP 删除两步行内确认（默认焦点 Cancel；Escape 取消还原焦点） | §4.2、§4.4、§8.1、§11.2、§14.2 |
| 新增/编辑/导入一步式；结果返回前不关闭；仅持久化状态关闭；refused 保留+表单内错误+焦点错误条；Cancel 永不禁用；导入原文原样 | §4.4、§8.1、§11.2、§14.2 |
| 工具列表 .skn_toolList 300px；>10 过滤；>20 初始 20+40；过滤全展示；count 主文案 + >20/过滤追加 showing；新键 mcp.tools.* | §7.2、§9.2 |
| MCP 行展开/收起 mcp.expand/mcp.collapse（Show details/Hide details）；技能分组保留 Expand group | §9.2、§11.2、§14.2 |
| 精确文案保持（Edit/Remove/Add server/Add/Save/Cancel/Import/Filter by root/Entry location/1 skills/Edit: github/Remove: github；状态/shadowed；重注册长 hint；'unsupported state version'；状态反馈在页面树内） | §9.4、§14.2 |
| 顶部 tablist 箭头/Home/End+roving+aria-controls/aria-labelledby；tabpanel tabIndex=0；子视图 nav+aria-current；快捷键；单一 aria-live；**开关保持 input checkbox role=switch（视觉包装 span）；配置布尔 input+label；分组批量组头 div+批量 button(aria-haspopup=menu)** | §8.1、§8.2、§11.2 |
| 容器查询断点（≥721/≤720/≤480；viewport ≤767 panel padding 20/24）；粗指针 16px；Switch 36×20/命中 44px | §6.4 |
| 语义色文字 color-mix(50%, label-primary)；辅助文字 label-secondary；图标纯色/tint 10-12%/边 20% | §6.3 |
| 仅 mcp/无 skills 配置兜底卡片（主内容后、入口卡前；10 字段+Reset，沿用 page id）；入口卡最后；三子面板默认 hidden 挂载 | §3.3、§3.4、§4.2、§11.2 |
| 深链 v1：不改 hash、不监听 hashchange；sessionStorage + 页内动作（查看冲突/调整根目录顺序/重置筛选），预留扩展点 | §3.4、§4.2、§4.4、§8.1 |

### 15.2 已确认可落地接口
- 方案 A 构建不受设计决策影响；新增组件/样式/文案在源模块与 CSS 实现，产物仍单文件 CJS、仅 require('react')。
- applyOps 覆盖两步确认、refused 保留表单、工具过滤/渐进、sessionStorage、skill.bulk 分组批量；无后端改动（mcp.preview 等后续开放已有 OP 支持）。
- 错误边界/store 支持 §7 恢复矩阵：load error / write refused / 409 / restart-required / shadowed / readOnly / empty / unknown page / crash boundary 均有状态与文案键落点。
- 组件树/控件/文案/aria/data-skn 按 §3/§6/§10 实现；与现有测试的精确冲突已在 §11.2/§14.2 列出。

### 15.3 ui-designer 最终回复（6 点）落地结论
1. **子视图导航 ARIA（已定）**：不用 role=tab/tabpanel，顶部 tab 数保持 2（1b/1d 不变）；`<nav aria-label="Skills views / 技能子视图">` + 3 button，当前 aria-current="true"（不用 aria-pressed）；普通 Tab 顺序，不要求 roving/箭头；13px 下划线式 tab。
2. **仅 mcp/无 skills 配置兜底（已定）**：目录不含 id="skills"（仅 mcp/仅未知页/pages=[]）时主内容后、入口卡前渲染独立「发现配置」卡片（page.section.config，10 字段+Reset，沿用 skill-mcp-panel-page-<key> id）；含 skills 时配置只在 Skills 子导航「发现配置」，不重复；入口「入口与外观」卡永远最后；pages=[] 断言保持；test 14-17 配置控件唯一。
3. **深链（已定）**：v1 不改 location.hash/不监听 hashchange；只做 sessionStorage skn.ui.v1 + 页内动作深链（查看冲突→冲突子视图高亮同名；调整根目录顺序→发现配置聚焦 roots；重置筛选→清空 query/root/status）；预留 window 事件/未来 query 参数扩展点。
4. **工具列表头（已定）**：保持 mcp.tools.count 主文案（collapsed meta 与展开区头均 '2 tools'/'No tools'），不替换；仅工具数 >20 渐进展示或过滤激活时追加 mcp.tools.showing（Showing X of Y tools / 已显示 X / 共 Y 个工具）；过滤无匹配 mcp.tools.noMatch；test 8 687-688 不变。
5. **冲突/发现配置子面板（已定）**：三个子面板（技能清单/冲突/发现配置）保持挂载 hidden 切换；默认技能清单；仅切换子视图改 hidden；冲突文本、10 配置控件与 Reset 无需先点子导航即可找到（test 7/14-17 不改）；技能分组默认折叠/搜索自动展开保持。
6. **开关更正（已定）**：不改 button role=switch。保持 `<input type=checkbox role=switch>`（属性/onChange/checked 不变），仅换视觉：包 span.skn_switch；input 绝对定位 opacity:0 覆盖 36×20 轨道并外扩 10px 命中区；兄弟 span 画 Host Switch（36×20 radius 999；off border-l3 + --dsw-alias-switch-thumb 圆点；on brand-primary + label-primary-foreground 圆点；:focus-visible 轨道 2px business 环；disabled .5）。445-448/591-620/654/699/728/739 行无需改。分组批量不是 switch：组头 div，含展开 button(aria-expanded) + 「批量」button(aria-haspopup=menu, aria-expanded=false) 打开菜单（启用/关闭本组全部，skills.bulk.* 键），不进入 role=switch 断言、不命中 /alpha|beta|gamma|delta/ aria-label。

### 15.4 对实现的影响
需修改的 ui-page 测试收窄为：字典取键来源（构建方式）、假 React 扩展（错误边界/useSyncExternalStore/cleanup）、MCP 行展开文案 5 处、MCP 删除 20/20b 两次点击、新增能力断言；开关/顶部 tabs/配置与冲突子面板/工具计数/'1 skills' 等断言保持不变。最终键名与章节号以 ui-designer 写入 ui-redesign.md 的版本为准。
