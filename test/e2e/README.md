# test/e2e — browser E2E harness (Playwright + Chromium)

Owner: QA (task-8). No new npm dependencies: Playwright is resolved from the host
pnpm store and the browser defaults to `/usr/bin/chromium`.

## Quick start

```sh
cd /home/bcat/workspace/dsh-plugins/dsh-skill-mcp-panel

# read-only cases against the shared sandbox (http://100.64.0.9:3090)
node test/e2e/run.mjs
node test/e2e/run.mjs --case smoke --verbose
node test/e2e/run.mjs --list

# write/restart/perf cases against a throwaway DSH_HOME on a free 331x port
node test/e2e/run.mjs --mode oneshot
node test/e2e/run.mjs --mode oneshot --case write,mcp-ui,api,perf --verbose
```

Reports go to `.sandbox/reports/e2e/<run-id>/` unless `--out` is passed:
`summary.json` (machine readable, checks + counts + environment), and per-case
`screenshots/*.png` (light/dark/viewports/states). `oneshot` runs also copy a
redacted host log as `oneshot-web.log` and an `oneshot-info.json` (port, temp
paths; never the token or cookie value).

## Modes (safety)

| mode | target | writes | isolation |
|---|---|---|---|
| `sandbox` (default) | `http://100.64.0.9:3090` (shared sandbox from task-1) | **no** (read-only + Playwright route interception) | uses `.sandbox/run/cookie.txt` or the one-time signin URL; never restarts the instance |
| `oneshot` | free port in 3310–3319 on 127.0.0.1 | yes (fixture skills/MCP only) | copies `.sandbox/home` + fixtures to `/tmp/dsh-e2e-*`, rewrites the profile patch to isolated roots, removes HMR, starts a separate host process, stops and deletes the temp home at the end |
| `fixture` | reserved for future local fixture pages | — | — |

Hard rules encoded in the harness:
- never touch `~/.dsh/profiles/web`, `dsh-web.service` or port 3080;
- never call `.sandbox/start.sh` / `stop.sh` or restart the shared 3090 instance;
- the shared sandbox is read-only: every write case runs in `--mode oneshot`;
- the temp profile links the plugin from the worktree (absolute symlink) and
  uses isolated fixture roots so real skill files are never touched.

## Auth

- `--cookie <jar>`: Netscape cookie jar (default `.sandbox/run/cookie.txt`).
- `--signin <file>`: file holding the one-time signin URL (default
  `.sandbox/run/signin-url.txt`); used when the cookie jar is missing/expired
  or when `--auth signin` is passed. The token URL is never printed or saved
  into reports (URLs are redacted).
- `oneshot` parses the new token from the new log section on every start
  (restarts print a fresh token; an appended log must not reuse the old one).

## Harness pieces

| file | role |
|---|---|
| `run.mjs` | CLI, case selection, browser lifecycle, oneshot lifecycle, report |
| `lib/playwright.mjs` | resolves Playwright from `DSH_PLAYWRIGHT_PATH` or the harness/global pnpm store; `/usr/bin/chromium` (env `DSH_CHROMIUM_PATH`) |
| `lib/auth.mjs` | cookie jar parser, signin URL reader, URL redaction |
| `lib/harness.mjs` | session/composers: browser context, diagnostics (console errors/warnings, pageerror, failed requests, state/apply counters), host-modal dismissal, entry openers (sidebar / Plugins tab / plugin detail), root/tab/switch helpers, theme helper, viewport+clipping metrics, screenshots, state fetch |
| `lib/oneshot.mjs` | throwaway DSH_HOME copy, port picking, start/stop/restart, log redaction, cleanup |
| `lib/suite.mjs` | check recorder and PASS / FAIL / GAP / FIXED / SKIP outcomes |
| `lib/skills.mjs` | task-14 skills-workbench helpers: new-UI detection + legacy GAP guard, rows/health/search/filter/selection/bulk/confirm/notice/conflict/sources/settings anchors agreed with frontend-arch (spec §6.7 + 2026-12-26 message), state-derived expected search counts |

### Outcomes

- `PASS`: observed reality matches the assertion.
- `FAIL`: assertion contradicted; exit code 1.
- `GAP`: a known baseline gap is still present (not a failure; exit 0). Use
  `--strict-gaps` to make gaps exit 1 when you want a clean release gate.
- `FIXED`: a gap probe that used to fail now passes (the gap closed).
- `SKIP`: precondition missing (e.g. no disabled skill in state); never counted as pass.

New cases should assert the **desired** behaviour with `ok`/`eq` once a feature
has landed; use `gap` only for a documented open deficit.

## Cases

| id | mode | what it covers |
|---|---|---|
| `chrome` | sandbox | top-chrome redesign AC-C1..C15: 1440/1280 H1 full (no ellipsis/clip) + Row1 44px all items (h1/tabs/subnav+badge/status/actions) visible & non-overlapping, chrome 128≤130, search 523≥420, gaps 8/12, 11 visible rows (≥10; bulk ≥9); 768 chrome 128≤140 / 8 rows / inline selects / h1 sr-only; 390 fine/coarse chrome 154/170≤180, fine 7 rows, compact select-all 44×44 icon-only (text hidden, tri-state false/mixed/true, header select-all hidden), Row3 status visible width 152/140≥120, Row1 tabs/subnav/actions disjoint; background `/` → search; desktop 6 Tabs incl. active 清除筛选, 390 actual 5 (accept 5–6), no unnamed focusables; ⚠ alert popover open/Esc/outside/↑↓+Enter jumps/N=0 hides; conflicts/MCP context bands + state/query retention + light/dark shots; custom checkboxes (Task-27): native transparent input covers the label + 18×18 .skn_checkBox (radius 5px; row/header fine 28×28, coarse 44×44, compact label/input 44×44 icon-only); hover/checked/mixed indeterminate/readonly disabled opacity .5/focus-visible 2px outline/Space toggle/dark token flip; row heights unchanged (1440 83/63/63/83, table top 128); 390×900 coarse 6 complete rows (844=5 known accepted), visible row checkbox hits 7/7 at 44×44; alert popover N→0→N>0 does not auto-open; / does not steal focus while alert popover or filter panel is open; settings Row1 only from MCP/skills, initial focus #skn-settings-back, 768/390 (<860) settings h2 来源与设置 visible (85×24, not sr-only/1×1/absolute) with Row1 no overflow/overlap and back/refocus; narrow filter panel open/change/clear-focus(done)/Esc/overflow; root aria-describedby sr-only subtitle; coarse 44×44 targets for alert/filter/tabs/subnav/settings/refresh/status/search/compact/row-switch/check-hit/panel selects; 0 writes |
| `smoke` | sandbox | state ↔ DOM (health-strip counts on the new UI, legacy count text otherwise), top tabs (roles/aria/roving/keyboard Arrow/Home/End), subnav, flat 50-row list + switch conventions (new UI) or collapsed groups + expand/collapse (legacy), search filter (read-only), conflicts list, MCP rows/tool counts/expand details, failure reason (state + DOM), light/dark theme, viewports 1440/1280/1024/768/390 with root-fit + no-clipped-control + no horizontal overflow, console/pageerror/failed-request cleanliness, no write requests |
| `subnav` | sandbox | new IA read-only: subnav skills/conflicts only, conflicts cards/candidates/policy/resolvable, quick-fix preview + cancel/Esc + focus, conflict search + empty state + clear, AC-18 mocked `resolvable=false` (muted badge 本插件无法改变) and `policy=error` (muted badge 需调整策略; no 改用此文件 + explanation + settings link), eligible card shows ok badge 可解决, settings mode read-only (health panel localized error + `<details>` raw + copy path, sources draft reorder/validation/cancel, unchanged blur 0 writes, all config fields, advanced collapsed, 9 restore buttons, unsaved guard + back focus), **AC-16 read-only mock (`writable=false` via route: disabled switches/checkboxes (checkbox box opacity .5, cursor not-allowed)/fields/reset/entry radio/sources editor, no conflict quick-fix, browsing/expand/copy still works, 0 apply)**, **P1-1 MCP→来源与设置→健康检查→查看冲突/查看未生效 cross-page fallback (real conflict + mocked ineffective, activePage returns to skills, filter/subview applied)**; MCP regression (rows/expand/failure), no writes. Falls back to the legacy subnav path when the old UI is still served |
| `entries` | sandbox | entry surfaces (sidebar, plugins tab, plugin detail): two tabs + state-derived counts (chrome status radiogroup on the new UI) + title rules (only panel has a visible h1 技能与 MCP 管理; plugins tab/detail carry a sr-only h1 with no visible big title; #skn-page-subtitle is sr-only on every surface) + header 来源与设置/刷新 + no 入口与外观 card + detail container + clean diagnostics |
| `errors` | sandbox | injected GET 500 and network abort via `page.route`: readable error + Retry, no blank page, retry recovers (health-strip counts on the new UI), no write requests (console errors from injected failures are reported as notes) |
| `skills-manage` | sandbox | new skills workbench read-only, AC-01..06/09..12 confirm/25..30: flat 50-row first screen ≥8 visible rows at 1440×1000, no collapse wall/entry card, health counts 206/205/1/0 + scope counts (query/category/source, status-independent), single Tab-stop radiogroup + arrow keys + 关闭未生效 label, 206→100 show-more + DOM ≤1500 nodes, A→Z order, all-field search + `tita`/`xag tita` relevance + **name/desc highlight split (`.skn_skillName mark` only query tokens, `.skn_rowDesc mark`, single-char no mark)** + `a` 50-row hint + no-result 清除筛选 (empty-state/toolbar clear buttons carry aria-label 清除筛选), row collapse/expand + aria-expanded/controls + focus, no-path collapsed + full path/copy buttons expanded + 查看冲突 left-aligned in .skn_detailConflict, selection 3 / select-all 206 (incl. unrendered) / indeterminate / scope changes clear / show-more+expand keep, bulk disable inline confirm (no request, default focus 取消, Esc/cancel refocus, counts 3 and 205+1 skipped), bulk clear, radiogroup single tab stop, `/` shortcut, ≤6 Tabs search→switch, no unnamed focusables, table semantics/heading levels, responsive 1440/1280/768/390 via overflowInfo + 390 controls in viewport + screenshots, dark/light, **AC-29 reduced-motion (emulated prefers-reduced-motion: reduce disables switch transitions)**, search→rows timing + state contract keys, MCP rows smoke, zero apply. Emits GAP (not FAIL) on the legacy UI until task-14 lands |
| `skills-write` | oneshot | new skills workbench writes: single toggle (1 skill.toggle, focus stays on switch, role=status notice + 撤销, undo restores + 已撤销, newest write replaces undo target, × only dismisses), bulk close inline confirm → 1 skill.bulk only for changed names → selection cleared + notice + undo, bulk enable without confirm only for disabled names, mocked partial failure (3 applied / 2 refused with detailCode=generic → notice 3+2 text omits 未保存，请查看原因。 while the raw reason stays in technical details, bulk bar 已选 2, refused stay checked, applied row disabled/unchecked, refresh re-reads real state + selection converges), mocked applied+ok=false ineffective variant (row 关闭未生效 + 未生效 notice + undo offered + removed from selection), mocked network abort (1 attempt, no resend, 写入结果未知, selection retained, state unchanged), conflict quick-fix real write (preview new winner + global hint, default focus 取消, Esc/cancel zero writes, confirm 1 config.set roots with loser root first → winner switches, notice + undo restores previous roots/winner), diagnostics; adds/removes an isolated QA skill root and restores fixtures in `finally` |
| `skills-settings` | oneshot | new settings mode writes: enter/hide tabs+subnav/h2 + back restores focus to trigger, health panel conflict entry, sources draft reorder + 0 writes + dirty guard (draft kept, trigger 未保存 aria, cancel clears, **draft-kept notice after a previous undoable write carries no 撤销**, **move/remove keep focus inside the editor, not BODY**) + inline validation (relative/empty/duplicate) + valid add + save 1 config.set roots + notice + undo + failure mock keeps draft/error + retry + undo, server-drift banner (external roots change + refresh → 重新载入 vs 保留我的修改) with zero writes on reload, unchanged blur 0 writes, changed blur/Enter 1 config.set (maxDepth round-trip), invalid value no write + inline error, checkbox immediate write, advanced `<details>` collapsed default + 9 restore buttons (no roots) + explicit config.unset, entry mode 仅插件页/侧边栏 immediate config.set + sidebar entry unmount/mount, diagnostics; restores config in `finally` |
| `write` | oneshot | real browser toggle of a fixture skill: stale write (409) then automatic retry → applied; state fields; SKILL.md md5/mtime/size unchanged; stale API write refused 409 and no dirty write; real host restart keeps the toggle; re-enable; restore in `finally`. Works on both legacy and new DOM (search prefers `#skn-skills-search`; `data-skn-revision` assertion becomes a note when absent) |
| `api` | oneshot | HTTP contract: unknown op refused, missing command refused before saving, real MCP add (active + 1 tool from registry), duplicate unchanged, toggle off, reregister disabled refused, remove, concurrent same-revision writes → exactly one 200 + one 409 and exactly one toggle applied, restore |
| `mcp-ui` | oneshot | MCP UI flows: add form → applied; expand details (tool list); inline edit prefill + save note; re-register reports tool count; two-step inline delete (first click sends no request, confirm sends `mcp.remove`); import JSON success closes/clears; malformed import refused keeps form + text + error; restore |
| `perf` | oneshot | 139-skill perf tree via live `config.set roots`: all 139 discovered, 24 categories, 60-sample HTTP P50/P95 (real HTTP budget; handler-level budget stays in `tests/verify/perf`), payload ≤70KB, ≤600B/skill, no SKILL.md body marker in payload, restore roots |

## Environment variables

- `DSH_E2E_BASE_URL`, `DSH_E2E_COOKIE`, `DSH_E2E_SIGNIN_FILE`, `DSH_E2E_OUT`
- `DSH_PLAYWRIGHT_PATH`, `DSH_CHROMIUM_PATH`
- `DSH_CHECKOUT` (host checkout for `pnpm dsh`), `DSH_PNPM_BIN`, `DSH_NODE_BIN`
- `DSH_SKILL_MCP_PANEL_DIR` (plugin path linked into the oneshot profile)
- `DSH_E2E_VERBOSE=1` (same as `--verbose`)

## Known issues / notes

- Host onboarding modals ("Preview Notice"/预览版说明 and "开始使用") are
  dismissed automatically before interactions; at narrow viewports the host
  sidebar collapses, so cases open the panel at desktop width before resizing.
- 390px note: the host collapses its sidebar; open the panel before resizing.
- Playwright's own MCP server is not used; Chromium is launched directly.
- **Task-14/22 transition**: the workbench is detected through
  `[data-skn-skills-table]` + (`[data-skn-status-group]` or legacy
  `[data-skn-health]`) + `#skn-settings-trigger`. While an old UI is served,
  `skills-manage`, `skills-write`, `skills-settings` and `chrome` report
  **GAP** checks (never FAIL) and `smoke`/`subnav`/`entries`/`errors`/`write`
  exercise legacy paths. On the final 1.15.0 build (`lib/client.js`
  337,762 B @10:41:46) all cases run the new paths with **0 GAP**: sandbox
  **6 cases / 650 checks** and oneshot **7 cases / 331 pass / 1 skip** (see
  `.sandbox/reports/e2e/task28-final-*` and `task28-report.md`; the 335,844
  task-24 evidence is kept under `task24-final-*`, task-22's 335,818 under
  `task22-final-*`). Anchors follow spec §6.7/§4.4 +
  the 2026-12-26 chrome agreement with frontend-arch:
  `data-skn-chrome/nav-band/tool-band/primary-tabs/status-group/alert-button/
  alert-item/filters-button/filters-panel/filters-category/filters-root/
  filters-clear/select-all-compact/select-all-compact-input/conflicts-count/
  mcp-status-group/mcp-status/mcp-count/root/subnav/subnav-item/notice/
  settings/sources/source-row/bulk/confirm/conflict/conflict-use/
  conflict-preview/health/advanced/list-footer/select-all/show-more/
  filter-category/filter-root/clear-filters`, `#skn-skills-search`,
  `#skn-conflicts-search`, `#skn-mcp-search`, `#skn-alerts-popover`,
  `#skn-settings-trigger`, `#skn-settings-back`, `#skn-source-add-input`,
  `#skn-skill-toggle-<name>`, `#skill-mcp-panel-entry-mode`,
  `#skn-page-subtitle`. Removed: `[data-skn-health]`, `[data-skn-alert]` chips.
- **Run E2E serially** (sandbox then oneshot): running both concurrently once
  produced a transient HTTP 405 on the first skills-write apply; a solo rerun
  passed 83/0 and the final frozen-build runs were clean.
- `--mode oneshot` requires the sandbox home/fixtures to exist (they are small,
  ~80KB) and does not modify them.
- Shared sandbox runs: the new frontend is hot-reloaded from `lib/` by HMR;
  a run during an edit can observe a half-updated UI. Prefer `--mode oneshot`
  for deterministic acceptance and rerun the sandbox read-only suite after the
  frontend settles.
