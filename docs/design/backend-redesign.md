# 后端架构改进设计 · dsh-skill-mcp-panel 1.14.0

> 角色：后端架构师（backend-arch） · 共享任务 task-3 · 设计文档路径
> dsh-skill-mcp-panel/docs/design/backend-redesign.md
>
> 范围：仅设计，不改任何实现代码。分析对象为插件仓库 lib/（1.14.0）与测试/验收文档；
> 宿主事实核对自 /home/bcat/workspace/deepseek-harness（0.4.0-alpha.1 线）。
> 基准环境：本机 Node v26.15.0、Linux、39GB 内存；真实技能树位于
> /home/bcat/.agents/skills、/home/bcat/.hermes/skills、/home/bcat/.dsh/skills，
> 当前可见技能 95 个 / 35 个分类（需求文档中的 139 是历史机器的规模；
> 本文另用合成 139 技能 / 24 分类树做同规模基准）。所有基准均为只读脚本或临时目录内
> 的内存 settings stub，不触碰主 GUI（127.0.0.1:3080）、主 profile 或真实配置。

## 0. 结论摘要（给 Lead 的 8 条）

1. 现有行为契约完整、测试门禁扎实：node test/all.mjs 基线为
   SUMMARY suites=15 failed=0 blocked=1 skipped=0；唯一 blocked 是 f44 因本机
   ~/.agents/skills 不是 ~/.hermes/skills 的符号链接（环境前置不成立，不是回归）；
   verify 为 13 passed / 0 failed / 1 blocked（134/134 断言通过）。任何重构都必须
   保持这一门禁不回退。
2. 当前主要性能问题不是「每次请求都扫树」：热缓存下确实 0 次文件扫描（测试 §12 已守住）。
   真正的大头是 **配置读取放大**：currentConfig() 每次调用都对整份配置做
   unwrapVolatile + JSON.stringify；而 state 构建每个技能调用一次 provider.name getter
   （getter 内调 currentConfig），导致 **139 技能热 GET 每次触发 145 次全量配置序列化**；
   扫树时每个目录/候选又反复读 this.config，**单次 139 技能扫描触发 892 次配置读取**。
   50 台已声明 MCP server（配置 20.3KB）时，热 GET p50 从 0.56ms 涨到 2.82ms
   （p95 3.84ms），每次 GET 约产生 145 × 20KB ≈ 2.9MB 瞬时字符串垃圾。
3. 第二个大头是 **失效放大与重复扫描**：state.invalidate() 把写栅栏 revision 混进
   layerCache key，导致每次 invalidate 都经 listLayerCandidates 再扫一遍树；
   control.invalidate() 后的一次 GET 会扫 **2 遍**（readCatalog + listLayerCandidates，
   328 次 listDir / 278 次 readText）；一次 HTTP 技能开关（POST /apply）耗时约
   32ms，含 2 遍全树扫描和 1791 次配置读取。同时 settings/document-updated 不区分
   字段：改 mcpServers 也会触发 syncToggles + syncWatcher + 全量失效（技能树被无谓重扫），
   而技能开关又反过来让 provider 重读全部 SKILL.md——但关闭技能只改变发布投影，不改变文件。
4. MCP 读取开销：describe() 里每个 server 行都调用一次 toolsFor()，每次都通过
   ctx.tools.getAll()/visible()/schemas() 枚举**全部**工具；16 台 server / 320 工具时
   一次 describe() 触发 16 次全量工具枚举（每台 server 一次），且 waitForTools 轮询
   也按次全量枚举。payload 端：16 台 × 40 工具 inventory 约 29.9KB，单台 40 工具行
   3.4KB，120 工具行约 10KB；139 技能 payload 47.2KB（技能数组 46.7KB）。
5. 可靠性缺口（均已实测/代码确认）：
   - 并发写无串行化：两个并发 mcp.add 都进入 persist 读改写，最终只剩后者（丢更新实测：
     writes=[alpha],[beta]，finalDeclared=[beta]）；revision fence 在 buildState 与
     applyOps 之间可被并发写穿透；MCP 写操作不主动推进 state revision，依赖异步事件。
   - watcher 三个生命周期缺陷已探针复现：运行时 watch false→true 不创建 watcher
     （后续文件改动 invalidated 增量 0）；true→false 不关闭旧 watcher（改动仍 invalidate +1）；
     缺失根目录创建后不会被补看（创建 skill 后 invalidated +0）。另外错误后 watcher
     从 Map 删除且不重试，debounce 只有尾沿无 maxWait。
   - 启动/超时：restoreDeclared 未被取消/未被 dispose 等待，mount 等待 fiber 无超时
     （宿主 mcp-client 默认 startupTimeoutMs 约 30s），credentials waitForService
     固定轮询 5s，dispose 与进行中的 mount 存在竞态（dispose 后完成的 mount 可能泄漏）。
   - describe() 自身对嵌套 env/headers 只做浅 mask（state 的 maskDeep 兜底），
     任何新消费者直接读 describe() 会泄漏深度 ≥ 2 的密钥（验收 §3.3b 已记为风险）。
6. 结构上：lib/index.js 1301 行、lib/mcp.js 2243 行，单文件同时承担 schema/设置适配、
   YAML frontmatter 解析、provider、watcher、MCP 协议辅助、挂载编排、HTTP 接线；
   应拆分，但 **先在原文件做低风险性能/可靠性修复，再拆文件**，拆分时保留旧路径作为
   re-export facade，确保所有既有 import 路径与包 manifest 不变。
7. 优先落地顺序（详见 §9）：
   - Phase 1（不改文件名，约 1-2 天）：ConfigStore 字段级缓存 + provider 扫描快照缓存
     （开关不重扫树）+ 层索引 Map（消除 O(N²) 与 provider.name 读取）+ watcher 生命周期
     + MCP 单次工具快照/深度掩码/声明写串行化 + HTTP 单写队列 + 统一 revision；
   - Phase 2：按模块拆分（config/provider/watcher/mcp 子模块 + 旧文件 facade），
     全量门禁与变异自证；
   - Phase 3（可选、按数据决定）：URL 掩码字段级回填、新宿主配置字段透传、
     ETag/精简视图、请求取消/队列上限。不做整文档缓存、不做 worker 线程、不做 mtime 索引库。
8. 关键风险：provider 扫描快照缓存引入「失效遗漏→陈旧目录」的风险，必须把所有失效入口
   收敛到一个 invalidateSkills()（watcher/fs observed/配置 discovery 字段变化/显式
   state.invalidate）；state.invalidate() 的既有测试语义（强制下次真实重扫）必须保留，
   内部 toggle 路径改用 non-rescan 失效；全局写队列会把长 MCP mount（默认上限 30s）
   串行化，需配合 mount 超时并接受简单实现的 trade-off（或 Phase 3 再细化为
   settings 短锁 + 每 server 锁）。

---

## 1. 当前架构与问题

### 1.1 模块清单与依赖关系

| 文件 | 行数 | 当前职责 | 可测试性/耦合观察 |
|---|---:|---|---|
| lib/contract.js | 330 | 冻结的线上契约：路径/OP/STATUS/WRITE_ACCESS/状态版本、maskSecret/maskDict/unmaskDict、credential 模板语法、isSameOriginWrite、JSDoc typedef | 纯函数、无 Node/Cordis/React 依赖；应保持不动（最多新增纯导出，且 client inline 需同步漂移检查） |
| lib/index.js | 1301 | Cordis 插件入口 apply()：Config schema（全 volatile）、unwrapVolatile、normaliseRoots、frontmatter 解析 parseSkill、NestedSkillProvider、RootWatcher、settings 0.1.6/0.1.7 双路径适配、syncToggles、watchSettingsDocument、MCP manager 装配与启动 restore、state/http 接线、applyOps 分发与 skill/config op 实现 | 最大耦合点；schema、provider、watcher、设置适配、写管线全在一个文件 |
| lib/toggle.js | 392 | Suppressor（rank 0 候选、known 元数据）、planToggle、readToggles/togglesSignature、readCatalog/readOne/discoverScopes、judgeHidden、verifyDisabled/verifyEnabled、describeVerdict 文案 | 与契约强相关但基本纯逻辑；discoverScopes 访问 registry 私有字段但有 try/catch 守护；必须保留全部导出名 |
| lib/state.js | 504 | createStateBuilder：读回合并目录、枚举 layer 候选、构建 skills/conflicts/roots/errors/mcp/config 文档、maskDeep、sanitiseMcp | 数据组装核心；缓存 key 混入 revision；rankCandidates 每次 O(entries) 且读取 provider.name → 配置放大 |
| lib/http.js | 243 | createHttpRoutes：GET /state、POST /apply（同源 + JSON + loopback + writable 门禁、body/ops 限制、revision fence、错误回退状态）、挂载到可选 webServer | 无写队列；fence 与写之间可穿插；成功/拒绝路径 buildState 次数偏多；错误回退文档缺 pages 字段 |
| lib/mcp.js | 2243 | 纯格式/校验辅助（normalizeConfig/Note、parseMcpServers、redactUrl、describeTarget、resolveCommand、credentialProblem、模板语法）+ createMcpManager（声明数组读写、mount/dispose、toolsFor、describe、toggle/configure/add/import/preview/reregister/remove、restoreDeclared） | 单文件过大；describe 每次每台 server 全量枚举工具；读改写数组无锁；嵌套密钥浅掩码；挂载无超时/取消；restore 与 dispose 竞态 |
| lib/pages.js | 67 | createPageRegistry（id/labelKey/order，重复注册替换且旧 disposer 不误删） | 小而清晰，无需改动 |
| lib/pages/skills.js、lib/pages/mcp.js | — | 页面组件注册描述符到 PAGES_SERVICE | 前端页面侧，本轮后端文档不展开 |
| lib/client.js、lib/bundle.js | 2498 / 51 | 浏览器 bundle 与 loader group 组件 | 仅作为 state 文档消费者，契约不变则不受影响 |

调用方向（现状）：

    Cordis Host
      ├─ settings (0.1.6 installSection | 0.1.7 configure + settings/document-updated)
      │      └─ watched by lib/index.js.apply()
      ├─ skills registry (host 公开 api: list/get/registerProvider/listLayerCandidates/layers/revision)
      │      ├─ NestedSkillProvider.list()/get()  ← lib/index.js
      │      └─ state.js: readCatalog(ctx[,scope]) + listLayerCandidates(layer)
      ├─ webServer.register({kind:'exact', path:'/skill-mcp-panel/state'|'/apply'})
      │      └─ lib/http.js handler → buildState()(state.js) / applyOps()(index.js)
      ├─ tools registry (getAll/visible/names/registered/schemas) ← mcp.js toolsFor()
      ├─ pluginManager (listPlugins/setPluginEnabled) ← mcp.js toggleLoaderRow/readLoaderRows
      ├─ loader (entries/import) ← mcp.js loadClientModule/readLoaderRows/loaderEntryFor
      └─ credentials (resolve) ← mcp.js credentialProblem/waitForService

### 1.2 基线门禁与真实基准数据

基线门禁（本轮实测，原样记录）：

    cd dsh-skill-mcp-panel && node test/all.mjs
    → SUMMARY suites=15 failed=0 blocked=1 skipped=0   (exit 0)
    → verify: 13 passed, 0 failed, 1 blocked (of 14)
    → verify: 134/134 individual assertions passed
    → BLOCKED: f44 —— 本机 ~/.agents/skills 不是 ~/.hermes/skills 的符号链接
    → verify perf case（真实部署口径，95 技能）:
        P50 / P95 / max / mean = 0.16 / 0.54 / 1.35 / 0.26 ms
        raw samples 0.83 0.59 ... 0.13 ms；payloadSkills=95

真实树发现统计（只读 runRealProvider 口径）：

    roots: .agents/skills, .hermes/skills, .dsh/skills
    可见技能 95（uniqueNames 95），分类 35，duplicates 0，skipped 1，errors 1
      （errors: root /home/bcat/.dsh/skills: not a directory）
    单次 provider.list() 扫描：22.65ms，165 次 listDir，96 次 readText
    连续 7 次直接 list()：p50 23.78ms，p95 44.12ms（fs 服务每次 listDir 对每个 entry
      做 stat + realpath，是扫描成本的主要构成）

合成 139 技能 / 24 分类树（每技能 SKILL.md 带约 2KB 正文，真实 Cordis registry + 真实插件管线）：

| 测量项 | 结果 | 说明 |
|---|---|---|
| 首次/失效后 build（state.invalidate） | 12.25–17.07ms；164 listDir / 139 readText；892 次当前配置读取 | 1 遍全树扫描；构建 139 行时每行一次 provider.name → currentConfig |
| 热 build（无变化） | p50 0.36–0.56ms，p95 0.81–1.39ms；0 listDir / 0 readText；**145 次配置读取** | 139 次来自 rankCandidates 的 entry.provider.name + 6 次常规 |
| ctx.skills.invalidateCache() 后一次 build | 25.99–26.79ms；**328 listDir / 278 readText（2 遍全树）**；1639 次配置读取 | readCatalog 触发一遍 + collectLayers 的 listLayerCandidates 再触发一遍 |
| 真实 HTTP GET /state（139 技能，60 样本，丢弃 10 预热，nearest-rank P95） | P50 0.47ms / P95 0.59ms / max 1.04ms | 热态；当前已远低于 N5 的 500ms 门槛 |
| 一次 HTTP POST /apply 做 1 个 skill.toggle | 32.46ms；2 遍全树（328 listDir/278 readText）；1791 次配置读取 | 含 fence 前 buildState、verify 回读、apply 后 buildState |
| 25 个禁用名下的热 build | 0 fs；配置读取仍 145 次/次；payload 不变 | scopeVerdicts 仅在禁用集非空时走；无 scope 时开销小 |
| payload 大小（139 技能） | 47,245 bytes；其中 skills 46,705（约 340B/行），config 263，mcp 66，errors/roots 等其余 | JSON.stringify 一次 HTTP 响应体 |
| 50 台已声明 MCP server（配置 20,301B）时的热 build | p50 2.82ms / p95 3.84ms；对比 0 台 p50 0.56/p95 1.39；配置读取恒 145 次/次 | 145 × 20.3KB ≈ 2.94MB 瞬时字符串；8 台 3.5KB 时 p50 0.67ms |

MCP 读取基准（8 台声明 + 8 台外层 loader 行，共 16 行；每台 40 工具，共 320 工具）：

| 指标 | 实测 |
|---|---|
| describe()（30 次） | p50 0.28ms / p95 1.03ms / max 6.83ms（工具注册表为 321 工具的 fake getAll 数组） |
| 每次 describe() 的工具注册表全量枚举次数 | **16 次**（每行一次 getAll()，每次遍历全部 321 个工具） |
| inventory JSON | 29,888 bytes；外层 8 行各 313B；声明 40 工具行各 3,413B；120 工具行约 10KB |
| 单次 mount 的 awaitTools(500ms/2000ms) | 每 10ms 轮询调用 toolsFor()，每次仍全量枚举注册表 |

并发与 watcher 探针（实测）：

    // 两个并发 mcp.add（writeDeclared 延迟 20ms、内存声明表）
    results: target alpha -> restart-required, target beta -> restart-required
    writes:  [["alpha"], ["beta"]]        // 两次都从 declared=[] 读出并写回
    finalDeclared: ["beta"]              // alpha 声明丢失（丢更新）

    // watch 生命周期探针（临时目录 + test/harness 内存 settings）
    watch false -> true at runtime:  后续新增 SKILL.md 后 invalidated 增量 = 0
    watch true  -> false at runtime: 后续新增 SKILL.md 后 invalidated 增量 = 1（仍在看）
    watch=true 但根目录初始不存在:   稍后创建根与技能后 invalidated 增量 = 0（永不补看）

### 1.3 性能热点（按影响排序）

P1 · 配置读取放大（最优先，低风险，高收益）
- lib/index.js:789-797 currentConfig()：每次调用 source() 重新展开（0.1.7 路径
  unwrapVolatile 会递归走全字段，包括 mcpServers），随后 JSON.stringify(raw) 整份配置。
- lib/index.js:322-328 get name()/get config() 都走 currentConfig()。
- lib/state.js:172-187 rankCandidates 对每个技能扫描规则全局 entries，命中后读
  entry.provider?.name → 每个技能一次 provider.name → 一次 currentConfig + JSON.stringify。
  build() 的 139 个技能 = 139 次；conflict 行还会再触发；O(N × entries) 遍历在 139
  规模约 1.9 万次比较，随技能数平方增长。
- lib/state.js:385-449 buildConflicts 对 index.byName 每个名字调用 rankCandidates；
  非冲突名有早退，但冲突名与 winnerRank 叠加放大。
- lib/index.js:515-526，#walk 每层访问 this.config.includeFlatRootFiles / maxDepth /
  includeHidden，#candidate 访问 this.config.rank，#collect 访问 duplicatePolicy；
  一次 139 技能扫描 164 个目录 + 139 候选共触发 892 次 currentConfig。
- 影响：热 GET 145 次全量配置序列化（50 台配置时 2.9MB 垃圾/次）；任何配置越大越慢；
  mcpServers/密钥每次都进入临时 JSON 字符串（GC 与秘密扩散面）。

P2 · 失效放大与重复扫描
- lib/state.js:194 layerCache key 含 revision（state 写栅栏计数）；而 state.invalidate()
  既 bump revision 又清 layerCache。于是每次 state.invalidate 后的 build 会走
  collectLayers → registry.listLayerCandidates(layer) 重新调用所有 provider.list()，
  即使注册表 collect 缓存仍有效也会扫树（实测 state.invalidate 后 164 listDir/139 readText）。
- state.build() 先 readCatalog(ctx)（registry collect 未命中时触发 provider.list 一遍），
  再 collectLayers() 直接调 listLayerCandidates（绕过 registry collect 缓存再调
  provider.list 一遍）→ 在 control.invalidate 之后的一次 GET 出现 2 遍扫描（328/278）。
- provider.list() 不用任何扫描快照：开关（toggle/bulk）只改 settings.skills 表，但
  writeSettings → syncToggles → control.invalidate → 下次 verify/build 重新读全部
  SKILL.md（139 readText）；refresh()/watcher 同样全量。
- settings/document-updated 事件无条件执行 syncWatcher + syncToggles + state.invalidate：
  改 mcpServers / writeAccess / entryMode / 备注等也会让技能层全量失效并扫树；
  一次技能开关经流程还会重复 syncToggles/state.invalidate（0.1.6 onChange 与内部调用叠加）。
- state.build 的 buildConflicts 对每个 index.byName 调 rankCandidates(global, name)
  （O(N × entries)），winnerRank 同样；scopeVerdicts 每次对每个 scope 做一次
  readCatalog(ctx, scope)，禁用集大 + 多 scope 时线性叠加。
- provider.list() 读取全文 parseSkill 并 slice/trim 出 body，list 根本不用 body；
  每个文件还经 #readText → fs.resolve(path) 再做一次 realpath/stat（listDir 已给出 target）。
  139 技能扫描中额外的 139 次 resolve 与 139 份 body 字符串复制是纯浪费。

P3 · MCP 状态读取与工具枚举
- lib/mcp.js:829-860 toolsFor(serverName)：每次调用都通过 registryTools 枚举整个工具注册表；
  describe() 对每个声明行与每个外层行各调一次 → 16 行 16 次全量枚举（O(S × T)）。
- describe() 在状态 GET 中经 readMcp() 每次执行；同时 readLoaderRows() 每次都调
  pluginManager.listPlugins()（异步）与 loader.entries() 全量遍历；loaderEntryFor 也全量遍历。
- awaitTools() 轮询以 10ms 间隔重复 toolsFor()，每次全量枚举；600 工具 × 多 server 时
  mount 尾部 CPU 抖动。
- state.maskDeep() 每次 GET 递归遍历 mcp config（幂等，但 describe 自身浅掩码泄漏风险另计）。
- 深掩码边界：mcp.maskedConfigOf 只对 env/headers 调 maskDict（浅层）；state.maskDeep 才
  深度掩码。当前浏览器路径安全，但 describe() 是事实上的半公开 API，存在新消费者泄漏风险。

P4 · payload 与请求次数
- 139 技能 47.2KB；16 台 MCP/320 工具额外约 30KB（若 8 台 × 120 工具约 80KB）。
  技能行包含 path/root/category/description/rank/provider 等必需字段，维持契约不做默认裁剪。
- HTTP /apply 成功路径当前 buildState() 两次（fence 校验一次、响应一次），403/400/409
  拒绝也各自 safeState() 构建完整文档；虽然热 build 便宜，但放大配置读取与扫描风险。
- 无 ETag/版本化缓存；client 每次写后得到完整 state，响应体大。暂不做整文档缓存
  （工具数/phase 是活体数据，容易陈旧），先降低构建成本。

P5 · watcher 与文件系统
- RootWatcher 仅 trailing debounce：持续写入会无限推迟失效（无 maxWait）。
- 任何目录事件（包括非 SKILL.md）触发全量 control.invalidate；无路径判断、无合并批次。
- watcher 错误（如 ENOSPC）回调后 close + watcher 从 Map 删除，不重建。
- 缺失根目录在 reconcile 时 fs.watch 抛错只 warn，不重试；根目录稍后创建永不生效。
- 运行时 watch 开关 bug（见 §1.2 探针）：watcher 仅在 registerProvider 时按初始
  config.watch 创建一次；syncWatcher 在 watcher===undefined 时直接 return；关闭时
  也不 dispose。
- fs/observed 的 write/edit 事件另行 watcher.refresh()，与 fs.watch 可能重复触发失效。

### 1.4 可靠性与正确性风险

R1 · 并发写丢更新与 revision fence 穿透
- handleApply 读当前 state（buildState）→ 比较 body.revision → await applyOps；
  两个并发请求可同时通过同一 revision 校验。
- applyOps 按 op 顺序 await，但 MCP 的 add/import/configure/remove/toggleDeclared 都是
  「readDeclared() → map → persist(next)」非原子读改写；并发请求（或 restore 与用户操作）
  会互相覆盖。实测两并发 mcp.add 最终少一条声明。
- revision 只在 state.invalidate() 时 bump：skill.toggle/bulk/config.set/unset 会显式调；
  MCP 操作不显式调 state.invalidate，依赖 settings/document-updated 事件异步调用；
  若事件延迟/被过滤（id 过滤条件）或宿主无事件（0.1.6 且 stub 只 setSource），
  GET 的 revision 不推进，fence 语义失效。
- watcher 失效只调 registration.invalidate()，不 bump state revision：目录变化后
  state 文档内容变了但 revision 不变（同一 revision 对应不同文档），客户端重试逻辑
  可能基于过期 revision 继续写。
- state.build 读取 provider.lastReport/lastIndex 时没有快照隔离：provider.list 在
  await 间主动写 this.lastReport/lastIndex（先赋空对象再逐步填），并发 build 可能读到
  半成品 index 或与 registry 目录不一致（catalog 来自上次扫描，index 来自进行中扫描）。

R2 · 超时/取消缺失
- mount() 中 await fiber 无超时；宿主 mcp-client 连接失败/卡死由 startupTimeoutMs
  控制（默认约 30s），一个挂起的服务器会占住 apply 请求（未来全局写队列下还会阻塞其他写）。
- waitForService('credentials') 固定 50ms×100 次=5s；宿主没有 credentials provider 时，
  expandTemplates mount 会白等 5s 才报错（而 add/import 预检并不等）。
- restoreDeclared 顺序 await 每个 server 的 mount：若有多台死服务器且各等 30s，
  后面的服务器会排很久；restore 是 fire-and-forget，与 dispose 无结合。
- provider.list() 不接收/不检查 registry 传来的 options.signal（宿主 collect 支持取消）；
  目录很多时取消不生效。
- HTTP 请求体读取无超时（有 256KiB 上限）；batch 5000 ops 串行执行无整体预算；
  client 断开不中止后续 op。

R3 · 启动/生命周期竞态
- restoreDeclared() 启动后不被 ctx.effect 等待或取消；dispose() 设置 disposed 并清理
  mounts 后，正在进行中的 mount 若稍后完成会写入 mounts（dispose 已遍历完）→ fiber 泄漏。
- mount() 失败路径若 fiber 已部分创建（超时/校验后置失败）依赖 Cordis 回滚；没有显式
  dispose 已创建 fiber 的兜底。
- disposeMount() 先从 mounts 删除再 await fiber.dispose()；若 dispose 抛错，handle 已丢，
  后续无法重试关闭（只能等宿主重启）。
- configure() 在 persist 失败时尝试用 previous.config 重挂旧连接，但未 await/检查
  重挂结果；若重挂失败，服务器静默离线。
- 依赖事件同步配置的路径（0.1.6 setSource/onChange、0.1.7 document-updated）与内部
  显式 syncToggles 叠加，重复调用；若事件未到，部分路径靠内部调用补救，部分不补。

R4 · 错误吞没与契约不一致
- 多处 catch {}（watcher close、dispose、fs/observed 等）静默；可接受但缺诊断。
- http.js 的错误回退 StatePayload 缺 pages 字段（契约 StatePayload.pages 必填）；
  500/403/400 的 state.revision 固定 0。
- applyOps 捕获单 op 异常返回 refusal，target 只取 op.name ?? op.target，MCP 的
  serverName 不在 refusal target（detail 含名字）；写入错误信息可能直接来自 settings，
  需保证不含密钥。
- applySkillBulk 对 skipped 行恒 ok:true，即使 verdict.effective===false（禁用了但
  近层仍提供），detail 如实但 ok 字段容易被程序化消费者误读为成功；需在设计评审明确
  是否保留（现有验收未断言此点；建议保持 detail/status 语义不变，仅审慎评估 ok）。

R5 · MCP 配置兼容/往返缺口
- normalizeConfig 的 COMMON_KEYS 仅 ['toolCallTimeoutMs','failOnStartupError',
  'expandTemplates','reconnect']；宿主 mcp-client 0.4 的 Config 还有 startupTimeoutMs、
  closeTimeoutMs、maxInstructionBytes、toolLoading、catalogDescriptionMaxLength、
  streamable-http 的 oauth。导入含这些字段时被静默丢弃（当前测试只覆盖前 4 个）。
- URL 掩码回填只在整串相等时恢复（normalizeConfig: url === redactUrl(currentUrl)）；
  用户只改 URL host/path 而保留被掩码的 query 参数时，掩码字面量会被当成新值保存。
- 模板值与字面量混写（例如 Bearer 真 token 与 credential 模板混在一个值里）时
  maskSecret 因 hasCredentialTemplate 为真而整体原样返回，字面量部分会出现在 GET 状态里
  （现有契约测试要求模板值可见，属已记录边界，设计保持并写明风险）。

R6 · 宿主版本差异
- settings：0.1.6 installSection + setSource/onChange；0.1.7 configure({auto:false}) +
  settings/document-updated；两者字段都是 volatile holder（存在 holder-of-holder，
  resolveConfig 需 unwrap 两次）。0.1.7 写后事件异步/同步时序在不同版本可能不同。
- tools 注册表：0.2.2 schemas()；0.2.3 getAll()/visible()/names()+registered()；
  0.3+ getAll(scope) 可能抛 TOOL_REGISTRY_UNAVAILABLE；当前 registryTools 顺序
  schemas → getAll → visible → names，需保持不变（测试夹具分别只实现一种 API）。
- skill registry：layers、scoped Map、listLayerCandidates、revision 属内部/半公开；
  已有 guards（discoverScopes try/catch、enumerateLayer try/catch、缺字段降级）。
- webServer 可选：没有 webServer 时路由不挂载且不崩溃（host-http §9）。

### 1.5 可维护性问题

M1 · 两个巨型文件：index.js 1301 行与 mcp.js 2243 行混合多个变更原因（配置、发现、
观察、MCP 校验、MCP 生命周期、HTTP/设置宿主适配），修改风险高、单测需整体加载。
M2 · 隐式耦合：provider.name getter → currentConfig → JSON.stringify；state 里直接访问
provider.lastIndex/lastReport 与 ctx.skills.layers/layer 私有结构；index 里把 state.invalidate
与 syncToggles/control.invalidate 分散在多个路径；mcp manager 的 deps 注释仍写 readConfig
被忽略（实际 index 传入被忽略）。
M3 · 字符串契约散落：结果 detail 文案大量内联在 index.js / mcp.js，测试按子串断言；
拆分时必须原样搬运，不能顺手改文案。

### 1.6 安全现状概览（详见 §7）

- 同源 + application/json 写门禁、403/400/409 响应与 cache-control: no-store 已有真实
  HTTP 测试（host-http/n4）。
- 密钥掩码：contract.maskDict 仅顶层；mcp 浅掩码；state.maskDeep 深度递归兜底；
  模板引用原样保留；掩码写回 unmaskDict 恢复真值。
- 路径：只读技能文件（F3.6 有 md5+mtime 变异门禁）；roots 规范化解析 ~；
  targetKey（realpath）做符号链接/重复文件身份；stdio 命令写前按宿主 PATH 预检。
- 边界：无鉴权、端点不在 /api、面向可信局域网；loopback 模式依赖 socket remoteAddress
  （本机反向代理会使其看起来是 loopback）；写请求未校验 HTTP 方法。

---

## 2. 目标架构与目录结构

### 2.1 设计原则

1. 先修性能与可靠性，再拆文件：Phase 1 在原文件内做低风险、可度量、可回滚的改动，
   避免同时换实现与换文件结构导致定位困难。
2. 保持所有既有模块路径与导出名：测试与独立验收大量 import ../lib/index.js、
   state.js、toggle.js、mcp.js、http.js、contract.js 的函数名。拆分通过「新模块 + 旧文件
   re-export facade」完成，不移动包入口、exports、main、locale 或 client。
3. 读回是唯一事实来源：技能的 effective/shadowedBy、冲突 winner、MCP 的 toolCount/phase
   仍以实时 registry/tools/loader 读回为准，缓存只缓存「纯派生」或「按显式失效的扫描
   快照」，不缓存活体断言。
4. 一个失效入口：技能数据的所有失效来源收敛到 invalidateSkills()；状态写入栅栏与数据缓存
   解耦（revision 不再参与 layerCache key）。
5. 写入串行、边界加锁、失败不污染：settings/MCP 声明读改写在一个进程内单写队列中执行；
   每次写成功后使配置缓存失效；MCP 挂载按 serverName 加锁并跟踪未完成操作。
6. 不新增依赖、不改线上契约（contract.js 的字段/路径/状态码/文案不动；只允许增加
   向后兼容的可选能力）。

### 2.2 目录结构与模块职责

    lib/
      index.js             Cordis 插件入口（apply）与装配：提供页面服务、创建 ConfigStore、
                           挂 settings 0.1.6/0.1.7 适配、创建 provider/watcher/mcpManager/state/
                           http/operations，注册 ctx.effect 清理，返回测试用 live handle。
                           只做接线，不实现业务规则（目标约 250-350 行）。
      contract.js          【不变】冻结线上契约与纯函数。
      config.js            【新增】Config schema（与原 index.Config 完全一致，继续全部
                           .volatile()）、resolveConfig/unwrapVolatile、normaliseRoots、
                           createConfigStore：按字段读取 volatile holder，提供 discovery()/
                           disabled()/mcpServers()/full()/writeAccess() 的缓存视图与
                           classifyChanges()。负责 0.1.6/0.1.7 volatile 形状与「漏事件也能
                           在字段读取时发现标量变化」的兼容逻辑。
      provider.js          【新增】skill 文档解析（frontmatter-only 解析 + 完整 get 解析，
                           规则原样搬移）、NestedSkillProvider：扫描快照 scan()、投影
                           list(options)、get(candidate)、invalidateScan()、snapshot()、
                           get name/config 的 O(1) 访问；保留 lastReport/lastIndex 兼容字段。
      watcher.js           【新增】RootWatcher：watch 开关的完整启停、reconcile 根集合、
                           缺失根重试、错误重建、trailing + maxWait 防抖、refresh()、
                           dispose()；回调单一 onChange。
      mask.js              【新增】纯函数 maskDeep（从 state.js 原样移出），供 state 与
                           mcp 共用；state.js 重新导出 maskDeep 以保持测试 import 不变。
      concurrency.js       【新增】纯工具：RevisionClock、SerialQueue、KeyedMutex、
                           withTimeout(promise, ms, signal, label)、waitForService 可取消
                           版本所需的 sleep/abort 辅助；不依赖 Cordis。
      state.js             【改造】createStateBuilder：保持 deps 形状与默认值；新增
                           可选 deps.onInvalidate（用于 provider.invalidateScan）与
                           revision 读取；layer 索引 Map、状态派生缓存、读回逻辑与文案
                           保持；导出 maskDeep（re-export）、categoryOf、relativeTo、
                           UNKNOWN_RANK、allowsWrite、createStateBuilder 不变。
      toggle.js            【不变】Suppressor、verify*、judgeHidden、describeVerdict 全部
                           导出原样保留。
      operations.js        【新增】createApplyOperations(deps)：skill.toggle、skill.bulk、
                           config.set、config.unset 的校验/执行/结果与 MCP 分发；保持
                           applyOps(ops, meta) 签名与所有 refusal/detail 文案原样搬移。
      http.js              【改造】createHttpRoutes：保留 refusal 导出与全部门禁/状态码/
                           文案；内部改用 SerialQueue 包裹 fence 校验 → applyOps → 单次
                           buildState；错误回退文档补齐 pages: []；可选 readRevision dep。
      mcp.js               【facade】只做具名 re-export，保持当前全部导出（MCP_CLIENT_MODULE、
                           NOTE_MAX_LENGTH、SERVER_NAME_PATTERN、TRANSPORTS、
                           configTemplateStrings、createMcpManager、default、describeFailure、
                           describeTarget、normalizeConfig、normalizeNote、parseMcpServers、
                           redactUrl、resolveCommand）。当前文件里的实现搬到 mcp/ 子目录。
      mcp/format.js        【新增】mcp.js 的纯格式/校验/脱敏辅助（normalizeConfig/Note、
                           configTemplateStrings、describeTarget、redactUrl、resolveCommand、
                           describeFailure、模板语法、路径/命令预检、maskedConfigOf）。
      mcp/import.js        【新增】parseMcpServers、parseImportedEntry、importStringDict、
                           prepareImportEntries（文档解析与 reviewed 列表校验）。
      mcp/manager.js       【新增】createMcpManager 与生命周期：声明存储读写、挂载/卸载、
                           ToolCatalog 单次快照、describe、toggle/add/import/preview/
                           configure/remove/reregister、restoreDeclared、dispose、refresh。
      pages.js / pages/*   【不变】页面注册表与页面组件。
      client.js / bundle.js【不变】前端与 loader 分组组件。

包 manifest 无需改动（files 已包含整个 lib）。新文件不需要新增 exports；
若未来要对外暴露子模块再按需添加。tests/verify/check-refs.mjs 只检查引用路径存在，
不会因新增文件失败；但旧路径必须保留，否则测试/验收的 import 会断。

### 2.3 依赖方向（禁止反向/循环）

    contract.js ──> mask.js ──> state.js, mcp/format.js
    contract.js ──> toggle.js ──> state.js, operations.js, provider.js?（provider 不依赖 state）
    config.js（只依赖 schemastery）
    provider.js（依赖 parse/frontmatter 自身与 config 视图；不 import state/mcp/http）
    watcher.js（只依赖 Node fs，回调注入；不 import index）
    concurrency.js（无内部依赖）
    mcp/format.js ──> contract.js, mask.js, concurrency.js
    mcp/import.js ──> mcp/format.js, contract.js
    mcp/manager.js ──> mcp/format.js, mcp/import.js, concurrency.js, mask.js
    state.js ──> contract.js, toggle.js, mask.js
    operations.js ──> contract.js, toggle.js, concurrency.js
    http.js ──> contract.js, concurrency.js
    index.js ──> 以上全部（唯一装配点）

### 2.4 迁移策略

- Step A（纯函数搬移，零行为变化）：新建 mask.js、concurrency.js、mcp/format.js、
  mcp/import.js；mcp.js 改为从它们 re-export 并保留 createMcpManager 原实现；
  state.js 从 mask.js 导入并 re-export maskDeep。跑 node test/all.mjs，对比模块导出集合
  （可在 Phase 2 新增一个纯只读导出快照测试，不改变现有断言）。
- Step B（配置与发现）：新建 config.js、provider.js、watcher.js；index.js 改为使用它们，
  operations 可暂留 index。逐项跑 host-state / host-toggle / host-http / watch / mcp-*。
- Step C（MCP manager 与操作）：拆 mcp/manager.js；operations.js 接管 index 的 applyOps；
  index 只保留接线与 settings 适配。
- Step D（HTTP 队列与 revision）：最后切换 http.js（因为涉及所有 host-http/host-live/ui-page
  行为）；保留 createHttpRoutes 旧 deps 兼容（readRevision 可选）。
- 每一步：只移动/小改，不顺手改文案；每步后跑 node test/all.mjs 与独立 verify 套件；
  用 git diff --stat 确认无意外文件；对外文档更新留到行为稳定后另行处理（本轮只写本设计文档）。

### 2.5 明确不做（避免过度设计）

- 不做全量 State 文档缓存：MCP toolCount/phase、scope 视图、文件变化都要求新鲜读回；
  只缓存可证明失效的派生数据与扫描快照（且带显式失效清单与测试）。
- 不做 SQLite/mtime 索引数据库、不做 worker 线程、不做并行目录遍历：139 技能单线程
  扫描 15-30ms 已足够；引入并发会带来 fs 顺序/错误语义变化与调试成本。
- 不改线上契约字段、不改既有 detail 文案、不增加新依赖、不改 client/bundle、不改主
  profile/主 GUI；不新增后台常驻进程。
- 不在 Phase 1 做 ETag/压缩/精简 payload 视图（需客户端配合，先测准是否仍需要）。

---

## 3. 关键业务流程时序

### 3.1 GET /state 构建与缓存

现状：每次 build 读 catalog（registry 缓存命中则零扫）、collectLayers（缓存 key 含
写 revision，失效时绕过 registry 再扫一遍）、逐技能 rankCandidates + provider.name →
currentConfig JSON.stringify、读 MCP（describe）、maskDeep、JSON.stringify 响应。

目标时序：

    1. HTTP handleState -> buildState()
    2. state.build():
       a. config = configStore.discovery()        // 字段级读，缓存命中为 O(1)，不序列化整份配置
       b. disabled = configStore.disabled()       // 按 skills 表签名缓存，只读视图
       c. catalog = await readCatalog(ctx)        // 始终新鲜读回；registry collect 命中零扫；
                                                  // 未命中触发一次 provider.list()（用扫描快照投影）
       d. snap = provider.getSnapshot()           // 原子不可变扫描快照；无则用兼容的
                                                  // lastReport/lastIndex 字段（测试 stub）
       e. layerIndex = await getLayerIndex()      // key = registryRevision + discoveryKey +
                                                  // togglesSignature；不含写 revision。
                                                  // 命中 O(1)；未命中枚举 global + scopes 各层，
                                                  // 解析 provider 名一次，建立 Map<name, 排序候选[]>
       f. if disabled.size > 0: 读取各 scope 的 catalog（readCatalog(ctx, scope)），
          用 judgeHidden 得 scopeVerdicts（逻辑与现状一致）
       g. skills 行：从 catalog 读回 summary + snap.index + verdict；winnerRank 改为
          layerIndex.get(name) 里按 path 命中（或 own index），不再扫描全 entries，
          不再调用 provider.name getter
       h. conflicts：用 layerIndex 做跨 provider 候选/可解决性判断（相同规则与排序）
       i. roots/errors：来自 snap.report（无则 provider.lastReport）+ config.roots 兜底
       j. mcp = sanitiseMcp(await readMcp())      // 每次新鲜 describe；单次工具快照
       k. pages = readPages(); config = publicConfig(config)
       l. return {version, revision: readRevision(), writable, writeAccess, ...}

    3. http.sendJson(res, 200, state)  // JSON.stringify 一次

缓存分层与失效矩阵：

| 缓存 | 位置 | key | 命中时成本 | 失效来源 |
|---|---|---|---|---|
| discovery 配置视图 | ConfigStore | 10 个标量字段值 + roots 浅比较（不 stringify mcpServers） | 读 holder/字段，O(1) | settings hooks/事件、自身 writeSettings 后 invalidate |
| disabled 集合 | ConfigStore | skills 表签名（togglesSignature） | O(D log D) 或按表引用缓存 | 同上 |
| mcpServers 数组 | ConfigStore | 仅在 MCP 路径读取；按字段引用/内容签名 | 每次 MCP 操作/describe 一次 | 同上 |
| 扫描快照 DiscoverySnapshot | provider | roots + maxDepth + includeHidden + includeFlatRootFiles（+ providerName? 归投影） | 0（对象引用） | invalidateScan()（watch 事件、fs/observed、discovery 配置变化、显式 state.invalidate） |
| 层索引 LayerIndex | state.js | registryRevision + discoveryKey + togglesSignature | Map 查找 O(1) | 注册表 invalidate、配置/开关变化、state.invalidate |
| 派生行/冲突（可选） | state.js | providerSnapshot.epoch + registryRevision + togglesSig + scopesKey + rank/providerName/duplicatePolicy | 命中直接返回行 | 上述任一变化；legacy stub 无 epoch 时不启用 |
| MCP inventory | 无跨请求缓存 | — | 每次 describe 读声明/loader/工具一次 | 设计上保持活体读回 |

关键要求：
- 热 GET：0 次 fs 扫描；配置字段读取为常数次（目标 ≤ 8 次 currentConfig 等价调用，
  其中 0 次整份配置 JSON.stringify）；不调用 provider.name getter 循环。
- 一次注册表失效后的首个 GET：**最多 1 遍 fs 扫描**。readCatalog 先触发 provider.list()
  扫描并缓存快照；随后 collectLayers 的 listLayerCandidates 再调 provider.list() 时直接由
  快照投影（0 fs）。显式 state.invalidate()（无参数）为兼容测试 §12 仍强制
  provider.invalidateScan()，因此下一次 build 会真实重扫（1 遍），之后回到快照命中。
- 配置变化只重置与其相关的缓存：toggle 变化不 evict 扫描快照；mcpServers 变化只 bump
  MCP/配置视图与 revision，不 evict 技能快照、不 control.invalidate 技能注册表；
  roots/maxDepth/rank 等 discovery 字段变化才 evict 快照（rank/duplicatePolicy/
  providerName 变化甚至只需重建投影，不扫 fs——快照保存解析后的原始记录，投影时才应用
  rank/provider/duplicatePolicy）。
- ConfigStore 不因「没收到事件」而永久陈旧：discovery() 每次仍按字段读取（标量/数组
  浅比较）；mcpServers() 首次读取时比较数组引用/长度/元素引用或按需内容签名；若宿主
  原地替换 holder 值，也能发现。事件只用于更快失效与分类副作用（watcher/suppressor/
  revision）。
- revision 与数据缓存彻底解耦：RevisionClock 独立；state.invalidate({rescan, bump}) 可
  选择是否清快照与是否 bump；任何导致文档内容可能变化的事件都 bump revision，保证同一
  revision 唯一对应一份文档（同层写栅栏正确性）。

### 3.2 POST /apply 批处理与 revision fence

现状：门禁 → 读 body → 校验 → buildState()（为取 revision）→ 比较 → applyOps →
buildState()（响应）；成功/拒绝都可能多次构建，且并发请求可同时通过同一 revision。

目标时序：

    handleApply(req,res):
      1. if (!isSameOriginWrite(headers)) -> 403
           { results:[refusal('unknown', 原句)], state: await safeState() }
      2. if (!allowsWrite(readWriteAccess(), req)) -> 403 原句
      3. if (isWritable() !== true) -> 403 原句
      4. parsed = await readJsonBody(req); 解析失败 -> 400 原句
      5. ops 非数组 -> 400 原句；ops.length > 5000 -> 400 原句
      6. outcome = await writeQueue.run(async () => {
           const revision = readRevision ? readRevision() : (await buildState()).revision
             // 生产环境由 index 注入 () => state.readRevision()，不 build 文档
           if (typeof body.revision === 'number' && body.revision !== revision) {
             return { status: 409, body: {
               results: [refusal('unknown', 'Refused: the state moved from revision X to Y; re-read it and retry.'.replace...)],
               state: await buildState(),   // 与现状一致的当前文档
             } }
           }
           const results = await applyOps(ops, { revision })
           const state = await buildState()   // 成功路径只构建这一次
           return { status: 200, body: { results, state } }
         })
      7. sendJson(outcome.status, outcome.body)
      8. catch(error) -> 500 { results:[refusal('unknown', 'The batch failed: ...')],
                               state: await safeState() }（与现状一致，日志 sink）

要点：
- 单写队列（SerialQueue，FIFO promise 链）保证同一时刻只有一个 apply 在「fence 检查→
  所有读写→response state 构建」段内；并发第二请求在第一个完成后才检查 revision。
  若它携带旧 revision（与第一次读取时相同），会得到 409；若省略 revision（兼容旧客户端），
  则在串行化下顺序执行，不再互相覆盖声明数组。
- 409 精确响应：状态 409、results 为一条 kind='unknown' status='refused' ok=false 的
  refusal、detail 保留现有模板（state moved from revision A to B; re-read it and retry.）、
  state 为当前文档。现有 host-http §8 与 ui-page 重试逻辑保持通过。
- 成功响应保持 { results, state } 200；ops 为空返回 results:[] 200 且只 build 一次。
- 所有写操作（skill/config/MCP）若改变了持久化配置或声明，必须在队列任务内、返回前
  让 RevisionClock bump 一次（不依赖 settings 异步事件）；settings 事件若晚到且经
  ConfigStore 比较无新变化则不重复 bump。
- applyOps 保持逐 op 顺序与独立 try/catch：单 op 抛错变 refusal，不中断后续 op；
  skill.bulk 一次 settings 写；mcp.import 一次声明写。
- 拒绝路径（403/400）在队列外直接响应，不占写锁；其 safeState() 回退文档补 pages: []
  并尽量携带真实 revision（若可读取）。
- 请求 abort：解析后注册 req 的 close/aborted，若客户端断开则 (a) 当前已开始的 op 完成
  （每 op 原子），(b) 后续尚未开始的 op 不再执行并以 refusal detail 'the client
  disconnected before this operation ran.' 记录（仅内部/日志；响应可能无法写回），
  (c) 不留下半写状态（每 op 自身要么未写要么完整写）。Phase 1 可先不做，Phase 3 加。

### 3.3 技能开关（rank 0 压制 + invalidate + 回读）

必须保留的机制（硬约束，已有变异门禁）：
- 关闭 = 发布同名压制候选：rank=SUPPRESS_RANK=0，invocation={modelInvocable:false,
  userInvocable:false}，source custom，provider=config.providerName，description 回退
  'Disabled in skill-mcp-panel.' / 'Disabled in skill-mcp-panel: <desc>'，locator 带
  suppressed:name 与真实 path，metadata.suppressedBy='skill-mcp-panel'。
- provider.list() 返回 [...visible, ...suppressions]（绝不省略候选，否则同层 rival 接管，
  f3competitor 会红）；provider.get() 对 suppressor.omits(candidate) 返回 undefined。
- 开关后必须调用 control.invalidate()（f3cache 变异门禁），否则 registry collect 缓存
  旧目录；不能在 Invalidating 后省略回读；effective/shadowedBy 必须按真实目录 + 所有
  可发现 scope 视图读回判定。
- 关闭只改变 settings.skills[name]=true；开启 unset 该 key（不残留 false）；绝不触碰
  SKILL.md（F3.6 md5/mtime 门禁）。

目标流程（单条 skill.toggle）：

    1. 校验 name 非空、enabled 为 boolean；不可写 -> refusal（文案原样）
    2. disabled = configStore.disabled()；plan = planToggle(disabled, name, enabled)
    3. if (!plan.changed):
         verdict = await verifyOne(name, enabled)
         return { kind, ok: true, status: UNCHANGED,
                  detail: describeVerdict(name, enabled, verdict, false), target: name }
    4. await writeSettings([plan.op])
         writeSettings 包装：await settings.mutate(ns, ops)；随后 configStore.invalidate()
         （让下一次字段读取看到新值，即使事件晚到；并分类变化）
    5. syncToggles():
         const cfg = configStore.discovery()/disabled()
         provider.setProviderName(cfg.providerName)（内部字段，不再每次 currentConfig）
         provider.suppressor.set(disabled)
         control?.invalidate()              // 必须；使 registry collect 丢弃旧目录
         // 不调用 provider.invalidateScan()：开关不改变文件，快照继续复用
    6. state.markChanged({ rescan: false })  // 清层索引/派生缓存 + bump revision；不 evict 扫描快照
    7. verdict = await verifyOne(name, enabled)
         - enabled=true: readCatalog(ctx) -> verifyEnabled({catalog, name, providerName})
         - enabled=false: verifyDisabled({ctx, names:[name], providerName})（内部读 host +
           每个 scope 视图；逻辑与现有完全相同）
       // 此时 registry 已被 invalidate；provider.list() 由快照投影：0 次 fs 扫描
    8. achieved = enabled ? verdict.ok===true : verdict.effective===true
       return { kind, ok: achieved, status: APPLIED,
                detail: describeVerdict(name, enabled, verdict, true), target: name }

    说明：关闭被近层覆盖的技能时，write 仍落盘，但 verdict.effective=false、
    shadowedBy 指出实际 provider（或 nearer-layer），返回 ok:false、status:applied、
    detail 明确「NOT disabled: it is still served by ...」——不改写、不谎报。

skill.bulk 目标流程：
- 解析 skills:[{name,enabled}] 或 names:[...]+enabled；rows 为空 -> 单条 refusal 原句；
  不可写 -> 每个 row 一条 refusal 原句。
- 对同一 disabled 快照 planToggle 全部 rows；skipped 行记录；所有变化 ops 合成一次
  writeSettings(ops)（一次 settings.mutate）。
- 若 plans.length>0：syncToggles() 一次、state.markChanged({rescan:false}) 一次；
  否则不写 settings、不 invalidate（仍要回读 skipped 行，保持现状）。
- hostCatalog = await readCatalog(ctx)；对 disable 行一次性 verifyDisabled({hostCatalog})；
  enable 行 verifyEnabled；逐行返回 {ok: skipped?true:achieved, status: skipped?UNCHANGED:APPLIED,
  detail: describeVerdict(name, enabled, verdict, !skipped), target:name}——与现有结果
  完全一致（包括 skipped 行回读文案与 ok 语义，先不改 R4 的 ok 争议，可后续评审单独决定）。
- 快照复用下，50 个开关的 bulk 从「写后 verify 扫 1 遍 + 响应 build 再扫 1 遍」降为 0 次
  fs 扫描（扫描快照保留，仅投影与 registry 合并）。

### 3.4 MCP 列表 / 挂载 / 重连 / 导入 / 保存 / 删除

统一取消/超时/锁：
- 所有「写声明数组」的操作都通过 DeclaredStore（串行队列 + 每次读最新声明 + 一次写回；
  写成功后才返回接受）。HTTP 单写队列已保证请求间串行；DeclaredStore 再保证 manager
  内部（restore 与操作交错）不丢更新。
- 挂载/卸载按 serverName 加 KeyedMutex；MountRegistry 记录 mounts、pending、generation、
  disposed。dispose() 设置 disposed → 中止 restore → 等待/取消 pending → 逐个 disposeMount。
- mount 超时：默认取 config.startupTimeoutMs（若透传）否则 30_000ms（与宿主默认一致），
  测试可注入 deps.mountTimeoutMs；withTimeout 超时后尝试 fiber.dispose() 并返回
  {ok:false, error:'mount timed out after <ms>ms'}（上层仍按未挂载报告 restart-required）。
- waitForService('credentials', timeoutMs=5000, signal, shouldStop)：每 50ms 轮询，
  检查 signal/disposed；restore 保留等待语义（mcp-inventory 的延迟 credentials 测试必须
  继续通过）；用户显式 add/import 已在写前 credentialProblem 预检，mount 时通常立即命中。

describe()（GET /state 与测试读取路径）：

    1. managerAvailable = pluginManager() !== undefined
    2. mcpClientAvailable = await clientAvailable()（模块导入结果缓存；失败缓存 false，
       refresh() 只清 false 以便重试）
    3. declarations = readDeclaredSafe()（configStore.mcpServers() 字段缓存）
    4. loaderRows = await readLoaderRows()   // 只调用一次：pluginManager.listPlugins()
       + loader.entries()；保持现有字段映射（enabled 取 manager 有效值，回退 raw disabled）
    5. toolCatalog = await readToolCatalog(ctx)  // 每次 describe 只枚举工具注册表一次：
       registryTools(registry) 顺序保持 schemas -> getAll -> visible -> names+registered；
       按 mcp__<serverName>__ 前缀分桶到 Map；tools 数组保持按 name 排序、description 取
       定义/Schema、缺失回退 get(name)；异常只记录并降级为空
    6. 先遍历 declarations（按 serverName 去重；声明的同一名字重复时以第一个为准），
       生成 McpServerRow（rowId:null, declared:true, phase: live? 'active':null,
       toolCount/tools 来自 toolCatalog 分桶，enabled 取声明，note 文本，config 深度掩码 +
       URL 脱敏）；再遍历 loaderRows，跳过已被声明占用的 serverName，生成 outer 行
       （declared:false, editable:false, note:'', rowId entryId, phase 自 fiber 状态映射）。
    7. 按 serverName localeCompare 排序；inventory = {servers, managerAvailable,
       mcpClientAvailable}；更新 lastInventory 供 refresh/诊断；返回。
    - 安全：McpServerRow.config 在 describe 内就使用共享 maskDeep（env/headers 任意深度
      密钥掩码，模板引用原样保留）+ redactUrl；state.sanitiseMcp 仍再走一次 maskDeep 作为
      纵深防御（幂等，host-state 8b 已验证）。任何新的 describe 消费者不再泄漏深度密钥。
    - toolsFor(serverName) 保留为内部 helper：describe 用 toolCatalog.forServer(name)；
      awaitTools 每次轮询调用一次 toolCatalog.read() 后取该 server 前缀（轮询间隔可从
      10ms 提到 25ms，定时参数可注入；超时 500ms 声明行/2000ms 外层行不变）。

挂载 mount(serverName, config, {signal, startup=false})：
    1. disposed -> {ok:false, error:'the MCP manager is shutting down.'}
    2. stdio: resolveExecutable(command) 失败 -> {ok:false, error}
    3. expandTemplates 且有引用：waitForService('credentials', 5000, signal)；
       credentialProblem(config) 失败 -> {ok:false, error}（文案沿用）
    4. module = await loadClientModule()；false -> {ok:false, error: MCP_CLIENT_MODULE + ' is not available'}
    5. ctx.plugin 不可用 -> {ok:false, error:'ctx.plugin is unavailable'}
    6. fiber = ctx.plugin(module.default ?? module, {...config, serverName,
       failOnStartupError:true})；await withTimeout(fiber, mountTimeoutMs, signal)
       失败 -> describeFailure(error)（保持 cause 链串联）
    7. 超时/取消若已得到 fiber：尝试 await fiber.dispose()；返回错误（不含密钥）
    8. fiber 无 dispose -> refused 错误原句；若此时已 disposed -> dispose fiber 并返回
       shutting down；否则 mounts.set(serverName, lease)；return {ok:true}
    - 失败的挂载不写入 mounts；成功的 lease 记录 generation 以便测试/诊断。

toggle（mcp.toggle）：
- 查找声明（按 serverName）→ toggleDeclared：
  1. wanted = declaration.enabled !== false；live = mounts.has(name)
  2. 已是目标态（!enabled ? live===false && wanted===false : live===true && wanted===true）
     -> UNCHANGED 原句
  3. !enabled && live===false && wanted===true：只改声明 enabled:false（一次声明写），
     返回 APPLIED "was disabled; it was not running." 原句
  4. !enabled：disposeMount → 声明写 enabled:false；声明写失败 -> REFUSED
     'could not save the declaration: ...'；dispose 有 error -> REFUSED '... persisted as
     disabled but its connection did not close cleanly: ...'；否则 APPLIED 原句（区分
     removed 与否文案）。
  5. enabled：normalizeConfig(declaration.config, declaration.config) 失败 -> REFUSED
     原句；mount；声明写 enabled:true（失败 -> disposeMount 回滚，REFUSED 原句）；
     mount 失败 -> RESTART_REQUIRED 原句（含 mounted.error）；mount 成功 -> awaitTools(500)
     -> APPLIED 原句（N tool(s) / exposes no tools）。
- 找不到声明：查找 loader 行 → toggleLoaderRow：
  manager 不可用 / readOnlyReason / 无 entryId -> REFUSED 原句（含原因/名字）；
  await manager.setPluginEnabled(entryId, enabled) 抛错 -> REFUSED 'the plugin manager
  failed: ...'；成功用 mapChangeResult 映射：
    applied -> APPLIED '"X" was updated and is live now.'
    restart-required -> RESTART_REQUIRED '"X" was saved; a host restart is required...'
    overridden -> REFUSED '"X" is overridden by a higher-priority layer...'
    failed -> REFUSED '"X" could not be changed: <diagnostic>...'
    cancelled -> REFUSED 'the change to "X" was cancelled; nothing was saved.'
    其他 -> REFUSED '... unrecognised outcome (...).'

reregister（mcp.reregister）：
- 空 serverName -> REFUSED 'serverName is required.'；disposed -> REFUSED
  'the MCP manager is shutting down.'（原句）
- 声明行：enabled===false -> REFUSED 'is disabled; enable it before re-registering its tools.'；
  normalizeConfig 失败 -> REFUSED 'cannot be re-registered: <error>.'；disposeMount 有错 ->
  REFUSED 'was disconnected for the re-registration, but its previous connection did not
  close cleanly: ...'；mount 失败 -> REFUSED 'was disconnected ..., but reconnecting failed
  (<error>); its tools are not registered.'；成功 awaitTools(500) -> APPLIED
  'was re-registered; N tool(s) are registered.' / '...; it exposes no tools.'。
- 外层行：无行/关闭 -> REFUSED 原句；loaderEntryFor 无 fiber -> REFUSED '... has no live
  fiber in this host, so its tools cannot be re-registered here; restart the host instead.'；
  无 fiber.restart -> REFUSED '... exposes no restartable fiber ... restart the host instead.'；
  await fiber.restart() 抛错 -> REFUSED '... could not be re-registered: ' + describeFailure；
  成功 awaitTools(2000) -> APPLIED 'was re-registered; N tool(s) are registered.' /
  '...; it currently exposes no tools (its connection may have failed).'（文案原样）。
- 只读活体注册表读取工具数，不重写组合文件；外层行不改变 declared 归属。

import（mcp.import，一次写 + 每台结果按文档顺序）：
    1. prepareImportEntries(op)：
       - op.entries 数组：逐条校验 name 必填/合法、note、normalizeConfig；
         失败项带 error；成功项带 {serverName, config, enabled, note, error:null}
       - 否则 parseMcpServers(op.json ?? op.servers ?? op.mcpServers)：
         支持 mcpServers / servers 包装、裸 map、裸单 server 对象（无名字）、enabled/
         disabled、type/transport 别名（http/streamable-http/streamablehttp/
         streamable_http -> streamable-http，sse 明确拒绝）；env/headers 标量转字符串、
         非标量拒绝；未知字段忽略；每项独立 error。
       - op.name 显式为单台命名时：多 server 文档拒绝并提示逐台导入；单 server 替换
         serverName 并附 note（名称/备注校验）；裸对象无名字必须给名字。
    2. 读取 declared（DeclaredStore 锁内最新）与 outerNames（loaderRows 一次）；逐个校验：
       entry.error -> REFUSED；enabled && stdio 命令找不到 -> REFUSED（含原因，不写）；
       enabled 且模板引用未配置 -> REFUSED（含 credential 名，不写）；outer 占用 ->
       REFUSED（outer composition layer）；已声明 -> UNCHANGED（left untouched）；
       同批重复名字第二台 -> REFUSED（more than once）。
    3. accepted 为空直接返回 results；否则一次 DeclaredStore 写：
       persist([...declared, ...accepted records])；失败 -> 所有 accepted 项 REFUSED
       '"X" was not added: <reason>'，results 保持原顺序；成功才进入挂载。
    4. 逐 accepted：!enabled -> APPLIED '"X" was added and is disabled.'；
       mount 失败 -> RESTART_REQUIRED '"X" was added but cannot be mounted live (<error>);
       it takes effect after a restart.'；成功 awaitTools(500) -> APPLIED
       '"X" was added and is connected; N tool(s) are registered.' / '...; it exposes no tools.'。
    preview：对解析条目每项返回 kind mcp.preview、status UNCHANGED、ok:false、
    preview{serverName,note:'',config,enabled,nameError,configError}；不写任何设置。
    add：name 校验 -> 已声明/被 outer 占用 -> REFUSED 原句；normalizeConfig + note；
    enabled 时命令预检与凭据预检；写一条声明（record {serverName, config, enabled, note}）；
    写失败 -> REFUSED 'was not added: ...'；disabled -> APPLIED 'was declared and is
    disabled.'；mount 失败 -> RESTART_REQUIRED 'was declared but cannot be mounted live
    (<error>); it takes effect after a restart.'；成功 awaitTools(500) -> APPLIED 原句。

configure（mcp.configure，仅声明行）：
    1. 空 serverName -> REFUSED 原句；不在声明（是 outer 行）-> REFUSED 'belongs to an
       outer composition layer; edit that layer instead — this plugin cannot rewrite it.'
       或 'no MCP server named "X" is declared.'
    2. normalizeConfig(op.config, previous.config) 失败 -> REFUSED 'was not changed: <err>.';
       note: 省略保持 previous.note，显式 '' 清空；normalizeNote 非法 -> REFUSED 'was not
       changed: <err>.'（保持 F6.9(d) 语义；注意 storage 里 previous.note 为 '' 时 undefined
       省略应保持 ''）。
    3. wasMounted = mounts.has；wasEnabled = previous.enabled !== false；
       wasMounted 时先 disposeMount（新连接不能抢占同名命名空间），按 serverName 锁。
    4. 声明写 next（map position 替换 config/note；enabled 保持原值）；写失败 ->
       if (wasMounted) await mount(previous) 并检查错误（改进：记录/必要时写日志，仍返回
       REFUSED 'was not changed: <writeError>'）；返回 REFUSED。
    5. !wasEnabled -> APPLIED 'was saved; it is disabled, so the new configuration applies
       when it is enabled.'。
    6. mount 新配置；失败 -> RESTART_REQUIRED 'was saved but cannot be mounted live
       (<error>); it takes effect after a restart.'；成功 awaitTools(500) -> APPLIED
       'was reconfigured and reconnected; N tool(s) are registered.' / '...; it exposes no
       tools.'（原句）。

 remove（mcp.remove）：
- 空名 -> REFUSED 'serverName is required.'；未声明但被 outer 占用 -> REFUSED 'belongs to
  an outer composition layer and cannot be removed from here.'；都无 -> REFUSED 'no MCP
  server named "X" is declared.'。
- 先 disposeMount（不改声明前不关闭会留下无主工具），再一次声明写过滤掉该名；写失败 ->
  REFUSED 'was not removed: <reason>'（注意此时连接可能已关闭：Phase 1 可保持现状，
  可选补偿为重新 mount 旧声明）；dispose 失败 -> REFUSED 'was removed from the
  configuration but its connection did not close cleanly: <error>'；成功 -> APPLIED
  （removed ? 'was removed and its connection closed; its tools are gone.' : 'was removed.'）。

声明写后的统一收尾：写设置包装器在 settings.mutate 返回后立刻 configStore.invalidate()，
mark MCP 配置变更；随后 state.markChanged({rescan:false}) 在 HTTP 锁内 bump revision，
保证响应携带的 state.revision 已推进；MCP 变更不触发技能层 invalidate（除非配置中同时
包含技能相关字段，由 ConfigStore.classifyChanges 决定）。

restoreDeclared（启动恢复）：
- 在 apply 接线完成后启动，记录 promise 到生命周期；dispose 时取消（abort signal）并等待。
- 只处理 enabled !== false、mounts 尚无、未被 outer 行占用工具命名空间的声明；每个
  server 在 KeyedMutex 下 normalizeConfig + mount；用有界并发（如 4，保持 outcomes 与
  声明顺序一致）；每台失败只记录 outcome 并 warn 原句（index 处日志格式保持），不抛出；
  一台死服务器不阻塞其他台超过其自身超时；若整体 dispose 发生在 mount 中，mount 完成
  后立即自清理，不进入 mounts。

### 3.5 watcher 变更刷新

现状问题已列 §1.2/1.3。目标：

    apply() 启动时总是创建 RootWatcher（即使初始 watch=false），由统一 syncWatcher() 管理：
    syncWatcher():
      cfg = configStore.discovery()
      if (cfg.watch && cfg.roots.length > 0) watcher.start(cfg.roots, cfg.watchDebounceMs)
      else watcher.stop()          // 关闭时确实关闭 fs.watch 与定时器（修复 true→false）
      // 不在这里无条件 refresh()；根集合变化时由 start/reconcile 处理

    RootWatcher 状态：closed、desiredRoots:Set、active:Map<root, FSWatcher>、
      missing:Map<root, retryTimer/attempt>、timer、debounceMs、maxWaitMs(默认 1000ms 或
      max(debounceMs*4, 1000))、onChange(reason)

    fs 事件 -> #schedule():
      now = Date.now(); firstAt 记录首批事件时间
      delay = min(debounceMs, max(0, maxWaitMs - (now - firstAt)))
      clearTimeout(timer); timer = setTimeout(fire, delay)

    fire():
      timer=undefined; firstAt=undefined
      若 closed 返回
      onChange({reason:'watch'})       // index 注入的 invalidateSkills

    index 的 invalidateSkills(reason):
      provider.invalidateScan(reason)
      control?.invalidate()           // 注册表 collect 丢弃
      state.markChanged({rescan:false}) // 丢层索引/派生缓存 + bump revision
      // 下一次 GET：readCatalog 触发一次 provider.list() 扫描（1 遍），
      // collectLayers 复用快照（0 次），HTTP 返回新 revision 与内容

    根目录补看：
      #watchRoot(root)：watch(root,{recursive:true,persistent:false}, handler)
        - 成功：active.set；从 missing 移除；若这是曾 missing 现在出现 -> onChange（根
          可见性/错误变化）
        - 抛错（ENOENT 等）：记 warn 一次；missing.set(root,{attempt:1,timer});
          定时重试（1s→2s→4s…上限 30s）；根出现并 watch 成功后停止重试
        - error 事件：warn；close；active.delete；放回 desired 并按同样退避重试（不再永久丢失）
      reconcile(roots, debounceMs)：
        关闭 active 中不在新集合的 watcher；删除相应 missing 重试；
        为新集合缺失的根调用 #watchRoot；更新 debounceMs；仅当根集合变化时触发一次
        onChange（根出现/消失会影响 roots/errors 状态），debounce/纯 watch 开关切换不触发

    refresh()：取消 pending 防抖并立即 fire()（用于 fs/observed 的 write/edit 权威变更）；
      dispose()：closed=true；清 timer/firstAt/所有 retry timer；关闭所有 watchers；
      幂等，可重复调用。

    配置变更联动（见 §3.6/§4.2）：
      watch 字段变化：syncWatcher() 启停（修复运行时开关双向 bug）
      roots/watchDebounceMs 变化：reconcile（增删 watcher；根被移除时关闭；新增根立即
      watch；若 old watch=false→true 直接 start）
      discovery 字段（roots/maxDepth/includeHidden/...）变化：invalidateSkills('config')
      仅 skills 表变化：syncToggles()（不 evict 扫描快照、不扫树）
      仅 mcpServers 变化：mcp revision/state.markChanged()（不扫技能树、不 control.invalidate）
      writeAccess/entryMode/watchDebounceMs 变化：state.markChanged()（需要文档/行为更新）

    fs/observed(write/edit)：
      hook 注册一次；若 target.displayPath 在任一配置 root 下（含等于 root）→ watcher.refresh()
      （若 watcher 未启用/无 watcher，也可直接 invalidateSkills，Phase 1 建议：只要配置
      存在 roots 就允许 refresh/invalidateSkills，避免 watch=false 时错过宿主工具写；
      需回归 watch.mjs/host-live）。

### 3.6 配置/设置变更分类（收敛事件副作用）

    ConfigStore 为各字段保留上次视图，invalidate()/事件时计算 changed 分类：
      { discovery, toggles, watch, mcpServers, presentation }（仅列出实际变化项）
    事件入口（0.1.6 onChange / 0.1.7 settings/document-updated / 自身 writeSettings 后）：
      configStore.invalidate()
      const ch = configStore.takeChanges()
      if (ch.discovery)  invalidateSkills('config')
      if (ch.toggles)    syncToggles()             // control.invalidate（已含）
      if (ch.mcpServers) mcpConfigChanged()        // mcpRevision/bump；不扫技能
      if (ch.watch)      syncWatcher()
      if (ch.presentation || ch.writeAccess || ch.mcpServers) state.markChanged({rescan:false})
    自身写路径（skill toggle/bulk、config.set/unset、MCP 写）在写成功后主动调用同一
    handleConfigChanges()，使行为不依赖事件到达时序；事件晚到时 ConfigStore 视图已同步，
    classify 返回空集合 → 幂等、不再重复失效或重复 bump。

---

## 4. 类 / 接口设计

### 4.1 不可变的公共契约与导出

线上契约（lib/contract.js 导出）保持原签名与取值：NS、HTTP_PREFIX、ROUTE_STATE、
ROUTE_APPLY、STATE_VERSION=1、SECRET_MASK、SECRET_KEY_PATTERN、credentialRefs、
hasCredentialTemplate、templateSyntaxError、OP 枚举、STATUS 枚举、WRITE_ACCESS、
maskSecret、maskDict、unmaskDict、isSameOriginWrite；StatePayload/ApplyResult 等
JSDoc typedef 字段不删不改；client.js 内联 CONTRACT 的漂移检查继续成立。

各后端模块必须保留的既有导出（测试与验收直接 import，禁止改名/删除）：

| 模块 | 必须保留的导出 |
|---|---|
| lib/index.js | name、inject、SETTINGS_NAMESPACE、Config、apply、createSkillMcpPanel；createSkillMcpPanel 返回值包含 { provider, state, http, mcp, applyOps, readWriteAccess, isWritable, readMcp, currentConfig }（测试/探针使用 live handle），apply 不返回值 |
| lib/state.js | createStateBuilder、maskDeep、categoryOf、relativeTo、UNKNOWN_RANK、allowsWrite；deps 形状保持（新增依赖仅可选） |
| lib/toggle.js | SUPPRESS_RANK、INVOCATION_OFF、SHADOW_NEARER_LAYER、SHADOW_UNNAMED、readToggles、togglesSignature、planToggle、Suppressor、discoverScopes、readCatalog、readOne、judgeHidden、verifyDisabled、verifyEnabled、describeVerdict |
| lib/http.js | refusal、createHttpRoutes（deps 增加可选 readRevision） |
| lib/mcp.js | MCP_CLIENT_MODULE、NOTE_MAX_LENGTH、SERVER_NAME_PATTERN、TRANSPORTS、configTemplateStrings、createMcpManager、default、describeFailure、describeTarget、normalizeConfig、normalizeNote、parseMcpServers、redactUrl、resolveCommand |
| lib/pages.js | PAGES_SERVICE、createPageRegistry |
| package.json | main、exports 全部路径不变（lib/index.js、./client、./bundle、./skills、./mcp、locale/* 等） |

### 4.2 ConfigStore（lib/config.js）

    type DiscoveryConfig = Readonly<{
      providerName: string
      roots: readonly string[]            // 已 normaliseRoots、freeze
      maxDepth: number
      rank: number
      includeHidden: boolean
      includeFlatRootFiles: boolean
      duplicatePolicy: "first-wins" | "error"
      watch: boolean
      watchDebounceMs: number
      writeAccess: "same-origin" | "loopback"
      entryMode: "sidebar" | "settings"
    }>

    type ConfigChanges = Readonly<{
      discovery: boolean       // providerName/roots/maxDepth/rank/includeHidden/
                               // includeFlatRootFiles/duplicatePolicy 任一变化
      toggles: boolean         // skills 表 true 集合变化
      watch: boolean           // watch / watchDebounceMs 变化
      mcpServers: boolean      // mcpServers 数组内容变化
      presentation: boolean    // writeAccess / entryMode 变化
    }>

    interface ConfigStore {
      // 0.1.6 installSection 的 setSource 注入的 live getter；0.1.7 用 entryConfig
      setSource(getter: () => unknown): void
      // 事件/自身写成功后调用；不丢旧值，下一轮读取时重新按字段采样并算 diff
      invalidate(): void
      discovery(): DiscoveryConfig          // 缓存命中 O(1)；只读字段采样，不 stringify mcpServers
      disabled(): ReadonlySet<string>       // 按 skills 表内容签名缓存；只读
      mcpServers(): readonly object[]       // 仅 MCP 路径读取；按引用/内容签名缓存
      writeAccess(): "same-origin" | "loopback"
      full(): ResolvedConfig                // 完整 unwrap+resolveConfig；config.set 校验等罕见路径
      takeChanges(): ConfigChanges          // 自上次 take 以来的变化分类；无变化返回全 false
      subscribe(listener: (changes: ConfigChanges) => void): () => void
    }

    export function createConfigStore(deps: {
      base: ResolvedConfig                  // normalisedBase（含 entryConfig 基础层）
      entryConfig?: object                  // 原始 entryConfig（0.1.7 volatile holders 所在）
      source?: () => unknown                // 0.1.6 外部 getter；可后续 setSource
      writeSettings?: ...                   // 不注入，写由 index 包装后调用 invalidate
    }): ConfigStore

    export function resolveConfig(raw: unknown): ResolvedConfig   // 原 index.resolveConfig（unwrap 两次 + schema）
    export function unwrapVolatile(value: unknown): unknown       // 原实现
    export function normaliseRoots(value: unknown): string[]      // 原实现
    export const Config = z.object({ ...与原 index.Config 完全一致，全部 volatile ... })

实现要点（语义与性能并重）：
1. 字段级读取 readField(raw, key)：从 source()/entryConfig 取顶层字段，遇到 holder
   （对象且有 get 函数）循环最多 4 层调用 .get()；只读取需要的字段，**不再为每次读取
   unwrap 整份 mcpServers，也不再 JSON.stringify 整份配置**。
2. discovery()：逐字段读 10 个标量 + roots；roots 按长度/元素比较重建；值未变则返回
   上一次冻结对象（引用不变）；变化时重建并记录 changed.discovery（roots 比较；标量
   Object.is）。每次调用是常数次 holder.get/属性读。
3. disabled()：读 skills 顶层字段；readToggles 规则原样（非对象/数组返回空 Set，只取
   true）；togglesSignature 排序生成 key；签名相同返回缓存 Set（文档声明只读；内部
   Suppressor.set 会复制成新 Set）。
4. mcpServers()：读 mcpServers 顶层字段；先比较引用/长度/元素引用，若不同再按
   JSON.stringify 缓存签名（只有 MCP manager 的 describe/操作会调用；把 20KB 配置的
   序列化从「每次技能扫描 892 次 / 每次 GET 145 次」降到「每次 MCP 读取至多 1 次」）。
5. writeAccess()/full()：writeAccess 取 discovery().writeAccess 并按契约回退
   same-origin；full() 只在 config.set 校验、少量测试路径使用，按 invalidate 后脏标记缓存。
6. setSource/getter 漏事件兜底：discovery/disabled 每次仍采样字段（不信任事件）；因此
   即使宿主没发 settings/document-updated，只要 holder 已更新，下一次 provider.list/
   state.build 就能看见新值（保留「漏通知不能导致开关失灵」的现有保障）。
7. takeChanges()：在 invalidate 后首次调用时对比上一份缓存视图；discovery 包含 roots
   与 7 个发现相关字段，toggles 仅 skills 表，watch 独立，mcpServers 独立，
   presentation 独立；同一变化只消费一次（事件晚到重复调用返回全 false）。
8. index 的 writeSettings(ops) 包装：目标无 settings/不可写时行为原样；成功后立即
   configStore.invalidate() 并让调用方触发 handleConfigChanges()，保证读自己写的值。

### 4.3 DiscoverySnapshot 与 NestedSkillProvider（lib/provider.js）

    type RawSkillEntry = Readonly<{
      name: string
      description: string
      invocation: Readonly<{ modelInvocable: boolean; userInvocable: boolean }>
      path: string              // entry.target.displayPath（记录用）
      canonical: string         // targetKey（realpath 身份，去重/别名判定）
      root: string              // 所属配置根（原始配置字符串）
      rootIndex: number
      category: string          // 遍历产生的分类路径（'' 顶层；不靠字符串前缀推断）
      depth: number
      directory: string         // 技能所在目录 displayPath（resourceBase/locator.directory）
      locatorPath: string
    }>

    type DiscoverySnapshot = Readonly<{
      epoch: number             // 每次成功扫描递增
      scanKey: string           // JSON([roots, maxDepth, includeHidden, includeFlatRootFiles])
      scannedAt: number
      entries: readonly RawSkillEntry[]                  // 遍历顺序（roots 顺序 + 深度优先）
      byName: ReadonlyMap<string, {                      // 与 entries 同步构建
        entries: readonly RawSkillEntry[]
        winner: RawSkillEntry
        conflict: boolean
      }>
      roots: readonly { path: string; exists: boolean; skillCount: number }[]
      errors: readonly { path: string; message: string }[]
      skipped: readonly string[]                         // 读失败/解析失败/frontmatter 非法
      duplicates: readonly { name: string; paths: string[] }[]  // 冲突名（distinct canonical）
    }>

    interface NestedSkillProvider {
      readonly name: string                  // 缓存字段，不再逐次 currentConfig
      readonly config: DiscoveryConfig       // = configStore.discovery()
      lastReport: { skills:number; duplicates:object[]; skipped:string[]; roots:string[];
                    errors:object[]; duplicatePolicy:string; suppressed?:number }
      lastIndex: { byName: Map<string, { entries: object[]; winner: object|undefined;
                    conflict: boolean; withheld: boolean }>; roots: object[] }
      getSnapshot(): DiscoverySnapshot | undefined
      invalidateScan(reason?: string): void
      scan(options?: { signal?: AbortSignal }): Promise<DiscoverySnapshot>
      list(options?: { signal?: AbortSignal }): Promise<object[]>   // registry candidates
      get(candidate: object): Promise<object | undefined>
    }

    export function createNestedSkillProvider(deps: {
      ctx: Context
      configStore: ConfigStore
      log?: (message: string) => void
    }): NestedSkillProvider

行为契约（全部保持现状）：
- list(options)：cfg = configStore.discovery()；检查 options.signal；snap = ensureSnapshot
  （scanKey 相同且未 invalidate 直接复用；否则执行一次 scan；并发调用共享同一进行中的
  scan，不重复走 fs）。禁用集取 configStore.disabled()；每次 list 都用当前 disabled 重新
  计算投影（所以开关变化即使快照未失效也立即生效；抑制候选的 known 元数据来自 snapshot
  的 winner/实际发现记录，未发现过的名字仍用默认描述/无 path）。
- 扫描规则逐条保留：BOM/前沿空白要求以 --- 开头；frontmatter 仅解析顶层标量、块标量
  折叠、单双引号反转义、name 需 kebab 正则、description 非空；无/坏 frontmatter、
  读失败进 skipped；modelInvocable===false 的技能静默排除（不进 skipped）；
  目录自身含 SKILL.md 即技能且不再下钻；根目录层面 includeFlatRootFiles 读取 *.md
  （跳过 DESCRIPTION.md）；隐藏目录按 includeHidden 跳过；maxDepth 逻辑与现 #walk 一致；
  同一 targetKey 多根命中只算一次（rootIndex 记录首次发现，不重复计 skillCount）；
  重名不同 canonical 记 duplicateGroups/conflict；duplicatePolicy==='error' 时投影
  不发布该名任何候选（withheld），lastIndex.withheld=true，但冲突仍在 snapshot 中供
  state 报表；first-wins 则第一个遍历到的 winner 发布候选。
- 快照构建期间只解析 frontmatter（parseFrontmatter(text)）：不 slice/trim body，不
  复制全文正文；get() 才做完整 parseSkill（含 body）；list/get 解析规则共用同一
  frontmatter 解析辅助，保证一致。
- 遍历读取文件优先直接使用 entry.target（listDir 已提供 targetKey/displayPath），
  不再对每个文件额外 fs.resolve(realpath/stat)；若 target 缺失再回退 fs.resolve(path)
  兼容不同宿主 fs 实现。根目录解析仍用 fs.resolve + fs.stat（原有错误/不存在行为）。
- 发布原子性：scan 先在局部变量构建（entries/byName/roots/errors/skipped），完成后再
  一次性替换 provider 快照、lastReport、lastIndex（先发布快照，再投影写兼容字段）；
  扫描失败保留旧快照并在这次调用按现状降级/记录（详见错误处理），不暴露半成品。
- 投影输出 candidates：对象字段与现有 #candidate 完全一致（name/description/invocation/
  source:'custom'/provider/rank/locator{path,directory,rootIndex,depth}/resourceBase/
  path），visible 按遍历顺序，末尾追加 Suppressor.candidates()；日志：重复名 warn 句、
  skipped warn 句保持原本格式与次数（按当前实现只在 duplicates/skipped 非空时每次 list
  打印；注意 host-toggle 别名测试要求 alias 不产生 duplicated warn）。
- get(candidate)：null/undefined → undefined；suppressor.omits(candidate) → undefined；
  fs 缺失/读失败/解析失败/禁用 → undefined；否则返回 {name,description,invocation,source,
  'custom',provider:name,resourceBase:{kind:'directory',path:locator.directory},
  path:locator.path,content:body}；校验/字段与现实现一致。
- name/config：provider.name 取最近一次 refresh 的 cfg.providerName（ConfigStore 在
  配置变化时更新，或 getter 直接读 configStore.discovery().providerName——常数开销）；
  config getter 返回 configStore.discovery()；不再在每次目录访问调用 currentConfig。
- invalidateScan(reason)：清空快照/进行中 promise（不取消已被调用方等待的旧 scan；旧
  scan 完成时若 epoch 已变则丢弃结果，避免旧扫描覆盖新失效）；epoch 保持单调；state 或
  watcher 依据 invalidateScan 强制下次 list 真实重扫。
- scan 取消：每层/每文件 await 前后检查 options.signal；被中止时抛
  options.signal.reason ?? AbortError，且不更新快照。

### 4.4 StateBuilder（lib/state.js）

    export function createStateBuilder(deps: {
      ctx: Context
      provider: NestedSkillProvider | object       // 兼容测试 stub（可无 snapshot/invalidateScan）
      readConfig: () => config                         // 生产传 () => configStore.discovery() 或其子集
      readDisabled: () => Set<string>
      readMcp: () => Promise<Inventory> | Inventory
      readPages?: () => PageDescriptor[]
      readWriteAccess: () => WRITE_ACCESS
      isWritable: () => boolean
      log?: (message: string) => void
    }): {
      build(): Promise<StatePayload>
      invalidate(options?: { rescan?: boolean; bumpRevision?: boolean }): void
      markChanged(options?: { rescan?: boolean; bumpRevision?: boolean }): void
      readRevision(): number
      stats(): { revision: number }                  // 保留 stats 返回 revision；可加诊断字段
    }

语义：
- invalidate() 无参 = { rescan: true, bumpRevision: true }：provider.invalidateScan?.()，
  清 layerCache/派生缓存，bump revision —— 兼容 host-state §12「显式 invalidate 后下次
  build 必须真实重扫」测试。
- markChanged({ rescan:false } = ...) ：写操作/ watcher/ 事件内部使用；不 evict 扫描快照
  （除非 rescan:true），清 layerCache/派生缓存并 bump revision；HTTP 响应返回前已 bump。
- layerCache：key = registryRevision + discoveryKey + togglesSignature（不含 state
  revision）；value 同时保存原始 layers（global/scoped entries）与预索引：
    type RankedCandidate = { path:string; provider:string; rank:number;
                             providerOrder:number; localOrder:number }
    layerCache = {
      key,
      globalEntries, scoped: Array<{ key, entries }>,
      globalByName: Map<string, RankedCandidate[]>,       // 排序：rank, providerOrder, localOrder
      scopedByName: Array<{ key, byName: Map<string, RankedCandidate[]> }>
    }
  枚举时用局部 WeakMap 缓存 provider 对象→名字（避免每次访问 provider.name 触发配置
  读取；且每次重建缓存都是新 WeakMap，providerName 配置变化后不会用旧名）。
- build()：按 §3.1 顺序；readCatalog 每次新鲜；legacy provider 无 snapshot 时退化为
  provider.lastReport/lastIndex（保持现有测试 stub 与 host-state §12 行为）；skills 行
  字段顺序/取值、effective/shadowedBy 判定、conflicts 规则/字段、roots/errors 文案完全
  保留；state 的 sanitiseMcp 保持 maskDeep；config = publicConfig(discovery config)。
- winnerRank 使用 globalByName.get(name) 查找 candidate.path === path（保持原来
  「先 layer 枚举、再 own index、summary 为空 path 时 UNKNOWN、否则 UNKNOWN_RANK」逻辑）；
  buildConflicts 使用 globalByName/scopedByName 保持 resolvable/nearerLayerOwns 语义。
- 可选派生行缓存：仅当 provider.getSnapshot() 存在时启用，key =
  [snapshot.epoch, registryRevision, togglesSignature, scopesKey, providerName, rank,
  duplicatePolicy, duplicatePolicy?]；保存 skills/conflicts 结果数组（深冻结或返回拷贝
  防止外部修改）；catalog 仍每次新鲜读并以 catalog 内容校验（若 catalog 中出现
  snapshot 未涵盖的名字，丢弃缓存重算）。legacy stub 不启用缓存。
- 错误降级文案保持：catalog 读取失败 errors.push('the skill catalog could not be read: ...')；
  provider report errors 映射 'root <path>: <message>'；skipped 前 20 条与剩余合并句；
  MCP 读取失败 errors.push('the MCP inventory could not be read: ...') 并回退空 inventory。

### 4.5 并发与时间工具（lib/concurrency.js）

    export class RevisionClock {
      constructor(initial?: number)      // 默认 1
      get value(): number
      bump(): number                     // 仅递增；返回新值
      snapshot(): number
    }

    export class SerialQueue {
      constructor(options?: { maxPending?: number }) // 默认 Infinity，可配置
      run<T>(task: () => Promise<T> | T, options?: { signal?: AbortSignal }): Promise<T>
      get pending(): number
      // FIFO；前一个任务失败不阻断后续；入队前 signal aborted 直接 reject AbortError；
      // 队列空时释放内部链
    }

    export class KeyedMutex {
      run<T>(key: string, task: () => Promise<T> | T, options?: { signal?: AbortSignal }): Promise<T>
      get size(): number
    }

    export function withTimeout<T>(promise: Promise<T> | T, options: {
      ms: number; label?: string; signal?: AbortSignal
    }): Promise<T>
    // 超时抛 TimeoutError；signal abort 抛 AbortError；清除定时器/监听；不强行取消底层 promise
    // （调用方负责在超时后自行 dispose fiber）

    export class TimeoutError extends Error { name='TimeoutError'; code='ETIMEDOUT'; timeoutMs:number; label?:string }
    export function AbortError(message?: string): Error   // name='AbortError', code='ABORT_ERR'
    export function sleep(ms: number, signal?: AbortSignal): Promise<void>

### 4.6 MCP 服务接口（lib/mcp/manager.js 与 lib/mcp.js facade）

    export function createMcpManager(deps: {
      ctx: Context
      readDeclared?: () => object[]                  // 生产 = () => configStore.mcpServers()
      writeDeclared?: (next: object[]) => void|Promise<void>  // 生产 = writeSettings([{op:'set',path:['mcpServers'],value:next}])
      readConfig?: () => object                      // 保留兼容签名，不依赖
      log?: (message: string) => void
      resolveCommand?: typeof resolveCommand         // 测试注入
      mountTimeoutMs?: number                        // 默认 config?.startupTimeoutMs ?? 30_000
      toolsTimeoutMs?: { declared?: number; outer?: number } // 默认 500 / 2000
      retryDelays?: number[]                         // 可注入 timers（测试）
    }): {
      describe(): Promise<{ servers: object[]; managerAvailable: boolean; mcpClientAvailable: boolean }>
      apply(op: object): Promise<object|object[]>     // import/preview 返回数组，其余单条
      applyBatch(ops: object[]): Promise<object[]>
      refresh(): void                                 // 清 false 的模块探测与 lastInventory（原语义）
      dispose(): Promise<void>
      restoreDeclared(): Promise<Array<{ serverName:string; mounted:boolean; error:string|null }>>
      normalizeConfig: typeof normalizeConfig
    }

内部分解（不导出到 mcp.js facade，只经 manager 使用）：

    type ToolSnapshot = {
      tools: readonly { name:string; description:string }[]   // 已按 name 排序
      byServer: Map<string, { name:string; description:string }[]>
      source: "schemas" | "getAll" | "visible" | "names" | "none"
    }
    createToolCatalog({ ctx, log }): {
      read(): Promise<ToolSnapshot>       // 每次调用只枚举注册表一次；API 顺序保持
                                           // schemas -> getAll -> visible -> names
      forServer(snapshot, serverName): { name:string; description:string }[]
    }

    createDeclaredStore({ read, write, log }): {
      read(): object[]                    // 新鲜读（configStore 字段视图），可安全遍历
      mutate<T>(recipe: (current: object[]) =>
        { next?: object[]; outcome: T }
      ): Promise<{ outcome: T; written: boolean }>
      // 串行化所有声明写；recipe 在锁内拿最新 current；next 为 undefined 表示不写；
      // write 失败向上抛（由各 op 转 refusal 文案），不改外部声明
    }

    createMountRegistry({ ctx, loadClientModule, resolveExecutable, credentialProblem,
                         waitForService, mountTimeoutMs, log }): {
      has(serverName): boolean
      mount(serverName, config, opts?: { signal?: AbortSignal }):
        Promise<{ ok: boolean; error: string | null; fiber?: object }>
      dispose(serverName): Promise<{ removed: boolean; error: string | null }>
      disposeAll(): Promise<void>
      waitIdle(): Promise<void>          // 等待所有 pending mount/dispose（dispose 时用）
    }

    // 每个 serverName 的挂载状态与错误（用于可选 lastError）
    type MountRecord = { fiber: object; config: object; generation: number; mountedAt: number }

MCP 行数据结构（McpServerRow 原字段保留）：
- rowId、serverName、transport、target、enabled、note、declared、phase、toolCount、tools、
  addressable、readOnlyReason、editable、config（深度掩码 + redactUrl）。
- phase 映射保持 FIBER_PHASE（0 pending / 1 loading / 2 active / 3 failed / 5 unloading /
  null）；声明行 live===undefined 时 null；不要伪造 phase。
- 可选增量（UI 提议，Phase 3 或 Phase 1 附带）：lastError: string|null（来自最近一次
  mount/dispose 失败的 describeFailure 或错误消息，必须经过掩码/URL 脱敏；成功清空；
  不持久化到 settings）；不新增必填字段。

### 4.7 RootWatcher（lib/watcher.js）

    export function createRootWatcher(options: {
      onChange: (reason: "watch" | "refresh" | "root-appeared" | "root-missing") => void
      log?: (message: string) => void
      debounceMs?: number              // 默认 250
      maxWaitMs?: number               // 默认 max(1000, debounceMs*4)
      retryInitialMs?: number          // 默认 1000
      retryMaxMs?: number              // 默认 30000
      now?: () => number
      setTimer?: (fn: () => void, ms: number) => unknown
      clearTimer?: (handle: unknown) => void
    }): {
      sync(roots: readonly string[], options: { watch: boolean; debounceMs: number }): void
      reconcile(roots: readonly string[], debounceMs?: number): void   // 兼容语义：差异增删
      start(roots: readonly string[], debounceMs?: number): void
      stop(): void
      refresh(): void                  // 取消防抖立即 onChange('refresh')
      dispose(): void
      readonly disposed: boolean
    }

行为：见 §3.5。必须保持 watch.mjs 两条用例：
(1) 嵌套新 SKILL.md 写入 → control.invalidated > 0 且新技能可见；
(2) settings 变更加入新根目录 → 新根被发现且稍后写入触发 invalidated；
另加新测试覆盖关闭/重开/缺失根/错误重建/maxWait。

### 4.8 结果模型与错误类型

ApplyResult 模型保持契约：
    { kind: OP, ok: boolean, status: "applied"|"restart-required"|"refused"|"unchanged",
      detail: string, target?: string, preview?: object }
- ok 语义保持现状：mcp.js 的 result() 为 status applied|unchanged；skill 路径为
  achieved（changed 但被近层覆盖时 status applied、ok false，detail 如实）；skipped
  行为 ok:true unchanged（保持，不在重构中改变行为）。
- 内部错误分类（只用于决定映射，不直接出现在线上格式中）：
  * ValidationError / Refusal → REFUSED，detail 保留原句；
  * PersistedButNotLive（配置已落盘、mount 失败）→ RESTART_REQUIRED，detail 保留
    "was saved/declared/added ... cannot be mounted live (<reason>); it takes effect after
    a restart." 模板；
  * NotWritable / SecurityGate / BadRequest → HTTP 403/400（body 结构原样）；
  * RevisionConflict → HTTP 409（results 单条 refusal + 当前 state）；
  * TimeoutError（挂载超时）→ 作为 mount 的 {ok:false,error} 进入 RESTART_REQUIRED 或
    REFUSED（取决于操作阶段，文案含 timeout 信息，不含密钥）；
  * AbortError（客户端断开/关闭）→ 停止尚未执行的 op；不伪报 applied；
  * InternalError → applyOps 单 op catch 成 refusal "The operation failed: ..."，
    或 HTTP 500 "The batch failed: ..."（保持现有边界）。
- describeFailure 保留 cause 链遍历（max 4、去重、errors 数组），作为 mount 失败原因
  的唯一格式化入口；新超时错误也走它。

### 4.9 API 向后兼容增量（与 UI 约定的对接）

以下均为**可选新增字段/行为**，不改变现有字段、状态码与文案；现有测试的断言全部兼容：

1. （UI 提议 1，建议做，Phase 1/3 均可）ApplyResult 可选增加
   detailCode?: string 与 detailParams?: Record<string,string|number|boolean>
   - detail 英文原文保留不变；detailCode 枚举建议：
     command-not-found、credential-missing、name-duplicate、import-multi、import-unnamed、
     mcp-client-unavailable、provider-unwritable、config-invalid、template-invalid、generic。
   - detailParams 只放非秘密信息（serverName、command、credentialRef 名称、field、
     transport、reason 类别）；绝不能放 env/header/token 真值或 URL userinfo/query 秘密。
   - 无 code 时 UI 回退显示 detail 原文；旧客户端忽略新字段。
   - 具体映射在实现时逐条补单测（擦除新增字段后测试仍应通过，另加新测试断言 code）。
2. （UI 提议 2）McpServerRow 可选增加 lastError?: string|null（深度脱敏后的最近失败
   原因）；phase 枚举与现有值不变。声明行 enabled && phase===null && declared 即
   「已保存、待重启/待挂载」语义，不需要新字段；UI 可按既有字段推导。lastError 仅在
   运行时错误时非空，不写入 settings，不包含任何密钥。
3. （UI 提议 3）mcp.configure 配置语义确认：**config 提交是全量替换语义**——
   normalizeConfig(raw, current) 仅从 raw 构建 transport 必填字段与 COMMON_KEYS
   【存在才保留】；raw 未带的连接高级键（toolCallTimeoutMs、failOnStartupError、
   reconnect、expandTemplates）不会从 previous 继承，而是使用客户端 schema 默认/省略；
   note 是唯一例外（undefined 保持 previous.note，显式 '' 清空）。因此 UI 必须提交
   完整 config（含未改动的 reconnect/expandTemplates/expand 等）；若模板存在，
   normalizeConfig 会自动强制 expandTemplates=true。当前测试绑定的语义不改。
   （Phase 3 若宿主版本差异导致新字段透传问题另行评审，不在本轮改变替换语义。）
4. （UI 提议 4）409 语义确认：**409 仅表示 revision fence 拒绝，本批 ops 一条都未
   执行、未写盘**（校验在锁内、applyOps 之前，fence 失败立即返回）。HTTP 超时、
   连接中断、500 等不能证明未执行（可能已写但响应丢失）；后端不提供「已应用但响应
   丢失」的可靠区分，UI 的做法（除 409 自动重读 revision 重试一次外，不自动重试写，
   失败后重读 /state 对账）是正确的。响应中的 state 是批次完成后的文档；revision
   单调不降。
5. （UI 提议 5）不新增 generatedAt；revision 含义保持（文档版本/写栅栏）；phase 与
   现有值含义不变；错误回退 StatePayload 补齐 pages: []。
6. 其他增量：createHttpRoutes 可选 deps.readRevision（不传时兼容旧行为）；McpServerRow
   保持工具全量；StatePayload 不默认裁剪。STATE_VERSION 维持 1；可选字段不强制客户端
   升级（若未来要求必填则需升版本并与 client 同步，不在本设计内）。

---

## 5. 性能目标与手段

### 5.1 量化目标（基线 → 目标）

测量口径：与 tests/verify/cases/perf.mjs 一致——真实注册表 + 真实 state/http handler，
10 次预热丢弃，60 次采样，nearest-rank P95；合成树固定 139 技能 / 24 分类 / 约 2KB 正文
（本机真实树当前 95 技能；139 为需求口径的合成规模）。fs 次数用包装计数，配置读取用
settings getter 计数，MCP 工具枚举用 fake registry getAll 计数。

| 场景 | 当前实测基线 | 目标 | 验收指标 |
|---|---|---|---|
| 139 技能，0 MCP，热 GET /state | P50 0.47ms / P95 0.59ms；0 扫描；**145 次配置读取** | P50 ≤1ms / P95 ≤2ms；0 扫描；≤8 次配置读取、0 次整份配置 stringify | 计时 + getter 计数 + 无 fs 调用 |
| 139 技能 + 50 台声明 server（配置 20.3KB）热 GET | P50 2.82ms / P95 3.84ms；145 次全量 stringify（≈2.9MB 瞬时垃圾/次） | P95 ≤5ms（下限不回退）；整份配置 stringify ≤1 次（仅 mcpServers 字段读取），无 145 倍放大 | 计时 + 字符串/内存采样 |
| 139 技能，一次 HTTP POST /apply 做 1 个 skill.toggle | 32.46ms；2 遍全树（328 listDir/278 readText）；1791 次配置读取 | P95 ≤10ms；**0 次 fs 扫描**；≤20 次配置读取 | 计时 + counted fs + getter |
| 139 技能，一次 HTTP POST /apply 做 skill.bulk 50 行 | 类似 toggle（2 遍扫描 + 逐行回读） | P95 ≤15ms；0 次 fs 扫描；1 次 settings 写 | 计时 + counted fs + stub 写次数 |
| watcher/文件变更后首个 GET | 2 遍全树 25.99–26.79ms；328 listDir/278 readText | **1 遍全树**；≤30ms；后续热 GET 回到 0 扫描 | counted fs 差值 |
| 显式 state.invalidate() 后首个 GET（兼容门禁） | 1 遍全树 12.25–17.07ms；164 listDir/139 readText | 保持 1 遍真实重扫（host-state §12 断言 readText 增加），≤30ms | counted fs 差值 |
| MCP describe：16 行（8 声明+8 外层）× 40 工具（320 工具） | P50 0.28ms / P95 1.03ms；**16 次 getAll()**；29,888B | P95 ≤1ms；**每次 describe 恰 1 次工具注册表枚举**；payload 不变（≤31KB） | fake tools 计数 + 计时 + bytes |
| 同上 inventory 的 GET /state | describe + maskDeep + 47.2KB 技能 payload + ~30KB MCP | P95 ≤15ms；payload ≤80KB（=当前契约输出，不裁剪） | 计时 + bytes |
| 1 台 120 工具 server（验收场景） | 约 10KB/行 | 同契约输出；HTTP 构造 P95 ≤10ms | bytes + 计时 |
| 500 技能热 GET（外推 vs 线性验证） | 当前 O(N²) 遍历 + N 次配置读取 | P95 ≤8ms；随 N 线性而非平方 | 计时 + 遍历计数 |
| 内存/GC（139 技能 + 50 MCP 配置） | 145 次 20KB stringify ≈ 2.9MB 瞬时字符串/GET；扫描时每文件整文 body 复制（约 2KB×139≈278KB）+ 139 次多余 resolve | 0 次整份配置 stringify（缓存命中）；list 不复制 body（仅 get）；消除 139 次逐文件 resolve；快照仅保留一份不可变 entries + byName 引用 | process.memoryUsage 差值 / --expose-gc 可选采样 |

说明：N5 的硬门槛仍是 P95 < 500ms；上述更严目标是内部防回退指标，若实现中个别目标
（如含 50 台 MCP 的 GET ≤5ms）受宿主 mcpClient 初始化耗时影响，可下调为「不回退
+ 关键结构性计数达标（0/1 次扫描、1 次工具枚举、常数配置读取）」，以结构性指标为主。

### 5.2 手段与低开销实现

1. 配置读取字段化（ConfigStore）：按字段读取 holder，discovery() 只比较 10 个标量 +
   roots；disabled() 按 togglesSignature 缓存；mcpServers() 仅 MCP 路径按引用/内容
   缓存。禁止在技能遍历/状态构建路径调用 JSON.stringify 整份配置；provider.list 仅在
   入口读一次 cfg（对象引用），#walk/#collect/#candidate 使用传入参数而不是 this.config。
   删除 state rankCandidates 中的 provider.name 逐次读取：枚举层时解析一次并建 Map。
2. 扫描快照（DiscoverySnapshot）：fs 扫描与发布投影分离；toggle/rank/providerName/
   duplicatePolicy 变化只重建投影（0 fs）；roots/maxDepth/includeHidden/
   includeFlatRootFiles 变化或 watcher/fs/observed/显式 invalidate 才 evict 快照；
   并发 list 共享同一进行中 scan（single-flight）；旧 epoch 扫描结果到达时丢弃。
3. list 只解析 frontmatter：新增内部 parseFrontmatter/parseSkill 共用前置解析，list 不
   slice/trim body；get 才读全文正文（保持加载语义）。遍历中读取 entry.target 直接
   fs.readText(target)（保留 resolve 回退）；不改变扫描顺序/去重/统计。
4. 层索引 Map：collectLayers 在枚举时一次性建立 name→排序候选列表（rank、providerOrder、
   localOrder）与 provider 名表；state 的 winnerRank/conflicts 用 Map 查询代替对 global
   entries 的全量扫描。layerCache key 去掉 state revision；把写栅栏与数据缓存彻底分开。
   provider 名解析使用每次枚举局部 WeakMap，避免 provider.name getter 触发配置读取。
5. 派生视图缓存（可选）：仅真实 provider（有 snapshot.epoch）启用；命中条件严格
   （snapshot.epoch + registryRevision + togglesSignature + scopes + rank/providerName/
   duplicatePolicy）；legacy stub 不启用。若实现复杂度超预算，可先不启用：在 1+2+4 后
   单次热 build 预计已 ≤0.5ms，仍满足 P95 目标；保留作为 Phase 2 优化项。
6. MCP 工具单次快照：describe 开始时调用 toolCatalog.read() 一次（枚举 API 顺序保持
   schemas→getAll→visible→names），按 mcp__serverName__ 前缀分桶；每台 server 行只做
   前缀查找 O(本 server 工具数)。awaitTools 每次轮询只 read 一次；轮询间隔 10ms 可保留
   或调 20ms（测试只关心最终计数/耗时 < 500/2000ms，不必改）。readLoaderRows 在
   describe 内只调用一次；describe 内读取声明用 configStore.mcpServers() 缓存。
7. 深掩码前移：describe 输出即深度掩码（maskDeep 共享自 lib/mask.js，模板引用保持），
   state.sanitiseMcp 的 maskDeep 仍执行作幂等兜底；URL 在 maskedConfigOf 中 redacted。
   单次 describe 路径不重复递归取多次配置。
8. 事件分类：settings 变化经 ConfigStore.takeChanges 分类（discovery/toggles/watch/
   mcpServers/presentation），只执行必要副作用；自身写成功后也调用同一分类器，使
   「事件晚到/丢失」幂等且不重复失效。MCP 写入不再触发技能树扫描与 control.invalidate。
9. HTTP 单写队列 + 单次构建：成功路径只在 apply 后 buildState 一次；fence 读取
   readRevision（index 注入 state.readRevision）而非先 build；403/400 仍在锁外快速返回
   （其回退 state 仍构建，但热态成本低；可选后续在拒绝路径也复用缓存或最小错误 state，
   注意保持测试对 state 结构的断言）。同一 revision 的并发请求在队列内被串行化。
10. watcher 防抖加 maxWait + 缺失/错误重试 + 运行时开关启停；事件不按文件名过滤
    （递归 fs.watch 的 filename 语义跨平台不一致），用快照/投影消化扫描成本。
11. payload/内存：默认响应 shape 不变（契约与测试要求）；不缓存整份 State 文档；
    StatePayload 的 JSON.stringify 在 sendJson 中只做一次；快照/层索引单槽缓存，
    无 TTL Map/定时器堆积；KeyedMutex 空闲即删除 key。
12. 低开销实现约束：不引入新依赖、不用 worker/子进程、不做流式 JSON 改写、不做
    持久化缓存文件；优先改「读取次数、失效范围、重复扫描、生命周期」，所有优化需有
    计数型单测防假绿。

### 5.3 基准方法与可复跑记录

本轮只读基准做法（实现落地后可固化为 test/perf-cache.mjs 等套件）：
- 真实树：import tests/verify/lib/real-provider.mjs 的 runRealProvider + counted fs
  包装 test/harness.mjs 的 makeFsService；统计 95 技能、35 分类、0 冲突、1 skipped、
  1 errors；单次 scan 22.65ms（165 listDir / 96 readText）；重复 7 次 p50 23.78ms。
- 合成 139 树：mkdtemp 临时目录，24 分类，每个 SKILL.md 含合法 frontmatter 与约 2KB
  正文；bootRegistry（真实 Cordis + 真实 dsh-skill）注册真实插件 apply()；settings
  stub 的 setSource 计数（等价 currentConfig 调用次数）；counted fs 统计 listDir/readText；
  state builder 直接 build（亦用真实 HTTP handler + createWebServerHarness 做 GET 采样）。
- MCP：fake ctx.get 提供 tools（getAll 计数）、pluginManager（listPlugins）、loader
  （entries）；8 条声明 + 8 条 MCP_CLIENT_MODULE 外层行，每台 40 工具（加 1 个无关工具）；
  createMcpManager 直接 describe 30 次统计 getAll 调用与耗时；输出 inventory JSON 字节。
- 并发：同一 manager 上 Promise.all 两个 mcp.add，writeDeclared 延迟 20ms 并记录每次
  写入快照；观测结果与最终声明数组。
- watcher：makeCtx(makeFsService(), { settings: { settings: stub } })（真实 apply 捕获
  provider/control），临时目录内脚本触发 watch 开关与缺失根创建，读取 control.invalidated。
- 原始输出已在本节表格与 §1.2 摘录；实现完成后用同一口径复测并把前后数字写入
  CHANGELOG/验收记录（本轮不改文档之外文件）。

### 5.4 明确不采用

- 整份 StatePayload 按 revision 缓存：MCP phase/toolCount、scope 目录、文件变更均可
  绕过 revision 变化而改变，易产生假绿/陈旧；读回原则不可破。
- ETag/If-None-Match 作为默认行为：在 toolCount/phase 不经 plugin 写而变化的宿主上，
  ETag 需要跨服务版本信号（当前没有）；Phase 3 若确需可基于「技能 revision + mcp
  活动版本 + tools 读取指纹」另行评估，且默认响应保持不变。
- 用编译缓存/DB/worker/多线程目录扫描：139 技能扫描仅 15-30ms，复杂度和平台风险不值。
- 改变 payload 字段（例如默认去掉 tools 或截断 description）：违反 F2/F5/F6.13 与
  契约冻结；如需摘要视图只能做可选查询参数（Phase 3，未承诺）。

---

## 6. 可靠性与降级

### 6.1 超时、取消与预算（AbortSignal / Deadline）

| 操作 | 预算/信号 | 行为与结果 |
|---|---|---|
| provider.scan/list(options) | 透传宿主 options.signal；目录/文件 await 边界检查；single-flight 扫描内部用共享任务，单个等待者可被 signal 抢先拒绝（不打断其他等待者） | 取消抛 signal.reason/AbortError；不发布半成品快照；旧 epoch 结果丢弃 |
| HTTP 请求体读取 | 最大 262,144 bytes；超出即停并 400；可选 Phase 3 加空闲超时 | 现有错误文案不变 |
| HTTP POST /apply 队列等待 | FIFO；可选 signal（客户端断开）在任务开始前取消；批次内 op 间检查 abort | 已开始的 op 原子完成，未开始的 op 不执行；不产生半写配置；当前 Phase 1 可先不做请求 abort，仅做队列 |
| settings 写 | 由宿主 settings service 决定；写后立即 configStore.invalidate() | 抛错→对应 refusal 文案；不更新 revision/不触发副作用 |
| MCP mount 等待 fiber | withTimeout(ms = config.startupTimeoutMs ?? 30_000, signal) | 超时/取消后尝试 fiber.dispose()，返回 {ok:false,error:'mount timed out after <ms>ms'}；上层按已保存未挂载报 RESTART_REQUIRED，不谎报 applied |
| credentials 等待 | waitForService('credentials', 5000, signal, disposed) 每 50ms 轮询；仅 expandTemplates 且有引用时等待 | 服务出现即继续；超时/取消返回 credential 缺失错误；保留 mcp-inventory「延迟 credentials 恢复」用例 |
| mount 后等工具 | awaitTools(500ms 声明 / 2000ms 外层 reregister)，每 10–20ms 检查；disposed/signal 立即结束 | 0 工具不算失败；detail 如实 'N tool(s)' / 'exposes no tools'；超时只影响等待时间，不撤销已成功挂载 |
| restoreDeclared | 每台独立 mount 超时；有界并发（建议 4，保持 outcomes 顺序）；整体在 dispose 时 abort 并等待 | 单台失败只记录 outcome+warn，不阻塞其他台；dispose 后无新 mount |
| dispose | 置 disposed → 抛 abort 给等待者 → waitIdle（每台 fiber.dispose 有界，建议单台 close 预算 5s，超时记 warn 并继续）→ 关闭 watcher/timers | 挂起 mount 完成后立即自清理；不泄漏 fiber/工具；不抛到 Cordis |
| RootWatcher | debounce + maxWait（默认 max(1000, 4×debounce)）；缺失/错误重试 1s→30s 退避 | 持续写入仍会在 maxWait 内失效一次；根创建后自动补看；dispose 清所有 timer/watcher |
| 其他 fs 调用 | Node fs 无取消；靠 signal 边界检查；单个坏根 catch 进 errors | 缺失/不可读根不致命（F8.1） |

### 6.2 并发写串行化与事务边界

- 锁层次（固定顺序，避免死锁）：
    HTTP 写队列 SerialQueue（整批 + fence + 响应前 revision bump）
      └─ 单 op 内：可短暂进入 DeclaredStore.mutate（只做校验+同步 recipe+await 写 settings，
         不在其中 await mount/dispose）
      └─ KeyedMutex(serverName)（mount/dispose 串行；只在需要连接生命周期时持有）
  说明：DeclaredStore.mutate 与 KeyedMutex 不嵌套反向；HTTP 队列保证请求级串行；
  manager 内部（restore 与后台）用 KeyedMutex/DeclaredStore 自保。
- 事务边界：
  * skill.toggle/bulk：一次 settings.mutate（单 op 或整套 plan），要么全部路径写入成功；
    写失败不 invalidate、不 bump；成功后才 syncToggles + 回读 + bump。
  * mcp.import：一次声明写持久化全部 accepted 条目；写失败所有 accepted 条 refused；
    挂载在写成功后逐台独立成败（一台死不影响其他）。
  * mcp.configure：先关旧连接（同名命名空间需先释放）→ 一次声明写；若写失败则尝试用
    old config 重挂并检查结果（日志 + 结果，失败不静默）；写成功但新挂载失败→
    RESTART_REQUIRED（声明仍持久化）。是否将「先写后关」作为替代（保留旧连接直到写成功）
    需评估：同名两实例不能共存，写新配置时旧实例仍在会冲突，故保持先关。
  * mcp.toggle disable：建议改为先声明写 enabled:false，再 disposeMount（若声明写失败
    连接保持原状，比现状更安全；若 dispose 失败返回原文案 REFUSED 'persisted as
    disabled but its connection did not close cleanly'）；enable：mount 成功后再声明写
    enabled:true，写失败 dispose 新连接。
  * mcp.add：校验全部通过→一次声明写→mount；写失败无连接副作用。
  * mcp.remove：保持先 dispose 再声明写（避免无主工具）；写失败时补偿尝试重挂旧连接
    （可选但建议），并保持 REFUSED 'was not removed: ...' 文案；写成功但 dispose 失败
    保留原文案 REFUSED 'was removed from the configuration but its connection did not
    close cleanly: ...'。
  * 声明写使用 DeclaredStore.mutate 在锁内重新读取最新数组再构造 next，彻底消除
    「两个并发 add/configure/remove 互相覆盖」；若宿主 settings.mutate 支持
    expectedRevision（0.4 宿主有第三参），可在写时作为额外 CAS 传入（可选/带
    feature-detect，失败映射为 refused；0.1.6 stub 只接两参，不得强依赖）。
- revision 规则：所有提交了配置/声明写成功的 op，在锁内 bump RevisionClock 一次；
  watcher/fs/外部事件导致数据失效时也在 handleConfigChanges/invalidateSkills 中 bump；
  显式 state.invalidate() 默认 bump；同一 revision 永远只对应一份文档。失败/无变化
  （unchanged）是否 bump：无变化不 bump（保持 revision 稳定）；拒绝不 bump（状态未变）。

### 6.3 启动竞态与生命周期

启动顺序（apply 内）：
    1. 构建 ConfigStore（base + entryConfig；如已有 source 同步）
    2. createPageRegistry + ctx.provide(PAGES_SERVICE)（含 ctx.provide 缺失降级 warn）
    3. 创建 NestedSkillProvider / RootWatcher / MCP manager / RevisionClock
    4. 注册 provider（ctx.skills.registerProvider 回调里绑定 control；保存 registration）
    5. 安装 settings 适配（优先 configure + watchSettingsDocument；否则 installSection；
       都没有则只读并 warn 一次）
    6. 创建 state builder、operations、http routes（webServer 可选 inject）
    7. 初始 syncToggles/syncWatcher（让首读前配置与 watcher 就绪）
    8. 调度 restoreDeclared（微任务/下一 tick，不阻塞 apply 返回；promise 存入生命周期；
       dispose 时 abort/await）
    9. 日志初始诊断（无 roots warn / watching 信息，保留原句）
    dispose effect（唯一清理入口）：
      标记 closed
      mcpManager.dispose()（等待 pending，关闭所有 mounts）
      watcher.dispose()
      取消 restore promise（内部检查 disposed 并结束）
      http routes disposers（已有 effect）
      存根 settings 监听/订阅解除（ctx.effect 自动）
- 关键竞态处理：
  * credentials 延迟：waitForService 带 signal/disposed；挂载不因服务暂缺而永久拒绝；
  * restore 与 dispose：MountRegistry.pending 记录 + disposed 检查后提交 mounts，否则
    立即 dispose fiber；dispose waitIdle；
  * settings 晚注入/无 settings：provider 仍按 base 运行；isWritable=false；写操作
    refusal 原文案；settings 注入后 syncToggles/syncWatcher 同步；
  * webServer 晚到/缺失：ctx.inject 回调处理；无 webServer 日志一次并保持其它功能；
  * MCP 模块加载并发：loadClientModule 用 pending promise single-flight，失败缓存 false，
    refresh() 清 false 可重试；成功模块缓存 module 对象；
  * watcher 启动时根缺失：进入 missing 重试；根后来出现触发 onChange 更新 roots/errors；
  * scope 懒创建：state 每次按当前 discoverScopes 判定 scopeVerdicts；新 scope 由宿主
    触发 registry invalidate 后 layerCache 失效；缓存 key 记录 scopes 列表（id/长度），
    变化即失效；
  * 关闭/卸载：closed 标志阻止 timer/callback 再生效；所有 promise 拒绝被捕获记录。

### 6.4 宿主版本差异与降级

| 差异点 | 处理策略 |
|---|---|
| settings 0.1.6 installSection vs 0.1.7 configure + document-updated | 保留现有优先级与回退；ConfigStore.setSource/invalidate 双通道；字段级读取兼容 holder 与 holder-of-holder；事件 id 过滤逻辑保留；事件/自身写后统一 handleConfigChanges 幂等 |
| settings 缺失或不可写 | writable=false/read-only，GET 正常，写 403/refusal 原文案；degrade 测试保持 |
| volatile 字段（全字段 .volatile()） | Config schema 原样保留（外部可写/可显示依赖）；resolveConfig 两次 unwrap 保留；字段级 readField 循环解 holder |
| tools 注册表 0.2.2 schemas / 0.2.3 getAll,visible,names / 0.3+ getAll(scope) | registryTools 顺序与回退保持；异常 catch 记录并降级 0；单次 describe 只调一次；无 tools 服务时返回空工具表不抛 |
| skill registry 半公开结构（layers/scoped/revision/listLayerCandidates） | 全部沿用现有可选链 + try/catch；字段不存在时按现状空降级；不新增对私有字段的写入 |
| MCP client 包缺失/加载失败 | describe 报 mcpClientAvailable=false、servers 仍列出声明/外层行；挂载失败报 restart-required/refused 带原因；F6.7 保持 |
| MCP client Config 新字段 | Phase 1 保持 COMMON_KEYS 白名单（避免向旧客户端传未知 schema 字段）；文档标明仅支持 toolCallTimeoutMs/failOnStartupError/expandTemplates/reconnect 透传；Phase 3 按宿主版本/模块 Config 探测再评估 |
| pluginManager / loader 缺失 | managerAvailable=false、外层行不可开关（readOnlyReason/无 entryId 文案）；loader 仍可用于读 outer rows；reregister 文案保持 |
| webServer 缺失/重复注册 | 不挂路由并 warn，其它功能正常；register 抛错回滚已注册并日志；失败时明确状态以便重试 |
| 客户端协议版本 | STATE_VERSION=1 不升；只加可选字段；client 内联 CONTRACT 漂移测试仍需通过 |

### 6.5 错误暴露与日志

- 写路径永不把异常抛成未处理 rejection：applyOps 单 op try/catch → refusal；HTTP 包装
  try/catch → 500 JSON（原文案）；settings 写失败、persist 失败、mount 失败均带原因；
  describeFailure 统一 cause 链（max 4，去重）。
- 静默 catch 分级：watcher close、fiber dispose 的可接受清理 catch 保留但尽量 log warn
  一次（节流：同一根/同一 server 错误只 warn 一次直至恢复）；不吞写错误。
- 日志不得输出 secret：不打印 config 全文/声明全文；credential 只显示引用名；
  describeFailure 字符串进入日志/detail 前做 URL/userinfo 与模板值脱敏检查（实现时
  加一个轻量 sanitizeFailure 或确认宿主错误不含配置值；测试用 canary 覆盖）。
- 错误数组 errors 保持人类可读、顺序稳定；同一 root 错误每次 build 仍显示（幂等）。

---

## 7. 安全设计

### 7.1 写入闸门（保持并小幅加固）

- 路由仍只注册 /skill-mcp-panel/state 与 /skill-mcp-panel/apply（exact，非 /api）；
  GET 状态只读；POST apply 检查顺序与原句保持：
    1) isSameOriginWrite(headers)：Origin 存在且非空/非 'null' 时必须 URL.host === host；
       随后 content-type 小写以 application/json 开头；否则 403 refusal 原句。
    2) allowsWrite(writeAccess, req)：writeAccess==='loopback' 时 socket.remoteAddress 必须
       为 127.0.0.1 / ::1 / ::ffff:127.0.0.1 / 127.* 等 loopback；否则 403 原句。
    3) isWritable() !== true → 403；settings 缺失时只读。
    4) 请求体读取限制 256KiB；JSON 解析失败 400；ops 非数组/超过 5000 → 400；空 body
       视为 {}（现行为：无 ops 400）。
- 加固项（向后兼容）：
  * 建议 apply 明确要求 method === 'POST'（当前未检查 method）；GET 也响应时给方法限制，
    正常客户端只发 POST；若担心兼容可仅在文档声明/Phase 3 实施并加测试。
  * Origin === 'null'（sandboxed iframe）当前等同缺失；可 Phase 3 对写请求直接拒绝
    （需确认无合法用例）。
  * 队列上限（maxPending，建议 64）：超限返回 503 {results:[refusal], state}（新状态码，
    向后兼容增量；旧客户端会显示 detail）；避免慢挂载导致无限排队。
  * 响应头：已有 content-type application/json; charset=utf-8、cache-control: no-store；
    可补 X-Content-Type-Options: nosniff（无害）。
- 明确边界（README 继续如实说明）：端点无鉴权，设计前提是可信局域网；不在 /api 下；
  非浏览器客户端可伪造同源请求头直接写；loopback 模式不能识别经本机反向代理转发的
  远端请求（remoteAddress 会是 127.0.0.1）——文档必须提示，不能把 loopback 当公网保护。

### 7.2 掩码与秘密边界

- 单一深度掩码实现 lib/mask.js maskDeep（从 state.js 原样移出，state.js re-export）：
  数组/对象递归（深度上限 8 返回省略号）、每层键经 contract.maskSecret（模板引用原样、
  其它匹配 SECRET_KEY_PATTERN 的键值变 ••••••）；非秘密字段保留；幂等（host-state 8b）。
- 掩码在出口前执行：
  * MCP describe()：config 先 redactUrl(url) 再 maskDeep（或先 deep mask 再 redact；
    保证模板可见、真实密钥不出现、URL userinfo/secret query 参数脱敏）；target 用
    describeTarget（HTTP 用 redactUrl）；note 为用户文本（非秘密）；工具 description 来自
    远端 server（不掩码，属信任边界说明）。
  * State builder：sanitiseMcp 仍对 inventory 再跑 maskDeep 作纵深防御（可被新调用方
    直接使用 state builder）；publicConfig 只导出白名单字段（不含 skills/mcpServers 原文）。
- 写回 unmask：normalizeConfig 对 env/headers 用 contract.unmaskDict(next, current)：
  提交的掩码值代表保持真值；真实秘密不因「未编辑表单」被覆盖；新值覆盖旧值；空串
  保持用户显式清空语义。URL：现有「整个 redacted URL 相同时恢复 stored」保留（测试
  'saving the redacted url unchanged restores the stored one'）；Phase 3 可做字段级回填：
  当提交 URL 的查询参数值等于 SECRET_MASK 且 key 匹配秘密模式时，用 current URL 对应
  参数真实值恢复（解决只改 host/path 的丢秘密问题），同时保留现有相等短路；需加
  单测（当前不改）。
- 模板语法：任意 ${...} 出现必须是合法 ${credential:NAME}；自动 expandTemplates=true；
  保存前 credentials.resolve 逐个验证存在；模板是引用可见；credentials 解析错误只报
  引用名，不打印解析值；真实密钥只存在 settings 与宿主 credentials 存储，不进入
  state/日志/detailParams。
- 已知边界（如实记录，不在本轮改变契约）：含模板与字面量混写的值整体按原值返回
  （maskSecret 的 hasCredentialTemplate 分支）；MCP 方式返回的配置是深度掩码后的
  副本；工具描述/错误文本来自外部 server 时不做内容审查。
- 新增 detailCode/detailParams 必须经过白名单：只允许 serverName/command/field/
  credential NAME（引用名）/reason 类别等枚举；禁止放 config、headers、env、URL 原文。

### 7.3 路径、文件与命令

- 技能文件只读：插件从不写/改/删 SKILL.md 或用户目录；F3.6 的 md5+mtime+size 门禁
  （变异自证）保持；开关只改 settings.skills。
- roots 归一化：normaliseRoots 展开 ~ / ~/ 前缀并 resolve 绝对路径，去重保序；
  缺失/不可读根进 errors 不致命；writeRoot 不写盘。
- 文件身份：targetKey（realpath）用于跨根去重与符号链接别名合并（alias 不算冲突）；
  冲突/胜者路径取 displayPath 真实文件路径；不改 targetKey 语义。遍历读取优先用
  listDir 返回的 entry.target，不再额外 resolve；仍不跟随技能目录下的子目录（skill
  目录是叶子）。
- 命令预检：stdio 的 command 在写声明前经 resolveCommand 按宿主进程 PATH（与 mcp-client
  spawn 环境一致）解析；绝对/相对路径必须存在且可执行（X_OK）；裸命令查 PATH
  （Windows PATHEXT）；enabled:false 豁免；仅持久化/挂载前检查，不执行 shell 字符串。
- MCP 配置只写入本插件 settings.mcpServers；绝不调用 ctx.loader.create() 修改用户
  cordis.yml；外层行只通过 pluginManager.setPluginEnabled 或 fiber.restart() 操作，
  不修改其配置/不删除；声明行挂载用内存 ctx.plugin。
- 路径/URL 展示：describeTarget 对 HTTP URL redact；stdio 命令与 args 展示保留（可能含
  用户可读参数；其中秘密键在 env 掩码，若用户把 secret 放 args 属配置责任，文档提示）。

### 7.4 writeAccess 与来源判断

- 默认 same-origin；配置 schema 限定 'same-origin'|'loopback'；readWriteAccess 对非
  'loopback' 一律回退 same-origin（保持现有默认与测试）；
- loopback 判定基于 TCP socket.remoteAddress，不信任 X-Forwarded-For；建议 Phase 1
  顺便补全 ::ffff:127.* 映射地址判断（目前仅 ::ffff:127.0.0.1 和 127.*）；反向代理
  边界写入 README/安全说明；
- 安全失败方向：writeAccess 非法值若被 schema 拦下不会加载；若运行时被注入未知值，
  当前回退 same-origin（更宽）。建议在文档标注：需要更严的用户应显式设 loopback 并
  确保无本机代理转发；是否改为 fail-closed 到 loopback 需评审（可能影响默认缺失配置
  行为，Phase 3 再议）。

### 7.5 响应与资源限制

- 所有响应 JSON、Content-Type 固定、cache-control: no-store；错误响应不回显请求体
  未知内容中的秘密（解析失败只说 not valid JSON；未知 kind 只 JSON.stringify kind）；
- MAX_BODY_BYTES=256KiB、单批 5000 ops 保留；fail-fast 在解析前（403 不读 body）；
- 请求处理不落盘、不执行用户文本；MCP 命令由宿主 mcp-client 直接 spawn（无 shell）；
- 可选队列上限与响应 nosniff 为 Phase 3 低风险项。

---

## 8. 测试与验证计划

### 8.1 既有门禁（每一步都必须通过）

    cd /home/bcat/workspace/dsh-plugins/dsh-skill-mcp-panel
    node test/all.mjs                    # 15 suites：结构/版本/兼容/发现/watcher/client/ui/bundle/
                                         # namespace/host-toggle/host-state/host-http/host-live/
                                         # mcp-inventory/mcp-live + verify 13 用例
    node tests/verify/run.mjs            # 独立验收套件（--json 机读）
    node tests/verify/run.mjs perf       # N5 真实部署口径，P95 < 500ms
    node test/run.js                     # 发现规则/去重/策略/配置解析（provider 基础）

已知基线：本轮 SUMMARY suites=15 failed=0 blocked=1 skipped=0；verify 13 passed / 0 failed /
1 blocked（f44 符号链接环境前置）；verify 134/134 断言。实现阶段若在沙箱机上跑，
f44 是否解除由环境决定，但不得出现新的 failed/blocked/skipped；verify 的 mutation
用例会修改并恢复源码，运行期间不要并发运行其他会写 lib/ 的任务。

必须逐条守住的既有断言（对应测试）：
- 同层压制：suppressor 候选 rank 0、双 false、list 仍含名、get undefined、模型/用户
  目录不含、同层 rival 仍被击败（host-toggle、verify f31/f3competitor/f3strategy）。
- 缓存失效：关/开后 list 投影变化、control.invalidate 必须调用（verify f3cache；
  既有 mutation 自证）。
- 近层覆盖：effective=false + shadowedBy provider（host-toggle、verify f33、f44）。
- 只读用户文件：SKILL.md md5/mtime/size 不变（host-toggle、host-http §10、verify f31
  及 mutation）。
- 冲突：winner 与实时 registry 一致、alias 不算冲突、resolvable 随 scope 翻转、
  duplicatePolicy error 扣留、错误提示（host-state、verify f44）。
- 安全：跨源/非 JSON 403、同源 JSON 200、loopback 门禁、canary 不泄漏、掩码存在、
  掩码写回保真、嵌套深度掩码（host-http、verify n4/n4nested、host-state 8/8b）。
- MCP：所有失败/降级/文案（mcp-inventory、mcp-live、verify f63/f68/degrade）：
  无 pluginManager/manager 时 false+说明；sse 拒绝；名称/备注/命令/凭据模板校验；
  一次写；外层行不可改删；重连；dead server restart-required 带 cause；工具数读真
  注册表；host-http 路由/409/400/403/404/500。
- 适配：bundle 三组件、pages 目录、entryMode、client/ui（bundle.mjs、ui-page.mjs）——
  后端只加可选字段，不得改变默认状态文档字段/顺序/值（除非有意且验证）。

### 8.2 新增测试清单（按风险映射）

结构性计数优先（避免依赖机器速度的脆弱断言），时间目标作为辅助/报告：

| 编号 | 用例要点 | 断言（防假绿） | 对应需求/风险 |
|---|---|---|---|
| T-CFG-1 | ConfigStore 字段读取：改 roots/rank/skills/mcpServers 后（有事件与漏事件两种）读 discovery/disabled/mcpServers 均新值；旧值不串门 | 新建对象；holder-of-holder 仍解；getter 调用计数不随 mcpServers 大小线性放大 | P1/R6 |
| T-CFG-2 | 139 技能热 build：配置 getter 调用次数 ≤8、0 次 fs、0 次整份配置 stringify（用 getter/标记 JSON 包装或独立字段计数） | 对比基线 145；catalog 仍新鲜（外部 invalidate 后可见新技能） | P1/N5 |
| T-CACHE-1 | 失效次数：热 GET 0 扫；state.invalidate() 后 1 扫（保留 host-state §12）；toggle 后 0 扫；control.invalidate() 后首 GET 1 扫（非 2）；watcher 事件后首 GET 1 扫 | counted fs（listDir/readText）差值精确断言 | P2/N5 |
| T-CACHE-2 | 开关/策略/rank/providerName 变化只投影不扫盘：toggle、改 rank、改 providerName、改 duplicatePolicy 后技能集合/冲突正确且 readText 增量 0 | 断言 before/after 名单、rank、conflict、fs 计数 | P2 |
| T-CACHE-3 | 显式 state.invalidate() 与 markChanged 区分；provider 快照 epoch 变化/旧 epoch 迟到扫描不覆盖新快照（并发 list 单飞） | 可控延迟 fs stub：先启动 scan A，invalidate 后 scan B，A 后完成不得落到 snapshot | R1/R3 |
| T-PERF-1 | 139 技能 + 8/16 台 MCP 的 GET 与 toggle 计时报告（可用宽松上限：热 GET <100ms 门禁 + 报告 P50/P95；verify perf 真实口径 <500ms） | 计时 + payload bytes；避免 CI 抖动误红 | N5 |
| T-MCP-1 | 工具单次快照：16 行×40 工具 describe 的 getAll 调用次数 = 1；工具按前缀正确分组、排序、描述来源；schemas/visible/names/getAll 各自单独提供的夹具仍正确；无 tools 服务降级 0 | fake registry 计数；现有 mcp-inventory 全保留 | P3/F5.4 |
| T-MCP-2 | 深掩码：describe() 直接输出不含深度 ≥2 canary（state 输出同样不含），模板仍原样可见，非秘密字段可读 | canary 子串搜索 + 字段断言；describe 与 state 各一组 | N4/§3.3b |
| T-MCP-3 | 超时/取消：注入永不 settle 的 fake plugin/fiber，mount 在注入 timeout 内失败且尝试 dispose，上层 status 不谎报 applied；dispose 时 pending mount 立即取消并清理；restore 并发上限/顺序 | 注入 timers/mountTimeoutMs + fake fiber disposed 标志 | R2/R3 |
| T-MCP-4 | 声明并发：Promise.all 两个 add（延迟写）/ import+configure；声明数组包含两者且无丢失；HTTP 并发同 revision 一 200 一 409；无 revision 两请求均生效且顺序完整；声明写失败无半批 | writeDeclared 延迟 stub + HTTP handler | R1/§3.2 |
| T-MCP-5 | 事务补偿：configure 写失败重挂旧连接并备注/结果；remove 写失败补偿；toggle disable 声明写失败时连接仍在；persist 失败各文案原样 | fake settings 抛错 + mounts 检查 | R3/§3.4 |
| T-MCP-6 | 凭据与命令：延迟 credentials 服务 restore 仍成功（现有用例）；credentials 永不出现按注入 timeout 结束不挂死；stdio 缺失命令不写盘；模板语法/未配置引荐拒绝且不泄漏值 | canary + 计时 | F6.10/F6.11/R2 |
| T-WATCH-1 | watch 运行时 false→true 启动、true→false 停止；缺失根创建后自动 watch 并失效；watcher error 后重建；debounce 持续事件在 maxWait 内失效一次；dispose 无 timer/watcher 残留 | 探针同款 control.invalidated 计数 + 注入 watch 工厂/定时器 | R3/P5/F7 |
| T-WATCH-2 | fs/observed write/edit 在 root 内立即失效（即使 watch=false）；无关路径不失效；settings 仅改 mcpServers 不触发技能 invalidate | 事件触发 + control.invalidated 计数 | P2 |
| T-HTTP-1 | 成功 apply 仅一次 buildState（注入计数）；409 响应精确文案/状态/state.revision；成功响应 state revision=最新；403/400/500 结构不变，回退 state 含 pages:[]、writeAccess/writable 正确 | handler + 计数器 + JSON 深比较关键字段 | §3.2/契约 |
| T-HTTP-2 | 旧 createHttpRoutes deps（无 readRevision）仍工作；readRevision 注入后不预构建 state | deps 变体 | 兼容 |
| T-SEC-1 | 既有 n4/n4nested + 新增：描述层 canary、模板可见、掩码回填 per-key、URL 脱敏（若做字段级恢复则加 host 改动保留 masked query 用例）、loopback ::ffff:127.x.x.x、响应头 nosniff（若加） | 真实 handler/原始响应文本 | N4/S1-S4 |
| T-EXPORT-1 | 旧模块导出集合/入口 apply 返回 handle 字段齐全；package.json main/exports 路径不变；client bundle 未受影响 | Object.keys 快照与 typeof；check-refs | §4.1/迁移 |
| T-MUT-1..n | 变异自证新门禁：去掉 state.invalidate 的 provider.invalidateScan → T-CACHE-1 红；describe 改回逐 server 枚举 → T-MCP-1 红；去掉写队列 → T-MCP-4 红；去掉 watcher stop/start 或 maxWait → T-WATCH-1 红；describe 改回浅掩码 → T-MCP-2 红 | 每条：断言失败（非加载错误）→ finally 恢复字节 → md5 一致绿 | §8.4 |

测试放置建议：
- 纯逻辑/结构：test/host-config.mjs、test/host-cache.mjs、test/host-watcher.mjs（或并入
  host-state/watch）；MCP 扩展进 test/mcp-inventory.mjs + 新 test/mcp-concurrency.mjs；
  HTTP 扩展 test/host-http.mjs；安全扩展 test/host-http.mjs / verify n4nested。
- 重计时脚本单独 test/perf-cache.mjs（默认报告/宽松门禁），并把结构性计数测试加入
  test/all.mjs（新增套件记得同步 tests/verify/check-refs 的引用与 all.mjs 列表；
  all.mjs 的 SUMMARY suites 数会变化，验收文档更新由 Lead 统筹）。
- 不修改独立验收套件对既有行为的断言；如需新增 verify 用例，按现有 cases 结构另加
  （但本轮设计任务不改测试/实现）。

### 8.3 基准与验证执行顺序

1. Phase 前：跑基线并保存原始输出（all.mjs、verify --json、perf raw samples、导出清单）；
2. 每个 Phase 内：先加/改结构性测试（可在旧实现上失败或记录现状），实现，逐套件跑；
3. Phase 后：跑全量门禁（含 mcp-live 真实子进程与 verify mutation），复跑合成 139、
   真实树 95、MCP 16×40/120 基准，记录数字与 payload bytes；
4. 变异自证：按 T-MUT 列表逐条做「改坏→断言红→恢复→md5 一致复核」，保留原始输出；
5. 隔离实例活体验证（由 Lead/sandbox 统一安排，不在本机主 GUI）：安装 bundle、
   GET /state（revision/pages/mcp/skills）、toggle 一次并核对 SKILL.md 哈希、并发两
   apply 的 409、watcher 改动刷 new skill、MCP add/remove/重连；结束后清理临时
   profile/进程/端口；
6. 不覆盖项如实记录（见 §8.5）。

### 8.4 变异自证与防假绿要求

沿用验收套件已证明有效的原则：
- 每条新门禁必须做一次「改坏断言红 → 恢复哈希一致」；先确认变异锚点命中 1 次且
  模块可加载（避免加载错误红或静默 0 命中假绿）；
- 用 finally + exit 兜底恢复被测源码（避免中断污染后续套件）；
- 结构性计数断言必须配对「非空/正确性」断言（例如「0 次扫描」需同时断言技能数 139
  与 toggle 后该行 enabled=false；「getAll=1」需同时断言 tools 分组正确）；
- 计时断言仅作宽松上限 + 原始采样报告，主判据为 reading/scan/enumeration 计数与
  payload bytes，避免把机器负载当回归。

### 8.5 覆盖边界（如实声明）

- 宿主版本矩阵：0.1.7/0.2.2/0.2.3/0.3.0/0.4.0-alpha.1 的兼容性由现有 compat-check
  + 部署包夹具覆盖；0.1.6 installSection 路径由 test/harness 内存 stub 覆盖，未在真
  0.1.6 宿主上重跑。
- 真实宿主 tools/pluginManager/loader 的并发行为、真机 credentials 轮换未新覆盖；
  mount 超时用 fake fiber 覆盖；真实 30s 超时未等待实跑（用注入小 timeout）。
- 浏览器视觉/主题/N3 交互归前端套件；本设计只保证状态文档/HTTP 契约不变。
- 真实树规模随环境变化（当前 95 技能）；139 为合成树基准，不能宣称真实树 139。
- 性能目标基于本机 Linux/Node 26；其他机器以结构性计数为准，计时另测。

---

## 9. 分阶段落地清单

### Phase 0 · 基线快照与护栏（约 0.5 天）

文件：仅新增测试/脚本（不改实现）。
- 记录基线：node test/all.mjs、node tests/verify/run.mjs --json、perf 原始输出；
  lib 导出清单；139 合成树/真实树的扫描计数与计时；MCP 16×40 的 getAll 计数。
- 写 Failure-first 测试草案（T-CACHE-1/2、T-MCP-1/2/4、T-WATCH-1、T-HTTP-1）：先
  在现实现上得到可解释的失败/计数，作为 Phase 1 验收依据；注意保持变异测试恢复逻辑。
- 退出：基线数据归档到团队记录；所有既有门禁绿（f44 环境 blocked 说明在案）。

### Phase 1 · 低风险高收益行为修复（约 2–3 天；不改既有文件名与导出）

文件：index.js、state.js、http.js、mcp.js（可同步新增内部纯模块 mask.js、
concurrency.js、config.js、provider.js、watcher.js；既有文件保留入口/导出；§2.4 的
Step A/B 可随本阶段落地）。

1. 配置读取（P1）：
   - 实现 ConfigStore（字段级、discovery/disabled/mcpServers 缓存、takeChanges）；
   - provider 接收 ConfigStore，list/scan/walk/projection 用局部 cfg，不再逐目录/候选
     访问 this.config；provider.name 读缓存字段；
   - state 的 layer 枚举用局部 WeakMap 解析 provider 名 + byName 索引；winnerRank/
     conflicts 改用索引 Map；去掉 O(N × entries) 与逐技能 currentConfig；
   - state 的 readConfig/readDisabled/readWriteAccess 使用 ConfigStore 视图。
2. 扫描快照与失效（P2）：
   - DiscoverySnapshot + parseFrontmatter（list 无 body）+ 直接 target 读取；single-flight
     scan 与 epoch 丢弃；invalidateScan；
   - 开关/投影字段变化不重扫；state.invalidate() 默认 rescan（保留 §12 测试），新增
     markChanged({rescan:false}) 供 toggle/watcher/事件用；
   - layerCache key 去掉 state revision，改为 registryRevision + discoveryKey + togglesSig；
   - 事件分类与单入口 invalidateSkills/ handleConfigChanges；settings 写后 ConfigStore
     invalidate；0.1.6/0.1.7 路径统一。
3. watcher（P5/R3）：
   - createRootWatcher 启停/reconcile/missing retry/error rewatch/debounce maxWait/
     refresh/dispose；index 中 syncWatcher 支持运行时开关 + 根变化；fs/observed 立即
     失效；保留 watch.mjs 行为。
4. MCP（P3/R1/R2/R3）：
   - mask.js 共享 maskDeep；describe 深度掩码 + URL redacted；state re-export maskDeep；
   - ToolCatalog 单次快照 + 前缀分桶 + awaitTools 复用；
   - DeclaredStore 串行读改写；MountRegistry 挂载状态/pending/disposed/单 server 锁/
     withTimeout/credentials wait abort；restore 取消/并发/顺序；dispose waitIdle；
   - 失败补偿与文案保持；写后 ConfigStore invalidate + state.markChanged；
   - （建议本阶段附带可选增量：ApplyResult.detailCode/detailParams；McpServerRow.lastError？
     若测试预算允许则加，否则 Phase 3；默认字段不变。）
5. HTTP（§3.2）：
   - createHttpRoutes 接 SerialQueue + RevisionClock（deps 可选 readRevision）；成功
     路径仅 apply 后 build 一次 state；fence 锁内校验；409/403/400/500 文案与 body
     保持；回退 state 补 pages: []；写成功 op 统一 bump revision（含 MCP 写）。
6. 退出标准：
   - node test/all.mjs 与 verify 不新增 failed/blocked/skipped（f44 环境因素除外）；
   - T-CACHE-1/2、T-MCP-1/2/4、T-WATCH-1、T-HTTP-1 通过；T-CFG-2 计数 ≤8；
   - 复测基准：热 GET 配置读取 ≤8、0 扫描；toggle 0 扫描；control.invalidate 后 1 扫描；
     MCP getAll=1；payload 不变；139 热 GET P95 ≤2ms（或至少不高于基线且结构性计数达标）；
   - 既有 mutation 用例通过 + 新增 T-MUT 全绿（恢复哈希一致）；
   - 回滚策略：按子项独立提交（配置/快照/watcher/MCP/HTTP），任一子项回归可单独 revert；
     不新增 settings 字段，无数据迁移。

### Phase 2 · 结构拆分与可维护性（约 1–2 天）

文件：按 §2.2 新建 config.js、provider.js、watcher.js、concurrency.js、mask.js、
operations.js、mcp/format.js、mcp/import.js、mcp/manager.js；mcp.js 改 facade；
state.js/toggle.js/http.js/index.js 归位；更新 package.json files 不需要（lib 已包含）；
不要改 contract.js 的冻结值。
- 操作：按 §2.4 Step A→D 搬移；每个导出从旧文件保持同名 re-export；新增 test/exports.mjs
  锁定旧导出清单；index.js 只保留装配（目标 250–350 行）与 settings 双向适配。
- 退出：全量门禁 + verify + T-EXPORT-1；check-refs 通过；无行为 diff（除 Phase 1 已有
  改动）；代码 review 依赖方向无环；README/CHANGELOG/acceptance 更新留给文档流程（本
  轮只写设计文档，不代改）。
- 回滚：Phase 2 仅为移动/转发，若出问题按提交 revert 不影响 Phase 1 行为。

### Phase 3 · 可选增强（按测量与评审，逐项独立上线）

- ApplyResult.detailCode/detailParams（若 Phase 1 未做）与 McpServerRow.lastError；与
  UI 映射表对齐并加 canary 防秘密泄漏测试（保留 detail 原文）。
- URL 掩码字段级回填（host/path 改动保留已掩码 query 参数的真值）+ 单测；模板+字面量
  边界文档化（不改契约）。
- MCP 新宿主配置字段透传：按 mcp-client 模块导出的 Config schema 或宿主版本探测允许
  startupTimeoutMs/closeTimeoutMs/maxInstructionBytes/toolLoading/
  catalogDescriptionMaxLength/oauth（需脱敏评估）；带版本矩阵测试，无法探测则保持现状。
- HTTP 队列上限（超限 503）、请求 abort、method/POST 校验、Origin null 处理、
  loopback ::ffff:127.* 补全、nosniff；均为向后兼容增量与安全加固，加测试确认。
- 仅在基准显示仍需要时：摘要/条件 GET（ETag）方案评估；否则不做。
- 退出：每项独立开关/无默认行为变化、完整门禁与安全测试、基准记录；无收益项明确放弃。

### 风险登记与开放问题

| 风险 | 影响 | 缓解 |
|---|---|---|
| 扫描快照失效遗漏（fs.watch 平台/网络盘丢事件） | 技能列表陈旧 | 单一 invalidateSkills 入口；watcher maxWait/fs observed；state.invalidate 强制重扫；快照 epoch；不新增 TTL；保留既有 registry invalidate 触发 |
| 事件分类化后某副作用漏触发 | 配置/开关不生效或 watcher 不同步 | 自身写路径主动 handleConfigChanges；事件晚到幂等；host-stub onChange 与 0.1.7 event 双测；T-WATCH/T-CFG 覆盖漏事件字段采样 |
| 全局写队列被慢 MCP mount 头阻塞 | 其他写/开关响应变慢 | mountTimeout≤30s 且可注入；MCP 挂载前预检尽量 fail-fast；后续可细化 per-server 锁 + 声明短锁；加超时测试 |
| 深掩码前移到 describe 改变外部输出 | 新消费者或旧断言 | 输出只比原来更安全（现有测试期望掩码）；T-MCP-2；state 兜底保留 |
| 拆分导致导出/路径漂移 | 测试大量 import 断裂 | facade 保留全部导出；T-EXPORT-1；check-refs；分步提交 |
| 语义边界（模板混写、loopback 代理、f44 环境） | 误判安全/验收 | 文档如实声明；README 限制说明；不假装已修 |
| 文案/顺序被顺手改动 | 既有断言红 | 代码搬移原样复制；新增可选字段不改原字段；每个 Phase 跑全量 |
| 测试计时抖动 | CI 误红 | 以结构性计数为主判据，计时宽松门禁/报告；perf 独立 verify 保留既有口径 |

待 Lead/UI 决策项：
1. UI 提议的 detailCode/detailParams 与 McpServerRow.lastError 是否放 Phase 1 一并
   实现（后端成本低、需与 client 映射联调；本文 §4.9 已给出契约与安全约束）。
2. mount 默认超时取宿主默认 30s 还是面向 UI 的 15s（建议 30s 与宿主一致，测试可注入；
   若 UX 认为等待过长可在 Phase 3 前评审）。
3. 全局写队列 vs settings 短锁 + 每 server 锁的取舍（建议先全局队列简单正确，有实测
   阻塞问题再细化）。
4. applySkillBulk 的 skipped 行 ok:true 语义是否保持现状（本设计建议保持，仅记录）。
5. Phase 3 的 URL 字段级回填与 MCP 新配置字段透传优先级（建议先 URL，再按宿主版本
   需求评估透传）。
6. f44 的 blocked 属环境前置（本机 ~/.agents/skills 非符号链接）；是否在沙箱验证环境
   构造别名以满足验证，由 Lead/沙箱团队决定，不影响后端实现。

---

## 附录 A · 本轮证据速查（全部为只读/临时目录操作）

- 基线测试：node test/all.mjs → SUMMARY suites=15 failed=0 blocked=1 skipped=0；
  verify 13 passed / 0 failed / 1 blocked；134/134 asserts；perf（95 技能）P50 0.16ms /
  P95 0.54ms / max 1.35ms。
- 真实树：95 技能 / 35 分类 / 0 conflicts / 1 skipped / 1 error；scan 22.65ms，
  165 listDir / 96 readText；7 次重复 p50 23.78ms / p95 44.12ms。
- 合成 139 树：冷 build 12–17ms / 164 listDir / 139 readText / 892 配置读取；
  热 build p50 0.36–0.56ms / p95 0.81–1.39ms / 0 fs / 145 配置读取；
  control.invalidate 后 26–27ms / 328 listDir / 278 readText / 1639 配置读取；
  HTTP GET（60 样本）P50 0.47ms / P95 0.59ms / max 1.04ms；
  HTTP toggle 32.46ms / 328 listDir / 278 readText / 1791 配置读取；
  payload 47,245B（skills 46,705B）；50 台 MCP 配置 20,301B 时热 build p50 2.82ms /
  p95 3.84ms；配置读取恒 145 次/次。
- MCP 16 行×40 工具：describe p50 0.28ms / p95 1.03ms / max 6.83ms；16 次 getAll/次；
  inventory 29,888B；40 工具行 3,413B；外层行 313B。
- 并发 mcp.add：两次写 [alpha]、[beta]，finalDeclared 仅 [beta]（丢更新）。
- watcher 探针：false→true 新增文件 invalidated 增量 0；true→false 仍 +1；
  缺失根创建后 +0。
- 关键源码位置：lib/index.js:322-328（provider name/config getter）、515-526（#walk 配置）、
  789-797（currentConfig stringify）、844-857（syncToggles/syncWatcher）、951（state
  invalidate 事件）；lib/state.js:136-141（configSignature）、178-186（rankCandidates 读
  provider.name）、194（layerCache key 含 revision）、214-355（build）；lib/mcp.js:
  829-860（toolsFor）、966-1019（readLoaderRows）、1168-1201（describe）、1298-1306
  （awaitTools）、2116-2141（apply 捕获）；lib/http.js:116-177（handleApply 双 build）。
- 宿主事实核对：packages/mcp/mcp-client/src/index.ts（Config 字段与 apply await
  connection.ready、startupTimeoutMs/failOnStartupError）；packages/skill/skill/src/index.ts
  （collectCache/revision、listLayerCandidates 逐层调 provider.list、SkillSummary 无 rank）；
  packages/settings/settings/src/index.ts（volatileForm/mutate/write/document-updated）。




