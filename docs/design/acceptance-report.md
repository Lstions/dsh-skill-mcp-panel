# 最终验收报告 · dsh-skill-mcp-panel 1.15.0（技能管理台 + 双行工作台顶栏 + P2 收敛）

> 验收人：qa-baseline · 初版：task-11（2026-12-26 13:02–13:20） · 技能页重构更新：task-15/22（2026-12-26 18:45） · 顶栏 335818/335844 更新：task-24（2026-12-27 10:05/10:12） · **1.15.0 最终更新：task-28（2026-12-27 11:06）**
> **最终结论：可以交付（QA/PM/独立评审均无未关闭 P0/P1）**。最终冻结构建 **`lib/client.js` 337,762 B @2026-12-27 10:41:46**（版本 **1.15.0**）；独立评审 task-29 完成：P0=0、P1=0、P2=6 项（发布流程/文档/轻微依赖；其中 P2-3 QA 数字回填已由本报告与 test-strategy §13 完成；P2-1/P2-2 提交前核对见 §7）。未 commit、未发布（task-30/31 待执行）。

## 1. 最终版本与基线

| 项 | 值 |
|---|---|
| 仓库 / 分支 / HEAD | `/home/bcat/workspace/dsh-plugins/dsh-skill-mcp-panel`，`master`，`2c90f50`（**无新 commit**；`git status --short` 36 条工作区条目；origin/master 174043c 领先 1 提交） |
| 版本 | `package.json` / `README.md` / **CHANGELOG 1.15.0**（CHANGELOG 725 行；发布说明 `docs/design/release-1.15.0.md` 276 行；`test/version-check.mjs` 21/21） |
| **最终冻结构建** | `lib/client.js` **337,762 B @2026-12-27 10:41:46**；md5 `6b1ba4284c4be3d2a33c3aea4a37ca76`、sha256 `a31c8d07c738453010cbe055269e6e9f7dea8e9b43ec7aa72de7d3ac80b36068`；`node scripts/build-client.mjs --check` → **up to date (337762 bytes)** |
| 宿主 | DSH `0.4.0-alpha.1`（`/home/bcat/workspace/deepseek-harness`） |
| 沙箱 3090 | 监听 pid 958930（外部成员操作后；QA 未重启/未写）；`GET /state` 200：`revision=1`、**206 技能**、**1 冲突**（sandbox-conflict-demo，first-wins，可解决）、errors 1（skipped/self-improving 不可读）、writable=true；4 MCP |
| 主服务 3080 | pid **4602**；`dsh-web.service` **active**；QA 未重启/未写入 |

## 2. 改动摘要（截至 1.15.0 最终构建）

- **后端**（task-11 起，本轮未改）：`lib/index.js` 拆分 `config/provider/operations/mcp-manager/watcher/concurrency/mask/mcp-format/mcp-import`；分层/缓存 state、payload 裁剪；写队列串行/revision fence/批量限制；MCP 预检/超时/detailCode/lastError/sanitize；旧导出兼容。
- **前端技能管理台**（task-14/15）：平铺 50 行清单、全字段搜索/相关度/名称+描述高亮、状态/分类/来源筛选与真实计数、显示更多、行详情、选择/全选当前筛选/批量关闭确认/启用无确认、一层撤销、部分失败/未生效/网络未知、冲突视图（预览/确认/撤销、不可解/策略解释）、设置模式（健康检查本地化+原始信息、来源目录草稿编辑器/校验/保存/取消/失败保留/未保存守卫/服务器漂移横幅、发现/策略/入口/高级字段/恢复默认、失焦不写、入口即时生效、只读全部禁写）。
- **双行工作台顶栏**（task-21/22/24）：`WorkbenchChrome` = `NavBand`（Row1 44px：panel 可见 h1 / 其他表面 sr-only h1，tabs，子导航+badge，状态分段，弹性空隙，来源与设置/刷新）+ `ToolBand`（Row2 44px：技能=⚠N + 清除筛选（搜索前）/搜索/分类/来源；冲突=搜索+总数；MCP=搜索+状态分段+服务器数）；<640 三步网格 + 非 modal 筛选面板；告警 ⚠N 弹出 `role=menu` 弹层（不含冲突）；副标题仅 sr-only；设置 Row1（返回+h2+刷新，<860 h2 可见 85×24）；H1 完整不截断；粗指针全控件 ≥44×44。
- **1.15.0 P2 收敛 + 自定义复选框**（task-25/26/27）：
  - **复选框重构**：行/表头/390 compact 三处统一为原生 `input[type=checkbox]`（`opacity:0; appearance:none; position:absolute` 铺满 label 命中区）+ `.skn_checkBox` 视觉框（**18×18、圆角 5px、1.5px 描边、品牌填充/白勾/半选横线**）；fine 命中 28×28 / coarse 44×44 / compact 44×44 仅图标；hover、focus-visible（2px outline offset 2px）、checked/mixed（`aria-checked`/indeterminate 保留）、disabled/只读（box opacity .5 + not-allowed）、暗色 token 反转；**行高/表顶不变**（1440 行高 83/63/63/83、表顶 128；390 fine 90/91；仅 390 窄屏 coarse 行 padding 10→8，行高 106/107/133）。
  - **P2 修复**：告警弹层打开时 N→0 清 `alertsOpen`、恢复 N>0 不自动弹；`/` 在 alert popover / 筛选面板打开时不抢焦点；进入设置初始焦点 `#skn-settings-back`（返回技能回 trigger、返回 MCP 回 MCP）；FilterButton `aria-label` 0 项「筛选」/N 项「筛选，N 项生效」；工具带/面板/空态 3 处清除按钮 `aria-label=清除筛选`；冲突徽章三态（可解决=ok、需调整策略=muted、本插件无法改变=muted）；bulk generic 失败通知不再拼「未保存，请查看原因。」（原始详情仅保留在技术详情）；详情「查看冲突」左对齐；derive 复用（3→1）+ 未用 `selecting` 清理 + chrome CSS 重复规则合并；**390×900 coarse 首屏 6 整行**（844 维持 5 整行，接受项）。
- **测试**：`test/ui-page.mjs` **787 checks**；selectors 224、i18n 18、panel-api 16、client 36、version-check 21、build-check；`test/all.mjs` 24 suites；E2E `chrome` **228** pass、`subnav` 133、`skills-manage` 155、`skills-write` 85；E2E README 修复历史反引号转义并同步 1.15.0。
- **文档**：`docs/design/`（产品/实现/顶栏方案与对齐、checkbox-restyle、release-1.15.0、release-1.15.0-review、test-strategy §11–§13、PM 验收 §10、视觉复验、顶栏评审、本报告）；CHANGELOG/README/copy（i18n 成对 18/18）。

## 3. 最终验证命令与数字（构建 337,762B @10:41:46，1.15.0）

| 检查 | 命令 / 范围 | 结果 | 证据 |
|---|---|---|---|
| 全量门禁（临时副本） | `node test/all.mjs`（`/tmp/qa-task28-gate-*`，跑完删除） | **exit 0**；`suites=24 failed=0 blocked=1(verify:f44 环境) skipped=0`；**2052 PASS 行** | `.sandbox/reports/e2e/task28-final-gate/test-all.log` |
| 门禁套件明细 | verify / 前端单测 / 版本 | verify **13 passed / 0 failed / 1 blocked / 134 断言**；**ui-page 787/787**、selectors **224/224**、i18n **18/18**、panel-api **16/16**、client **36/36**、version management **21/21**；后端 5 套件全 PASS | 同上 |
| 版本检查 | `node test/version-check.mjs` | **21/21 checks passed**（1.15.0、semver、CHANGELOG 一致、单源） | `task28-final-gate/version-check.log` |
| 严格后端性能 | `DSH_PERF_STRICT=1 node test/backend-perf.mjs` | **exit 0，42 PASS**：139 技能 P95 **0.47ms ≤2**、50-MCP **2.38ms ≤8**、describe **0.30ms ≤5**；并发 ranks PASS；零扫描/配置读取≤8/0 整份 stringify/invalidate 恰 1 遍 | `task28-final-gate/backend-perf-strict.log` |
| 构建新鲜度 | `node scripts/build-client.mjs --check` | `lib/client.js is up to date (337762 bytes)`；md5/sha256 一致 | `task28-final-gate/build-check.log` |
| **沙箱只读 E2E** | `node test/e2e/run.mjs --mode sandbox --out .sandbox/reports/e2e/task28-final-sandbox` | **6 cases / 650 pass checks 全 PASS**（153.3s；0 fail/gap/skip；0 写请求；另 5 条 t.note：chrome 3、errors 1、skills-manage 1；逐项 pass：**chrome 228**、entries 48、errors 12、**skills-manage 155**、smoke 74、**subnav 133**；含 note 的检查总数 231/48/13/156/74/133） | `task28-final-sandbox/{summary.json,screenshots/}` |
| **Oneshot E2E**（串行） | `node test/e2e/run.mjs --mode oneshot --out .sandbox/reports/e2e/task28-final-oneshot` | **7 cases / 331 pass / 0 fail / 1 skip**（172.4s）：api 26、errors-ui 27、mcp-ui 37、perf 17、skills-settings 106+1skip(beforeunload)、**skills-write 85**、write 33；**无 405/残留** | `task28-final-oneshot/{summary.json,screenshots/,oneshot-web.log}` |
| E2E 性能点 | perf 用例（143 技能树） | 真实 HTTP P50 **44.38ms** / P95 **53.61ms** / max 141.81ms；payload **51,243 B**（358 B/技能） | perf note |
| 仓库/隔离 | 进程、临时目录、git | 3080 pid 4602 / dsh-web active；3090 健康（revision 1、206 技能、1 冲突、1 error、writable=true；QA 未重启/未写）；无 `/tmp/dsh-e2e-*`、无 331x 监听、无残留 chromium；仓库内无 `.sandbox`；无 commit | 本报告 §7 |

> E2E 必须**串行**执行；本轮串行 sandbox→oneshot 全绿、无 405、无残留（并行曾出现一次瞬时 405，见历史 task-15/22 记录）。

## 4. AC 与专项最终实测摘要（337,762 / 1.15.0）

| 范围 | 结果 |
|---|---|
| AC-C1 | 1440×1000：表顶 **128px ≤130**；首屏完整 **11 行**（fullRows=11）；批量栏出现时 ≥9；Row1 有效占比 93.2%；搜索 523px；行高 `[83,63,63,83,63,83,63,63]` 未变 |
| AC-C2 | 390×900：fine 表顶 **154px ≤180**、完整 **7 行**、状态 152；**coarse 表顶 170px ≤180、完整 6 行**（第 6 行底 885；行高 106/107/133；44 命中 7/7、可见行复选/开关/名称均 44）；**390×844 coarse 5 行**（接受项）；无横向溢出/裁切 |
| AC-C3 | 768×900：表顶 **128px ≤140**、完整 **8 行**、搜索 ≥250、内联选择、h1 sr-only |
| AC-C4/C5 | 搜索 523≥420；NavBand/ToolBand 利用率达标；Nav→Tool 8px、Tool→表 12px、批量 8/12（±1） |
| AC-C6/C8 | 2 tabs + 2 子导航 + 状态 4 项计数；冲突仅子导航 badge/冲突页；告警仅非冲突项 N=1（N=0 隐藏且 badge 保留） |
| AC-C7 | 告警弹层 open/Esc/外点/↑↓/Enter 跳健康/来源/未生效；**打开时 N→0→N>0 不自动弹**；**`/` 在弹层打开时不抢焦点** |
| AC-C9 | 390 窄屏：**compact 44×44 命中 + 18×18 可见框**（文字隐藏，`aria-label`/title 全称），三态 false→mixed→true→清空、全选 206 与 bulk 一致、唯一可见全选；筛选面板即时过滤/清选择/焦点 done/Esc/外点回焦、无悬空 aria-controls；**面板打开时 `/` 不抢焦点**；FilterButton aria-label 0/1 活动数精确；空态/面板/工具带清除按钮 `aria-label=清除筛选` |
| AC-C10 | `/` 聚焦搜索（无弹层/面板时）；桌面搜索→首行开关 **6 Tab**（含清除筛选激活）；390 实测 **5 Tab**（断言 5–6 并记录）；表头全选键盘聚焦触发 `.skn_checkBox` 2px 焦点环；Space 切换行复选；无未命名可聚焦元素 |
| AC-C11 | tabs/子导航/状态语义；root aria-describedby sr-only 副标题；**自定义复选框** DOM/尺寸/状态/hover/checked/mixed/Space/focus-visible/disabled（只读 opacity .5 + not-allowed）/暗色反转/行高与表顶不变；**粗指针全控件 ≥44×44**（含 7/7 可见行复选、compact、面板/完成、tabs/subnav/settings/refresh/status/search/alert/filter）；亮暗截图 |
| AC-C13 | 设置 Row1 仅返回+h2+刷新；无 tool band/tabs/subnav/status/trigger；**进入设置初始焦点 `#skn-settings-back`**（1440 MCP/技能、768、390）；h2「来源与设置」在 768/390 可见 85×24、Row1 无溢出/重叠；返回技能回焦 trigger、MCP→设置→返回 MCP；设置内容回归通过 |
| AC-C14 | 冲突/MCP 工具带各自控件、无技能控件；切换保留查询/状态；亮暗截图 |
| AC-C15 | 1440/1280 H1 完整 131.9px 无 ellipsis/裁切；Row1 全项单行 44px 无重叠；768/390 h1 sr-only 无半标题 |
| 冲突/MCP/写入回归 | 冲突徽章三态（可解决/需调整策略/本插件无法改变）；详情「查看冲突」左对齐；bulk generic 失败主文案无「未保存，请查看原因。」、raw 在技术详情；只读全控件禁写；MCP/冲突/设置/批量/撤销/409/网络/入口等 AC-01..33 全通过 |

详细断言映射见 `docs/design/test-strategy.md` §13（1.15.0 最终）；§11/§12 为历史阶段记录。

## 5. 缺陷修复复验汇总

### 5.1 顶栏阶段已修复并复验（6 项，见 test-strategy §12）
1. Row1 132→128；2. tabpanel tabIndex -1 少 1 Tab 停靠；3. 390 清除筛选焦点丢 BODY/Esc 失关→焦点 done + document Esc；4. coarse 状态 chip 32→44；5. 390 compact 174px 挤压 Row3/tabs 重叠→44×44 仅框（335818）；6. 评审 task-23 P1：<860 设置 h2 被 sr-only 隐藏→限定非设置标题（335844），QA 新增 768/390 断言。

### 5.2 1.15.0 P2 收敛 + 复选框（task-27/28）已修复并复验
- **复选框视觉/交互重构**（原原生 24×24 方框）→ 18×18 tokens 规范框 + 原生透明 input 命中；三态/Space/焦点环/只读变淡/暗色反转/命中 28/44/compact 44 全部 E2E 通过；行高/表顶不变。
- **task-23 P2 组**（独立评审 task-29 已逐项核对通过）：P2-1 告警 N→0 `alertsOpen` 残留→已清（E2E 打开→N=0→N>0 不自动弹）；P2-2 `/` 未避让弹层/面板→已避让；P2-3 进入设置无初始焦点→`#skn-settings-back`；P2-4 390 coarse 首屏 5→**900 下 6 整行**（844 仍 5，接受项）；P2-5 `deriveSkillsView` 3→1 复用、删除未用 `selecting`、chrome CSS 重复 `@container`/coarse 规则合并；P2-6 测试/文档缺口→task-28 新增断言（窄屏设置 h2、coarse 行数/44 命中、N→0、`/`、初始焦点、徽章三态、bulk generic、详情对齐、清除按钮 aria-label）并同步文档。
- **其它 P2**：清除筛选按钮缺 `aria-label`→3 处补齐；冲突徽章语义三态；bulk generic 文案；详情「查看冲突」左对齐。视觉/PM 其余跨轮 P2 backlog 见 `skills-page-pm-acceptance.md` §6/§10。
- **技能管理台历史修复**（安全 P1-1 脱敏、并发 layersForRank、MCP 展开崩溃、高亮拆分、PM P1-1/P1-2 等）均保持关闭并通过本轮回归。

## 6. 评审与验收状态

| 角色 / 任务 | 状态 |
|---|---|
| QA 自验（task-28） | **通过（337,762 / 1.15.0）**：门禁 24 suites 0 failed / 2052 PASS；sandbox 6/650；oneshot 7/331+1skip；strict perf 42；version-check 21/21；build --check；无 405/残留 |
| PM 验收（product-manager，task-25，`skills-page-pm-acceptance.md` §10 239 行；`release-1.15.0.md` 276 行） | **通过（337,762）**：可交付；1440 11 行/390 fine 7/390×900 coarse 6/844 coarse 5 接受；独立实测 44 命中 7/7、settings h2 85×24、console/pageerror 0、`/state` 未写入 |
| 视觉规范/复验（ui-designer，task-26，`checkbox-restyle.md`） | 已完成（复选框三处统一 18×18、三态/悬停/焦点/禁用/暗色规范与复验；PM 最终复验通过） |
| 独立评审（skills-reviewer，task-23 顶栏 335844） | **已完成**：P0=0、P1=1（已修复关闭）、P2=6 组；最终 1.15.0 增量由 task-29 复核 |
| 独立评审（skills-reviewer，task-29，`release-1.15.0-review.md`） | **已完成（2026-12-27 11:03）**：**P0=0；P1=0；P2=6 项**（rebase 保留 origin/master 174043c 的 MIT+NO CLAUDE、确认 CHANGELOG 1.14.0 既有占位文本、QA 最终数字回填、390×844 coarse 5 行口径、`:has()`/token 断言依赖、提交粒度）；结论「**可交付用户体验：是**；**可提交：基本具备**」（提交前完成 P2-1/P2-2/P2-3；P2-3 已由本报告 + test-strategy §13 完成） |
| 发布/部署 | **task-30（commit/tag/push/npm 验证）与 task-31（沙箱 1.15.0 部署/截图/README）待执行**；当前 HEAD `2c90f50` 无 commit、未发布 |
| 用户审核 | 待交付后由用户验收 |

## 7. 未覆盖 / 承认项 / 发布注意
- **P2 发布前核对（task-29 §5）**：① P2-1 rebase 时保留 origin/master `174043c` 的 LICENSE（MIT+NO CLAUDE 40 行）、`package.json.license="SEE LICENSE IN LICENSE"`、README License 段（须逐项复验）；② P2-2 人工确认 CHANGELOG 1.14.0 既有 `{{SECRET_…}}` 占位仅为 CSS/尺寸 token 文本（非本轮引入）；③ P2-3 QA 最终 337,762 数字回填已完成（本报告、test-strategy §13、E2E README）；提交建议按 5 个逻辑提交（backend / client / e2e / docs / release），确保每提交可独立构建。
- **接受项**：390×844 coarse 首屏完整 5 行（390×900 coarse 已修至 6；release-1.15.0/PM/评审已记录并接受）；spec 文字 AC-C10 390 写 6 Tab 而实测/PM/前端/评审一致为 5（断言 5–6，记录实测 5）；`:has()` 仅用于 not-allowed cursor；E2E 对亮/暗品牌色断言固定当前 Host token 解析值（token 升级需同步）。
- `verify:f44` BLOCKED 为环境项（`~/.agents/skills` 非符号链接，非产品回归）。
- beforeunload 真实弹窗未在 E2E 触发（SKIP，单测覆盖）；真实只读 provider 仅后端测试（UI 只读用 route mock）；axe-core 不可用（ariaSnapshot+键盘/焦点/结构断言）；非 loopback 宿主未活验；旧 DSH 版本未活验；task-29 未独立重跑 sandbox/oneshot（按 lead 要求引用 QA 证据 + 代码/单测/PM 交叉核对）。
- E2E 未纳入 `npm test`（需浏览器/实例）；CI 应**串行**运行 sandbox→oneshot，运行前确认 `lib/client.js` mtime/sha256 未变、无并发重建。
- **发布流程**：版本号/README/CHANGELOG 已为 1.15.0；仍需 task-30 完成 commit、tag、push、npm 验证（注意 rebase 保留 174043c）；task-31 完成沙箱部署/截图；**在 task-30/31 完成前不得声称已发布**。不提交 `.sandbox/`、临时副本、cookie/token。

## 8. 提交前清单与证据索引
- [x] 无 commit（HEAD `2c90f50`）；36 条工作区条目；仓库内无 `.sandbox/`；无临时目录/残留进程。
- [x] 最终构建 `lib/client.js` **337,762B @10:41:46** 与 `src/client/**` 一致（build --check；md5/sha256 已记录）。
- [x] 版本 1.15.0（package/README/CHANGELOG/version-check 21/21）；i18n 18/18；E2E README 同步 337,762/650/331+1skip（并修复历史转义反引号）；test-strategy §13 已回填最终数字；task-29 P2-3 已闭环。
- [ ] task-30 发布（rebase 保留 174043c、5 个逻辑提交、tag、push、npm 验证）；task-31 沙箱 1.15.0 部署/截图/README。
- 证据：
  - 最终门禁/版本/性能/构建：`.sandbox/reports/e2e/task28-final-gate/{test-all.log,version-check.log,backend-perf-strict.log,build-check.log}`
  - 最终 E2E：`.sandbox/reports/e2e/task28-final-sandbox/{summary.json,screenshots/}`、`task28-final-oneshot/{summary.json,screenshots/,oneshot-web.log}`；报告 `.sandbox/reports/e2e/task28-report.md`
  - 实现/PM/视觉证据：`.sandbox/reports/task27/{behavior-checks.json,visual-metrics.json,*.png}`、`.sandbox/reports/checkbox/`、`.sandbox/reports/skills-chrome/{release-1150-pm.json,p2-verify-337762.json,final-detail-conflict-337762.png,final-settings-*.png}`
  - 评审/发布文档：`docs/design/release-1.15.0.md`、`docs/design/release-1.15.0-review.md`、`docs/design/checkbox-restyle.md`、`docs/design/skills-page-pm-acceptance.md`、`docs/design/skills-page-chrome-review.md`、`CHANGELOG.md`
  - 历史阶段：`.sandbox/reports/e2e/task24-report.md` + `task24-final-*`（335844）、`task22-report.md` + `task22-final-*`（335818）、`task15-report.md`/`p1-review-report.md`（304913）

*报告结束。所有最终数字为 2026-12-27 10:57–11:02 在冻结构建 337,762B（1.15.0）上实测；复跑前确认 `lib/client.js` mtime/sha256 未变且串行执行 E2E。*