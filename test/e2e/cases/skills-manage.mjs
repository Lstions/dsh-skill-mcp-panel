import { openEntry, getFocus, overflowInfo, themeInfo, setTheme, shot, readState } from '../lib/harness.mjs'
import {
  isNewSkillsUi, gapLegacy, NEW_UI_SECTIONS, waitFor, waitRows, skRows, rowNames, findRow,
  searchInput, categorySelect, rootSelect, clearFiltersButton, showMoreButton, listFooter,
  selectAllCheckbox, rowCheckbox, rowSwitch, bulkBar, bulkConfirm, bulkEnableButton,
  bulkDisableButton, bulkClearButton, bulkConfirmButton, bulkCancelButton, noticeBar,
  readHealth, parseCount, stateMatches, expectedCounts, waitHealthCounts, selectOptionContaining,
  skillToggleButton, rawText,
} from '../lib/skills.mjs'

export const meta = {
  id: 'skills-manage',
  title: 'Skills workbench read-only (AC-01..06, 09..12 confirm, 25..30): flat list, health counts, search/highlight, filters, show more, rows/details, selection, bulk confirm, responsive/theme/a11y',
  area: 'skills',
  mode: 'sandbox',
  write: false,
}

const BASE_VIEWPORT = { width: 1440, height: 1000 }

async function visibleRowCount(page) {
  return await page.evaluate(() => {
    const els = [...document.querySelectorAll('[data-skn-skills-table] [data-skn-skill]')]
    return els.filter((el) => {
      const r = el.getBoundingClientRect()
      return r.height > 0 && r.bottom > 0 && r.top < window.innerHeight
    }).length
  })
}

async function selectRows(root, rows) {
  for (const row of rows) {
    await rowCheckbox(row).click()
  }
}

export async function run(ctx) {
  const { page, session, t, outDir } = ctx
  const stateRes = await readState(session)
  t.eq('GET /state answers 200', stateRes.status, 200)
  const state = stateRes.body || {}
  const servers = (state.mcp && state.mcp.servers) || []

  await page.setViewportSize(BASE_VIEWPORT)
  const root = await openEntry(page, 'sidebar')
  await page.waitForTimeout(600)
  const isNew = await isNewSkillsUi(page)
  if (!isNew) {
    gapLegacy(t, NEW_UI_SECTIONS)
    await shot(page, outDir, 'skills-manage-legacy-ui')
    return
  }

  const baseCounts = expectedCounts(state)
  const all = state.skills.length
  const rows = skRows(root)

  // ── AC-01: flat first screen, health strip, no collapse wall / entry card ──
  const statusGroupCount = await root.locator('[data-skn-status-group], [data-skn-health]').count()
  t.ok('AC-01: new skills workbench anchors are present', (await root.locator('[data-skn-skills-table]').count()) === 1 && statusGroupCount === 1 && (await root.locator('#skn-settings-trigger').count()) === 1)
  t.eq('AC-01: default table renders 50 rows', await rows.count(), 50)
  t.ok('AC-01: at least 8 skill rows are visible in a 1440x1000 first screen', (await visibleRowCount(page)) >= 8, 'visible=' + (await visibleRowCount(page)))
  const health = await readHealth(root)
  t.eq('AC-01: health strip has four status options', health.map((entry) => entry.key).sort(), ['all', 'disabled', 'enabled', 'ineffective'])
  t.eq('AC-01: health counts match state (all/enabled/disabled/ineffective)', Object.fromEntries(health.map((entry) => [entry.key, parseCount(entry)])), baseCounts)
  t.ok('AC-01: health strip reports 206 / 205 / 1 / 0 on the 206-skill sandbox', baseCounts.all === 206 && baseCounts.enabled === 205 && baseCounts.disabled === 1 && baseCounts.ineffective === 0, JSON.stringify(baseCounts))
  t.eq('AC-01: health options are radios in one radiogroup', health.filter((entry) => entry.role === 'radio').length, 4)
  t.eq('AC-01: status options live in a single radiogroup container', await root.locator('[role="radiogroup"]:has([data-skn-status])').count(), 1)
  t.eq('AC-01: exactly one health radio is selected', health.filter((entry) => entry.checked).length, 1)
  t.eq('AC-01: no category collapse wall in the default list', await root.locator('.skn_group, [data-skn-group]').count(), 0)
  const defaultText = await root.innerText()
  t.notIncludes('AC-01: no 入口与外观 card on the skills page', defaultText, '入口与外观')
  t.notIncludes('AC-01: no 入口位置 field on the skills list', defaultText, '入口位置')
  const headings = await root.locator('h1, h2, h3, h4, h5, h6').evaluateAll((els) => els.map((el) => ({ level: Number(el.tagName.slice(1)), text: (el.innerText || '').trim().slice(0, 60) })))
  t.eq('AC-01: panel has exactly one h1', headings.filter((h) => h.level === 1).length, 1)
  t.includes('AC-01: the single h1 is the management title', headings.find((h) => h.level === 1)?.text || '', '技能与 MCP 管理')
  t.eq('AC-01: first heading is the h1', headings[0]?.level, 1)
  t.ok('AC-01: heading levels never skip (no h4 before h3, no h5/h6)', (() => { let last = 0; return headings.every((h) => { if (h.level > last + 1 && last !== 0) return false; last = Math.max(last, h.level); return true }) && !headings.some((h) => h.level >= 5) })(), JSON.stringify(headings))

  // table semantics
  const tableInfo = await root.locator('[data-skn-skills-table]').evaluate((table) => ({
    tag: table.tagName,
    caption: (table.querySelector('caption')?.innerText || '').trim(),
    thScopeCol: table.querySelectorAll('thead th[scope="col"]').length,
    rowHeaders: table.querySelectorAll('tbody th[scope="row"]').length,
  }))
  t.eq('AC-26: skills table is a native table', tableInfo.tag, 'TABLE')
  t.includes('AC-26: table caption names the list and total', tableInfo.caption, '技能清单')
  t.ok('AC-26: table caption carries the total count', new RegExp('(共|全部)?\\s*' + all + '\\s*个').test(tableInfo.caption) || tableInfo.caption.includes(String(all)), 'caption=' + tableInfo.caption)
  t.ok('AC-26: header cells use th scope=col', tableInfo.thScopeCol >= 4, 'thScopeCol=' + tableInfo.thScopeCol)
  t.eq('AC-26: every rendered row has a th scope=row', tableInfo.rowHeaders, 50)

  // ── AC-02: footer + show more + DOM budget ────────────────────────────────
  t.eq('AC-02: default DOM node count stays within 1500', (await root.evaluate((el) => el.querySelectorAll('*').length)) <= 1500, true)
  const footerText = await rawText(listFooter(root))
  const footerBefore = footerText
  t.ok('AC-02: footer shows 已显示 50 / 206', /已显示\s*50\s*\/\s*206/.test(footerText), footerText)
  const more = showMoreButton(root)
  t.ok('AC-02: 显示更多 button exists', (await more.count()) === 1)
  t.ok('AC-02: 显示更多 announces remaining 156', /显示更多[^\n]*156/.test(await rawText(more)) || /剩余\s*156/.test(await rawText(more)), await rawText(more))
  await more.click()
  await page.waitForTimeout(350)
  t.eq('AC-02: 显示更多 renders 100 rows', await rows.count(), 100)
  const footerAfter = await rawText(listFooter(root))
  t.ok('AC-02: footer moves to 已显示 100 / 206', /已显示\s*100\s*\/\s*206/.test(footerAfter), footerAfter)
  t.ok('AC-02: show more button now says 106 remaining', /106/.test(await rawText(showMoreButton(root))), await rawText(showMoreButton(root)))

  // ── AC-03: default A-Z, search across fields, highlight, relevance, empty state
  const names50 = await rowNames(root)
  const sorted = [...names50].sort((a, b) => a.localeCompare(b))
  t.eq('AC-03: default order is name A→Z', names50, sorted)
  const search = searchInput(root)
  t.eq('AC-03: search input is present and focused by id', await search.count(), 1)
  const titaExpected = stateMatches(state, 'tita')
  await search.fill('tita')
  await waitRows(root, Math.min(50, titaExpected.length))
  await page.waitForTimeout(250)
  const titaNames = await rowNames(root)
  t.eq('AC-03: searching tita returns 2 rows (state-derived)', titaNames.length, Math.min(50, titaExpected.length))
  t.eq('AC-03: tita hits are xag-tita and xag-weekly-report', titaNames.slice().sort(), titaExpected.map((s) => s.name).sort())
  t.eq('AC-03: changing query resets limit to 50 (2 rows here)', (await rawText(listFooter(root))).includes('已显示 2 / 2') || (await rawText(listFooter(root))).includes('已显示 2'), true)
  const titaMarks = await rows.evaluateAll((els) => els.map((row) => ({
    name: (row.getAttribute('data-skn-skill') || ''),
    nameMarks: [...row.querySelectorAll('.skn_skillName mark')].map((m) => (m.textContent || '').trim().toLowerCase()),
    descMarks: [...row.querySelectorAll('.skn_rowDesc mark')].map((m) => (m.textContent || '').trim().toLowerCase()),
  })))
  const titaFirst = titaMarks.find((row) => row.name === 'xag-tita')
  const titaSecond = titaMarks.find((row) => row.name === 'xag-weekly-report')
  t.ok('AC-03: tita query highlights tita in xag-tita name and description', !!titaFirst && titaFirst.nameMarks.includes('tita') && titaFirst.nameMarks.every((m) => m === 'tita') && titaFirst.descMarks.includes('tita'), JSON.stringify(titaFirst))
  t.ok('AC-03: tita query highlights only tita in xag-weekly-report description, not its name', !!titaSecond && titaSecond.nameMarks.length === 0 && titaSecond.descMarks.includes('tita'), JSON.stringify(titaSecond))

  await search.fill('xag tita')
  await waitRows(root, 2)
  await page.waitForTimeout(250)
  const relNames = await rowNames(root)
  t.eq('AC-03: xag tita ranks xag-tita first', relNames[0], 'xag-tita')
  const firstRow = rows.first()
  const markInfo = await firstRow.evaluate((row) => ({
    nameMarks: [...row.querySelectorAll('.skn_skillName mark')].map((m) => (m.textContent || '').trim().toLowerCase()),
    descMarks: [...row.querySelectorAll('.skn_rowDesc mark')].map((m) => (m.textContent || '').trim().toLowerCase()),
    allMarks: [...row.querySelectorAll('mark')].map((m) => (m.textContent || '').trim().toLowerCase()),
  }))
  t.ok('AC-03: name tokens are wrapped in <mark> inside .skn_skillName only', markInfo.nameMarks.length > 0 && markInfo.nameMarks.every((m) => m === 'xag' || m === 'tita') && markInfo.nameMarks.includes('xag') && markInfo.nameMarks.includes('tita'), JSON.stringify(markInfo))
  t.ok('AC-03: description tokens are wrapped in <mark> inside .skn_rowDesc', markInfo.descMarks.length > 0 && markInfo.descMarks.includes('tita') && markInfo.descMarks.every((m) => m === 'xag' || m === 'tita'), JSON.stringify(markInfo))
  t.ok('AC-03: every <mark> in the row holds a query token (no whole-row/whole-name highlight)', markInfo.allMarks.length > 0 && markInfo.allMarks.every((m) => m === 'xag' || m === 'tita'), JSON.stringify(markInfo))
  const secondMarks = await rows.nth(1).evaluate((row) => ({
    nameMarks: [...row.querySelectorAll('.skn_skillName mark')].map((m) => (m.textContent || '').trim().toLowerCase()),
    descMarks: [...row.querySelectorAll('.skn_rowDesc mark')].map((m) => (m.textContent || '').trim().toLowerCase()),
  }))
  t.ok('AC-03: second row highlights xag in its name and tita in its description', secondMarks.nameMarks.length === 1 && secondMarks.nameMarks[0] === 'xag' && secondMarks.descMarks.includes('tita'), JSON.stringify(secondMarks))

  await search.fill('a')
  await waitRows(root, 50)
  await page.waitForTimeout(250)
  const broadText = await root.innerText()
  t.eq('AC-03: one-letter search a renders 50 rows', await rows.count(), 50)
  t.ok('AC-03: one-letter search shows a narrowing hint', /宽泛|较多|单字|仅显示|只显示|前\s*50|缩小|精确/.test(broadText), broadText.slice(0, 400))
  t.ok('AC-03: broad search keeps 显示更多 available', /显示更多/.test(await rawText(listFooter(root))))
  t.eq('AC-03: single-character search does not wrap tokens in <mark>', await root.locator('[data-skn-skills-table] mark').count(), 0)

  // all-fields searches
  for (const token of ['autonomous', 'fixtures/skills-a', 'mlops']) {
    const expected = stateMatches(state, token)
    await search.fill(token)
    await waitRows(root, Math.min(50, expected.length))
    await page.waitForTimeout(200)
    t.eq('AC-03: search covers all fields for "' + token + '"', await rows.count(), Math.min(50, expected.length))
  }

  await search.fill('zzzz-no-such-skill-qa')
  await waitRows(root, 0)
  await page.waitForTimeout(250)
  const emptyText = await root.innerText()
  t.ok('AC-03: no-result empty state is shown', /无匹配|没有|未找到|无结果/.test(emptyText), emptyText.slice(0, 300))
  const clearBtn = clearFiltersButton(root)
  t.ok('AC-03: empty state offers 清除筛选', (await clearBtn.count()) === 1)
  t.eq('AC-03: empty-state clear button carries aria-label 清除筛选', await clearBtn.getAttribute('aria-label'), '清除筛选')
  await clearBtn.click()
  await waitRows(root, 50)
  t.eq('AC-03: 清除筛选 restores the default 50 rows', await rows.count(), 50)
  t.eq('AC-03: 清除筛选 clears the query', await search.inputValue(), '')
  t.eq('AC-03: 清除筛选 restores default health counts', Object.fromEntries((await readHealth(root)).map((e) => [e.key, parseCount(e)])), baseCounts)

  // ── AC-04: status counts scope + switching + radiogroup keyboard ───────────
  const healthBeforeStatus = await readHealth(root)
  const countsBefore = Object.fromEntries(healthBeforeStatus.map((entry) => [entry.key, parseCount(entry)]))
  await root.locator('[data-skn-status="disabled"]').click()
  await waitRows(root, baseCounts.disabled)
  await page.waitForTimeout(250)
  const disabledRows = await rowNames(root)
  t.eq('AC-04: 已关闭 filter shows exactly the disabled skill(s)', disabledRows, state.skills.filter((s) => s.enabled === false && s.effective !== false).map((s) => s.name))
  t.eq('AC-04: switching status does not change health counts', Object.fromEntries((await readHealth(root)).map((entry) => [entry.key, parseCount(entry)])), countsBefore)
  const ineffEntry = (await readHealth(root)).find((entry) => entry.key === 'ineffective')
  t.ok('AC-04: ineffective radio is labelled 关闭未生效', /关闭未生效/.test(String(ineffEntry?.aria || '') + ' ' + String(ineffEntry?.text || '')), JSON.stringify(ineffEntry))
  await root.locator('[data-skn-status="ineffective"]').click()
  await waitRows(root, baseCounts.ineffective)
  await page.waitForTimeout(200)
  t.eq('AC-04: 未生效 filter is separate from 已关闭', await rows.count(), baseCounts.ineffective)
  // radiogroup single tab stop + arrow keys
  await root.locator('[data-skn-status="all"]').click()
  await waitRows(root, 50)
  const tabbableRadios = await root.locator('[data-skn-status-group] [data-skn-status], [data-skn-health] [data-skn-status]').evaluateAll((els) => els.filter((el) => el.tabIndex >= 0).length)
  t.ok('AC-04: health radiogroup has a single tab stop', tabbableRadios <= 1, 'tabbable=' + tabbableRadios)
  await root.locator('[data-skn-status="all"]').focus()
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(350)
  const afterArrow = await readHealth(root)
  t.eq('AC-04: ArrowRight moves the status radio to 已启用', afterArrow.find((entry) => entry.checked)?.key, 'enabled')
  t.ok('AC-04: enabled filter renders up to 50 rows', (await rows.count()) === Math.min(50, baseCounts.enabled), 'rows=' + (await rows.count()))
  await root.locator('[data-skn-status="all"]').click()
  await waitRows(root, 50)

  // category + source scope (counts include query+category+source, not status)
  const catSelect = categorySelect(root)
  t.ok('AC-04: category select exists', (await catSelect.count()) === 1)
  await selectOptionContaining(catSelect, '.archive')
  const archiveExpected = expectedCounts(state, { category: '.archive' })
  await waitHealthCounts(root, archiveExpected)
  await page.waitForTimeout(300)
  t.eq('AC-04: category filter updates health counts to the category scope', Object.fromEntries((await readHealth(root)).map((entry) => [entry.key, parseCount(entry)])), archiveExpected)
  t.eq('AC-04: category filter renders at most 50 rows', await rows.count(), Math.min(50, archiveExpected.all))
  const rootSel = rootSelect(root)
  t.ok('AC-04: source select exists', (await rootSel.count()) === 1)
  const hermesRoot = (state.config?.roots || []).find((r) => r.includes('.hermes')) || '/home/bcat/.hermes/skills'
  await selectOptionContaining(rootSel, '.hermes/skills')
  const bothExpected = expectedCounts(state, { category: '.archive', root: hermesRoot })
  await waitHealthCounts(root, bothExpected)
  await page.waitForTimeout(250)
  const bothHealth = await readHealth(root)
  const bothMap = Object.fromEntries(bothHealth.map((entry) => [entry.key, parseCount(entry)]))
  t.eq('AC-04: category+source intersection drives counts', bothMap, bothExpected)
  t.eq('AC-04: three-state counts add up to all', bothMap.enabled + bothMap.disabled + bothMap.ineffective, bothMap.all)
  await search.fill('tita')
  const combinedExpected = expectedCounts(state, { query: 'tita', category: '.archive', root: hermesRoot })
  await waitRows(root, Math.min(50, combinedExpected.all))
  await waitHealthCounts(root, combinedExpected)
  t.ok('AC-04: query applies inside the category+source scope', combinedExpected.all === 0 ? (await rows.count()) === 0 : (await rows.count()) === Math.min(50, combinedExpected.all), JSON.stringify(combinedExpected))
  const clearAfterFilters = clearFiltersButton(root)
  t.ok('AC-04: 清除筛选 appears when any filter is non-default', (await clearAfterFilters.count()) === 1)
  t.eq('AC-04: toolbar clear button carries aria-label 清除筛选', await clearAfterFilters.getAttribute('aria-label'), '清除筛选')
  await clearAfterFilters.click()
  await waitRows(root, 50)
  await page.waitForTimeout(350)
  t.eq('AC-04: 清除筛选 resets query/category/source', [await search.inputValue(), await catSelect.inputValue(), await rootSel.inputValue()], ['', '', ''])
  t.eq('AC-04: 清除筛选 restores all health counts', Object.fromEntries((await readHealth(root)).map((entry) => [entry.key, parseCount(entry)])), baseCounts)

  // ── AC-05/06: collapsed row content, expand/collapse + aria/focus ──────────
  await search.fill('sandbox-conflict-demo')
  await waitRows(root, 1)
  await page.waitForTimeout(300)
  const conflictRow = await findRow(root, 'sandbox-conflict-demo')
  t.ok('AC-05: conflict fixture row is rendered', conflictRow !== null)
  const collapsedText = await rawText(conflictRow)
  t.includes('AC-05: collapsed row shows the conflict chip', collapsedText, '同名冲突')
  t.includes('AC-05: collapsed row shows the short source label', collapsedText, 'fixtures/skills-a')
  t.ok('AC-05: collapsed row shows the switch and status', /已启用|关闭未生效|已关闭/.test(collapsedText))
  t.notIncludes('AC-05: collapsed row does not contain the full SKILL.md path', collapsedText, 'SKILL.md')
  const toggleBtn = skillToggleButton(root, 'sandbox-conflict-demo')
  t.eq('AC-06: name button has the stable toggle id', await toggleBtn.getAttribute('id'), 'skn-skill-toggle-sandbox-conflict-demo')
  t.eq('AC-06: name button starts aria-expanded=false', await toggleBtn.getAttribute('aria-expanded'), 'false')
  const controlsCollapsed = await toggleBtn.getAttribute('aria-controls')
  t.ok('AC-06: collapsed row has no dangling aria-controls', controlsCollapsed === null || controlsCollapsed === '', 'aria-controls=' + controlsCollapsed)
  await toggleBtn.focus()
  await toggleBtn.click()
  await page.waitForTimeout(400)
  t.eq('AC-06: name button toggles aria-expanded=true', await toggleBtn.getAttribute('aria-expanded'), 'true')
  const controlsExpanded = await toggleBtn.getAttribute('aria-controls')
  t.ok('AC-06: expanded button points aria-controls at an existing node', !!controlsExpanded && (await page.locator('#' + controlsExpanded).count()) === 1, 'aria-controls=' + controlsExpanded)
  const focusAfterExpand = await getFocus(page)
  t.eq('AC-06: expanding keeps focus on the name button', focusAfterExpand?.id, 'skn-skill-toggle-sandbox-conflict-demo')
  const detailLocator = root.locator('[data-skn-skill-detail="sandbox-conflict-demo"]').first()
  t.eq('AC-05: expanding renders a detail row', await detailLocator.count(), 1)
  const detail = await rawText(detailLocator)
  t.includes('AC-05: expanded detail shows the full SKILL.md path', detail, 'sandbox-conflict-demo/SKILL.md')
  t.ok('AC-05: expanded detail has a copy-path button', (await detailLocator.locator('button[aria-label*="复制文件路径"]').count()) > 0, detail.slice(0, 300))
  t.ok('AC-05: expanded detail has a copy-name button', (await detailLocator.locator('button[aria-label*="复制技能名"]').count()) > 0)
  t.ok('AC-05: expanded conflict row shows 查看冲突', /查看冲突/.test(detail), detail.slice(0, 300))
  const detailConflictAlign = await detailLocator.evaluate((el) => {
    const wrap = el.querySelector('.skn_detailConflict')
    const btn = wrap ? [...wrap.querySelectorAll('button')].find((b) => /查看冲突|View conflicts/.test(b.innerText || '')) : null
    if (!wrap || !btn) return null
    const wr = wrap.getBoundingClientRect()
    const br = btn.getBoundingClientRect()
    return { alignItems: getComputedStyle(wrap).alignItems, textAlign: getComputedStyle(wrap).textAlign, buttonJustify: getComputedStyle(btn).justifyContent, deltaLeft: +(br.left - wr.left).toFixed(2), wrapLeft: wr.left, buttonLeft: br.left }
  })
  t.ok('AC-05: 查看冲突 is left-aligned inside the detail conflict block', detailConflictAlign && detailConflictAlign.alignItems === 'flex-start' && Math.abs(detailConflictAlign.deltaLeft) <= 1, JSON.stringify(detailConflictAlign))
  await toggleBtn.click()
  await page.waitForTimeout(300)
  t.eq('AC-06: collapsing removes aria-controls', await toggleBtn.getAttribute('aria-controls'), null)
  t.eq('AC-06: collapsing removes the detail row', await detailLocator.count(), 0)
  t.notIncludes('AC-06: collapsed row no longer shows the path', await rawText(conflictRow), 'SKILL.md')
  await search.fill('')
  await waitRows(root, 50)

  // ── AC-09/10: selection, select-all across unrendered, scope clearing ──────
  const row0 = rows.nth(0)
  const row1 = rows.nth(1)
  const row2 = rows.nth(2)
  const swBefore = await rowSwitch(row0).isChecked().catch(() => false)
  await selectRows(root, [row0, row1, row2])
  await page.waitForTimeout(350)
  const bulk = bulkBar(root)
  t.ok('AC-09: selecting rows renders the bulk bar', (await bulk.count()) === 1)
  t.ok('AC-09: bulk bar shows 已选 3 / 当前筛选 206', /已选\s*3\s*\/\s*当前筛选\s*206/.test(await rawText(bulk)), await rawText(bulk))
  const swAfter = await rowSwitch(row0).isChecked().catch(() => false)
  t.eq('AC-09: row checkbox is independent from the switch', swAfter, swBefore)
  t.eq('AC-09: selecting rows issues no write', session.diag.applyRequests, 0)
  const selectAll = selectAllCheckbox(root)
  t.ok('AC-09: header select-all checkbox exists', (await selectAll.count()) === 1)
  t.eq('AC-09: header select-all is indeterminate with partial selection', await selectAll.evaluate((el) => el.indeterminate), true)
  await selectAll.click()
  await page.waitForTimeout(400)
  t.ok('AC-09: select-all selects the full filtered scope (206, incl. unrendered)', /已选\s*206\s*\/\s*当前筛选\s*206/.test(await rawText(bulkBar(root))), await rawText(bulkBar(root)))
  t.eq('AC-09: header select-all is checked after selecting all', await selectAllCheckbox(root).evaluate((el) => el.checked), true)
  t.eq('AC-09: all rendered row checkboxes are checked', await rows.evaluateAll((els) => els.every((el) => { const cb = el.querySelector('input[type="checkbox"]:not([role="switch"])'); return !!cb && cb.checked })), true)
  await selectAllCheckbox(root).click()
  await page.waitForTimeout(350)
  t.eq('AC-09: clicking select-all again clears the selection', await bulkBar(root).count(), 0)
  t.eq('AC-09: clicking select-all again unchecks rendered rows', await rows.evaluateAll((els) => els.every((el) => { const cb = el.querySelector('input[type="checkbox"]:not([role="switch"])'); return !!cb && !cb.checked })), true)

  // limit/expand keep selection; filter change clears
  await selectRows(root, [rows.nth(0), rows.nth(1)])
  await page.waitForTimeout(250)
  await showMoreButton(root).click()
  await page.waitForTimeout(350)
  t.eq('AC-10: 显示更多 keeps the selection', await bulkBar(root).count(), 1)
  t.ok('AC-10: selection count survives 显示更多', /已选\s*2\s*\/\s*当前筛选\s*206/.test(await rawText(bulkBar(root))), await rawText(bulkBar(root)))
  const firstToggle = rows.first().locator('[data-skn-skill-toggle]').first()
  if ((await firstToggle.count()) > 0) {
    await firstToggle.click()
    await page.waitForTimeout(300)
    t.eq('AC-10: expanding a row keeps the selection', await bulkBar(root).count(), 1)
    await firstToggle.click()
    await page.waitForTimeout(200)
  }
  await search.fill('tita')
  await waitRows(root, 2)
  await page.waitForTimeout(300)
  t.eq('AC-10: changing the query clears the selection', await bulkBar(root).count(), 0)
  await search.fill('')
  await waitRows(root, 50)
  await page.waitForTimeout(250)
  await selectRows(root, [rows.nth(0), rows.nth(1)])
  await page.waitForTimeout(250)
  await selectOptionContaining(categorySelect(root), '.archive')
  await page.waitForTimeout(400)
  t.eq('AC-10: changing the category clears the selection', await bulkBar(root).count(), 0)
  await clearFiltersButton(root).click()
  await waitRows(root, 50)
  await page.waitForTimeout(300)

  // ── AC-11/12/25 (read-only part): inline confirm, Esc/cancel, focus, no write
  await selectRows(root, [rows.nth(0), rows.nth(1), rows.nth(2)])
  await page.waitForTimeout(300)
  const enableWhenAllEnabled = bulkEnableButton(root)
  t.ok('AC-12: 启用所选 is aria-disabled when no selected skill is disabled', (await enableWhenAllEnabled.getAttribute('aria-disabled')) === 'true' || (await enableWhenAllEnabled.isDisabled().catch(() => false)), 'aria-disabled=' + (await enableWhenAllEnabled.getAttribute('aria-disabled')))
  const disableBtn = bulkDisableButton(root)
  t.ok('AC-11: 关闭所选 is available for enabled rows', (await disableBtn.count()) === 1 && (await disableBtn.getAttribute('aria-disabled')) !== 'true')
  const appliesBeforeConfirm = session.diag.applyRequests
  await disableBtn.click()
  await page.waitForTimeout(300)
  const confirm = bulkConfirm(root)
  t.eq('AC-11: 关闭所选 opens an inline confirmation', await confirm.count(), 1)
  t.eq('AC-11: opening the confirmation sends zero requests', session.diag.applyRequests, appliesBeforeConfirm)
  const confirmText = await rawText(confirm)
  t.ok('AC-11: confirmation names the count (3)', /关闭所选\s*3\s*个技能/.test(confirmText), confirmText.slice(0, 250))
  t.ok('AC-11: confirmation explains no file changes and undo', /不会修改或删除|可撤销|可以撤销/.test(confirmText), confirmText.slice(0, 300))
  const focusInConfirm = await page.evaluate(() => {
    const el = document.activeElement
    return { hasCancel: !!el && el.hasAttribute && el.hasAttribute('data-skn-bulk-cancel'), text: (el?.innerText || '').trim().slice(0, 30), id: el?.id || '' }
  })
  t.eq('AC-11: default focus inside the confirmation is 取消', focusInConfirm.hasCancel, true)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(350)
  t.eq('AC-11: Esc closes the confirmation without writing', await bulkConfirm(root).count(), 0)
  t.eq('AC-11: Esc sends no write request', session.diag.applyRequests, appliesBeforeConfirm)
  t.eq('AC-11: Esc returns focus to 关闭所选', await page.evaluate(() => !!document.activeElement && document.activeElement.hasAttribute('data-skn-bulk-disable')), true)
  await bulkDisableButton(root).click()
  await page.waitForTimeout(300)
  await bulkCancelButton(root).click()
  await page.waitForTimeout(300)
  t.eq('AC-11: 取消 closes the confirmation', await bulkConfirm(root).count(), 0)
  t.eq('AC-11: 取消 returns focus to 关闭所选', await page.evaluate(() => !!document.activeElement && document.activeElement.hasAttribute('data-skn-bulk-disable')), true)
  await bulkClearButton(root).click()
  await page.waitForTimeout(300)
  t.eq('AC-09: 清除选择 clears the bulk bar', await bulkBar(root).count(), 0)

  // select all 206: confirm counts eligible 205 + skipped 1; enable becomes available
  await selectAllCheckbox(root).click()
  await page.waitForTimeout(400)
  const enableWithDisabled = bulkEnableButton(root)
  t.ok('AC-12: 启用所选 is available when the selection contains the disabled skill', (await enableWithDisabled.getAttribute('aria-disabled')) !== 'true', 'aria-disabled=' + (await enableWithDisabled.getAttribute('aria-disabled')))
  await bulkDisableButton(root).click()
  await page.waitForTimeout(350)
  const confirmAllText = await rawText(bulkConfirm(root))
  t.ok('AC-11: select-all confirmation skips the already-disabled row (205 to change)', /关闭所选\s*205\s*个技能/.test(confirmAllText), confirmAllText.slice(0, 260))
  t.ok('AC-11: select-all confirmation reports 1 already disabled', /1\s*个已是关闭状态/.test(confirmAllText), confirmAllText.slice(0, 300))
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  await bulkClearButton(root).click()
  await page.waitForTimeout(300)

  // ── AC-25: / shortcut, Tab count from search to first row switch, no unnamed focusables
  await root.locator('h1').first().click()
  await page.keyboard.press('/')
  await page.waitForTimeout(300)
  t.eq('AC-25: / focuses the skills search from the page body', (await getFocus(page))?.id, 'skn-skills-search')
  await search.focus()
  const tabStops = []
  let switchAt = -1
  for (let i = 1; i <= 8; i += 1) {
    await page.keyboard.press('Tab')
    await page.waitForTimeout(120)
    const focus = await page.evaluate(() => {
      const el = document.activeElement
      if (!el) return null
      return {
        tag: el.tagName.toLowerCase(),
        id: el.id,
        role: el.getAttribute('role') || (el.type === 'radio' ? 'radio' : el.type === 'checkbox' ? 'checkbox' : ''),
        label: el.getAttribute('aria-label') || (el.innerText || '').trim().slice(0, 30),
      }
    })
    tabStops.push(focus)
    if (focus && (focus.role === 'switch' || (focus.tag === 'input' && focus.role === 'switch'))) { switchAt = i; break }
  }
  t.ok('AC-25: from search to the first row switch is <= 6 tabs', switchAt > 0 && switchAt <= 6, 'switchAt=' + switchAt + ' stops=' + JSON.stringify(tabStops))
  const radioStops = tabStops.slice(0, 6).filter((stop) => stop && (stop.role === 'radio' || stop.tag === 'input' && stop.id && stop.id.includes('status'))).length
  t.ok('AC-25: the status radiogroup contributes at most one tab stop', radioStops <= 1, 'radioStops=' + radioStops + ' stops=' + JSON.stringify(tabStops))
  const unnamed = await root.evaluate((node) => {
    const focusables = [...node.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')]
    return focusables.filter((el) => {
      if (el.disabled === true) return false
      const tabIndex = el.getAttribute('tabindex')
      if (tabIndex !== null && Number(tabIndex) < 0) return false
      if (el.type === 'hidden') return false
      const r = el.getBoundingClientRect()
      if (!r.width && !r.height) return false
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none') return false
      const labelled = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title') || el.getAttribute('alt')
      const text = (el.innerText || el.value || el.getAttribute('placeholder') || '').trim()
      let associated = ''
      if (el.id) { const label = node.querySelector('label[for="' + CSS.escape(el.id) + '"]'); associated = (label?.innerText || '').trim() }
      if (el.closest('label')) associated += (el.closest('label').innerText || '').trim()
      return !String(labelled || '').trim() && !text && !associated
    }).map((el) => ({ tag: el.tagName, id: el.id, type: el.getAttribute('type'), cls: String(el.className).slice(0, 40) }))
  })
  t.eq('AC-25: no unnamed visible focusable elements in the workbench', unnamed, [])

  // ── AC-27: responsive 1440/1280/768/390 ────────────────────────────────────
  for (const [width, height] of [[1440, 1000], [1280, 800], [768, 1024], [390, 844]]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(350)
    const metrics = await overflowInfo(page)
    t.ok('AC-27: no horizontal overflow at ' + width + 'x' + height, !metrics.horizontalOverflow, JSON.stringify(metrics))
    t.ok('AC-27: skills root fits viewport at ' + width + 'x' + height, !metrics.rootOverflow && !metrics.rootScrollOverflow, JSON.stringify({ rootRect: metrics.rootRect, rootScrollWidth: metrics.rootScrollWidth, collapsed: metrics.clippedByAncestor }))
    t.ok('AC-27: no workbench control is clipped at ' + width + 'x' + height, metrics.clippedCount === 0, JSON.stringify(metrics.clippedExamples))
    if (width === 390) {
      const rowVisible = await rows.first().evaluate((row) => {
        const r = row.getBoundingClientRect()
        const sw = row.querySelector('[role="switch"]')
        const name = row.querySelector('[data-skn-skill-toggle], button[id^="skn-skill-toggle-"]')
        const inside = (el) => { if (!el) return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.left >= -0.5 && b.right <= window.innerWidth + 0.5 }
        return { rowInViewport: r.left >= -0.5 && r.right <= window.innerWidth + 0.5, switchInside: inside(sw), nameInside: inside(name) }
      })
      t.ok('AC-27: at 390 the first row keeps name/switch inside the viewport', rowVisible.rowInViewport && rowVisible.switchInside && rowVisible.nameInside, JSON.stringify(rowVisible))
    }
    await shot(page, outDir, 'skills-manage-' + width)
  }
  await page.setViewportSize(BASE_VIEWPORT)
  await page.waitForTimeout(300)

  // ── AC-28: light/dark theme ────────────────────────────────────────────────
  const themeInitial = await themeInfo(page)
  if (!themeInitial.themeSource || themeInitial.themeSource === 'system') {
    await setTheme(page, 'dark')
    const dark = await themeInfo(page)
    await shot(page, outDir, 'skills-manage-dark')
    await setTheme(page, 'light')
    const light = await themeInfo(page)
    await shot(page, outDir, 'skills-manage-light')
    t.ok('AC-28: dark/light change the resolved body background', dark.bodyBg !== light.bodyBg, JSON.stringify({ darkBg: dark.bodyBg, lightBg: light.bodyBg }))
    t.ok('AC-28: dark theme marks body[data-ds-dark-theme]', dark.bodyDarkAttr === true)
    t.ok('AC-28: light theme clears body[data-ds-dark-theme]', light.bodyDarkAttr === false)
  } else {
    t.skip('AC-28: theme switch', 'host theme source is fixed: ' + themeInitial.themeSource)
  }

  // ── AC-29: reduced-motion CSS disables switch transitions / spinner animation ─
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForTimeout(250)
  const motion = await root.evaluate((node) => {
    const pick = (selector) => {
      const el = node.querySelector(selector)
      if (!el) return null
      const cs = getComputedStyle(el)
      return { transitionProperty: cs.transitionProperty, transitionDuration: cs.transitionDuration, animationName: cs.animationName, animationDuration: cs.animationDuration }
    }
    return { track: pick('[data-skn-skills-table] .skn_switchTrack'), thumb: pick('[data-skn-skills-table] .skn_switchThumb') }
  })
  const off = (entry) => !entry || entry.transitionProperty === 'none' || /^0s(, 0s)*$/.test(entry.transitionDuration)
  t.ok('AC-29: reduced motion disables switch track/thumb transitions', off(motion.track) && off(motion.thumb), JSON.stringify(motion))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.waitForTimeout(200)

  // ── AC-30: DOM budget + search render timing (sanity) + state contract ─────
  const domNodes = await root.evaluate((el) => el.querySelectorAll('*').length)
  t.ok('AC-30: default 206-skill list DOM stays within 1500 nodes', domNodes <= 1500, 'nodes=' + domNodes)
  const t0 = Date.now()
  await search.fill('tita')
  await waitRows(root, 2)
  const searchMs = Date.now() - t0
  t.ok('AC-30: search input→rows update stays responsive (<=400ms incl. Playwright overhead)', searchMs <= 400, 'searchMs=' + searchMs)
  t.note('AC-30 metrics', JSON.stringify({ domNodes, searchMs, note: 'Playwright-measured; handler-level/perf stays in unit perf tests' }))
  await search.fill('')
  await waitRows(root, 50)
  const expectedKeys = ['config', 'conflicts', 'errors', 'mcp', 'pages', 'revision', 'roots', 'skills', 'version', 'writable', 'writeAccess']
  t.eq('AC-30: /state keeps the v1 contract keys (no new backend fields required)', Object.keys(state).sort(), expectedKeys)
  t.ok('AC-19/24: top page tabs remain exactly two (skills/MCP)', (await root.locator('[role="tab"]').count()) === 2)

  // ── MCP regression smoke (detailed MCP checks live in smoke/mcp-ui) ────────
  await root.getByRole('tab', { name: /^MCP$/ }).first().click()
  await page.waitForTimeout(700)
  t.eq('MCP regression: MCP rows equal state servers', await root.locator('[data-skn-server]').count(), servers.length)
  await root.getByRole('tab', { name: /^技能$|^Skills$/ }).first().click()
  await waitRows(root, 50)

  // ── diagnostics ────────────────────────────────────────────────────────────
  const diag = session.diag.summary()
  t.eq('AC-13/15/23 read-only probes send no /apply request', diag.applyRequests, 0, JSON.stringify(diag.applyResponses))
  t.eq('no console errors in skills-manage', diag.consoleErrors.length, 0, JSON.stringify(diag.consoleErrors))
  t.eq('no page errors in skills-manage', diag.pageErrors.length, 0, JSON.stringify(diag.pageErrors))
  t.eq('no failed requests in skills-manage', diag.failedRequests.length, 0, JSON.stringify(diag.failedRequests))
  t.ok('every /state response was 200', diag.stateResponses.length > 0 && diag.stateResponses.every((r) => r.status === 200), JSON.stringify(diag.stateResponses))
  await shot(page, outDir, 'skills-manage-end')
}
