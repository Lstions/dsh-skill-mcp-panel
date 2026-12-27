# 测试策略与验收方案 · dsh-skill-mcp-panel 重构（v1.14.0 基线）

> 维护者：**qa-baseline**（task-5）；共享 Timeline：`tree-47ce26465bbc9c1f` / `tests`。
> 基线采集：**2026-12-26**（Asia/Shanghai），代码版本 **1.14.0**，宿主 **DSH 0.4.0-alpha.1**（`/home/bcat/workspace/deepseek-harness`）。
> 本文档只定义**测试与验收**，不改实现、不改既有测试。所有基线数字都附可复跑命令与原始日志；本轮设计文档（`ui-redesign.md` / `backend-redesign.md` / `frontend-architecture.md`）落地后，如新增可验证需求，按本文档 §8 的证据格式追加映射，不削弱既有门禁。
> **对账状态（2026-12-26 11:06）**：`backend-redesign.md` 与 `frontend-architecture.md` 已落地并入账（见 §10.4：目标数值/测试钩子/允许的测试契约变更）；`ui-redesign.md` 尚待落地，届时按 §10.3 映射。沙箱 `.sandbox/README.md` 已就绪（§7）。

---

## 0. 结论摘要（先看这一页）

1. **基线全绿**：`pnpm test`（= `node test/all.mjs`，环境无 `npm`）**exit 0**、**12.07s**、15 个套件、**1010 条断言 PASS**、0 FAIL、0 SKIP；独立验收 `tests/verify` **13 PASS / 0 FAIL / 1 BLOCKED（f44，环境前提缺失）**、**134/134 断言**。
2. **唯一 BLOCKED 是环境性**：本机 `~/.agents/skills` 是真实目录而非 `~/.hermes/skills` 的符号链接，`f44` 的别名前提不成立。不得把它记成 PASS，也不得因此改判产品失败。
3. **现状的测试强项在后端与契约**：真实 Cordis / 真实 registry / 真实 HTTP / 真实 MCP 子进程 / 真实 `dsh-settings` provider 都有独立证据；关键不变量已有变异自证。
4. **现状的最大缺口在前端真实浏览器**：`ui-page.mjs` 是 **React stub + 虚拟节点树**，不跑真实 DOM/CSS/布局；`test/client.mjs` 只验 bundle 契约。仓库里**没有任何 Playwright/真浏览器自动化**，所以无障碍、暗亮主题、响应式、真实键盘、像素与滚动行为都未被门禁保护。
5. **本轮新增门禁分四层**：L0 既有套件冻结 → L1 逻辑/契约（Node）→ L2 集成（真实 handler/registry/MCP）→ L3 真浏览器（Playwright + Chromium）→ L4 真实 DSH 0.4.0 沙箱 E2E。L0–L2 每个 PR 必跑；L3 每个前端 PR / 合并前必跑；L4 里程碑与交付前必跑。
6. **沙箱只读基线已完成**（`http://100.64.0.9:3090/`，profile `sandbox`）：`GET /skill-mcp-panel/state` **200**、34 技能 / 1 冲突 / 4 MCP、`revision=2` 前后一致；Playwright 打开页面 **0 console error / 0 pageerror / 0 failed request**，亮/暗两主题与 19 行技能组均渲染；只读验证全程未触碰 3080（pid 4415 不变）。
7. **性能基线**：state 真实 handler 60 采样 P95 **0.57ms**（95 技能）；真实树 25 次 P95 **1.3ms**（28 技能）；payload **42,131 B @95 技能**、**60,407 B @200 技能**（合成树）。目标见 §5.3。
8. **已知基线观察（供本轮修复/补测）**：① 浏览器基线里标签页 **ArrowRight 不移动焦点/选择**（无 roving tabindex）；② 死 MCP 行 `broken-fixture` 的 state 只有 `phase=null, toolCount=0`，**没有 error/detail 字段**，界面无从解释失败原因；③ `docs/copy-zh-en.md` 顶部写 141 键、正文写 139 键（程序校验按 141 通过），属文档不一致；④ 沙箱首次进页面会被宿主引导模态（Preview Notice / 开始使用）拦截，E2E 需统一处理。

---

## 1. 基线执行记录（2026-12-26）

### 1.1 环境与依赖

| 项 | 实测值 | 影响 |
|---|---|---|
| Node | `v26.15.0` | 满足 engines `>=20.13` |
| npm | **不存在**（PATH 中只有 `pnpm`） | `npm test` 不可用；等价的 `pnpm test` / `node test/all.mjs` 执行同一 `scripts.test` |
| pnpm | `11.28.5`（`/home/bcat/workspace/deepseek-harness/node_modules/.bin/pnpm`） | 用 `pnpm test` 即可 |
| 插件仓库 | `/home/bcat/workspace/dsh-plugins/dsh-skill-mcp-panel` @ `1.14.0`（HEAD `2c90f50`） | 测试目标 |
| DSH 源码 | `0.4.0-alpha.1`（`/home/bcat/workspace/deepseek-harness`） | `compat-check` / `verify` 通过真实宿主包判定 |
| 主 profile | `~/.dsh/profiles/web` | **只读，绝不修改/重启** |
| 主 GUI 服务 | `127.0.0.1:3080`，pid 4415，`dsh-web.service`；无鉴权 `GET /` 返回 401（密码认证插件） | 全程未触碰（基线前后 pid 一致） |
| 技能根 | `~/.agents/skills`：28 个 SKILL.md（**真实目录**，不是符号链接）；`~/.hermes/skills`：202；`~/.dsh/skills`：不存在 | 决定 `scale` / `f44` / `realtree` 的分母与 BLOCKED |
| Chromium | `/usr/bin/chromium`，v156.0.8078.159 | 浏览器 E2E 可用 |
| Playwright | `1.61.1`，位于 harness pnpm store：`/home/bcat/workspace/deepseek-harness/node_modules/.pnpm/playwright@1.61.1/node_modules/playwright` | 无网络安装依赖；通过绝对路径/glob 解析，不新增 package 依赖 |
| axe-core | pnpm store 中**未找到** | 无障碍优先用 `ariaSnapshot` + 自定义对比度/键盘断言；如需 axe 须先获准落地离线包 |
| 沙箱实例 | `http://100.64.0.9:3090/`，`DSH_HOME=/home/bcat/workspace/dsh-plugins/.sandbox/home`，profile `sandbox`，包装 pid 793737 / 监听 pid 793786；`.sandbox/run/cookie.txt` 可只读访问 | 只读验证已完成（§7.6）；写/重启用例须用同构临时实例 |

### 1.2 全量门禁：`pnpm test`（= `node test/all.mjs`）

```sh
cd /home/bcat/workspace/dsh-plugins/dsh-skill-mcp-panel
pnpm test            # exit 0；WALL_SECONDS=12.070264358
```

原始日志：`/home/bcat/workspace/dsh-plugins/.sandbox/reports/baseline-test.log`；独立套件计时：`baseline-standalone.log`；verify JSON：`baseline-verify.json`。

**汇总行原文**：

```
verify: 13 passed, 0 failed, 1 blocked (of 14)
verify: 134/134 individual assertions passed
ALL SUITES PASSED
SUMMARY suites=15 failed=0 blocked=1 skipped=0     EXIT=0
WALL_SECONDS=12.070264358
```

| # | 套件（`test/all.mjs` 名称 / 文件） | 断言 | 独立耗时 | 状态 |
|---|---|---:|---:|---|
| 1 | package structure（`tests/verify/check-refs.mjs`） | 122 references / 0 broken | <0.1s | PASS |
| 2 | version management（`test/version-check.mjs`） | 21/21 | <0.1s | PASS |
| 3 | host compatibility（`test/compat-check.mjs`） | 17/17 | <0.1s | PASS |
| 4 | provider（`test/run.js`） | 36/36 | 0.11s | PASS |
| 5 | watcher（`test/watch.mjs`） | 7/7 | 1.88s | PASS |
| 6 | settings card / client contract（`test/client.mjs`） | 30/30 | 0.04s | PASS |
| 7 | management page（`test/ui-page.mjs`） | 201/201 | 0.11s | PASS |
| 8 | bundle group + page directory（`test/bundle.mjs`） | 22/22 | <0.1s | PASS |
| 9 | settings namespace（`test/namespace-check.mjs`） | 25/25 | 0.07s | PASS |
| 10 | host toggle（`test/host-toggle.mjs`） | 51/51 | 0.10s | PASS |
| 11 | host state（`test/host-state.mjs`） | 77/77 | 0.14s | PASS |
| 12 | host http（`test/host-http.mjs`） | 49/49 | 0.19s | PASS |
| 13 | host live（`test/host-live.mjs`） | 77/77 | 0.30s | PASS |
| 14 | mcp inventory（`test/mcp-inventory.mjs`） | 312 PASS | 1.68s | PASS |
| 15 | mcp live（`test/mcp-live.mjs`） | 83 PASS | 0.87s | PASS |
| 16 | independent acceptance（`tests/verify/run.mjs`，在 all 内跑两次） | 14 用例 / 134 断言 | 2.93s | **13 PASS, 1 BLOCKED** |

开发套件合计 **1010 PASS**（21+17+36+7+30+201+22+25+51+77+49+77+312+83）；`check-refs` 另行报告 122 引用 0 断链；`realtree` 为 report-only（28 技能 / 5 分类口径 a / 0 冲突）。

### 1.3 独立验收套件 `tests/verify`

`node tests/verify/run.mjs --json` 结果（exit 1，因为 BLOCKED 在默认模式下算非零；`test/all.mjs` 只把 FAIL 计入失败）：

| 用例 | 需求 | 状态 | 断言数 | 说明 |
|---|---|---|---:|---|
| f31 | F3.1 + F3.6 | PASS | 15 | 真实 `skill` 工具拒绝/恢复；SKILL.md md5+mtime+size 不变 |
| f3strategy | F3.1 | PASS | 8 | INERT 击败同层 rival；省略候选会放走名字 |
| f3competitor | F3.1 | PASS | 7 | 存在同层竞争者时关闭仍生效 |
| f3cache | F3.1 缓存失效 | PASS | 9 | 开关后行 payload 翻转（非名字列表），证明 registry 缓存失效 |
| f33 | F3.3 | PASS | 8 | preset 近层覆盖 → `effective=false` + `shadowedBy`，不谎报关闭 |
| f44 | F4.2 + F4.4 | **BLOCKED** | 0 | `/home/bcat/.agents/skills` 不是指向 `~/.hermes/skills` 的符号链接，别名前提不存在 |
| f63 | F6.3 | PASS | 10 | 死 server 非 applied；活 fixture 真的注册工具；删除后工具消失 |
| f68 | F6.8 + F6.9 | PASS | 27 | 导入解析、sse 拒绝、预览不写盘、名称必填、备注、一次写入、逐条结果、不覆盖 |
| scale | F1 + F4 | PASS | 3 | 真实分母：201 原始 SKILL.md → 95 技能 / 35 分类（b）/ 0 冲突；别名前提同样不成立 |
| n4 | N4 | PASS | 12 | 跨源 403、3 种非 JSON 403、同源 JSON 200、GET 无 canary、掩码在且写回保真 |
| n4nested | N4 + F8.3 | PASS | 10 | 嵌套密钥全深度掩码；`maskDeep` 保留非密钥字段；manager 中间面泄漏已记录 |
| degrade | N6 | PASS | 9 | 缺 pluginManager / settings / MCP 包时读成功、能力如实声明 |
| perf | N5 | PASS | 3 | 95 技能真实 handler：60 采样（预热 10）P50 0.16ms / P95 0.57ms / max 2.46ms；payload 含 95 技能 |
| mutation | §5.3 | PASS | 13 | 变异自证：F3.6 门禁红、嵌套掩码门禁红，恢复后 md5/size/mtime 全等 |

**f44 的 BLOCKED 不是产品失败**：`tests/verify/cases/f44.mjs` 明确要求真实符号链接别名；本机没有该前提。修复路径只有两条（任选其一，均需记录）：(a) 在 QA 专用夹具里创建别名对并改由环境变量 `SKILL_MCP_PANEL_ALIAS_ROOT` 指向（**不得**改用户真实目录）；(b) 保持 BLOCKED 并在每次验收报告写明环境原因。**不得**为了变绿而删除断言。

### 1.4 独立运行（按 README 逐条执行）

`baseline-standalone.log` 记录每条命令的退出码与耗时（均独立跑、非门禁包装）：

```
test/run.js 0 0.11s | test/watch.mjs 0 1.88s | test/client.mjs 0 0.04s | test/ui-page.mjs 0 0.11s
test/namespace-check.mjs 0 0.07s | test/realtree.mjs 0 0.06s | test/host-toggle.mjs 0 0.10s
test/host-state.mjs 0 0.14s | test/host-http.mjs 0 0.19s | test/host-live.mjs 0 0.30s
test/mcp-inventory.mjs 0 1.68s | test/mcp-live.mjs 0 0.87s
tests/verify/run.mjs 1 2.93s   # exit 1 = 1 个 BLOCKED；--json 同
```

### 1.5 基线限制与观察（逐条记录，不允许静默忽略）

| # | 现象 | 根因/判定 | 处置 |
|---|---|---|---|
| 1 | `npm test` → `npm: 未找到命令` | 环境未安装 npm（exit 127） | 用 `pnpm test` 或 `node test/all.mjs`；验收命令写成两者等价 |
| 2 | `f44` BLOCKED | 本机技能根不是符号链接别名 | 见 §1.3 的两条路径；验收报告必须写明 |
| 3 | `scale` 报 95 技能 / 35 分类 / 0 冲突，`realtree` 报 28 / 5 | 口径不同：scale 用 3 根（`.agents` + `.hermes` + `.dsh`），realtree 只用 `.agents`；`.dsh/skills` 不存在产生 1 条 root error | 引用数字必须带命令行与口径；**不要引用历史 139/135/24** |
| 4 | `test/all.mjs` 不进 `test/deployment.mjs` | 它是**库模块**（导出 `profileDirs()` 等），不是断言套件；其余未在 all.mjs 中直接列出的文件是 helper / fixture / probe | 已核对：没有遗漏的断言套件 |
| 5 | `docs/copy-zh-en.md` 顶部 141 键 vs 正文 139 键 | 文档文字漂移；`ui-page.mjs` 的键集合/计数断言仍按实际 141 通过 | 重构时统一文案与计数；i18n 门禁以程序比较为准 |
| 6 | 主 GUI `GET /` 返回 401 | 主实例装了密码认证插件 | 只读确认，未尝试绕过、未触碰 |
| 7 | 沙箱 `.sandbox/README.md` 验证时尚不存在 | 11:06 已就绪（sandbox 维护，约 15KB：访问/鉴权/启停/配置/已知限制/基线证据） | 只读验证仍按当时实例与 cookie 完成（§7.6）；§7.1/§7.6 已按其内容核对；未执行其 start/stop 脚本、未重启实例 |
| 8 | 浏览器首次进入有宿主引导模态 | Preview Notice / 开始使用 | 不影响产品结论；E2E 需先关闭（`aria-label=关闭`）再操作 |

---

## 2. 现有测试保护矩阵

### 2.1 需求 → 测试 → 关键不变量

| 需求 | 主要保护测试 | 断言/用例 | 关键不变量（改坏必须红） |
|---|---|---|---|
| F1 分层多根发现 | `run.js`；`verify scale`；`host-live` 真实树 | 36/36；scale 3；host-live 77 | 深度发现、隐藏目录、不进入技能目录、realpath 去重、真实分母等于 SKILL.md 数 |
| F2 技能清单 | `host-state`；`host-http`；`ui-page`；`host-live` | 77；49；201；77 | 条目字段、数量与 registry 一致、路径存在、搜索/根筛选、计数随筛选变化 |
| F3.1/F3.2 开关 | `host-toggle`；`f31`；`f3strategy`；`f3competitor`；`f3cache`；`host-live` | 51；15；8；7；9；77 | **INERT 赢名**而非省略；`get()` undefined；`list().filter(modelInvocable)` 不含；缓存失效；开回等价 |
| F3.3 近层/他 provider 抢占 | `f33`；`host-toggle`；`ui-page` | 8；51；201 | `effective=false` + `shadowedBy`；界面文案区分「已关闭」与「仍未生效」 |
| F3.4 持久化 | `host-live`（设置写入）；`mcp-live` 重启恢复；`host-http` revision | 77；83；49 | 开关写入 settings 命名空间；重启后仍在（真实重启 E2E 待补） |
| F3.5 批量 | `host-http`（空批/批量语义）；`mcp-inventory` batch | 49；312 | 一批一次写入、逐条结果有序 |
| F3.6 不改文件 | `f31`；`host-live`；`mutation` | 15；77；13 | SKILL.md md5 + mtime + size 全等；变异后门禁必须红 |
| F3.7 同层竞争 | `f3competitor`；`f3strategy`；`mutation` | 7；8；13 | 同层 rival 存在时关闭仍生效（INERT）；改成 OMIT 必须红 |
| F4 冲突 | `host-state`；`f44`；`ui-page`；`verify scale` | 77；BLOCKED；201；3 | winner/loser 与真实 registry 一致；别名不冲突；空态有文案；策略说明 |
| F5.1/F5.2 MCP 清单 | `mcp-inventory`；`mcp-live`；`host-state`；`ui-page` | 312；83；77；201 | 外部行 `declared=false`；工具数来自真实 `ctx.tools`；masked secret 只显示掩码；note 展示 |
| F5.3/F5.5 三态开关 | `ui-page`；`host-http`；`mcp-inventory`；`mcp-live` | 201；49；312；83 | `applied`/`restart-required`/`refused` 文案互不混淆；不可寻址/禁用给出原因；不谎报成功 |
| F6.1–F6.7 增改删/重连/持久 | `mcp-inventory`；`mcp-live`；`host-live` | 312；83；77 | 真 stdio 子进程挂载、tool 注册/消失、旧实例 dispose、失败如实 `restart-required`、删除清理 |
| F6.8/F6.9 JSON 导入 | `mcp-inventory`；`mcp-live`；`f68`；`ui-page` | 312；83；27；201 | 解析按作者原意、sse 拒绝、逐条结果、一次写入、名称必填、备注语义、成功清表单/拒绝留输入 |
| F6.10 命令预检 | `mcp-inventory`；`mcp-live`；`f63` | 312；83；10 | 不可执行命令在写盘前 `refused`；禁用条目豁免；失败 detail 带 cause 链 |
| F6.11 凭据模板 | `mcp-inventory`；`ui-page` | 312；201 | 模板原样保存 + `expandTemplates`；未配置/语法错 `refused` 且不写盘；模板不掩码、真秘密掩码 |
| F6.12 bundle/页面目录/侧边栏 | `bundle`；`client`；`ui-page` | 22；30；201 | group patch 三组件；页面注册表 order/disposer；5 个 slot；entryMode 写 `config.set` 并即时挂/卸；空目录仍可达 |
| F6.13 行级操作/滚动 | `ui-page`；沙箱基线（真实浏览器） | 201；§7.6 | 行头常显编辑/删除/展开；编辑让位；工具列表独立限高滚动；页面自身是滚动容器 |
| F6.14 重新注册工具 | `mcp-inventory`；`mcp-live`；`ui-page` | 312；83；201 | 启用行才提供；声明行 dispose→mount 仅一份工具；外层行 `fiber.restart()`；零工具不是失败；走 `mcp.reregister` |
| F7 发现配置 | `ui-page`；`host-state`；`host-live`；`watch` | 201；77；77；7 | 10 个字段可编辑、draft-then-commit、bool/select 即时写、Reset=`config.unset`、只读禁用 |
| F8 错误/重试 | `ui-page`；`host-state`；`host-http` | 201；77；49 | 失败可读 + Retry；409 自动刷新 revision 重试一次；无白屏；unsupported state version 拒绝 |
| N1 双语 | `ui-page`；`client` | 201；30 | zh/en 键集合完全相等；文案表与实现键集合相等；键数一致；中文真实渲染；无空值/占位残留 |
| N2 视觉 | `client`（部分）；**真实浏览器缺口** | 30 | 当前只静态查 CSS 类与 token 字符串；亮/暗、对比度、布局、折叠 aria 未在真 DOM 验证 |
| N3 不依赖 loopback | `ui-page`；`n4` | 201；12 | 页面渲染与开关**不读 settingsScope**；数据只走自有 HTTP 通道 |
| N4 安全 | `n4`；`n4nested`；`host-state`；`host-http`；`mcp-inventory`；`mutation` | 12；10；77；49；312；13 | 同源+JSON 写门禁；GET 无 canary；深度掩码；掩码写回保真；`describe()` 中间面风险仅记录 |
| N5 性能 | `verify perf`；`host-live`；`host-state` 缓存节 | 3；77；77 | 真实 handler P95<500ms + payload 非空转；热构建不再扫描目录/读文件；invalidate 后重扫 |
| N6 兼容/降级 | `degrade`；`namespace-check`；`compat-check`；`ui-page` | 9；25；17；201 | 缺服务不崩且如实声明；真实 settings provider 的 volatile；peer 范围由宿主判定；缺客户端/管理器文案 |
| 契约/安全/版本 | `check-refs`；`version-check`；`client` | 122；21；30 | 引用全解析；CHANGELOG/README/版本唯一；bundle 只 require react、id=包名、inject 不声明缺失服务 |

### 2.2 不可退化的红线（P0，任何重构都必须保持）

1. **F3.1 抑制策略 = INERT 赢名**：`list()` 仍含被禁用名，`modelInvocable=false`、`userInvocable=false`、`get()` undefined；同层 rival 存在仍生效；禁止退回 OMIT。
2. **F3.6 文件零改动**：任何开关路径都不得写 SKILL.md 或改 mtime；三条证据（md5/mtime/size）必须全等；变异自证保持可红。
3. **缓存失效链**：开关后 registry 的 collect cache 必须失效，`f3cache` 行 payload 翻转；`state.invalidate()` 必须触发重扫。
4. **F3.3 诚实**：近层覆盖/被别 provider 抢占时 `effective=false` 且 `shadowedBy` 指明来源；界面不得显示为已关闭。
5. **三态措辞**：`restart-required` 绝不显示/描述为 `applied`；`refused` 带原因；`unchanged` 不写盘。
6. **写门禁与并发**：同源 + `application/json` 才可写；跨源/非 JSON 403；过期 `revision` 409 refused 且不写脏；空白/未知 op 拒绝不写。
7. **密钥**：响应任意深度不含真秘密；模板 `${credential:NAME}` 不掩码；掩码写回保留真值；`describe()` 直接消费者风险不得扩大（建议在 manager 也 `maskDeep`）。
8. **MCP 生命周期**：死 server 不 applied；工具数来自 `ctx.tools`；remove/configure 后旧实例工具消失；禁用行不连接；重注册后同 serverName 仅一份；外层行不重写组合文件。
9. **导入/预检/凭据**：名称必填不自动生成；sse 拒绝；一次写入；逐条结果；无效命令/未配置凭据/非法模板在写盘前 refused；已声明同名不覆盖。
10. **入口与页面**：bundle group 三组件、页面目录动态、`plugins.tab`/`plugins.detail.section`/`main`+`sidebar.panellist`/旧 `settings.plugins.tab` 契约不丢；无侧边栏槽位能降级；详情页组件不能渲染崩溃。
11. **N3 数据通道**：页面不读 `settingsScope`；`settingsScope` 不可用时仍能读状态并写入。
12. **bundle 自包含**：`window.__ModuleLoader__.load` 格式、id=包名、无静态 import/相对 require、只 require react、inject 只声明可用服务。
13. **版本与文档门禁**：CHANGELOG 当前版本唯一、README Versioning 与引用版本一致、包引用全解析。
14. **依赖解析真实**：依赖/模块路径变更必须通过 `check-refs` 与真实宿主 import；不能用 stub 掩盖。

### 2.3 覆盖缺口（本轮必须新增或加强）

| # | 缺口 | 现状 | 本轮目标 |
|---|---|---|---|
| G-1 | 真实浏览器 DOM/CSS/布局 | `ui-page.mjs` 用 React stub + 虚拟节点；`client.mjs` 只验 bundle | Playwright + Chromium 真实页面：交互、布局、滚动、主题、键盘 |
| G-2 | 无障碍 | 仅少数字属性断言（aria-expanded/aria-label）；无键盘、焦点、对比度、ARIA 关系、axe | §4.3 全量清单 + `ariaSnapshot` + 对比度计算 + 键盘用例 |
| G-3 | 暗/亮主题 | 仅静态 token 字符串检查；无真实渲染/对比度 | §4.5 双主题 computed style、对比度、截图证据、切换即时性 |
| G-4 | 响应式 | 沙箱验收 §13.5 自述「移动端未验证」 | §4.6 视口矩阵 + 溢出/可达性/滚动断言 |
| G-5 | i18n 深度 | 键集合相等 + 2 条中文渲染；无硬编码英文扫描、占位符参数、复数 | §4.4 硬编码扫描、占位符对齐、运行时切换、长文案溢出 |
| G-6 | 前端性能 | 无渲染指标；139/200 技能未测 | §4.7 首屏/展开/搜索/开关反馈/长任务/内存 |
| G-7 | 后端 payload/扫描次数上限 | 只有「热构建不重扫」与 P95<500ms；无 payload 字节预算、无每请求扫描计数 | §5.1/§5.2 明确字节预算与扫描计数门禁 |
| G-8 | 故障注入 | 只有缺服务 + 死 server；无超时、网络异常、损坏 JSON、超大体、并发、watcher 风暴、权限错误 | §6 完整矩阵与注入方式 |
| G-9 | 真浏览器 E2E | 仓库内没有；只用人工/一次性脚本 | §7 Playwright E2E 套件与真实沙箱基线 |
| G-10 | 跨重启/并发 | F3.4/F6.6 只有部分单进程证据；双标签页冲突未测 | 真实重启 E2E（一次性实例）+ 并发 apply 用例 |
| G-11 | 安全前端 | 无 DOM XSS/转义测试；无秘密出现在 DOM/截图检查 | §4.8 canary 与转义用例 |
| G-12 | 外部 MCP 行真实宿主 | 本机 profile 无外部行，只有进程内证据 | 沙箱/夹具构造外部行并活体验证 |
| G-13 | 非 loopback 页面 | 平台禁止 `dsh web --host` 非回环（历史结论） | 保持「settingsScope 不可用」单测 + 真实浏览器注入不可用状态；**不谎称**非回环已活体验证 |

---

## 3. 测试分层与门禁策略

| 层 | 运行环境 | 范围 | 何时必跑 | 入口 |
|---|---|---|---|---|
| **L0** 冻结回归 | Node，无浏览器 | 现有 15 套件 + `tests/verify`（含变异自证） | 每个 PR / 每次合并前 | `pnpm test`（= `node test/all.mjs`） |
| **L1** 逻辑/契约 | Node | 新增纯函数、状态归一、错误模型、locale 键集合、payload 裁剪 | 每个 PR | `node test/*.mjs` 新套件，并入 `all.mjs` |
| **L2** 集成 | Node + 真实 handler/registry/fs/MCP 子进程 | state/apply 并发、缓存扫描次数、超时/降级、导入/预检、MCP 生命周期 | 每个后端 PR | `node test/host-*.mjs`、`mcp-*.mjs`、`tests/verify/run.mjs` |
| **L3** 真浏览器 | Playwright 1.61.1 + `/usr/bin/chromium`（headless） | 真实 UI 交互、a11y、主题、响应式、i18n、前端性能、错误/重试 | 每个前端 PR / 合并前 | `node test/e2e/run.mjs --fixture`（L3 夹具） |
| **L4** 真实 DSH 0.4.0 沙箱 E2E | 真实实例 + Chromium | 入口、开关、MCP 增改删/重注册、持久化、错误注入、真实规模 | 里程碑 / 交付前 / 发布前 | `node test/e2e/run.mjs --base-url ...` + 只读基线 |

**门禁规则**：

- **PASS / FAIL / BLOCKED / SKIP 四态**沿用现有语义：BLOCKED 只允许是**已核实的环境前提缺失**（如本机 f44），并在报告里点名；SKIP 一律视为未验证、不得计入通过；新增套件不得出现「空转的绿」（断言前先验证夹具非空）。
- **不得删除/弱化既有断言**来变绿；若重构确实改变合同，必须有新的需求依据 + 变异证明新断言能红 + 记录在 acceptance 附录，旧用例只能被**更严格**的用例替换。
- 每个新门禁至少有一条**变异自证**（改坏 → 断言级红 → 恢复后哈希一致），沿用 `tests/verify/cases/mutation.mjs` 的三原则：先确认锚点命中 1 次、变异后模块可加载、红必须是断言而非加载错误。
- L3/L4 失败允许重试 **1 次**，但必须保存两次的 trace 并标注环境原因；重试后通过只能记「flake」，不能抹掉首次失败证据。

### 3.1 既有测试的契约变更控制（与 frontend-architecture §11.2 / §15.3 对账）

本轮前端重构**允许且仅允许**下列已登记的既有测试改动（每项必须在 PR 里逐条列出、附基线前后证据，不得顺手改其它断言）；除此之外，既有 `test/*.mjs` 断言保持原样：

| 允许变更 | 依据 | QA 要求 |
|---|---|---|
| `test/ui-page.mjs` 取键方式（源码截取 → import 源码字典或兼容 esbuild 的 `var`/模块） | 前端架构 §11.2；字典拆分/构建 | 键集合/计数/文案表等价断言不得减少；抽取方式改变后仍验证 zh/en 键集合相等与计数 |
| `test/ui-page.mjs` 假 React 运行时扩展（class 错误边界、`useSyncExternalStore`、Fragment、cleanup） | 新架构（store 订阅/错误边界） | 只加能力不改业务断言；新增错误边界 fallback/Retry 用例 |
| switch 选择器/事件（`input`+onChange → `button role=switch`+onClick）：用辅助函数兼容两者 | ui-designer 决策（Host Switch 视觉） | 断言必须覆盖 `aria-checked` 真/假、`Space`/`Enter` 切换、pending 时 `aria-busy`/禁用；配置布尔仍是 input，其分支仍测 |
| MCP 行展开文案 `Expand group` → `Show details`（mcp.expand / mcp.collapse） | 前端架构 §11.2/§15.3-6 | 技能分组仍 `Expand group`；aria-label 带服务器名；同步 zh/en 与文案表 |
| MCP 删除改为两步行内确认（首点不发请求、第二击才发 `mcp.remove`、Cancel/Esc 取消并还原焦点） | ui-designer 决策 + 前端架构 §15.3-7 | 首点不发请求断言；焦点与 Esc 断言；不引入 `window.confirm` |
| 顶部页面 tabs 仍恰好 2 个 `role=tab` / 2 个 `role=tabpanel`；Skills 子导航优先 `role=group` + `aria-pressed`（不占用 role=tab） | 前端架构 §15.3-1 | 若最终采用导航 role=tab，必须 lead/QA 批准并同步改 1b/1d 与新增测试；不得悄悄增加/减少 tab 计数 |
| 配置/冲突面板默认隐藏但保持挂载（或改为先点子导航） | 前端架构 §15.3-8 | 若改条件挂载，必须改 14–17 并新增「点子导航后可见」断言；旧断言不得直接删 |
| `skills.count` 单复数（是否修 `1 skills`） | 前端架构 §15.3-9（暂保留） | 若保留：在 I18N-06 记录为 known deviation、不作为新缺陷；若修复：文案、zh/en、copy 表与 ui-page 第 752 行断言同步改 |
| 工具计数 head（`2 tools`/`No tools` 保留或改 showing） | 前端架构 §15.3-4 | 若改文案需同步 ui-page 第 687–688 行并保留「零工具/有工具」可读性断言 |
| 新增单测（i18n-keys、selectors/api 纯函数、构建后 bundle 检查等）并入 `test/all.mjs` | 前端架构 §11.1/§11.2 | 新套件纳入默认门禁；断言前验证非空；不得仅 SKIP |
| `docs/copy-zh-en.md` 141/139 计数统一为最终键数 | 既有缺陷 + 新键 | 程序比较通过；文案表与实现键集合相等 |
| `test/client.mjs` 保持不变（可加可选断言） | 前端架构 §11.2 | 仍要求 1 个 style 标签、5 槽位、inject、只 require react、id 正确、无静态 import/相对 require；若新增 `data-skn-*`/`__test` 导出不得暴露秘密或全量 state 到 window |

**硬性规则**：任何测试改动都要在验收证据里给「改前断言数 → 改后断言数 + 新增/变更摘要」；断言总数不得下降；不得用放宽比较（如弱化 exact 为 includes）来换取绿灯；每个被替换的旧断言必须由更严格或等价的新断言覆盖并有变异自证（可复用 `mutation` 模式）。

---


## 4. 前端测试方案（新增）

### 4.1 测试基础设施（不改产品依赖）

- **目录**：新增 `test/e2e/`（Playwright 驱动、夹具/辅助、用例），`test/e2e/run.mjs` 为入口；`package.json` 增加 `test:e2e` 脚本但**不**把 L3/L4 塞进默认 `npm test`（默认门禁保持 12s 左右、无浏览器）。L3 合并前由 QA/CI 显式执行。
- **Playwright 解析**：按 `tests/verify/lib/real-harness.mjs` 的 glob 思路，在 `DSH_PLAYWRIGHT_PATH` 或 `/home/bcat/workspace/deepseek-harness/node_modules/.pnpm/playwright@*/node_modules/playwright` 中定位；`executablePath = process.env.DSH_CHROMIUM_PATH ?? '/usr/bin/chromium'`；`--no-sandbox`；headless 默认。不要 `npm install playwright`。
- **L3 夹具模式**：不依赖沙箱，用一个最小 HTML 页 + 产品 `lib/client.js` + 模拟 `window.__ModuleLoader__`/slots/locale/theme 注入，起本地静态服务（127.0.0.1 临时端口）复现页面。这样前端用例确定性高、可离线、可每次 PR 跑；真实宿主行为由 L4 兜底。
- **L4 真实模式**：使用沙箱/同构一次性实例（§7）。鉴权用 cookie jar 转 Playwright cookies（值只在内存/环境变量中出现，不写日志/截图）；签名 URL 做一次性登录。
- **等待策略**：禁止 `sleep` 作为主等待；waitForResponse（`/skill-mcp-panel/state` | `/apply`）、locator 轮询、ARIA 定位。仅动画/主题切换允许极短 `waitForTimeout` 并注明。
- **选择器**：优先 `getByRole` + 可访问名；其余用 `skill-mcp-panel-*` / `skn-page-tab-*` / `data-testid`（若新增），**禁止**绑定宿主 hash 类名（如 `KuwjJW_*`）；布局/滚动断言可用 `skn_*` 稳定类名或结构语义。范围限定在管理页 root（`role=tabpanel` 或 `#skn-page-*`），避免命中侧边栏「更多」等宿主 `aria-expanded`。优先使用 frontend-architecture §10.3 的稳定钩子：`data-skn-root` / `data-skn-surface` / `data-skn-state` / `data-skn-revision` / `data-skn-writable` / `data-skn-page` / `data-skn-skill` / `data-skn-skill-state` / `data-skn-server` / `data-skn-phase` / `data-skn-tool-count` / `data-skn-notice` / `data-skn-error-boundary` 等（仅 DOM 标记；**不得**把 secret 或全量 state 挂到 window）；选择器同时以 role/aria 为准，避免只依赖 data 属性而漏测无障碍语义。
- **引导模态**：统一 helper `dismissHostModals(page)`：等待页面稳定，若存在 `button[aria-label=关闭]` / `Continue` 则关闭（最多 3 轮）；再执行用例。
- **产物**：`.sandbox/reports/e2e/<run-id>/` 下：`summary.json`（每用例状态/耗时/错误）、失败截图、关键流程截图（亮/暗/视口矩阵）、失败 trace（`trace: on-first-retry` 或关键流程 `retain-on-failure`）、console/network 日志（token 脱敏）。
- **夹具数据**：`test/e2e/fixtures/` 生成 4–10 技能 + 1 冲突的小树；性能夹具生成 200 技能 / 20 类 / 20 MCP（每台 50–200 工具）；MCP 用 `test/mcp-fixture-server.mjs` 扩展模式（正常、`--exit-after`、`--hang`、`--garbage`、`--slow`、零工具、200 工具）。

### 4.2 交互测试清单（L3 + L4）

| 编号 | 场景 | 断言要点 | 层 |
|---|---|---|---|
| UI-01 | 入口与标签页 | 侧边栏「技能与 MCP」点击打开；`tablist` 两个 tab（技能/MCP）；点击/键盘切换后 `aria-selected`、可见面板正确；默认选中技能 | L3/L4 |
| UI-02 | 入口位置 | 页面内「入口位置」切到「仅插件页」发出 `config.set entryMode=settings`；侧边栏行即时消失；切回即时恢复；刷新后保持 | L3/L4 |
| UI-03 | 页面目录动态 | 页面组件被禁（`pages=[]`）时无标签、有说明、入口开关仍可操作；单页时只渲染一个 tab | L3 |
| UI-04 | 技能分组折叠 | 默认全部收起且不渲染技能行（DOM 计数为 0）；点击组头只展开该组、`aria-expanded` 同步；重复点击收起 | L3/L4 |
| UI-05 | 搜索 | 输入按名称/描述过滤；计数随筛选更新（1 skill 语法正确）；无匹配空态；清空恢复；输入不触发网络写 | L3/L4 |
| UI-06 | 根目录筛选 | 选择某 root 只显示该 root；全部恢复；与搜索组合过滤 | L3/L4 |
| UI-07 | 开关技能（正常） | 点击 switch → 发出 `skill.toggle` + 同源 JSON + 正确 revision；行状态更新；成功提示可读；不误改其它技能；请求期间控件禁用防重入 | L3/L4 |
| UI-08 | 开关技能（409） | 过期 revision 409 → 自动重新 GET state → 用新 revision 重试一次；仍失败则显示错误 + Retry；不显示成功 | L3/L4 |
| UI-09 | 开关技能（失败） | apply 返回 refused/500/网络错误 → 控件回滚到真实状态 + 可读错误 + Retry；无静默成功、无白屏 | L3 |
| UI-10 | shadowed 行 | `effective=false` 行显示「已隐藏但仍由 X 提供」+ 原因；不得与真正关闭同文案；仍提供操作（可再开） | L3/L4 |
| UI-11 | 批量操作（若本轮提供） | 全选/组级开关一次写入、逐条结果、部分失败不掩盖其余成功 | L3/L4 |
| UI-12 | 冲突分区 | 名称/winner/loser/path/provider/policy/resolvable 全部可读；空态文案；长路径不撑破布局（换行/title/展开） | L3/L4 |
| UI-13 | MCP 列表行 | 服务器名称/transport/目标/启用状态/工具数/note/掩码显示；外层行标「外部配置」不可编辑删除；不可寻址行给出原因；行头常显编辑/删除/展开/重注册（带服务器名的 aria-label） | L3/L4 |
| UI-14 | MCP 展开与长列表 | 展开显示工具列表；工具列表独立限高（≤300px）滚动；页面自身滚动容器可滚（120 工具时 `scrollHeight>clientHeight` 且 `scrollTop` 可动） | L3/L4 |
| UI-15 | MCP 新增 | 名称必填（空禁用）；名称模式校验；transport 切换字段（stdio command/args/env/cwd；HTTP url/headers）；提交发 `mcp.add`，成功关闭清空/失败保留输入；禁用/非法给可读原因 | L3/L4 |
| UI-16 | MCP 导入 JSON | 单一表单（文档+名称+备注）；空文档/空名称禁用；文本**原样**转发；成功关闭清空；refused 保留输入并显示原因（如 command not on PATH）；多台文档提示逐台导入 | L3/L4 |
| UI-17 | 行内编辑 | 编辑表单出现在行头下、只读区隐藏；HTTP 行预填完整 URL 与 headers；凭据模板原样显示不掩码；保存发 `mcp.configure`；取消还原 | L3/L4 |
| UI-18 | 删除/重注册 | 不展开直接删除 → `mcp.remove`；重注册 → `mcp.reregister` 并展示 host detail；禁用行无重注册；外层行有重注册；pending 时防重入 | L3/L4 |
| UI-19 | 三态反馈 | 成功/`restart-required`/`refused` 文案与 `role=status`/`alert` 分离；`restart-required` 不含 "Applied"/"已生效" 字样；重复操作幂等 | L3/L4 |
| UI-20 | 配置编辑 | 10 个字段存在并可编辑；文本字段 draft-then-commit（输入不写，失焦/回车写）；checkbox/select 立即写；Reset 写 `config.unset`；只读部署禁用控件并说明；写到 `/apply` 且带 revision | L3/L4 |
| UI-21 | 错误/重试 | GET 500/503/非法 JSON/HTML/网络断开 → 可读错误 + Retry；重试恢复；loading 态可见；版本不支持提示；无白屏/无限转圈 | L3/L4 |
| UI-22 | 空态 | 无技能/无冲突/无 MCP/无页面/无工具 各有独立文案，不显示空卡片壳 | L3/L4 |
| UI-23 | 详情页与旧入口 | `plugins.detail.section` 单独渲染不抛错；`plugins.tab` 入口可用；旧 `settings.plugins.tab` 仍在旧宿主可挂；其它插件详情页不渲染本插件区块 | L3 |
| UI-24 | 刷新与状态一致 | 点刷新重新 GET 并更新；切换 tab 后状态保留；操作后不必刷新页面即一致（或明确提示需刷新） | L3/L4 |
| UI-25 | 双标签页并发 | 两个页面同时操作：旧 revision 方 409 → 刷新重试，不覆盖对方写入；最终状态与最后一写一致 | L3/L4 |

### 4.3 无障碍测试清单（L3/L4）

| 编号 | 项 | 断言方式 |
|---|---|---|
| A11Y-01 | 语义结构 | 页面标题/分区标题层级；`tablist`/`tab`/`tabpanel` 且 `aria-controls`/`aria-labelledby` 关联；按钮均有可访问名；图标按钮 aria-label 含对象名 |
| A11Y-02 | 标签页键盘 | 焦点在 tab 上 `ArrowLeft/Right` 移动并选择、`Home/End` 到首尾、roving `tabindex`；`Enter/Space` 激活；**当前基线 ArrowRight 不移动，必须从红转绿** |
| A11Y-03 | 开关 | `role=switch`（或原生 checkbox + role）在 a11y 树中暴露 `checked`（用 `ariaSnapshot` 或 getByRole checked 过滤）；`Space` 切换；名称含技能/服务器名 |
| A11Y-04 | 折叠组 | 组头为按钮，`aria-expanded` 真/假同步，`aria-controls` 指向内容区；键盘 `Enter/Space` 展开收起 |
| A11Y-05 | 表单 | 每个 input/select/textarea 有 label（`<label for>` 或 aria-label/aria-labelledby）；错误字段 `aria-invalid` + `aria-describedby` 指向错误文本；必填有提示 |
| A11Y-06 | 状态播报 | 成功/失败/加载用 `role=status`（polite）或 `role=alert`；写结果在 `aria-live` 区域；`restart-required` 与成功播报不同 |
| A11Y-07 | 焦点管理 | 无键盘陷阱；Tab 顺序符合视觉；操作后焦点不丢（删除行后回到列表/下一行；展开后焦点留在组头）；模态（如有）焦点进入/返回与 Esc 关闭 |
| A11Y-08 | 焦点可见 | 所有交互元素 `:focus-visible` 可见（outline 或等价）；不得 `outline:none` 且无替代 |
| A11Y-09 | 对比度 | 文字 ≥4.5:1（大文本 ≥3:1）、UI 控件/边框 ≥3:1，亮/暗双主题；禁用态可识别；计算 `getComputedStyle` 颜色（含 token 解析后 rgb） |
| A11Y-10 | 非颜色编码 | 状态（启用/关闭/失败/警告/重启生效）同时有文字或图标，不能只靠颜色 |
| A11Y-11 | 缩放/重排 | 200% 缩放（等效 720px 宽）/ 320 CSS px 视口无内容丢失、无水平滚动、无截断关键操作 |
| A11Y-12 | 动效 | `prefers-reduced-motion: reduce` 下无必要动画或动画关闭；无不闪烁/自动播放 |
| A11Y-13 | 屏幕阅读器快照 | 关键页面状态输出 `ariaSnapshot` 并断言（tablist/tab/switch/button/状态区域），作为回归快照（允许有意更新，不可静默丢节点） |
| A11Y-14 | 自动检查 | 若获准引入离线 axe-core（优先 vendored 文件，不联网安装），对主要状态扫描 critical/serious = 0；未引入前用上述清单 + 自写对比度/结构检查，**不得**声称 axe 已跑 |

### 4.4 i18n 测试清单（L1 + L3）

| 编号 | 项 | 断言/方法 |
|---|---|---|
| I18N-01 | 键集合 | `zh`/`en` 键集合完全相等、无空值、无键名当占位（已有 `ui-page` 201 项维持）；新增键必须成对出现 |
| I18N-02 | 文案表同步 | `docs/copy-zh-en.md` 列表与实现键集合相等、计数文字与实现一致（修正 141/139 漂移）；数值用程序比较，不手写 |
| I18N-03 | 无硬编码英文 | 用从 bundle 提取的 UI 字符串（或可控渲染扫描）检查：中文 locale 下可见文本中不得出现未本地化的英文句子词表（允许品牌/技术名词白名单：MCP、JSON、DSH、HTTP、URL、stdio、SKILL.md 等）；对源代码禁止直接字面量用户文案（`t()` 之外） |
| I18N-04 | 运行时切换 | 不刷新页面切 zh↔en，标题、按钮、分组名、状态、错误、aria-label、placeholder、title 全部切换；无混排残留 |
| I18N-05 | 占位符对齐 | 每个 `t(key, params)` 的占位集合与 zh/en 两语完全一致；渲染后不残留 `{name}`/`{count}`/`{reason}`；缺参/多参有测试 |
| I18N-06 | 复数与语法 | 目标：英文 1 skill / N skills、中文「共 N 个技能」、错误/状态无 "1 skills"、插值不丢。**现状与设计决定（frontend-architecture §15.3-9）暂保留 `1 skills` 文案契约**：保留期在验收记为 known deviation，不当作新缺陷；若本轮修复，必须同步改文案/zh/en/copy 表/ui-page 第 752 行断言并补单数测试 |
| I18N-07 | 长文案与窄布局 | zh/en 最长文案在 390px / 320px 视口不截断关键按钮、不溢出；tab 标签、MCP 按钮、错误文案换行正常 |
| I18N-08 | 宿主原文与本地化包装 | host detail（英文）显示在引用/代码样式块中并保留原文，外层说明本地化；不得把宿主英文伪装成本地化成功文案 |
| I18N-09 | 未知键回退 | 缺失键不崩溃、不显示 raw key 或 `undefined`（走已定义回退并记录） |

### 4.5 暗/亮主题测试清单（L3/L4）

- **机制事实（DSH 0.4.0）**：主题偏好持久化在宿主设置；`body[data-ds-dark-theme]` 标记暗色；token 以 CSS 自定义属性写在 `body` 内联样式；`data-ds-theme-source` 在 `html` 上（`system`/`dark`/`light`）；系统模式跟随 `prefers-color-scheme`。E2E 在 `system` 下用 `page.emulateMedia({ colorScheme })`，固定主题用宿主 Settings/Appearance（或 `/theme dark|light` 命令，若可用）真实切换。

| 编号 | 项 | 断言 |
|---|---|---|
| THEME-01 | token 静态门禁 | `lib/client.js`（及拆分后的源码/样式）中禁止硬编码 `#hex`/`rgb()`/`hsl()` 颜色（透明/currentColor/inherit 白名单）；只用 `--dsw-alias-*` / `--dsw-radius-*` 等宿主 token；未知 token 在浏览器中 computed 为空即红 |
| THEME-02 | 双主题渲染 | 亮/暗下关键元素获得非空颜色；`body` 背景/文本对比度 ≥4.5:1；卡片/边框/输入/按钮/徽章/错误/警告/成功各自可读；主按钮文字用 `--dsw-alias-label-primary-foreground`，不得固定 `#fff`（历史 bug 回归） |
| THEME-03 | 主题切换即时性 | 不刷新页面切换亮↔暗（或 system 媒体变化）后 computed 颜色更新，无需 reload；无残留内联颜色/闪烁 |
| THEME-04 | 状态矩阵 | 亮×暗 × {默认、折叠、展开、编辑、错误、只读、空态、加载、shadowed、restart-required、refused} 截图与对比度抽检 |
| THEME-05 | 焦点/禁用/悬停 | `:focus-visible`、`:disabled`、hover、active 在双主题下可辨且对比达标 |
| THEME-06 | 证据 | 双主题截图按固定命名保存；截图仅作证据与人工复核，自动门禁以 computed style/对比度/结构为主，避免共享机器像素抖动 |

### 4.6 响应式测试清单（L3/L4）

| 视口 | 必测内容 |
|---|---|
| 1440×900（主基准） | 全流程；面板滚动；行操作同排；无水平溢出 |
| 1280×800 | 同主基准；搜索/筛选/根选择不挤压；冲突路径换行 |
| 1024×768 | 三列/两列降级的可用性；按钮可达 |
| 768×1024 | 标签页、行头操作、编辑表单不溢出；弹层不出界 |
| 390×844（移动） | 无水平滚动；所有行级操作可达（换行/菜单）；输入 16px 防缩放（媒体查询 `pointer:coarse` 已存在）；长名称截断有 title/展开 |
| 320×568（重排/200%） | 内容不丢、无需双向滚动；按钮最小点击区 ≥24×24 CSS px（WCAG 2.2 AA 建议） |

**断言**：`documentElement.scrollWidth <= clientWidth + 1`；关键控件 boundingBox 在视口/滚动容器内且尺寸 ≥24px；F6.13(d) 120 工具滚动栈（页面可滚 + 工具列表 ≤300px 自身可滚）；长内容不重叠（可用元素包围盒抽检）；亮/暗与 zh/en 组合至少各跑一次 1440 与 390。

### 4.7 前端性能测试（L3/L4）

夹具（与 frontend-architecture §7.3 对齐，取更严格值）：**139 技能 / 24 分类**为主基准 + 200 技能 / 20 分类压力校验；MCP 120 工具/服务器（渐进展示初始 20、每次 +40）与 20 MCP × 50–200 工具压力夹具；固定内容与 hash，报告环境（Node/Chromium/视口）。

| 指标 | 目标 | 测量方式 |
|---|---|---|
| 面板首屏出现（ready→paint） | **≤80ms**（139 技能 / 24 分组，全部折叠）；200 技能压力 ≤200ms | Playwright Performance mark / `performance.now()`；先预热一次 |
| 点击展开一个分类 | **≤30ms**（≤20 技能分组）；全展开 139 技能 ≤150ms 且 DOM 节点 ≤3000 | 点击到行出现 |
| 搜索输入到结果刷新 | **P95 ≤16ms/键**（139 技能同步过滤）；200 技能压力 ≤50ms | 输入到 DOM 行数变化；含 debounce 则计入 |
| 开关点击到可见反馈（pending/新状态） | **≤50ms**（不等待网络，不改变 checked 值） | 点击到 `aria-busy`/pending 状态变化 |
| 长任务 | 无 >200ms 的 `longtask`（交互路径） | `PerformanceObserver({entryTypes:['longtask']})` |
| 切换页面 tab | ≤16ms（无重新请求、无重挂载） | 点击到面板可见 |
| 展开 120 工具服务器 | 首屏 ≤50ms（初始 20 个，每次 +40）；首屏 DOM 节点 ≤300 | 点击到工具项出现 |
| 写响应→notice 更新 | ≤50ms 额外开销 | 响应到 `role=status` 文本出现 |
| 前端包体 | `lib/client.js` 未压缩 ≤160KB（基线 108,999 B）；CSS ≤18KB raw；gzip ≤50KB（参考） | `wc -c` / `gzip -c` |
| 折叠默认渲染 | 技能行 DOM 数为 0；分类头 ≤ 分类数 | DOM 计数 |
| 网络请求 | 首次打开仅 1 次 GET `/state`（seed 与页面读共享）；无定时轮询；写入仅用户操作；focus/visibility 刷新须距上次成功读取 >10s、无写、无打开表单；刷新只发 1 次 | request 事件计数 |
| 内存/监听器 | 50 次 refresh 循环后 JS heap 增长 <20%；卸载后无定时器/订阅/进行中读；多次切换无 listener/interval 增长 | CDP `Performance.getMetrics` 或 `performance.memory` 近似；以趋势为准 |
| 交互不阻塞 | 200 技能下输入延迟不随技能数线性恶化；打开单个分类只渲染该组行 | 与折叠渲染断言结合 |

**与 frontend-architecture §7.3 的关系**：上表采用其更严格预算（首屏 80ms、搜索 16ms、展开 30ms、全展开 150ms、工具首屏 50ms、tab 16ms、pending 50ms），200 技能列为压力上限；任一预算超限记 FAIL。共享机器抖动时重跑 3 次取中位并附原始样本，但**不得放宽硬上限**。

### 4.8 前端安全用例（L1 + L3）

- 产物中不得出现 `dangerouslySetInnerHTML`、`eval(`、`new Function`、内联事件属性；Markdown 内容一律文本节点渲染。
- XSS 夹具：技能 description、冲突路径、MCP note、servers 错误 detail 含 `<img src=x onerror=...>`/`<script>`；真实浏览器中断言不生成元素、不执行脚本、`window.__xss` 未定义，且文本可见/可读。
- 秘密 canary：state 中嵌套 `env`/`headers` 秘密渲染为掩码；页面 DOM、`console`、截图、E2E summary 中搜不到 canary；写回掩码保留真值（后端已有 n4/n4nested 保护，前端补显示面）。
- 外部链接（如有）`rel=noopener noreferrer`；URL 凭据脱敏（redactUrl 已有，前端展示复用）。

---

## 5. 后端测试、性能基准与回归门禁

### 5.1 新增/加强的后端回归用例

| 编号 | 场景 | 断言 | 类型 |
|---|---|---|---|
| BE-01 | 冷构建扫描次数 | 首次 `state.build()` 完整走树一次（记录 `listDir`/`readText` 计数 >0 且等于夹具目录/文件数）；结果与独立普查一致 | 计数 |
| BE-02 | 热构建零扫描 | 连续 20 次 `build()`：`listDir`/`readText` 增量 **0**；响应字节稳定（revision 不变） | 计数 |
| BE-03 | invalidate 精确重扫 | 调用 `invalidate()` 后下一次 build 恰好重扫一次；再下次 +0 | 计数 |
| BE-04 | 开关/批量触发扫描 | 单次 `skill.toggle` 后只触发一次重扫（不是每次读取都扫）；一批 20 个 toggle 一次 apply 后重扫 ≤1 次；无 MCP 时扫描不因状态读取重复 | 计数 |
| BE-05 | watcher 防抖/背压 | 50ms 内 100 次文件事件 + debounce 250ms → 稳定后重扫 ≤1 次；最终内容可见；根目录增删正确重挂 watch | 计数 |
| BE-06 | payload 字节预算 | 95 技能真实根 ≤64KB；200 技能合成树 ≤128KB；每技能平均 ≤600B；20 MCP×200 工具压力 ≤512KB；不含 SKILL.md 正文标记 | 字节 |
| BE-07 | payload 字段/脱敏 | 旧字段保持（version/revision/writable/writeAccess/roots/skills/conflicts/errors/mcp/pages/config）；无真秘密；无重复条目；`description` 截断到合同上限 | 契约 |
| BE-08 | 并发 GET | 20 个并发 state 请求全部 200 且文档一致；无共享可变状态串扰 | 并发 |
| BE-09 | 并发 apply / revision fence | 同 revision 并发两个写：恰好一个 200 applied，另一个 409 refused；最终状态无丢写；revision 单调递增；无效/过期不写盘 | 并发 |
| BE-10 | 批量语义 | 一批内多条操作顺序结果；单条失败不掩盖其它条；一条非法 op 整体行为按合同（当前逐条 refused）不变 | 事务语义 |
| BE-11 | 错误模型 | buildState 抛错 → 500 JSON 可读、进程不崩；applyOps 抛错 → 500/refusal 且不半写；非法 JSON 400；缺 ops 400；未知 op refused；请求体超限（如 >1MB）返回 413/400，不 OOM | 故障 |
| BE-12 | 取消/超时 | MCP 连接/重注册支持 AbortSignal/超时；缓慢初始化在预算内返回 `restart-required`/`refused` 并带原因；abort 后资源释放、不挂起进程 | 故障 |
| BE-13 | 跨重启持久 | 真实/一次性实例：toggle → 重启 → 仍 disabled；MCP 声明 → 重启自动挂载；settings 损坏/不可写 → 只读或 refused，不崩 | 持久 |
| BE-14 | 多根/错误可见 | 缺根、非目录、不可读、扫描中途消失、符号链接环：`errors`/`roots.exists` 如实、其它根仍工作；不无限循环 | 故障 |
| BE-15 | 注册表一致性 | state 技能数 == `ctx.skills.list()`（同一 scope）；冲突 winner == registry；工具数 == `ctx.tools`；重启/重连后仍成立 | 集成 |
| BE-16 | API 向后兼容 | state 只做增量字段（旧客户端忽略未知字段）；apply 旧 op 种类语义不变；`contract.js` 导出名不变；`check-refs` 通过 | 契约 |
| BE-17 | 真实规模重算 | 每次验收重跑 `scale`/`perf`，记录树快照与分母；不引用旧分母 | 报告 |
| BE-18 | 配置读取常数化 | 热 GET 配置等价读取 **≤8 次**（基线 145 次 @139 技能、0 MCP；扫描时 892 次/139 候选）；**0 次整份配置 `JSON.stringify`**；不逐候选读 `provider.name` getter | 计数 |
| BE-19 | 失效后单遍扫描 | `ctx.skills.invalidateCache()` 后首个 GET **≤1 遍 fs 扫描**（基线 2 遍：328 listDir / 278 readText @139 技能）；显式 `state.invalidate()` 仍恰 1 遍真实重扫（保 host-state §12 语义） | 计数 |
| BE-20 | 单次 toggle 预算 | 一次 `skill.toggle`（fence + 回读 + apply 后 build）≤1 遍新扫描（基线 2 遍、328/278、1791 次配置读取、32.46ms）；配置读取常数级；不放大为 O(N) | 计数+计时 |
| BE-21 | 模块导出兼容快照 | 现有 `lib/*.js` 导出名全部保留（`index`/`mcp`/`state`/`http`/`toggle`/`contract`/`pages` 等，测试/验收直接 import）；旧路径不能断；新增内部模块不改变 `check-refs` 与既有 import | 契约 |
| BE-22 | 迁移逐步门禁 | 每个迁移步骤（backend §2.4 / frontend §11.1）后 `node test/all.mjs` + `tests/verify` 全绿；该步不得混入文案/行为变更；每步保留基线/哈希对比 | 过程 |
| BE-23 | 写操作并发 | 若设计引入写串行化/队列：并发 `mcp.add` / `skill.toggle` 不丢声明、不混写、结果逐条正确（当前已知「无写队列，fence 与写之间可穿插」）；不引入则记录风险与接受理由 | 并发 |
| BE-24 | 超时/取消可注入 | MCP mount 超时可注入（设计默认 30s，测试用短值）；`waitForService('credentials')` 可取消；5000 ops 批量有整体预算；超时/取消后释放 fiber/子进程 | 故障 |

### 5.2 性能基准方法（统一口径）

- **真实 handler**：经 `lib/http.js` 注册的 handler 调用真实 `lib/state.js` builder + 真实 provider/registry，不用假文档。
- **采样**：预热 10 次丢弃；60 次顺序采样；P50/P95 用 **nearest-rank**（`ceil(0.95*n)-1`），P95 同时报告 max 与原始样本；不少于 25 次的最小场景允许（host-live）。
- **非空转**：计时的同一响应必须断言 payload 技能数 == 目录数（防「空响应很快」）。
- **环境**：报告 Node 版本、主机负载相关说明、树路径与计数、固定夹具 hash；共享机器上不把单点尖峰当回归，用区间/多次运行中位数判断。
- **实现位置建议**：保留 `tests/verify/cases/perf.mjs`（N5 硬门禁 P95<500ms + payload 非空转）；新增 `test/e2e/bench-state.mjs`（或 `tests/verify/cases/perf2.mjs`）输出 JSON 到 `.sandbox/reports/perf/<run>.json`，并内置 §5.3 全部预算断言；`node test/all.mjs` 只需包含轻量硬门禁，重基准可单独跑并在验收时必跑。

### 5.3 性能目标与回归门槛

| 指标 | 基线（2026-12-26） | 本轮目标 / 硬门禁 | 口径 |
|---|---:|---|---|
| state 真实 handler P95 @95 技能 | **0.57ms**（verify 60 采样）；host-live 25 次 **1.3ms** | **≤50ms**；N5 绝对上限 **<500ms** | 热缓存，nearest-rank |
| state P50 | **0.16ms**（verify）；host-live 0.7ms | ≤20ms | 同上 |
| state max 单次 | 2.46ms（verify）；1.4ms（host-live） | ≤200ms；不允许 >500ms | 60 采样 |
| state P95 @200 技能 + 20 MCP（50–200 工具） | 新夹具（待测） | ≤100ms；绝对上限 <500ms | 200 技能合成树 |
| 热 GET 配置读取 | **145 次/请求**（139 技能、0 MCP；扫描时 892 次/139 候选） | **≤8 次等价读取**；0 次整份配置 `JSON.stringify`；不逐候选读 `provider.name` | 计数型 ConfigStore 桩 |
| 注册表失效后首个 GET 扫描 | **2 遍**（328 listDir / 278 readText @139 技能） | **≤1 遍 fs 扫描**；显式 `state.invalidate()` 仍恰 1 遍真实重扫 | 计数型 fs 桩 |
| `skill.toggle` apply | **32.46ms**；2 遍扫描（328/278）；1791 次配置读取 | ≤1 遍新扫描；配置读取常数级（目标 ≤24 次/请求）；P95 ≤200ms | 计数 + 计时 |
| 50 台已声明 MCP（20.3KB 配置）热 build | p50 2.82ms / p95 3.84ms；每次约 2.9MB 瞬时字符串垃圾 | 配置读取 ≤8 次/请求、0 次整份 stringify；p95 ≤ 基线 3.84ms，且不随 MCP 数量线性放大 | 计数 + 计时 |
| payload @139 技能（设计基准） | **47,245 B**（skills 46,705，约 340 B/行） | ≤70 KB（≤1.5×基线） | 139 技能合成树 |
| payload @16 MCP / 320 工具（每台 40） | **29,888 B**（外层行约 313B、40 工具行约 3.4KB、120 工具行约 10KB） | ≤45 KB（≤1.5×基线）；120 工具单行 ≤15 KB | MCP 夹具 |
| payload @95 技能 | **42,131 B**（443 B/技能） | **≤64 KB**（≤1.5×基线） | 真实根 3 个 |
| payload @200 技能（2KB 正文） | **60,407 B**（302 B/技能） | **≤128 KB**（≤2×基线）；平均 ≤600 B/技能 | 合成树 |
| payload @20 MCP × 200 工具 | 新夹具（待测） | ≤512 KB；不含工具输出/描述正文 | 压力夹具 |
| 热构建扫描次数 | 10 次 build 增量 0（host-state 已测） | 20 次 build `listDir`/`readText` **增量 0**；单次读取 0 扫描 | 计数型桩 |
| 冷构建扫描次数 | 1 次完整遍历 | 恰 1 次；`invalidate()` 后恰 1 次；watcher 风暴 ≤1 次/防抖窗 | 计数型桩 |
| `skill.toggle` 批量 | 未单独测 | 批量 50 单次 apply ≤2s；逐条结果有序 | 本地真实 handler |
| MCP 死服务器 / 缺命令 | 已有 `refused`/`restart-required`（毫秒级） | 缺命令预检 ≤100ms；不可达/启动失败 ≤5s（本地）；挂起连接按配置超时（默认+5s 宽限） | fixture |
| 面板首屏 / 展开 / 搜索 / 开关反馈（200 技能） | 未测 | 首屏 ≤500ms；展开 ≤100ms；搜索 ≤100ms；开关反馈 ≤100ms | L3 浏览器 |
| 长任务 | 未测 | 交互路径无 >200ms longtask | Chromium PerformanceObserver |

**门槛判定**：任一硬门禁超预算即 FAIL，不允许「样本太少/机器慢」口头通过；若重构确实改变架构导致基线变化，须在同一 PR 重新测量基线、写明原因，并由 lead/QA 批准更新目标（**只能显式、带证据地更新，不能静默放宽**）。

---

## 6. 故障注入与降级测试矩阵

每一条都要求：**不崩溃、不白屏、不部分写入、不泄密、如实说明、可恢复**；并保留原始输出/trace。

| 编号 | 注入点 / 故障 | 注入方式 | 预期行为与断言 | 层 |
|---|---|---|---|---|
| FI-01 | 无 `settings` 服务 | ctx 移除 settings | 只读模式：读成功、`writable=false`、写操作禁用/refused 并说明；不崩（已有 degrade + ui-page；补真实浏览器文案） | L2/L3 |
| FI-02 | 无 `pluginManager` | ctx 移除 | `managerAvailable=false`；MCP 开关禁用/解释；其余功能正常 | L2/L3 |
| FI-03 | 无 `@deepseek-ai/dsh-mcp-client` | 模拟模块不存在 | `mcpClientAvailable=false`；页面显示未安装，不崩、不假装可用 | L2/L3 |
| FI-04 | 无 credentials provider | ctx 无 credentials | 保存含模板配置 → refused 并点名缺 provider；不写盘；禁用条目豁免 | L2 |
| FI-05 | 无 loader/group 能力 | bundle group 测试替身 | 明确失败（已有 bundle 用例），不静默降级为无页面 | L1 |
| FI-06 | 无侧边栏槽位 | slots 替身不提供 `sidebar.panellist` | 自动退回设置/插件入口，不报错（已有 client/ui-page；补真实浏览器可测） | L2/L3 |
| FI-07 | 页面组件全部禁用（`pages=[]`） | state 夹具 / loader 禁用 | 无 tab、有说明、入口开关仍可达 | L3/L4 |
| FI-08 | 根不存在 / 是文件 / 不可读 | 临时根 + chmod 000（仅限夹具） | `roots.exists=false`、`errors` 带路径与原因；其它根仍正常；无无限重试 | L2 |
| FI-09 | 扫描中途文件消失/权限变化 | 计数 fs 桩在 readText 时抛 ENOENT/EACCES | 不崩；错误进 `errors`/跳过；已发现项不丢；下次刷新自愈 | L2 |
| FI-10 | 符号链接环 / 深目录 | 夹具 | 有界（maxDepth/已访问集合），不挂死、不重复计数 | L2 |
| FI-11 | 畸形/超大 SKILL.md | 夹具（无 frontmatter、巨型描述、非 UTF-8、超长名称） | 跳过/截断并计数；不影响其它技能；payload 不超预算 | L2 |
| FI-12 | 同名冲突（first-wins/error） | 夹具 | winner 与 registry 一致；error 策略下名字撤下；别名不冲突 | L2 |
| FI-13 | watcher 事件风暴/删除/重命名 | 50ms 100 事件；删除分类；改文件 | 防抖后 ≤1 次重扫；最终结果正确；不重复 watch；`watch:false` 无监听 | L2 |
| FI-14 | state 构建抛错 | 注入 builder/readConfig 抛错 | HTTP 500 JSON 可读；进程不崩；页面错误 + Retry；不泄露内部堆栈秘密 | L2/L3 |
| FI-15 | settings 写盘失败 | 注入 set 抛错 | apply 逐条 refused + 原因；**不半写**；revision 不虚假递增；页面回滚并显示错误 | L2/L3 |
| FI-16 | GET 失败 500/503/非法 JSON/HTML | Playwright `page.route` 拦截 | 页面显示可读错误 + Retry；不白屏/无限 loading；重试成功恢复 | L3/L4 |
| FI-17 | 网络断开/超时/请求取消 | Playwright abort / 延迟超客户端超时 / 卸载组件 | 超时提示 + Retry；卸载后不 setState 报错/无泄漏；不重复提交 | L3 |
| FI-18 | apply 409 过期 revision | 夹具/双标签页 | 自动刷新 state 并重试一次；仍失败显示冲突提示；不静默成功 | L3/L4 |
| FI-19 | apply 500/部分失败 | 路由拦截返回混合 results | 逐条展示结果；成功项生效、失败项可重试；不整页崩溃 | L3 |
| FI-20 | 非法 HTTP 写请求 | 跨源/非 JSON/缺 ops/非法 JSON/未知 kind/超大 body/慢 body | 403/400/refused/413（或上限拒绝）且不写盘；同源 JSON 对照 200；慢 body 超时不占死进程 | L2 |
| FI-21 | 并发写入与 revision | 并发 apply / 双标签页 | 恰好一个成功，其余 409；无丢写；revision 单调 | L2/L3 |
| FI-22 | MCP 命令不存在 | 预检夹具 | 保存前 refused（点名命令）；不产生死行；禁用条目豁免 | L2/L3 |
| FI-23 | MCP 启动即退出/连接不可达 | fixture 子进程/不可达 URL | 非 applied：refused 或 restart-required + 真实 cause；不注册工具 | L2/L4 |
| FI-24 | MCP 初始化挂起 | fixture `--hang` + 缩短超时 | 在预算内返回失败原因；子进程被清理；不泄漏句柄 | L2 |
| FI-25 | MCP 连接后死亡/工具消失 | 杀 fixture 子进程 | 行显示零工具/失败原因；重注册/重连可恢复；不残留旧工具 | L2/L3 |
| FI-26 | MCP 零工具 / 200 工具 | fixture | 零工具不判失败（detail 写明当前无工具）；200 工具渲染/滚动正常；payload 预算内 | L2/L3 |
| FI-27 | MCP 导入异常 | 畸形 JSON、sse、裸 `{command,args}` 无名称、多台文档、同名/外部名、同名重复、含未配置凭据 | 逐条 refused/unchanged 带原因；整批一次写入；页面表单在拒绝时保留输入；不写半批 | L2/L3 |
| FI-28 | 密钥/模板边界 | 嵌套 canary、掩码回写、非法 `${...}`、缺凭据 | 响应/DOM/日志无真值；模板不掩码且能解析；非法/缺凭据 refused 不写盘 | L2/L3 |
| FI-29 | state 版本不支持/字段缺失 | 夹具 `version:99`、缺 mcp/config | 页面报「unsupported state version」；不误渲染/不崩；错误可读 | L3 |
| FI-30 | 重注册竞态（多次点击/连接中删除） | fixture/两次调用并发 | 不重复注册工具、不泄漏 fiber/子进程；最终单份工具或明确失败原因 | L2 |

**注入实现原则**：优先在依赖边界注入（可替换的 service/fs/handler/子进程参数），避免为了测试在生产代码里开「测试开关」；确需环境变量的，命名 `SKILL_MCP_PANEL_*` 并在 README/测试文档记录。Playwright 层用 `page.route` / `context.setOffline` / 双页面并发，不动真实宿主配置文件。

---


## 7. 真实 DSH 0.4.0 沙箱实例 E2E 计划

### 7.1 环境与资源纪律

- **沙箱实例（共享只读基线）**：`http://100.64.0.9:3090/`，`DSH_HOME=/home/bcat/workspace/dsh-plugins/.sandbox/home`，profile `sandbox`，监听 pid 793786（包装 pid 793737）。由 teammate `sandbox`（task-1）维护；`.sandbox/README.md` 已于 11:06 就绪（访问/鉴权/启停/日志/端口/配置/已知限制/基线证据），以它为准；QA 仍**不执行**其 start/stop、不重启/修改实例。
- **QA 权限与纪律**：
  - **绝不**修改/重启 main GUI（`127.0.0.1:3080`，pid 4415）与主 profile `~/.dsh/profiles/web`；
  - **不执行** sandbox 的 `start.sh` / `stop.sh`；不杀 sandbox 进程；不修改 sandbox 的 profile 文件；
  - 只读基线：GET state/页面加载/展开/截图（已完成，§7.6）；
  - **写/重启类 E2E**：默认由 QA 用同构配方起**一次性实例**（独立 `DSH_HOME=/tmp/qa-e2e-XXXX`、独立 profile `e2e`、端口 331x、自己的夹具技能根与 MCP 夹具），跑完即清理；若 lead 明确批准在 3090 上做可逆写入，必须先记录 state revision + settings diff，用专用测试技能/测试 MCP，并在用例 `finally` 中恢复 + 校验。**任何情况下不得写用户真实技能文件。**
- 端口：仅 3310–3319 给 QA 一次性实例；用前检查空闲；结束 `ss -ltn` 确认释放；不得占用 3080/3090。
- 启动配方（按 `.sandbox/README.md`/sandbox 脚本模板）：`DSH_HOME=<isolated> dsh web --no-open --host 127.0.0.1 --port 3311`（不监听非回环；历史已确认 `--host 0.0.0.0`/真实 IP 被平台拒绝）；profile 依赖 `@lstions/dsh-skill-mcp-panel: link:/home/bcat/workspace/dsh-plugins/dsh-skill-mcp-panel`；夹具根放 `test/e2e/fixtures`（复制到临时目录）或 `.sandbox/fixtures`。
- 一次性实例的 DSH 包解析：同 sandbox 的部署（`DSH_HOME` 隔离、profile bundles 含 `@deepseek-ai/dsh-base`、`@deepseek-ai/dsh-web-app`、插件），参照 `.sandbox/home/profiles/sandbox/package.json`。

### 7.2 登录与浏览器会话

- 沙箱无 Cookie 时 `/` 与 `/skill-mcp-panel/state` 均 401；用签名登录链接（`.sandbox/run/signin-url.txt`，日志 `.sandbox/logs/web.log`）换 Cookie（30 天），现成 cookie jar 在 `.sandbox/run/cookie.txt`。
- E2E 客户端解析 Netscape cookie jar（`#HttpOnly_` 前缀、制表符分列），转成 Playwright `addCookies`（domain `100.64.0.9`、path `/`、httpOnly、expires）；**不得**把 cookie 值/token 写入 summary、截图、日志、测试源码。
- 进入后先 `dismissHostModals(page)`（见 §4.1）；等待 role/稳定选择器出现，不使用固定长 sleep。
- 一次性实例同样需要首次登录：用启动日志中的 `?token=` 链接导航一次拿 Cookie（`context.addCookies` 或 `page.goto`），再清空 URL 参数。

### 7.3 E2E 用例清单（L4）

| 编号 | 流程 | 关键断言 | 写入？ |
|---|---|---|---|
| E2E-00 | 启动冒烟 | 宿主版本 `0.4.0-alpha.1`、插件 1.14.0（或重构后版本）加载；bundle boot graph 含插件 client；`GET /state` 200 且契约完整；页面 0 console error/pageerror/失败请求 | 只读 |
| E2E-01 | 四种入口 | 侧边栏「技能与 MCP」→ 主面板；插件页 tab；插件详情页 section；旧设置页入口（若宿主仍提供）；外部入口打开同一页面且状态一致 | 只读 |
| E2E-02 | 页面目录 | 两个标签页按 `pages` 渲染、切换可见性正确；若在一次性实例禁用某页面组件（改 profile 组合 + 重启）后该标签消失 | 一次性实例写 |
| E2E-03 | 技能清单/搜索/筛选/折叠 | 真实根 34 技能（沙箱）或夹具：计数、分类头、搜索、根筛选、折叠默认收起；与 `/state` 数字一致 | 只读 |
| E2E-04 | 开关技能（真实 HTTP） | 用**夹具技能**（非用户真实技能）关闭：POST 同源 JSON → 200 applied；state 行 `enabled=false, modelInvocable=false, userInvocable=false, effective=true`；`ctx.skills.get` 不可达（若一次实例有 API/工具验证）；SKILL.md md5/mtime/size 前后一致；再开恢复 | 写入（一次性/可逆） |
| E2E-05 | 持久化 | 关闭后重启一次性实例 → 仍 disabled；开启 → 恢复；settings 文件键名与值正确 | 写入+重启 |
| E2E-06 | shadowed 技能 | 构造 preset 近层拥有同名技能的真实会话（或夹具 scope），关闭后 `effective=false` + `shadowedBy` 且页面显示未生效文案 | 写入 |
| E2E-07 | 冲突 | 沙箱已有 `sandbox-conflict-demo`：页面显示 winner/loser/policy/resolvable；与 state 一致 | 只读 |
| E2E-08 | MCP 正常生命周期 | 添加 `sandbox-echo` 同类 fixture → applied + 工具数来自真实 registry；关闭/开启工具消失/返回；编辑；重注册；删除；工具从 registry 消失；无残留子进程 | 写入（临时服务器） |
| E2E-09 | MCP 失败面 | `broken-fixture`（不存在命令）：state 不谎报 applied/active；界面显示原因（当前缺失则修复后断言）；新增死 server → refused/restart-required 且不写死行 | 写入（一次性） |
| E2E-10 | MCP 导入 | 页面单一表单导入带名称/备注的 fixture JSON → applied，工具出现，备注显示可改可清；坏 JSON/无名称/未配置凭据 → refused 且保留输入；多台文档提示逐台导入 | 写入（一次性） |
| E2E-11 | 掩码与凭据模板 | 配置含秘密/模板的服务器：页面显示掩码/模板原文；DOM/响应无 canary；掩码保存不覆盖真值 | 写入（一次性） |
| E2E-12 | 配置编辑 | 改 `maxDepth`/根/开关等 → 立即影响 `/state` 与页面；Reset → 回到组合值；只读部署（去掉 settings）→ 控件禁用 | 写入（一次性） |
| E2E-13 | 错误与重试 | Playwright 拦截 GET/apply 返回 500/断网/非法 JSON → 页面错误 + Retry；恢复后成功；409 自动重试一次 | 只读+拦截 |
| E2E-14 | i18n | 宿主语言切 zh/en（设置或浏览器 locale + 刷新）后整页文案切换；无未翻译键；切换不丢状态/不重置编辑 | 只读 |
| E2E-15 | 主题 | 亮/暗切换（emulateMedia 或宿主 Appearance）：computed 颜色变化、对比度达标、截图；无需刷新；关键状态（错误/禁用/展开）双主题可读 | 只读 |
| E2E-16 | 响应式 | 1440/1280/1024/768/390/320：无水平溢出；行操作可达；120 工具滚动栈（页面滚 + 工具列表滚）；亮/暗 × zh/en 抽样 | 只读 |
| E2E-17 | 无障碍 | `ariaSnapshot` 快照；键盘遍历标签页（Arrow/Home/End 修复后变绿）、开关、折叠、表单；焦点顺序/可见；对比度脚本；无 axe 则按 §4.3 手动清单逐项断言 | 只读 |
| E2E-18 | 前端性能 | 200 技能夹具下首屏/展开/搜索/反馈/长任务/内存 | 只读（夹具实例） |
| E2E-19 | 真实规模与接口性能 | `/state` 在沙箱真实 34 技能与夹具 200 技能下 payload/延迟；记录分母与 revision | 只读 |
| E2E-20 | 非 loopback/N3 | 平台禁止非回环监听（历史事实）；用真实浏览器在「settingsScope 不可用」注入状态验证页面数据通道；**不声称**已做非回环活体验证 | 只读 |
| E2E-21 | 清理与隔离 | 结束：恢复所有临时开关/删除临时 MCP；state 恢复基线（skills 数、disabled=0、无测试 server）；一次性实例进程/端口/临时目录删除；沙箱 revision 回到基线；3080 pid 不变 | 清理 |

### 7.4 写操作恢复协议（一次性/可逆实例）

1. **前置快照**：`GET /state` 保存到 run 目录（记录 revision、skills 数量、disabled 名称、mcp 名称、config）；`settings.yaml`/profile 相关文件复制备份（在一次性 DSH_HOME 内）。
2. **只操作专用对象**：只关夹具技能；只加/删名称带 `qa-` 前缀的 MCP；不改真实根路径；若必须测 `maxDepth` 等配置，记录原值并在 finally 用 `config.set`/reset 还原。
3. **每用例 finally**：恢复被改的技能、删除临时 MCP、等待状态稳定；必要时重启实例（仅一次性）。
4. **后置校验**：再次 `GET /state` 与前置快照对比（允许 revision 递增，但业务字段一致）；`settings.yaml` 中 `skill-mcp-panel.skills` 为空；临时子进程无残留（`pgrep -af` 查 fixture 命令）；端口释放。
5. **失败也要清理**：清理失败必须上报 lead 并保留现场，不能静默留下脏状态。

### 7.5 Playwright 客户端实现要点

- 入口：`node test/e2e/run.mjs --mode fixture|sandbox|oneshot --base-url ... --out .sandbox/reports/e2e/<ts> [--cookie <jar>] [--grep <id>]`。
- 解析 Playwright：环境变量或 glob harness store（§4.1）；`chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] })`；context `viewport` 由用例/矩阵决定，`locale` 由 i18n 用例决定。
- 通用 helper：`collectDiagnostics(page)`（console error/warn、pageerror、requestfailed、state/apply 响应状态）；`dismissHostModals`；`openPanel`；`waitForState`；`screenshot(name)`；`restoreState(...)`；`assertNoOverflow(page)`；`contrastOf(locator)`（解析 rgb，计算 WCAG 对比度）；`ariaSnapshot` 保存。
- 严重错误判定：任何 `pageerror`、未处理 Promise rejection、console error（除明确预期的注入失败）、失败请求（除注入）→ 用例 FAIL。
- 产物清单：`summary.json`（用例、状态、耗时、诊断、截图路径）、`trace.zip`（失败 + 关键写流程）、`screenshots/*.png`（亮/暗/视口/状态矩阵）、`state-before.json` / `state-after.json`、`console.log`（脱敏）。
- `--mode fixture` 可在无沙箱时对本地夹具页面运行，作为合并前门禁；`--mode sandbox` 做只读快照；`--mode oneshot` 负责启动/清理临时实例并跑写+重启用例。

### 7.6 只读基线验证（已完成，2026-12-26 10:55–11:00）

**执行**（仅 GET + 导航/展开/截图；无 POST、无开关点击、无重启）：

```
curl -b .sandbox/run/cookie.txt http://100.64.0.9:3090/skill-mcp-panel/state
# -> HTTP 200，22,991 bytes，0.068s；version=1 revision=2 writable=true writeAccess=same-origin
#    roots=3（.agents 28 + skills-a 2 + skills-b 2）→ 34 skills / 5 categories / 1 conflict errs=[]
#    conflicts=[sandbox-conflict-demo: winner skills-a, loser skills-b, first-wins, resolvable=true]
#    pages=[skills(10), mcp(20)]；mcp 4 servers: bing-search(active,2 tools), sandbox-echo(active,1 tool),
#    playwright(disabled), broken-fixture(phase=null,0 tools)；config.entryMode=sidebar
```

**Playwright（Chromium 156 headless，1440×900，zh-CN）**：

- 首屏加载 200；关闭宿主引导模态后侧边栏入口「技能与 MCP」可点开；`role=tablist` 两个 tab（技能 / MCP）。
- 技能分组 5 个默认收起；展开 `xag` 后出现 19 个 `role=switch`，ARIA 快照 `switch "关闭「cloudlog-tool」" [checked]`。
- 页面文本核对：共 34 个技能、冲突卡片 winner/loser/policy、发现配置 10 字段、MCP 4 行（工具数/状态/note/行级操作）。
- **0 console error / 0 warning、0 pageerror、0 failed request、state 响应 2 次均 200**；`scrollWidth=1440=clientWidth`，`body 900=innerHeight`（页面内滚动）。
- 主题：`emulateMedia({ colorScheme: 'dark' })` 后 `body` 背景 `rgb(21,21,23)`、文本 `rgb(249,250,251)`；亮色 `rgb(255,255,255)` / `rgb(15,17,21)`。宿主 `html[data-ds-theme-source=system]`、`color-scheme` 随主题变化；截图见 `06-xag-open.png`（亮，展开 19 行）与 `07-dark-panel.png`。
- 无障碍基线：正向 `tablist/tab`、`aria-selected`、原生 `role=switch` checked、`aria-expanded`、`outline:auto` 焦点；**缺口：ArrowRight 不移动 tab 选择/焦点，无 roving tabindex**。
- 其它：`broken-fixture` state 行无 error/detail 字段；首次进入需处理宿主引导模态；通用 `button[aria-expanded]` 会命中宿主侧边栏控件。
- 状态不变：验证前后 `revision=2`；3080 监听 pid 4415 前后一致；沙箱 pid 793737/793786 存活；`.sandbox/README.md` 验证时未就绪。

**证据文件**：`.sandbox/reports/sandbox-baseline.md`、`.sandbox/reports/sandbox-baseline/summary.json` 与截图 `01-home.png`、`02-panel-skills.png`、`04-panel-mcp.png`、`06-xag-open.png`、`07-dark-panel.png`、`08-light-panel.png`、`09-keyboard-focus.png`、`reports/sandbox-state.json`。

**与 sandbox README 的核对（就绪后）**：README 明确 34 技能 = `nested-filesystem` 31（真实 28 + fixture 唯一 3；skills-a/b 4 文件含 1 冲突）+ 宿主内置无根 3（`office`/`official-plugins`/`personalized-pages`），`sandbox-only-a` 处于 disabled；MCP 4 行状态（bing-search active 2 tools、sandbox-echo active 1 tool、broken-fixture enabled/phase null 0 tools、playwright disabled）与本次 state 快照一致；`errors=[]`。README 的 UI 痛点（broken-fixture 无失败原因/error 字段、中文界面出现「状态: active」中英混排、tab 无 `aria-controls`、无深链、技能详情藏得深、入口位置重复等）与本次只读基线观察一致，已纳入 §2.3 缺口与 §4 用例。README 另记录 `~/.dsh/profiles/web/cordis.patch.yml` 在 11:02 被外部修改 mtime（非 sandbox 写入、`dsh-web.service` 未重启、PID 4415 未变）——**需 lead 核实来源**；QA 全程未触碰 3080 与主 profile。README 说明其 Playwright MCP 工具因默认 Chrome 通道缺失不可用，本次 QA 用 `/usr/bin/chromium` + harness store 的 Playwright 模块完成基线，未改 HOME/浏览器配置。

---

## 8. 验收证据要求与退出标准

### 8.1 证据包（每轮交付/每次验收必须提供）

| # | 证据 | 格式/位置 | 要求 |
|---|---|---|---|
| 1 | 需求 → 产物 → 用例映射 | `docs/acceptance.md` 新附录 / PR 描述 | 每个 F/N 条目指出实现文件、测试文件、用例名 |
| 2 | 原始命令输出 | `.sandbox/reports/<round>/` 日志 | 命令、exit code、耗时、完整摘要行（不得只贴结论） |
| 3 | 既有门禁复跑 | 基线对照 | `node test/all.mjs` exit 0、failed=0、skipped=0；blocked 仅白名单环境项并写明；verify 用例/断言数 ≥ 基线（13 PASS / 134 断言）且 0 FAIL |
| 4 | 变异自证 | mutation 输出 + 哈希 | 既有 mutation 通过；每个新关键门禁至少一条「可加载的变异 → 断言红 → 恢复哈希一致」 |
| 5 | 新增 L3/L4 证据 | `test/e2e` summary + trace + 截图 | 用例清单、状态、耗时、console/network 诊断；亮/暗/视口/关键状态截图；无向导模态遮挡 |
| 6 | 性能证据 | `perf/*.json` + 原始采样 | 分母、口径、P50/P95/max、payload 字节、扫描计数、环境与夹具 hash；不得只给 P95 单值 |
| 7 | 故障注入证据 | 用例 + 输出/trace | 覆盖 §6 每条适用项；失败路径有可读原因与恢复证据 |
| 8 | 真实沙箱证据 | state-before/after、screenshots、清理记录 | 宿主/插件版本、revision、技能/MCP 计数、0 console error、3080 未动（pid 记录）、清理验证 |
| 9 | 安全证据 | canary 搜索输出 | 响应/原始文本/DOM/console/截图/日志均不含 canary；掩码写回保真 |
| 10 | 文件完整性 | md5 对照 | 真实技能文件 md5/mtime/size 前后一致；测试夹具与用户目录隔离 |
| 11 | 未覆盖/限制 | 报告表格 | 如实列出未做项、原因、影响与建议；不得把「设计上支持」写成「已验证」 |

**数字纪律**：所有技能数/分类数/冲突数/耗时/P95/payload 附「分母 + 口径 + 可复跑命令」；技能树是活的，验收时必须**重跑**而不是引用本文基线；历史 139/135/24 与旧验收数字不得直接引用。

### 8.2 退出标准（全部满足才可交付）

| 门禁 | 条件 | 验证者 |
|---|---|---|
| **G1 既有不退化** | `pnpm test`（=`node test/all.mjs`）exit 0；`failed=0 skipped=0`；`blocked` 仅允许环境性 `verify:f44`（附原因；若用夹具解除则必须 PASS）；开发断言数 ≥1010、verify 断言数 ≥134、verify PASS ≥13（不含 f44 时 14）且 0 FAIL；既有断言不得删除/弱化（diff 审计 + lead 确认） | QA + Lead |
| **G2 变异自证** | `verify mutation` PASS；本轮新增关键门禁（缓存、扫描计数、payload、a11y 键盘、主题 token、i18n 键集合、409 重试、掩码、导入）各有可复现的红-恢复证据 | QA |
| **G3 前端** | L3 浏览器套件全 PASS：UI-01…25 关键项、A11Y-01…13（axe 如引入则 critical/serious=0）、I18N-01…09、THEME-01…06、响应式矩阵无溢出、前端性能达标；真实页面 0 console error/pageerror/failed request | QA |
| **G4 后端** | BE-01…17 通过；§5.3 全部硬门禁达标（P95/P50/payload/扫描次数/并发/错误模型）；无 O(N²) 退化（100→200 技能耗时比 ≤3×） | QA |
| **G5 故障注入** | §6 适用项全部通过：不崩/不白屏/不部分写/不泄密/可恢复/如实说明 | QA |
| **G6 真实沙箱** | 真实 DSH 0.4.0 实例上 E2E-00/01/03/07/08/10/11/12/13/14/15/16/17/21 通过（写/重启类在一次性同构实例通过并在报告说明）；`/state` 契约完整；真实规模重算并记录；清理完成；3080 未触碰 | QA + Lead |
| **G7 安全/兼容** | 同源+JSON 门禁、跨源 403、revision 409、深度掩码、canary 全链路无泄漏；`check-refs`、`version-check`、`compat-check`、`client` bundle 契约全绿；旧 API 向后兼容（增量字段） | QA |
| **G8 文档** | `docs/requirements.md` 映射更新、`docs/acceptance.md` 追加本轮记录、README Tests 章节列出新命令/套件、`docs/copy-zh-en.md` 与实现键集合同步（修正 141/139 漂移）、本文档与实现一致；未覆盖项如实列出 | QA + Lead |

**一票否决（Stop the line）**：

- 任意 FAIL；无原因的 BLOCKED / SKIP；既有断言被删/弱化却无批准；
- 任一硬性能门禁超预算；payload 含 SKILL.md 正文或真秘密；
- 真实技能文件被改动；主 profile/3080/3090（未授权）被触碰；
- 页面白屏/未捕获异常/console error；部分写入导致状态不一致；
- 证据中出现真 token/秘密/cookie。

### 8.3 各阶段动作

| 阶段 | 动作 |
|---|---|
| 基线（已完成） | 记录基线（§1）、保护矩阵（§2）、沙箱只读基线（§7.6）、payload 基线；本文档 |
| 设计评审（M1） | 将 `ui-redesign.md` / `backend-redesign.md` / `frontend-architecture.md` 的验收条目映射到 §4/§5/§6 用例；补缺口清单；不通过则先补测试设计 |
| 开发中（M2） | 每个 PR：`node test/all.mjs` 全绿 + 变更域的 L1/L2 新用例；前端 PR 加 L3；测试先行或同 PR；不得改旧断言 |
| 集成（M3） | 跑完整 L0–L3 + 性能基准 + 故障注入；更新 acceptance 草稿；构建 E2E 夹具实例 |
| 沙箱验收（M4） | 一次性实例写/重启用例 + 沙箱只读/E2E 关键流程；截图/性能/故障证据；清理与隔离校验 |
| 发布前 | 最终代码上重跑一切；记录文件 md5、版本、CHANGELOG/README；Lead 签字；归档证据 |

---

## 9. 分工、节奏与风险

### 9.1 分工建议（与现有 Task 对应）

- **qa-baseline（本任务）**：基线、保护矩阵、策略文档、沙箱只读基线、最终门禁汇总；后续维护本文档与新增用例清单。
- **qa-verify**：`tests/verify/**` 独立验收套件与变异自证（既有 owner）。
- **testB / qa-accept**：最终验收复核、`docs/acceptance.md` 追加、活体验证（沿既有交接模式）。
- **sandbox（task-1）**：沙箱实例、README、只读访问与重置；E2E 写测试用的一次性实例可由 QA 脚本复用其配方。
- **devA（后端）/ devB（MCP）/ devC（前端）/ frontend-arch / ui-designer / backend-arch**：按 PR 提供映射与原始输出；新增测试随实现提交或由 QA 补。

### 9.2 风险与缓解

| 风险 | 影响 | 缓解 |
|---|---|---|
| 共享机器时间抖动 | 性能门禁误红/假绿 | 预热、nearest-rank、原始样本、区间/倍率与头顶空间（0.57ms → 50ms）、环境记录；重跑 3 次取中位 |
| 沙箱被共享写入/重启 | 基线漂移、互相干扰 | 只读基线 + 一次性实例写测试；写前快照、finally 恢复、写后校验；不执行 sandbox 启停脚本 |
| 无 npm / 无网络 | 命令/依赖不可用 | 统一 `pnpm test` / `node test/all.mjs`；Playwright 从 harness store 解析；禁止临时 install |
| 技能树是活的 | 数字变化导致假红 | 分母由现场普查得出（scale/host-live 已是此模式）；不硬编码 135/24/139；报告附快照 |
| f44 环境 blocked | 每次验收少一用例 | 优先用夹具别名根（env 变量）解锁；否则白名单 + 写明；不得删断言 |
| 真实浏览器测试脆 | flaky 或误报 | ARIA/role 定位优先、稳定 testid、等待响应而非 sleep、不绑宿主 hash 类名、失败 trace、只对 L3/L4 允许 1 次重试并保留首败 |
| Playwright/Chromium 路径变化 | E2E 启动失败 | 路径集中解析（env + glob + 明确报错），不静默 SKIP；文档记录当前可用绝对路径 |
| 无 axe-core | 无障碍覆盖不足 | 先上 ariaSnapshot + 键盘 + 对比度/结构断言；如获准引入离线 axe 再扫描并记录 |
| 非回环无法实测 | N3 证据不足 | 明确平台限制（历史结论）；保留 settingsScope 不可用单测 + 真实浏览器注入不可用状态；不谎称已做 |
| 测试污染生产配置 | 用户数据/设置损坏 | 只用夹具根/临时 DSH_HOME；禁用全局 settings 写；清理协议与 hashes |
| MCP 子进程泄漏 | 端口/进程残留 | fixture 带超时自毁；afterEach 杀子进程并断言；结束时 `pgrep`/`ss` 检查 |
| 测试专用后门 | 生产风险 | 依赖注入优于 env 开关；必须 env 时加前缀并在文档登记 |

---

## 10. 附录

### 10.1 基线产物路径

- `/home/bcat/workspace/dsh-plugins/.sandbox/reports/baseline-test.log`（全量门禁原始输出 + EXIT/WALL）
- `/home/bcat/workspace/dsh-plugins/.sandbox/reports/baseline-standalone.log`（README 逐条命令、退出码、耗时）
- `/home/bcat/workspace/dsh-plugins/.sandbox/reports/baseline-verify.json`（verify 机器可读结果）
- `/home/bcat/workspace/dsh-plugins/.sandbox/reports/baseline-payload.json`（payload/延迟补充基准）
- `/home/bcat/workspace/dsh-plugins/.sandbox/reports/sandbox-state.json`（沙箱 state 原始快照）
- `/home/bcat/workspace/dsh-plugins/.sandbox/reports/sandbox-baseline.md` + `sandbox-baseline/`（只读浏览器基线、截图、summary）
- 沙箱访问：`/home/bcat/workspace/dsh-plugins/.sandbox/run/cookie.txt`、`signin-url.txt`、`dsh-sandbox.pid`；日志 `.sandbox/logs/web.log`（**不可外传 token/cookie 值**）

### 10.2 命令速查

```sh
cd /home/bcat/workspace/dsh-plugins/dsh-skill-mcp-panel
pnpm test                              # 全量门禁（= node test/all.mjs）
node tests/verify/run.mjs              # 独立验收（默认遇 BLOCKED exit 1）
node tests/verify/run.mjs --json       # 机器可读
node tests/verify/run.mjs f31 n4       # 指定用例
node tests/verify/run.mjs --allow-blocked  # 允许 BLOCKED 的退出码
node test/ui-page.mjs                  # 前端逻辑层（React stub）
node test/realtree.mjs                 # report-only 真实树
# 浏览器 E2E（本轮新增后）
node test/e2e/run.mjs --mode fixture --out .sandbox/reports/e2e/<ts>
node test/e2e/run.mjs --mode sandbox --base-url http://100.64.0.9:3090 --cookie .sandbox/run/cookie.txt --out ...
node test/e2e/run.mjs --mode oneshot --port 3311 --out ...
```

### 10.3 本轮设计文档落地后的对账清单

1. `docs/design/ui-redesign.md`（**尚待落地**）的每个交互/状态/组件验收条目 → 落到 UI-xx / THEME-xx / I18N-xx / A11Y-xx / 响应式编号；未映射前不开展最终验收。
2. `docs/design/backend-redesign.md`（已落地，见 §10.4）的缓存、并发、超时、错误模型、payload/扫描目标 → 落到 BE-xx 与 §5.3 数值；若与本文档门禁冲突，以「更严格且可复现」的一方为准并显式记录。
3. `docs/design/frontend-architecture.md`（已落地，见 §10.4）的构建/模块/测试钩子 → 落到 L3 夹具装配与 bundle 契约断言（`client.mjs` 需扩展：仍自包含、id/require 约束、新增模块不破坏 loader）；测试变更按 §3.1 控制。
4. 任何新增界面文案 → 同步 zh/en + `docs/copy-zh-en.md` + 计数，并加 I18N 断言。
5. 任何新增 API 字段/操作 → 更新 `contract.js`、`state`/`apply` 契约用例与 n4 脱敏用例。

### 10.4 与已落地设计文档的对账（2026-12-26 11:06 版本）

> 输入：`backend-redesign.md`（约 97KB）、`frontend-architecture.md`（约 131KB），`ui-redesign.md` 未落地；sandbox `.sandbox/README.md`。

| 来源 | 关键口径/目标 | 本文档落点 | QA 结论 |
|---|---|---|---|
| backend §1.2 基线 | 139 技能合成树：热 GET 配置读取 145 次；单次扫描 892 次配置读取/164 listDir/139 readText；注册表失效后首 GET 2 遍扫描（328/278）；toggle apply 32.46ms、2 遍、1791 次读取；payload 47,245B（约 340B/行）；50 台 MCP（20.3KB）热 build p50 2.82ms/p95 3.84ms（2.9MB 瞬时字符串）；16 MCP/320 工具 inventory 29,888B；120 工具行约 10KB | §1 基线补充、§5.1 BE-18..20、§5.3 | 已纳入为硬门禁基线；与本次 95 技能实测（0.57ms/42,131B）不矛盾（规模与夹具不同），报告中须注明口径 |
| backend §3.1 缓存目标 | 热 GET 0 扫描、配置读取 ≤8 次、0 次整份 stringify；注册表失效后首 GET ≤1 遍扫描；`state.invalidate()` 仍强制真实重扫（保 host-state §12） | §5.3、BE-18/19 | 接受为门禁；不得为过门禁修改 host-state §12 语义 |
| backend §3.2/§3.3 写入与开关 | fence/回读/apply 后 build 不放大扫描；toggle 仍须 `control.invalidate()`、rank 0 压制、不写 SKILL.md（f3cache/mutation 门禁） | §2.2 红线、BE-20、§6 | 接受；既有 f31/f3cache/f3competitor/mutation 必须原样通过 |
| backend §3.4 MCP 生命周期 | mount 超时默认 30s 可注入、`waitForService` 可取消、awaitTools 轮询 10ms→25ms、失败 lease 不写 mounts、describe 深掩码防泄漏 | BE-24、FI-24/FI-30、BE-12、G7 | 接受；测试用可注入超时，不在生产加测试后门 |
| backend §4.1 导出兼容 | 既有 `lib/*.js` 导出名保留（`apply` 返回 live handle 等），旧路径不断 | BE-21、G1/G7 | 接受；每个迁移步骤后 `check-refs` + 导出快照 + 全量门禁（BE-22） |
| backend §2.4/§6 迁移与边界 | 每步全绿；不在 Phase 1 做 ETag/压缩/裁剪 payload；不并发扫描 | BE-22、§3 门禁 | 接受；如后续要加压缩/裁剪需先补客户端契约与测试再评审 |
| frontend §7.3 性能预算 | client.js ≤160KB、CSS ≤18KB、gzip ≤50KB；首屏 ≤80ms；搜索 ≤16ms/键；展开分组 ≤30ms；全展开 139 ≤150ms/DOM ≤3000；120 工具首屏 20 个 ≤50ms/DOM ≤300；tab ≤16ms；pending ≤50ms；notice ≤50ms；卸载无泄漏；首次 1 次 /state、无轮询、focus 刷新规则 | §4.7（已改为其严格值）、§4.1/§4.6 | 已采用其更严格预算，并保留 200 技能压力值；包体基线 108,999B 已记录 |
| frontend §8/§10.3 | WAI-ARIA Tabs（`skn-page-tab-<id>`/`skn-page-panel-<id>`、aria-controls/labelledby、roving tabindex、方向键/Home/End）；开关 button role=switch aria-checked + aria-busy；aria-controls 分组/行；表单 aria-invalid/describedby；焦点管理；live region；`/`、Esc、Ctrl/Cmd+Enter 快捷键；`data-skn-*` 钩子 | §4.2/§4.3、A11Y-01..13、§4.1 选择器 | 接受；A11Y-02 基线红（ArrowRight 不动）将在本轮转绿；data 钩子仅 DOM、不暴露 secret/全量 state |
| frontend §10.4 E2E 场景 | 四入口、真实树、120+ 工具、409/403/500/网络断开、主题/窄屏/i18n、键盘/焦点、样式单标签/HMR、网络/焦点刷新 | §7.3 E2E 清单、UI/主题/i18n/响应式用例 | 已逐项映射（E2E-01/03/08/13/14/15/16/17 等）；新增“plugin detail 数据钩子/样式 HMR 单标签/焦点刷新 stale”观察项纳入 L3/L4 |
| frontend §11.2/§15.3 测试契约变更 | ui-page 取键方式、假 React 扩展、switch 按钮选择器、MCP 展开/两步删除文案、子导航不用 role=tab、配置面板保持挂载、工具计数、`1 skills`、copy 表计数 | §3.1 | 已建立「允许清单 + 证据要求」；所有变更需在 PR 逐条列出、断言数不得下降、不得放宽比较 |
| frontend §15.3 待确认项 | ① Skills 子导航 ARIA 角色；② 仅 mcp 页时发现配置可达性；③ 深链机制；④ 工具 head 文案；⑤ switch 按钮；⑥ MCP 展开文案；⑦ 两步删除；⑧ 配置 hidden 挂载；⑨ 单复数；⑩ 新键计数 | §3.1、§4.2/§4.4 | QA 默认立场：顶部 tabs 仍恰好 2/2；子导航 `role=group`+`aria-pressed`；仅 mcp 页把配置作为独立卡片可达；深链本期先 sessionStorage；保留 `mcp.tools.count` 文本；`1 skills` 记 known deviation。最终以 lead/ui-designer 决定为准，但**无论选哪种都必须同步测试与文案并留证据** |
| sandbox README | 访问/鉴权/启停/配置/已知限制、34 技能构成、UI 痛点、主 profile 11:02 外部 mtime 变化 | §7.1/§7.6、§2.3 | 已核对；启动/停止脚本未执行；主 profile 变化需 lead 核实（非 QA/沙箱） |
| `ui-redesign.md` | **未落地** | §10.3-1 | 最终验收前必须映射其验收清单；若其与 §3.1 冲突，交 lead 裁决并记录 |

**冲突处理**：设计文档与本文档门禁数值不一致时，**取更严格且可复现者**（例如前端性能采用 frontend §7.3 的 80/16/30ms，后端扫描采用 backend §3.1 的 ≤1 遍与 ≤8 次配置读取）；如设计目标在实现阶段被证明不可达，须在同一 PR 重新测量基线、给出原因与替代方案，经 lead/QA 书面批准后**显式**更新本文档 §5.3/§4.7，不得静默放宽。

---

*（完）本文档由 qa-baseline 生成；基线数字对应 2026-12-26 的代码与机器状态，复跑前请重新采集。*

---

## 11. 技能管理台重构（task-14/task-15）AC-01..33 E2E 映射（2026-12-26）

> PM spec：`docs/design/skills-page-product-spec.md`（AC 表 §10）；实施计划：`docs/design/skills-page-implementation-plan.md`。
> 用例：`test/e2e/cases/{skills-manage,skills-write,skills-settings,subnav,smoke,entries,errors,write,mcp-ui,errors-ui,api,perf}.mjs`；
> 锚点：spec §6.7 + 2026-12-26 与 frontend-arch 的补充约定（`data-skn-root/subnav/subnav-item/notice/settings/sources/source-row/bulk/confirm/conflict/conflict-use/conflict-preview/health-panel/advanced/list-footer/select-all/show-more/filter-category/filter-root/clear-filters`、`#skn-skills-search`、`#skn-conflicts-search`、`#skn-settings-trigger`、`#skn-settings-back`、`#skn-source-add-input`、`#skn-skill-toggle-<name>`、`#skill-mcp-panel-entry-mode`、`[data-skn-reset=<key>]`）。
> 新 UI 检测条件（`test/e2e/lib/skills.mjs`）：`[data-skn-skills-table]` + `[data-skn-health]` + `#skn-settings-trigger`。旧 UI 仍被服务时新用例记 **GAP**（不算失败），`smoke/subnav/entries/errors/write` 走 legacy 分支；新 `lib/client.js` 落地后自动切到新断言。写入/冲突写入/设置写入仅在 oneshot 隔离实例执行（共享 206 技能沙箱只读）。

| AC | 覆盖用例与断言要点 |
|---|---|
| AC-01 | `skills-manage`：1440×1000 默认 50 行、首屏可见 ≥8 行；无 `.skn_group`/入口与外观卡；健康条 4 radio 计数 = state 派生（沙箱 206/205/1/0）；唯一 h1 技能与 MCP 管理 + 标题层级不跳级；表格 caption/thead/th scope；`entries` 三表面标题规则 |
| AC-02 | `skills-manage`：50 行、`已显示 50 / 206`、`显示更多（剩余 156 个）` → 100 行 + 剩余 106、默认 DOM ≤1500 节点 |
| AC-03 | `skills-manage`：默认 A→Z；`tita`→2 行（state 派生），**限定 `.skn_skillName` 内 `<mark>`：xag-tita 名称含 tita、xag-weekly-report 名称无 mark 但 `.skn_rowDesc` 含 tita**；`xag tita` 首行 `xag-tita`：`.skn_skillName mark` 分别含 xag 与 tita（只包命中词，不包整名/整行）、`.skn_rowDesc mark` 含 tita、第二行名称仅 xag + 描述 tita；**单字符 `a` 搜索 0 个 mark**；`a`→50 行 + 宽泛提示；全字段搜索（autonomous/fixtures/skills-a/mlops 计数=state）；无结果空态 + `清除筛选` 回默认 50 |
| AC-04 | `skills-manage`：健康计数不含状态筛选（disabled/ineffective 切换后计数不变）；已关闭≠未生效；radio 单 Tab stop + ArrowRight；`关闭未生效` aria；分类/来源/查询组合范围计数 = state 派生且三态相加=全部；`清除筛选` 复位 |
| AC-05 | `skills-manage`：折叠行含冲突 chip/短来源/状态/开关且不含 SKILL.md；展开显示完整路径 + 复制文件路径 + 复制技能名 + 查看冲突。`skills-settings`：未生效行徽章/说明（mock，见 AC-14） |
| AC-06 | `skills-manage`：名称按钮 id/data 锚点、aria-expanded 切换、折叠无 aria-controls、展开 aria-controls 指向存在节点、展开后焦点留在名称按钮、折叠移除详情 |
| AC-07 | `skills-write`：单条开关 1 次 skill.toggle；焦点留在 switch（非 BODY）；通知 role=status + 已关闭「name」+ [撤销]；更新状态后才变；未生效通知（AC-14 mock）|
| AC-08 | `skills-write`：[撤销] → 1 次反向写入 → 状态恢复 + 已撤销；新写入替换上一次撤销目标（撤销只回退最新一次）；× 只关闭通知不改状态 |
| AC-09 | `skills-manage`：行 checkbox 独立于 switch；选 3 → `已选 3 / 当前筛选 206`；表头 indeterminate；表头全选=206 含未渲染；再点清空；`skills-write`：清除选择 |
| AC-10 | `skills-manage`：`显示更多`/展开保留选择；改查询/分类清空选择；清筛选后恢复；`skills-write`：刷新后选择收敛（部分失败 mock 保留 2 个仍存在的名字）|
| AC-11 | `skills-manage`：关闭所选首点 0 请求 + inline 确认（数量/跳过数/说明/默认焦点取消）；Esc 与取消回焦关闭所选；全选 206 时确认 205 个 + 1 个已关闭跳过。`skills-write`：确认 → 1 次 skill.bulk（仅变化名字）→ 清选择 + 通知 + 撤销 |
| AC-12 | `skills-manage`：仅选已启用时启用所选 aria-disabled；含已关闭时可用。`skills-write`：启用无确认、直接 1 次 skill.bulk enabled=true 仅含已关闭名字；通知 已启用 2 个技能 |
| AC-13 | `skills-write`：批量撤销 1 次 skill.bulk（按旧值分组，同一批全部恢复）；单条撤销 1 次 skill.toggle；撤销失败不乐观回滚保留通知（由撤销走真实 apply/失败路径覆盖；失败文案待实现落地后补） |
| AC-14 | `skills-write`：mock 3 applied + 2 refused → 通知 已关闭 3 个，2 个失败 + 失败原因；批量栏 已选 2；失败行保留选中、已处理行移出选择；刷新后按真实 state 收敛；mock applied+ok=false（关闭未生效）→ 行 state=ineffective、通知含 未生效、仍可撤销、移出选择 |
| AC-15 | `skills-write`：mock abort /apply → 恰 1 次尝试无自动重发、通知 写入结果未知、选择保留、服务端状态不变、重新读取；409 重试一次由 `write` 与 `api` 覆盖（stale 409 → 重读重试 → 200；过期 revision API 409）|
| AC-16 | `subnav` 只读 mock（route GET /state 返回 `writable=false`，刷新后恢复真实状态）：只读横幅说明可见；技能开关、行/全选 checkbox 全部 disabled；发现字段、恢复默认、入口 radio disabled；来源编辑器 上/下移/移除/添加输入与按钮/保存 disabled 或不可出现、点击不产生草稿变化与 0 写请求；冲突 `改用此文件` 不渲染（预览/确认 disabled，actions 拒绝）；仍可展开行、看到复制路径/复制名称；期间 applyRequests=0；恢复真实状态后开关可写。后端只读拒绝由 `backend-http` provider-unwritable 断言覆盖 |
| AC-17 | `subnav`：冲突卡片/候选短标签+完整路径/策略/可解决；改用此文件 → 预览（移到第 1 位、新胜者、全局提示、默认焦点取消）；取消/Esc 0 写 + 回焦。`skills-write`：确认 1 次 config.set roots（目标 root 置 0）→ 胜者切换 + 通知 + 撤销恢复 roots/胜者；无 #N 序号 |
| AC-18 | `subnav`：mock `resolvable=false` 与 `policy=error`（均 refresh state）→ 无改用此文件、显示原因 + 设置动作；恢复真实 state 后按钮回来 |
| AC-19 | `entries`：三表面标题规则、无重复标题/入口卡、页头按钮；`subnav`：设置模式隐藏 tabs/subnav、h2 来源与设置、返回回焦 trigger；入口卡仅设置内出现（`skills-settings` 字段存在 + 主界面无入口位置）|
| AC-20 | `subnav`：设置健康面板本地化 skipped-skill 错误标题 + 路径 + 复制路径 + `<details>` 原始信息（raw host message）；无 MCP 清单错误条断言（MCP 页无新错误条）；**P1-1：MCP 页 → 来源与设置 → 健康检查点「查看 N 处同名冲突」→ 设置关闭、activePage 切回技能、冲突子视图+卡片；mock 一条 ineffective 后点「查看 1 个关闭未生效」→ 设置关闭、切回技能、status=ineffective、仅 1 行且 row state=ineffective、健康计数 206/205/0/1、radio aria-checked=true；随后恢复真实 state 并复位 all 筛选**；错误格式 fallback 由 unit/selector 测试覆盖 |
| AC-21 | `subnav`（只读草稿）：上/下移仅改草稿 0 请求、首行上移 aria-disabled、相对路径 inline 拒绝且不追加、取消恢复。`skills-settings`：空/重复/相对路径拒绝、有效添加、保存 1 次 config.set roots、通知+撤销、失败 mock 保留草稿+错误+可重试、保存失败后撤销恢复；上/下移后焦点仍留在来源编辑器内（非 BODY），移除后焦点落到相邻行按钮或添加输入（PM P1 回归）|
| AC-22 | `skills-settings`：dirty 离开设置→列表（草稿保留、设置按钮 aria 含未保存）→重开保留→取消清除标记；**保存成功且撤销可用后再制造 dirty 草稿离开 → 仅显示「来源目录的修改尚未保存，已为你保留。」且不带撤销按钮（PM P1 回归，lastWrite 清除）**；来源保存/取消清 dirty；外部修改 roots + 刷新 → 漂移横幅 + 重新载入（0 写、替换草稿）与保留我的修改（保留草稿）；beforeunload 仅单测（E2E 记 SKIP）|
| AC-23 | `subnav`：未改失焦 0 写；`skills-settings`：未改失焦 0 写、改后失焦/Enter 1 次 config.set（maxDepth 5↔4）、非法值 0 写 + 内联错误/无效态、checkbox 即改即写、高级默认折叠、9 个恢复默认按钮（无 roots）、显式点击触发一次 config.unset（UI 断言 + apply 次数/state 变化；op 类型细项由 api/实现落地后核对）|
| AC-24 | `skills-settings`：仅插件页/侧边栏 radio 或 select → 1 次 config.set entryMode → 侧边栏入口即时卸载/挂载并恢复；主界面与 `entries` 无入口卡 |
| AC-25 | `skills-manage`：`/` 聚焦技能搜索；搜索到首个行 switch ≤6 次 Tab；状态 radiogroup 最多 1 个 Tab 停靠；无未命名可聚焦元素；`subnav`：确认/预览默认焦点取消、Esc 回焦、设置返回回焦 trigger |
| AC-26 | `skills-manage`：原生 table/caption/th scope=col+row；全选 aria-label 含数量；行 checkbox aria-label 选择「name」；switch role/aria-checked/aria-label（关闭/启用/取消关闭）；aria-controls 仅指向存在节点；健康 radio role/checked；`smoke`：ariaSnapshot |
| AC-27 | `skills-manage`：1440×1000/1280×800/768×1024/390×844 overflowInfo（无横向溢出、root 适配、无裁切控件）+ 390 首行名称/开关在视口内 + 截图；`smoke`：1440/1280/1024/768/390 全页；`entries`/`subnav` 在各宽度下无裁切 |
| AC-28 | `skills-manage` 与 `smoke`：dark/light 切换、body 背景变化、data-ds-dark-theme 标记 + 截图 |
| AC-29 | `skills-manage`：`emulateMedia({ reducedMotion: 'reduce' })` 后开关轨道/滑块 computed transition 为 none/0s；其余 reduced-motion 规则（spinner、menu）由 `test/ui-page.mjs`/样式单测覆盖 |
| AC-30 | `skills-manage`：默认 DOM ≤1500 节点；搜索→行更新耗时（Playwright 粗测 ≤400ms，handler 级 ≤100ms 预算由 unit/perf 覆盖）；`perf`：143 技能 HTTP P50/P95、payload/字节、无正文 canary |
| AC-31 | `smoke`/`subnav`/`mcp-ui`/`errors-ui`：MCP 行数=state、工具数、展开工具列表、失败徽章+lastError、两步删除、增删改重注册导入错误本地化；无新增 MCP 错误条 |
| AC-32 | 全量门禁 `node test/all.mjs`（临时副本）**24 suites failed=0 blocked=1（f44 环境）skipped=0**、verify **13 passed / 0 failed / 1 blocked / 134 断言**、1930 PASS 行；严格后端 `DSH_PERF_STRICT=1 node test/backend-perf.mjs` 42 PASS（139 技能 P95 0.45ms / 50-MCP 3.03ms / describe 0.39ms / 并发 ranks PASS）；`test/ui-page.mjs` 重写由前端完成（**681 checks**，原 273）；E2E 最终（`lib/client.js` **304,913B @18:36:06**，build --check up to date，含评审 P1-1/P1-2 修复）：**sandbox 5 cases / 402 checks 全 PASS**（entries 36、errors 12、skills-manage 151、smoke 74、subnav 129）、**oneshot 7 cases / 329 pass / 0 fail / 1 skip**（api 26、errors-ui 27、mcp-ui 37、perf 17、skills-settings 106+1skip、skills-write 83、write 33）；证据 `.sandbox/reports/e2e/task15-p1-final-{sandbox,oneshot,gate}`、`task15-p1-sandbox-1`、`p1-review-report.md`、`task15-report.md` |
| AC-33 | 所有 E2E 用例末尾诊断：0 console error（按用例 note 容忍注入错误）、0 pageerror、0 失败请求（注入/中止除外）、仅 GET /state + POST /apply、无新 API 字段（`skills-manage` 断言 /state 键集合不变）、无外部网络；`api`/`perf` 契约与性能；宿主 tokens 由样式单测/审查覆盖 |

**未覆盖/边界（最终验收时）**：真实浏览器的 `beforeunload` 弹窗未触发实测（E2E 记 SKIP，由单测/代码审查覆盖）；撤销失败（`skills.undoFailed`）与只读真实 provider（非 mock）的 UI 路径未单独模拟，只读由 route mock `writable=false` 覆盖；axe-core 不在本机（用 ariaSnapshot + 键盘/焦点/结构断言）；非 loopback 宿主未活验；E2E 未接入 npm test，且**应串行运行**（sandbox 与 oneshot 并行时曾出现一次瞬时 HTTP 405，单独复跑通过；详见 `task15-report.md`）。**评审 P1-1/P1-2 修复后冻结：`lib/client.js` 304,913B @18:36:06（`build --check` 通过）；该阶段实测见上表与 `.sandbox/reports/e2e/task15-p1-final-*`；legacy GAP 分支保留用于旧构建回退。后续顶栏重构阶段见 §12（335,844B @2026-12-27 10:01:29）；**1.15.0 最终交付构建/数字见 §13（337,762B @2026-12-27 10:41:46，sandbox 6/650、oneshot 7/331+1skip、门禁 24/2052/787、version-check 21/21）。**

---

## 12. 顶栏（Chrome）专项重构（task-22）AC-C1..C15 E2E 映射（2026-12-27；335,844 历史阶段，1.15.0 最终见 §13）

> 方案：`docs/design/skills-page-chrome-redesign.md`（方向 A 双行工作台栏 + 设计/评审最终对齐：AC-C2 390≤180、AC-C9 紧凑全选 44×44 仅复选框、AC-C10 桌面 6 Tab/390 实测 5 Tab（≤6，spec 文字写 6，PM/前端/QA 以实测 5 记录）、AC-C15 H1/Row1 全可见）。
> 新用例：`test/e2e/cases/chrome.mjs`（sandbox 只读，190 checks；含 768/390 设置 h2 可见+Row1 无溢出/无重叠断言）；适配用例：`entries`/`skills-manage`/`subnav`/`smoke`/`errors`/`write`（新 chrome 锚点与 sr-only 标题/副标题）、`skills-settings`/`skills-write`（既有 DOM 行为回归）。
> 锚点（与 frontend-arch 对齐）：`header[data-skn-chrome]`、`[data-skn-nav-band]`、`[data-skn-tool-band=skills|conflicts|mcp]`、`[data-skn-primary-tabs][role=tablist]`、`[data-skn-subnav]`+`[data-skn-subnav-item]`、`[data-skn-status-group]`（4×`[data-skn-status]`、id `skn-status-*`、aria-label「关闭未生效 N」）、`[data-skn-alert-button]`（N>0 才渲染，open 时 aria-controls=skn-alerts-popover）、`#skn-alerts-popover[role=menu]`+`[data-skn-alert-item]`（skipped-skill/other-discovery/missing-root/ineffective，不含冲突）、`[data-skn-clear-filters]`（仅 filtering，DOM 在搜索前）、`#skn-skills-search`、`[data-skn-filter-category]`/`[data-skn-filter-root]`、`[data-skn-select-all-compact]`+`[data-skn-select-all-compact-input]`（<640 显示 44×44 仅复选框）、`[data-skn-filters-button]`（open 才 aria-controls=skn-filters-panel）、`#skn-filters-panel[role=region]`+`[data-skn-filters-category]`/`[data-skn-filters-root]`/`[data-skn-filters-clear]`/`#skn-filters-done`、`#skn-conflicts-search`+`[data-skn-conflicts-count]`、`#skn-mcp-search`+`[data-skn-mcp-status-group]`/`[data-skn-mcp-status]`+`[data-skn-mcp-count]`、`#skn-page-subtitle.skn_srOnly`（root aria-describedby）、设置 Row1 `#skn-settings-back`+h2+刷新（无 tool band/tabs/subnav/status/trigger）。旧 `[data-skn-health]`/`[data-skn-alert]` chips 已移除。

| AC | 覆盖用例与断言要点 |
|---|---|
| AC-C1 | `chrome`：1440×1000 root→表顶 **128px ≤130**；首屏可见 **11 行 ≥10**；批量栏出现时 ≥9；nav/tool band 各 44px（40–52）；DOM 行 50。截图 `chrome-1440-final`。 |
| AC-C2 | `chrome`：390×900 fine 表顶 **154px ≤180**、首屏完整 7 行（≥6）、无横向溢出/裁切；Row3 状态分段单行可横滚（fine 宽 152≥120），紧凑全选 44×44 仅复选框；coarse 表顶 **170px ≤180**、无 overflow、无 clip；已知 P2：coarse 首屏完整 5 行（≥6 仅 fine 满足，PM 记为已知 P2）。截图 `chrome-390*`。 |
| AC-C3 | `chrome`：768×900 表顶 **128px ≤140**；首屏完整 8 行 ≥8；无溢出/裁切；搜索宽 ≥250；内联分类/来源与图标操作可用；h1 sr-only。 |
| AC-C4 | `chrome`：1440 NavBand 内容占用 ≥90%；ToolBand 填充 ≥95%；搜索宽 **523px ≥420**；768 搜索 ≥250；tabs/subnav 均 ≤ 40% 内容宽（非整宽稀疏带）。 |
| AC-C5 | `chrome`：NavBand→ToolBand **8px**、ToolBand→表格 **12px**；批量栏出现时 ToolBand→批量栏 8、批量栏→表格 12（±1）；无 0px 接触带。 |
| AC-C6 | `chrome` + `smoke`/`subnav`/`skills-manage`：2 个 `role=tab`（技能/MCP，roving/aria-controls 有效）、子导航 2 按钮 + aria-current + 冲突 badge「1」aria-label；状态 4 项计数口径不变；搜索/分类/来源/清除；设置/刷新；切冲突/MCP/设置模式均正确；行/批量/冲突/设置既有 AC-01..33 回归通过。 |
| AC-C7 | `chrome`：⚠ 按钮仅 N>0 渲染（真实 1：skipped-skill；冲突不计入；N=0 mock 时按钮消失且冲突 badge 保留）；click 打开 `role=menu` 非 modal 弹层（焦点 item0、aria-expanded/aria-controls 仅打开时设置）；条目=非冲突注意项；Esc 关闭回焦按钮、外点关闭；mock 2 项（skipped + missing-root）时 ↑↓ 移动、Enter 分别跳设置健康面板 / 来源添加输入（focus `skn-source-add-input`）；不显示冲突项。 |
| AC-C8 | `chrome`：技能清单无旧 `[data-skn-alert]` chip；工具带文本不含「同名冲突/处同名冲突」；冲突数仅在子导航 badge（文本 1 + aria-label「1 处同名冲突」）与冲突页「共 1 处同名冲突」。 |
| AC-C9 | `chrome`：390 fine/coarse compact `[data-skn-select-all-compact]` **44×44**、文字不可见（span display:none，aria-label/title 保留全称）、三态 false→mixed→true 及再点清空、全选 206 与 bulk 栏一致、可见全选唯一（表头全选 <640 隐藏）；Row3 状态可视宽 fine 152 / coarse 140 ≥120，status/compact/filter 同排；Row1 tabs/subnav/actions 矩形互不相交；筛选面板（`#skn-filters-panel` region）：过滤即时生效+清选择+按钮活动计数、面板内清除→焦点到 `skn-filters-done`、Esc/外点关闭回焦 `skn-filters-button`；面板打开无横向溢出；打开时 aria-controls 指向存在节点、关闭时不悬空。 |
| AC-C10 | `chrome`：`/` 聚焦搜索（1440/390）；桌面 搜索→首行开关 **6 Tab**（分类→来源→全选→行复选→名称→开关；清除筛选激活时仍 6，且 clear 在 DOM/视觉搜索前）；390 实测 5 Tab（compact 全选→筛选按钮→行复选→名称→开关；断言 5–6 记录实测，无 tabpanel 停靠）；tabs roving/aria-controls、状态 radiogroup 单 Tab 停靠 + ←→、告警弹层键盘、筛选按钮 `#skn-filters-button`/`skn-filters-done`；无未命名可聚焦元素。 |
| AC-C11 | `chrome` + `entries`：tabs/tablist 与子导航独立；panel h1 可见、pluginsTab/detail sr-only h1、settings h2；root `aria-describedby=skn-page-subtitle` + sr-only 副标题不在可见界面；text tokens/亮暗截图（冲突/MCP 各 light/dark）；CDP touch 模拟 `(pointer: coarse)` 下 alert/filter/settings/refresh/tabs/subnav/status(4)/search/compact/行开关/行 checkbox 命中均 ≥44×44，filter 面板 select/完成 ≥44；键盘焦点环（outline/box-shadow）可见。 |
| AC-C12 | 回归：`smoke` 74、`subnav` 129、`skills-manage` 152、`entries` 48、`errors` 12、`chrome` 190（sandbox 合计 **6 cases / 605 checks**）；oneshot 7 cases **329 pass / 1 skip**（api 26、errors-ui 27、mcp-ui 37、perf 17、skills-settings 106+1skip、skills-write 83、write 33）；临时副本门禁 **24 suites failed=0 blocked=1(f44) skipped=0、verify 13 passed/134 断言、2014 PASS 行、ui-page 755/755**；严格后端 perf 42 PASS；`build --check` up to date；i18n 成对；后端测试未动。 |
| AC-C13 | `chrome`：MCP→`#skn-settings-trigger`→settings 渲染；Row1 仅 `#skn-settings-back`（← 返回 MCP）+ h2「来源与设置」+刷新；无 tool band/tabs/subnav/status/trigger；健康检查+来源目录存在；back 返回 MCP tab 且 MCP 行/工具带恢复；从技能进设置无 tool band；back 回焦 `skn-settings-trigger`。**768 与 390（<860 容器）进设置：h2「来源与设置」可见（非 sr-only/1×1/absolute/clip，宽高≥50×20，实测 85×24）、back/h2/refresh 无重叠无裁切、nav/doc 无横向溢出、无 tool band/tabs；退出回技能并回焦 trigger**（评审 task-23 P1 回归防线）。设置全部行为由 `skills-settings`/`subnav` 回归（106+129 checks）。 |
| AC-C14 | `chrome`：冲突工具带=搜索+「共 1 处同名冲突」，无技能状态/分类/来源/告警；MCP 工具带=搜索+4 状态 radio+「4 个服务器」，无技能控件；切换前搜索 `sandbox`+状态 `enabled`→冲突→回技能保持值与 2 行；MCP 搜索独立保留（bing→1 行→清空 4 行）；冲突/MCP 工具带 light+dark 截图；无写请求。 |
| AC-C15 | `chrome`：1440/1280 `h1.innerText === 技能与 MCP 管理`、无 ellipsis、scrollWidth≤clientWidth、未被裁切；Row1 h1/tabs(2)/subnav(2+badge)/status(4)/来源与设置/刷新全部可见、同一 44px 行、无裁切、flex-wrap nowrap；Row2 告警/搜索(≥420)/分类/来源完整可见；768/390 h1 sr-only 不出现半个标题；1280 H1 完整（132px 宽）。 |

**最终证据（构建 `lib/client.js` 335,844B @2026-12-27 10:01:29，frontend-arch 冻结；HEAD 2c90f50 无 commit；task-24 复跑）**：
- Sandbox：`node test/e2e/run.mjs --mode sandbox --out .sandbox/reports/e2e/task24-final-sandbox` → **6 cases / 605 checks 全 PASS**（chrome 190、entries 48、errors 12、skills-manage 152、smoke 74、subnav 129；142.5s；0 写请求）。
- Oneshot：`node test/e2e/run.mjs --mode oneshot --out .sandbox/reports/e2e/task24-final-oneshot` → **7 cases / 329 pass / 0 fail / 1 skip**（181.6s；串行；无 405/残留；perf P50 41.95ms/P95 52.57ms/payload 51,243B=358B/技能）。
- 门禁：临时副本 `node test/all.mjs` → exit 0；`suites=24 failed=0 blocked=1(f44 环境) skipped=0`；verify 13 passed/0 failed/1 blocked/134 断言；**2014 PASS 行**；ui-page **755/755**、selectors 224/224、i18n 18/18、panel-api 16/16、client 30/30；`DSH_PERF_STRICT=1 node test/backend-perf.mjs` 42 PASS（P95 0.50/1.23/0.31ms、并发 ranks PASS）；`build --check` up to date (335844) → `.sandbox/reports/e2e/task24-final-gate/`。
- 服务：3080 pid 4602、dsh-web active；3090 健康（revision=1、206 技能、1 冲突、1 error、writable=true；QA 未重启/未写）；无临时目录/331x 监听/残留 chromium；仓库内无 `.sandbox`。

**顶栏阶段（task-22/24）发现并修复的真实缺陷（均已复验通过）**：① Row1 高度 132→128（≤130）；② tabpanel tabIndex=0 多一个 Tab 停靠（改 -1，桌面 6/390 5）；③ 390 清除筛选后焦点丢 BODY 导致 Esc 不关面板（清除后焦点→`skn-filters-done` + document 级 Esc 兜底）；④ coarse 状态 chip 被窄屏容器规则覆盖回 32px（改 44）；⑤ 390 紧凑全选 174px 挤压 Row3 状态至 88px 且 coarse tabs/subnav 重叠（改 44×44 仅复选框、隐藏文字，Row3 状态 152/140、Row1 无重叠）；⑥ **独立评审 task-23 P1**：容器 <860 时设置模式 h2「来源与设置」被通用 sr-only 规则连带隐藏（335844 将规则限定 `.skn_chrome:not(.skn_chrome-settings) .skn_chromeTitle`；QA 新增 768/390 设置 h2 与 Row1 无溢出/重叠断言）。测试自身问题：root 自身 aria-describedby 扫描、tbody check-hit 选择器、coarse 面板打开时量 chromeHeight、390 表头不可点改 blur 等。

**未覆盖/已知项**：390 coarse 下首屏完整行 5（P2，fine 7；PM 验收/独立评审已记录）；spec 文字 AC-C10 390 写 6 而实测/PM/前端一致为 5（断言 5–6 并记录实测 5）；独立评审 task-23 结论：P0=0、P1=1（已修复关闭）、P2=6 组进 backlog（告警 N→0 残留 alertsOpen、`/` 未避让弹层、进入设置初始焦点、coarse 5 行、代码卫生/派生重复、测试/文档缺口——其中窄屏设置 h2 断言与文档同步已由 task-24 补齐），详见 `docs/design/skills-page-chrome-review.md`；真实 beforeunload/axe/非 loopback 同 §11；E2E 未入 npm test，CI 应串行。

---

## 13. 1.15.0 P2 收敛 + 自定义复选框 + 最终发布前门禁（task-28，2026-12-27）

> 最终冻结构建：`lib/client.js` **337,762 B @2026-12-27 10:41:46**（`package.json` / README / CHANGELOG **1.15.0**；md5 `6b1ba4284c4be3d2a33c3aea4a37ca76`、sha256 `a31c8d07c738453010cbe055269e6e9f7dea8e9b43ec7aa72de7d3ac80b36068`；`node scripts/build-client.mjs --check` → up to date (337762 bytes)；HEAD `2c90f50` 无 commit、36 条工作区条目；与 335844 差异为 task-25/26/27 的 P2 修复 + 复选框重构 + 版本/文档）。
> 评审状态：task-23（顶栏评审，335844）已完成（P0=0、P1=1 修复关闭、P2=6 组）；**task-29（P2 收敛/复选框/1.15.0 发布就绪独立评审）已完成（2026-12-27 11:03，`docs/design/release-1.15.0-review.md`）：P0=0、P1=0、P2=6 项，结论「可交付用户体验：是；可提交：基本具备」**（提交前完成 P2-1 rebase 保留 origin/master 174043c 的 MIT+NO CLAUDE、P2-2 确认 CHANGELOG 1.14.0 既有占位文本、P2-3 QA 数字回填——P2-3 已由本节/acceptance-report 完成）；task-25（PM 发布说明 `docs/design/release-1.15.0.md` 276 行 / CHANGELOG 725 行）、task-26（复选框规范 `docs/design/checkbox-restyle.md`）、task-27（实现）已完成；task-30（commit/tag/push/npm）与 task-31（沙箱 1.15.0 部署/截图/README）待执行。发布前不得声称已发布。

### 13.1 最终实测数字（337,762 / 1.15.0）

| 项 | 结果 | 证据 |
|---|---|---|
| Sandbox 只读 E2E（串行，3090） | **6 cases / 650 pass checks 全 PASS**（153.3s；0 fail/gap/skip；0 写请求；另 5 条 `t.note`：chrome 3、errors 1、skills-manage 1）：逐项 pass = **chrome 228**（含 note 检查 231）、entries 48、errors 12（13）、**skills-manage 155**（156）、smoke 74、**subnav 133** | `.sandbox/reports/e2e/task28-final-sandbox/` |
| Oneshot E2E（串行） | **7 cases / 331 pass / 0 fail / 1 skip**（172.4s；api 26、errors-ui 27、mcp-ui 37、perf 17、skills-settings 106+1skip、**skills-write 85**、write 33；无 405/残留；perf P50 44.38ms / P95 53.61ms / max 141.81ms；payload 51,243B=358B/技能） | `task28-final-oneshot/` |
| 全量门禁（临时副本 `node test/all.mjs`） | **exit 0；suites=24 failed=0 blocked=1(verify:f44 环境) skipped=0**；verify **13 passed / 0 failed / 1 blocked / 134 断言**；**2052 PASS 行**；ui-page **787/787**、selectors **224/224**、i18n **18/18**、panel-api **16/16**、client **36/36**、version management **21/21** | `task28-final-gate/test-all.log` |
| 版本检查 | `node test/version-check.mjs` → **21/21 checks passed**（CHANGELOG/semver/one source；1.15.0） | `task28-final-gate/version-check.log` |
| 严格后端性能 | `DSH_PERF_STRICT=1 node test/backend-perf.mjs` → **42 PASS**：139 技能 P95 **0.47ms≤2**、50-MCP **2.38ms≤8**、describe **0.30ms≤5**、并发 ranks PASS | `task28-final-gate/backend-perf-strict.log` |
| 构建新鲜度 | `lib/client.js is up to date (337762 bytes)`；md5/sha256 与 frontend/PM 记录一致 | `task28-final-gate/build-check.log` |
| 环境 | 3080 pid 4602 / dsh-web active；3090 pid 958930 健康（revision 1、206 技能、1 冲突、1 error、writable=true；QA 未重启/未写）；无临时目录/331x 监听/残留 chromium；仓库内无 `.sandbox`；无 commit | 本表 + §13.5 |

### 13.2 自定义复选框（task-26/27）E2E 断言

- **DOM/视觉**：行 `label.skn_checkHit > input.skn_rowCheck + span.skn_checkBox`、表头 `label.skn_checkHit.skn_checkHitHead > input.skn_selectAll + span.skn_checkBox`、390 compact `label.skn_compactSelectAll > input.skn_selectAll + span.skn_checkBox + span(文字)`；原生 `input[type=checkbox]` 保留，`opacity:0`、`appearance:none`、`position:absolute` 铺满 label 命中区；`.skn_checkBox` 三处均 **18×18、border-radius 5px、实线边框、非透明底**、`aria-hidden=true`；无 `data-skn-*`/`aria-label`/`aria-checked`/`indeterminate` 丢失。
- **命中区**：fine 行/表头 label+input **28×28**；coarse 行 label+input **44×44**（390 coarse 可见 7/7 行全部 44×44，行开关/名称按钮 ≥44）；compact label+input **44×44**、可见 box 18×18、文字不可见（fine/coarse）；`input` 与 label 矩形一致（透明覆盖命中）。
- **交互/状态**：hover 改变未选框 border/background；点击/全选后 checked 亮色 `rgb(15,17,21)` 填充 + `::after=1`/`::before=0`；选一行后表头 mixed（`indeterminate=true`、`aria-checked=mixed`、横向条 `::before=1`、`::after=0`）；取消恢复空框；聚焦行 checkbox 按 **Space** 切换并显示/隐藏批量栏；键盘 Tab 到表头全选时 `.skn_checkBox` 出现 **2px outline（offset 2px）**；暗色下未选 bg/border 切到暗 token、checked 反转为 `rgb(249,250,251)` 底 + 深色勾；亮色恢复。
- **只读/禁用**：`subnav` AC-16 mock `writable=false` 下所有 checkbox disabled，`.skn_checkBox` opacity **0.5**，label/box cursor `not-allowed`；只读展开/浏览仍可用且 0 写。
- **布局不变**：1440 行高（前 8 行取整）`[83,63,63,83,63,83,63,63]`、表顶 **128**；768 表顶 128；390 fine 表顶 202（root 相对 chromeHeight 154）/ coarse 218（chromeHeight 170）；390 fine 首行 90；coarse 行高 106/107/133（仅窄屏 coarse 行 padding 10→8，实现 task-27 已披露）。

### 13.3 P2 收敛 E2E 断言（chrome/subnav/skills-manage/skills-write）

- **告警 N→0→N>0**：popover 打开时用 JS 触发刷新把 N 降为 0（popover 卸载、按钮消失、冲突 badge 保留），再刷新恢复 N>0 → 告警按钮恢复但 **不自动展开 popover**（`aria-expanded=false`、popover count 0）。
- **`/` 避让弹层**：告警 popover 打开（焦点 item0）按 `/` 焦点仍在 item0 且弹层保持打开；390 筛选面板打开（焦点分类 select）按 `/` 焦点仍在面板 select 且面板保持打开。
- **设置初始焦点/标题**：1440（MCP→设置、技能→设置）、768、390 进入设置后初始焦点 `#skn-settings-back`；返回回焦 `#skn-settings-trigger`（MCP→设置→返回 MCP）；768/390 设置 h2「来源与设置」可见（85×24）、Row1 无溢出/重叠。
- **筛选按钮/清除按钮标签**：FilterButton `aria-label` 0 项=`筛选`、1 项=`筛选，1 项生效`、清除后回 `筛选`；桌面工具带清除、390 面板清除、skills-manage 空态清除 3 处按钮均 `aria-label=清除筛选`。
- **冲突徽章三态**：`subnav` 真实 eligible → `.skn_badge-ok`「可解决」；mock `resolvable=false` → `.skn_badge-muted`「本插件无法改变」；mock policy=error → `.skn_badge-muted`「需调整策略」；对应说明/设置入口保持。
- **批量 generic 失败**：`skills-write` partial mock 带 `detailCode=generic` 的拒绝结果时，notice 主文案「已关闭 3 个，2 个失败」**不含「未保存，请查看原因。」**，原始 `permission denied` 仅保留在「技术详情」details 中；失败行保留选中、已应用行取消勾选等原回归保持。
- **详情「查看冲突」左对齐**：`skills-manage` 展开冲突行后 `.skn_detailConflict` 为 `flex-start`，按钮左缘与容器左缘偏差 ≤1px。
- **首屏完整行数（实测）**：1440×1000 **11**；768×900 **8**；390×900 fine **7**（compact 44×44）；**390×900 coarse 6 整行**（第 6 行底 885；行高 106/107/133；44 命中 7/7）；**390×844 coarse 5 整行**（已知接受项，release 说明记录）；390 fine 844 6 整行。
- **回归**：既有 AC-01..33/顶栏 AC-C1..C15 全部保持（650/331+1skip，0 fail/gap）。

### 13.4 证据与文档同步

- 证据：`.sandbox/reports/e2e/task28-final-{sandbox,oneshot,gate}/`、`task28-report.md`；实现/PM 证据 `.sandbox/reports/task27/`、`.sandbox/reports/checkbox/`、`.sandbox/reports/skills-chrome/release-1150-pm.json`。
- 文档：`docs/design/release-1.15.0.md`（PM，276 行）、`CHANGELOG.md`（725 行）、`docs/design/skills-page-pm-acceptance.md` §10（239 行）、`docs/design/acceptance-report.md`（QA 最终 1.15.0 数据）、`test/e2e/README.md`（337,762/650/331+1skip + 新断言说明）。

### 13.5 未覆盖/残余风险（发布前）

- `390×844 coarse` 首屏完整 5 行（390×900 已修至 6；PM/设计/发布说明接受为已知项）。
- 真实 `beforeunload` 弹窗未在 E2E 触发（SKIP，单测覆盖）；只读真实 provider 仅后端测试（UI 只读用 route mock）；axe-core 不在本机；非 loopback 宿主未活验；E2E 未入 `npm test`，CI 必须串行（sandbox→oneshot；本轮串行无 405/残留）。
- **独立评审 task-29 已完成**：P0=0、P1=0、P2=6 项，可交付/基本可提交（`release-1.15.0-review.md`；P2-1 rebase 保留 174043c、P2-2 确认旧占位文本为提交前必做，P2-3 已回填）；**task-30（commit/tag/push/npm 发布）与 task-31（1.15.0 沙箱部署/截图/README）尚未执行**；当前无 commit、未发布；最终发布以 task-30/31 完成为准。

