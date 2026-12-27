import { openEntry, getFocus, overflowInfo, themeInfo, setTheme, shot, readState } from '../lib/harness.mjs'
import {
  isNewSkillsUi, NEW_UI_SECTIONS, gapLegacy, waitFor, waitRows, skRows, rowNames, searchInput,
  categorySelect, rootSelect, clearFiltersButton, selectAllCheckbox, rowCheckbox, bulkBar,
  bulkClearButton, rawText, readHealth, parseCount, expectedCounts, waitHealthCounts,
  selectOptionContaining, settingsTrigger, settingsBack, settingsRoot, subnavButton, refreshButton,
  alertButton, alertsPopover, alertItems, filtersButton, filtersPanel,
} from '../lib/skills.mjs'

export const meta = {
  id: 'chrome',
  title: 'Chrome redesign (AC-C1..C15): two-row nav/tool bands, H1/Row1 full visibility, heights/rows/widths/gaps, alert popover, narrow filters/compact select-all, context bands, settings Row1, keyboard/ARIA/coarse/theme',
  area: 'chrome',
  mode: 'sandbox',
  write: false,
}

async function visible(locator) {
  if ((await locator.count()) === 0) return false
  return await locator.first().isVisible().catch(() => false)
}

async function measure(root) {
  return await root.evaluate((node) => {
    const rect = (sel) => {
      const el = typeof sel === 'string' ? node.querySelector(sel) : sel
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }
    }
    const contentBox = (el) => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      const s = getComputedStyle(el)
      const pl = parseFloat(s.paddingLeft || 0)
      const pr = parseFloat(s.paddingRight || 0)
      return { left: r.left + pl, right: r.right - pr, width: r.width - pl - pr }
    }
    const union = (els) => {
      const rects = els.map((el) => el.getBoundingClientRect()).filter((r) => r.width > 1 && r.height > 1)
      if (!rects.length) return null
      const left = Math.min(...rects.map((r) => r.left))
      const right = Math.max(...rects.map((r) => r.right))
      return { left, right, width: right - left }
    }
    const rootRect = node.getBoundingClientRect()
    const nav = node.querySelector('[data-skn-nav-band]')
    const tool = node.querySelector('[data-skn-tool-band]')
    const table = node.querySelector('[data-skn-skills-table]')
    const rows = [...node.querySelectorAll('[data-skn-skills-table] [data-skn-skill]')]
    const visibleRows = rows.filter((el) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.bottom > 0 && r.top < window.innerHeight }).length
    const fullRows = rows.filter((el) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight }).length
    const navKids = nav ? [...nav.children].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 }) : []
    const toolItems = tool ? [...tool.querySelectorAll('[data-skn-band-items] > *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 }) : []
    const statusRadios = [...node.querySelectorAll('[data-skn-status-group] [data-skn-status]')]
    return {
      rootTop: rootRect.top,
      chrome: rect('[data-skn-chrome]'),
      nav: rect('[data-skn-nav-band]'),
      tool: rect('[data-skn-tool-band]'),
      table: rect('[data-skn-skills-table]'),
      search: rect('#skn-skills-search'),
      bulk: rect('[data-skn-bulk]'),
      toolContext: tool ? tool.getAttribute('data-skn-tool-band') : null,
      navUsed: union(navKids),
      toolUsed: union(toolItems),
      navContent: contentBox(nav)?.width ?? 0,
      toolContent: contentBox(tool)?.width ?? 0,
      chromeHeight: table ? table.getBoundingClientRect().top - rootRect.top : null,
      visibleRows,
      fullRows,
      rowCount: rows.length,
      rowHeight: rows[0] ? rows[0].getBoundingClientRect().height : 0,
      tabsWidth: rect('[data-skn-primary-tabs]')?.width ?? 0,
      subnavWidth: rect('nav[data-skn-subnav]')?.width ?? 0,
      statusRect: rect('[data-skn-status-group]'),
      statusTops: statusRadios.map((el) => el.getBoundingClientRect().top),
      statusInsideNav: !!(node.querySelector('[data-skn-status-group]') && node.querySelector('[data-skn-status-group]').closest('[data-skn-nav-band]')),
      statusTabStops: statusRadios.filter((el) => el.tabIndex >= 0).length,
    }
  })
}

async function auditRow1(root) {
  return await root.evaluate((node) => {
    const nav = node.querySelector('[data-skn-nav-band]')
    const nr = nav ? nav.getBoundingClientRect() : null
    const box = (el) => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      const visible = r.width > 2 && r.height > 2 && cs.display !== 'none' && cs.visibility !== 'hidden' && !String(el.className || '').includes('srOnly')
      const clipped = !!nr && (r.left < nr.left - 1 || r.right > nr.right + 1 || r.top < nr.top - 1 || r.bottom > nr.bottom + 1)
      return { visible, clipped, w: r.width, h: r.height, left: r.left, right: r.right, top: r.top, bottom: r.bottom, scrollW: el.scrollWidth, clientW: el.clientWidth, text: (el.innerText || '').trim().slice(0, 30) }
    }
    const h1 = node.querySelector('h1')
    const h1r = h1 ? h1.getBoundingClientRect() : null
    const h1cs = h1 ? getComputedStyle(h1) : null
    const refresh = [...node.querySelectorAll('[data-skn-nav-band] button')].find((el) => /刷新|Refresh/.test(el.getAttribute('aria-label') || el.innerText || ''))
    const tabs = [...node.querySelectorAll('[data-skn-primary-tabs] [role="tab"]')].map(box)
    const subnav = [...node.querySelectorAll('[data-skn-subnav] [data-skn-subnav-item]')].map(box)
    const status = [...node.querySelectorAll('[data-skn-status-group] [data-skn-status]')].map(box)
    const settings = box(node.querySelector('#skn-settings-trigger'))
    const refreshBox = box(refresh)
    const row1 = [...tabs, ...subnav, ...status, settings, refreshBox]
    const centers = [...tabs, ...subnav, ...status].map((b) => (b.top + b.bottom) / 2)
    return {
      h1: h1 ? { text: (h1.innerText || '').trim(), visible: h1r.width > 2 && h1r.height > 2 && !String(h1.className || '').includes('srOnly'), clipped: !!nr && (h1r.left < nr.left - 1 || h1r.right > nr.right + 1), scrollW: h1.scrollWidth, clientW: h1.clientWidth, textOverflow: h1cs.textOverflow, whiteSpace: h1cs.whiteSpace, overflowX: h1cs.overflowX } : null,
      navH: nr ? nr.height : null,
      navWrap: nav ? getComputedStyle(nav).flexWrap : null,
      tabs, subnav, status, settings, refresh: refreshBox,
      row1AllVisible: row1.every((b) => b && b.visible && !b.clipped),
      sameRow: centers.length > 0 && centers.every((c) => Math.abs(c - ((nr.top + nr.bottom) / 2)) <= 8),
      conflictBadge: box(node.querySelector('[data-skn-subnav] .skn_subnavCount')),
      toolAlert: box(node.querySelector('[data-skn-alert-button]')),
      toolSearch: box(node.querySelector('#skn-skills-search')),
      toolCategory: box(node.querySelector('[data-skn-filter-category]')),
      toolSource: box(node.querySelector('[data-skn-filter-root]')),
    }
  })
}

async function auditNarrowChrome(root) {
  return await root.evaluate((node) => {
    const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height, c: (r.top + r.bottom) / 2 } }
    const overlap = (a, b) => !!(a && b && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)
    const compact = node.querySelector('[data-skn-select-all-compact]')
    const compactInput = compact ? compact.querySelector('input[data-skn-select-all-compact-input]') : null
    const rootR = node.getBoundingClientRect()
    const textVisible = compact ? [...compact.querySelectorAll('*')].some((el) => {
      if (el.tagName === 'INPUT' || !((el.textContent || '').trim())) return false
      const r = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      return r.width > 1 && r.height > 1 && cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) !== 0
    }) : null
    const status = rect(node.querySelector('[data-skn-status-group]'))
    const tabs = rect(node.querySelector('[data-skn-primary-tabs]'))
    const subnav = rect(node.querySelector('[data-skn-subnav]'))
    const actions = rect(node.querySelector('.skn_headActions'))
    const filter = rect(node.querySelector('[data-skn-filters-button]'))
    return {
      compact: compact ? {
        w: compact.getBoundingClientRect().width,
        h: compact.getBoundingClientRect().height,
        text: (compact.innerText || '').trim(),
        textVisible,
        title: compact.getAttribute('title') || '',
        aria: compactInput ? compactInput.getAttribute('aria-label') || '' : '',
      } : null,
      status,
      tabs, subnav, actions, filter,
      statusInsideRoot: !!status && status.left >= rootR.left - 1 && status.right <= rootR.right + 1,
      overlapTabsSubnav: overlap(tabs, subnav),
      overlapSubnavActions: overlap(subnav, actions),
      overlapTabsActions: overlap(tabs, actions),
      row3SameLine: !!status && !!filter && !!compact && Math.abs(status.c - filter.c) <= 12 && Math.abs(status.c - ((compact.getBoundingClientRect().top + compact.getBoundingClientRect().bottom) / 2)) <= 12,
    }
  })
}

async function auditSettingsRow1(root) {
  return await root.evaluate((node) => {
    const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) } }
    const overlap = (a, b) => !!(a && b && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)
    const nav = node.querySelector('[data-skn-nav-band]')
    const nr = nav ? nav.getBoundingClientRect() : null
    const chrome = node.querySelector('[data-skn-chrome]')
    const h2 = [...node.querySelectorAll('h2')].find((el) => (el.innerText || '').trim() === '来源与设置')
    const h2cs = h2 ? getComputedStyle(h2) : null
    const h2r = h2 ? h2.getBoundingClientRect() : null
    const back = node.querySelector('#skn-settings-back')
    const refresh = [...node.querySelectorAll('[data-skn-nav-band] button')].find((el) => /刷新|Refresh/.test(el.getAttribute('aria-label') || el.innerText || ''))
    const rr = { back: rect(back), h2: rect(h2), refresh: rect(refresh) }
    return {
      settingsClass: chrome ? String(chrome.className) : '',
      h2: h2 ? {
        text: (h2.innerText || '').trim(),
        ...rr.h2,
        position: h2cs.position,
        clip: h2cs.clip,
        overflow: h2cs.overflow,
        scrollW: h2.scrollWidth,
        clientW: h2.clientWidth,
        clipped: !!(nr && h2r && (h2r.left < nr.left - 1 || h2r.right > nr.right + 1 || h2r.top < nr.top - 1 || h2r.bottom > nr.bottom + 1)),
      } : null,
      back: rr.back,
      refresh: rr.refresh,
      nav: rect(nav),
      overlapBackH2: overlap(rr.back, rr.h2),
      overlapH2Refresh: overlap(rr.h2, rr.refresh),
      overlapBackRefresh: overlap(rr.back, rr.refresh),
      docSW: document.documentElement.scrollWidth,
      docCW: document.documentElement.clientWidth,
      navSW: nav ? nav.scrollWidth : 0,
      navCW: nav ? nav.clientWidth : 0,
      toolBand: node.querySelectorAll('[data-skn-tool-band]').length,
      tabs: node.querySelectorAll('[role="tab"]').length,
    }
  })
}

function settingsH2Ok(a, label) {
  return !!(a && a.settingsClass.includes('skn_chrome-settings') && a.h2 && a.h2.text === '来源与设置' && a.h2.w >= 50 && a.h2.h >= 20 && a.h2.position !== 'absolute' && !/rect\(0(px)?, 0(px)?, 0(px)?, 0(px)?\)/.test(a.h2.clip || '') && a.h2.scrollW <= a.h2.clientW + 1 && !a.h2.clipped && a.back && a.back.w >= 20 && a.back.h >= 20 && a.refresh && a.refresh.w >= 20 && a.refresh.h >= 20 && !a.overlapBackH2 && !a.overlapH2Refresh && !a.overlapBackRefresh && a.docSW <= a.docCW + 1 && a.navSW <= a.navCW + 1 && a.toolBand === 0 && a.tabs === 0)
}

async function focusInfo(page) {
  return await page.evaluate(() => {
    const el = document.activeElement
    if (!el) return null
    const cs = getComputedStyle(el)
    return {
      tag: el.tagName,
      id: el.id || '',
      role: el.getAttribute('role'),
      label: el.getAttribute('aria-label') || '',
      text: (el.innerText || '').trim().slice(0, 40),
      outlineStyle: cs.outlineStyle,
      outlineWidth: cs.outlineWidth,
      boxShadow: cs.boxShadow,
      focusVisible: (() => { try { return el.matches(':focus-visible') } catch { return false } })(),
      inPopover: !!el.closest('[data-skn-alerts-popover]'),
    }
  })
}

async function auditCheckboxes(root) {
  return await root.evaluate((node) => {
    const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { w: +r.width.toFixed(2), h: +r.height.toFixed(2) } }
    const pick = (cs) => cs ? { display: cs.display, visibility: cs.visibility, opacity: cs.opacity, appearance: cs.appearance, position: cs.position, width: cs.width, height: cs.height, borderRadius: cs.borderRadius, borderTopWidth: cs.borderTopWidth, borderTopStyle: cs.borderTopStyle, borderTopColor: cs.borderTopColor, backgroundColor: cs.backgroundColor, color: cs.color, outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, outlineColor: cs.outlineColor, outlineOffset: cs.outlineOffset, cursor: cs.cursor } : null
    const inspect = (label, input) => {
      const span = label ? label.querySelector(':scope > .skn_checkBox') : null
      const inputCs = input ? getComputedStyle(input) : null
      const spanCs = span ? getComputedStyle(span) : null
      return {
        label: rect(label), input: rect(input), span: rect(span),
        inputIsNative: !!input && input.tagName === 'INPUT' && input.type === 'checkbox',
        inputCs: pick(inputCs),
        inputState: input ? { checked: input.checked, indeterminate: input.indeterminate, disabled: input.disabled, ariaDisabled: input.getAttribute('aria-disabled'), ariaChecked: input.getAttribute('aria-checked'), ariaLabel: input.getAttribute('aria-label'), dataRow: input.getAttribute('data-skn-row-select'), dataAll: input.getAttribute('data-skn-select-all'), dataCompact: input.getAttribute('data-skn-select-all-compact-input'), tabIndex: input.tabIndex } : null,
        spanCs: pick(spanCs),
        spanAriaHidden: span ? span.getAttribute('aria-hidden') : null,
        beforeOpacity: span ? getComputedStyle(span, '::before').opacity : null,
        afterOpacity: span ? getComputedStyle(span, '::after').opacity : null,
        labelCursor: label ? getComputedStyle(label).cursor : null,
        text: label ? (label.innerText || '').trim() : null,
      }
    }
    const rows = [...node.querySelectorAll('[data-skn-skills-table] tbody tr[data-skn-skill]')]
    const row = rows[0]
    const rowLabel = row ? row.querySelector('.skn_checkHit') : null
    const headerLabel = node.querySelector('[data-skn-skills-table] thead .skn_checkHit')
    const compactLabel = node.querySelector('[data-skn-select-all-compact]')
    const table = node.querySelector('[data-skn-skills-table]')
    return {
      row: inspect(rowLabel, rowLabel ? rowLabel.querySelector('input.skn_rowCheck') : null),
      header: inspect(headerLabel, headerLabel ? headerLabel.querySelector('input.skn_selectAll') : null),
      compact: inspect(compactLabel, compactLabel ? compactLabel.querySelector('input[data-skn-select-all-compact-input]') : null),
      rowHeights: rows.slice(0, 8).map((el) => +el.getBoundingClientRect().height.toFixed(1)),
      tableTopFromRoot: table ? +(table.getBoundingClientRect().top - node.getBoundingClientRect().top).toFixed(1) : null,
      docSW: document.documentElement.scrollWidth,
      docCW: document.documentElement.clientWidth,
    }
  })
}

async function checkboxBoxState(root, which) {
  return await root.evaluate((node, target) => {
    const spanSel = target === 'header' ? 'thead .skn_checkBox' : target === 'compact' ? '[data-skn-select-all-compact] .skn_checkBox' : 'tbody tr[data-skn-skill] .skn_checkBox'
    const inputSel = target === 'header' ? 'thead input[data-skn-select-all]' : target === 'compact' ? 'input[data-skn-select-all-compact-input]' : 'tbody tr[data-skn-skill] input.skn_rowCheck'
    const span = node.querySelector(spanSel)
    const input = node.querySelector(inputSel)
    if (!span || !input) return null
    const cs = getComputedStyle(span)
    return { bg: cs.backgroundColor, border: cs.borderTopColor, opacity: cs.opacity, outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, outlineColor: cs.outlineColor, outlineOffset: cs.outlineOffset, after: getComputedStyle(span, '::after').opacity, before: getComputedStyle(span, '::before').opacity, checked: input.checked, indeterminate: input.indeterminate, ariaChecked: input.getAttribute('aria-checked') }
  }, which)
}

async function auditCheckCenter(root) {
  return await root.evaluate((node) => {
    const all = [...node.querySelectorAll('[data-skn-skills-table] tbody tr[data-skn-skill]')]
    const rows = all.map((row) => {
      const rr = row.getBoundingClientRect()
      const hit = row.querySelector('.skn_checkHit')
      const span = row.querySelector('.skn_checkBox')
      const hr = hit ? hit.getBoundingClientRect() : null
      const sr = span ? span.getBoundingClientRect() : null
      const rowCy = rr.top + rr.height / 2
      return {
        h: rr.height,
        spanOffset: sr ? (sr.top + sr.height / 2) - rowCy : null,
        hitOffset: hr ? (hr.top + hr.height / 2) - rowCy : null,
      }
    }).filter((r) => r.h > 0)
    const th = node.querySelector('[data-skn-skills-table] thead th.skn_colCheck')
    const hHit = node.querySelector('[data-skn-skills-table] thead .skn_checkHit')
    const hSpan = node.querySelector('[data-skn-skills-table] thead .skn_checkBox')
    const tr = th ? th.getBoundingClientRect() : null
    const hr = hHit ? hHit.getBoundingClientRect() : null
    const sr = hSpan ? hSpan.getBoundingClientRect() : null
    const thCy = tr ? tr.top + tr.height / 2 : null
    const headerVisible = !!(tr && tr.height > 2)
    return {
      rowCount: rows.length,
      maxSpanOffset: rows.length ? Math.max(...rows.map((r) => Math.abs(r.spanOffset ?? 0))) : null,
      maxHitOffset: rows.length ? Math.max(...rows.map((r) => Math.abs(r.hitOffset ?? 0))) : null,
      rowHeights: rows.slice(0, 8).map((r) => Math.round(r.h * 10) / 10),
      headerVisible,
      header: headerVisible ? {
        thH: tr.height,
        hitH: hr ? hr.height : 0,
        hitOffset: hr ? (hr.top + hr.height / 2) - thCy : null,
        spanOffset: sr ? (sr.top + sr.height / 2) - thCy : null,
      } : null,
    }
  })
}

export async function run(ctx) {
  const { page, session, t, outDir } = ctx
  const stateRes = await readState(session)
  t.eq('GET /state answers 200', stateRes.status, 200)
  const state = stateRes.body || {}
  const originalRoots = (state.roots || []).map((r) => ({ ...r }))
  const baseCounts = expectedCounts(state)
  const BASE = { width: 1440, height: 1000 }
  await page.setViewportSize(BASE)
  const root = await openEntry(page, 'sidebar')
  await page.waitForTimeout(800)
  const isNew = await isNewSkillsUi(page)
  const hasChrome = (await root.locator('[data-skn-chrome]').count()) === 1 && (await root.locator('[data-skn-tool-band]').count()) === 1 && (await root.locator('[data-skn-status-group]').count()) === 1
  if (!isNew || !hasChrome) {
    gapLegacy(t, NEW_UI_SECTIONS.concat(['AC-C1..C5 双行顶栏/宽度/间距', 'AC-C7..C8 ⚠ 告警弹层与冲突去重', 'AC-C9 窄屏筛选面板']))
    await shot(page, outDir, 'chrome-legacy-ui')
    return
  }

  const statePattern = '**/skill-mcp-panel/state'
  let mockDoc = null
  const stateHandler = async (route) => {
    if (route.request().method() === 'GET' && mockDoc) await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockDoc) })
    else await route.continue()
  }
  const setMock = (doc) => { mockDoc = doc }
  const clearMockAndRefresh = async () => {
    mockDoc = null
    await page.unroute(statePattern, stateHandler)
    await refreshButton(root).click()
    await page.waitForTimeout(1100)
  }

  // ── AC-C1 / C4 / C5 / C6 / C8: 1440 two-row chrome metrics ────────────────
  const m1440 = await measure(root)
  t.ok('AC-C1: workbench chrome header renders nav/tool bands and table', m1440.chrome !== null && m1440.nav !== null && m1440.tool !== null && m1440.table !== null, JSON.stringify({ chrome: m1440.chrome, nav: m1440.nav, tool: m1440.tool, table: m1440.table }))
  t.ok('AC-C1: 1440×1000 chrome height (root top → table top) is <=130px', m1440.chromeHeight !== null && m1440.chromeHeight <= 130.5, 'chromeHeight=' + m1440.chromeHeight + ' rootTop=' + m1440.rootTop)
  t.eq('AC-C1: default list renders 50 rows', m1440.rowCount, 50)
  t.ok('AC-C1: 1440×1000 shows at least 10 skill rows in the first screen', m1440.visibleRows >= 10, 'visibleRows=' + m1440.visibleRows + ' rowHeight=' + m1440.rowHeight)
  t.ok('AC-C1: nav band is a compact single row (40–52px)', m1440.nav.height >= 40 && m1440.nav.height <= 52, 'navHeight=' + m1440.nav.height)
  t.ok('AC-C1: tool band is a compact single row (40–52px)', m1440.tool.height >= 40 && m1440.tool.height <= 52, 'toolHeight=' + m1440.tool.height)
  t.ok('AC-C6: status radiogroup lives in the nav band, not the tool band', m1440.statusInsideNav === true)
  t.ok('AC-C4: NavBand content occupies >=90% of its content width at 1440', !!m1440.navUsed && m1440.navUsed.width >= m1440.navContent * 0.9 - 1, JSON.stringify({ used: m1440.navUsed, content: m1440.navContent }))
  t.ok('AC-C4: ToolBand fills its content row at 1440', !!m1440.toolUsed && m1440.toolUsed.width >= m1440.toolContent * 0.95, JSON.stringify({ used: m1440.toolUsed, content: m1440.toolContent }))
  t.ok('AC-C4: skills search width is >=420px at 1440', m1440.search !== null && m1440.search.width >= 420, 'searchWidth=' + (m1440.search && m1440.search.width))
  t.ok('AC-C4: tabs are a compact segment (not a full-width sparse line)', m1440.tabsWidth > 0 && m1440.tabsWidth <= m1440.navContent * 0.4, 'tabsWidth=' + m1440.tabsWidth + ' navContent=' + m1440.navContent)
  t.ok('AC-C4: subnav is a compact segment inside Row1 (not a full-width line)', m1440.subnavWidth > 0 && m1440.subnavWidth <= m1440.navContent * 0.4, 'subnavWidth=' + m1440.subnavWidth)
  const r1_1440 = await auditRow1(root)
  t.ok('AC-C15: 1440 h1 shows the full title without ellipsis/truncation', r1_1440.h1 && r1_1440.h1.visible && r1_1440.h1.text === '技能与 MCP 管理' && r1_1440.h1.scrollW <= r1_1440.h1.clientW + 1 && r1_1440.h1.textOverflow !== 'ellipsis' && !r1_1440.h1.clipped, JSON.stringify(r1_1440.h1))
  t.ok('AC-C15: 1440 Row1 keeps h1/tabs/subnav/status/actions all visible on one 44px row', r1_1440.row1AllVisible && r1_1440.sameRow && Math.abs(r1_1440.navH - 44) <= 1 && r1_1440.navWrap === 'nowrap' && r1_1440.tabs.length === 2 && r1_1440.subnav.length === 2 && r1_1440.status.length === 4, JSON.stringify({ row1AllVisible: r1_1440.row1AllVisible, sameRow: r1_1440.sameRow, navH: r1_1440.navH, navWrap: r1_1440.navWrap, tabs: r1_1440.tabs, subnav: r1_1440.subnav, status: r1_1440.status, settings: r1_1440.settings, refresh: r1_1440.refresh }))
  t.ok('AC-C15: 1440 conflict subnav badge stays visible and Row2 controls are fully visible', r1_1440.conflictBadge && r1_1440.conflictBadge.visible && r1_1440.conflictBadge.text === '1' && r1_1440.toolAlert && r1_1440.toolAlert.visible && r1_1440.toolSearch && r1_1440.toolSearch.visible && r1_1440.toolSearch.w >= 420 && r1_1440.toolCategory && r1_1440.toolCategory.visible && r1_1440.toolSource && r1_1440.toolSource.visible, JSON.stringify({ badge: r1_1440.conflictBadge, alert: r1_1440.toolAlert, search: r1_1440.toolSearch, cat: r1_1440.toolCategory, src: r1_1440.toolSource }))
  const gapNavTool = m1440.tool.top - m1440.nav.bottom
  const gapToolTable = m1440.table.top - m1440.tool.bottom
  t.ok('AC-C5: gap NavBand → ToolBand is 8px (±1)', Math.abs(gapNavTool - 8) <= 1, 'gap=' + gapNavTool)
  t.ok('AC-C5: gap ToolBand → table is 12px (±1)', Math.abs(gapToolTable - 12) <= 1, 'gap=' + gapToolTable)
  t.ok('AC-C5: no 0px touching bands between nav/tool/table', gapNavTool >= 7 && gapToolTable >= 11, JSON.stringify({ gapNavTool, gapToolTable }))

  // ── Task-27: custom checkbox restyle — native input + 18×18 .skn_checkBox, hit areas, states ──
  const cbLight = await auditCheckboxes(root)
  const cbBaseOk = (x) => !!(x && x.inputIsNative && x.label && x.input && x.span && Math.abs(x.span.w - 18) <= 0.6 && Math.abs(x.span.h - 18) <= 0.6 && x.spanAriaHidden === 'true' && x.spanCs && x.spanCs.borderRadius === '5px' && x.spanCs.borderTopStyle === 'solid' && parseFloat(x.spanCs.borderTopWidth) >= 1 && parseFloat(x.spanCs.borderTopWidth) <= 2 && x.inputCs && x.inputCs.opacity === '0' && x.inputCs.appearance === 'none' && x.inputCs.position === 'absolute' && x.spanCs.backgroundColor !== 'rgba(0, 0, 0, 0)')
  t.ok('checkboxes: row checkbox uses native input + 18×18 .skn_checkBox (radius 5px, border, opaque fill)', cbBaseOk(cbLight.row) && /^选择「/.test(String(cbLight.row.inputState.ariaLabel || '')) && !!cbLight.row.inputState.dataRow, JSON.stringify(cbLight.row))
  t.ok('checkboxes: header select-all uses native input + 18×18 .skn_checkBox', cbBaseOk(cbLight.header) && cbLight.header.inputState.dataAll === 'true' && !!cbLight.header.inputState.ariaLabel, JSON.stringify(cbLight.header))
  t.ok('checkboxes: compact select-all uses the same native input + 18×18 .skn_checkBox (hidden at 1440)', cbLight.compact.inputIsNative && cbLight.compact.spanCs && cbLight.compact.spanCs.width === '18px' && cbLight.compact.spanCs.height === '18px' && cbLight.compact.spanCs.borderRadius === '5px' && cbLight.compact.spanAriaHidden === 'true' && cbLight.compact.inputCs && cbLight.compact.inputCs.opacity === '0' && cbLight.compact.inputState.dataCompact === 'true' && !!cbLight.compact.inputState.ariaLabel, JSON.stringify(cbLight.compact))
  t.ok('checkboxes: fine-pointer row/header labels and transparent inputs both cover 28×28', Math.abs(cbLight.row.label.w - 28) <= 0.6 && Math.abs(cbLight.row.label.h - 28) <= 0.6 && Math.abs(cbLight.row.input.w - 28) <= 0.6 && Math.abs(cbLight.row.input.h - 28) <= 0.6 && Math.abs(cbLight.header.label.w - 28) <= 0.6 && Math.abs(cbLight.header.input.w - 28) <= 0.6, JSON.stringify({ rowLabel: cbLight.row.label, rowInput: cbLight.row.input, headerLabel: cbLight.header.label, headerInput: cbLight.header.input }))
  t.eq('checkboxes: 1440 row heights stay unchanged after the restyle', cbLight.rowHeights.map((h) => Math.round(h)), [83, 63, 63, 83, 63, 83, 63, 63])
  t.ok('checkboxes: table top stays 128px at 1440', cbLight.tableTopFromRoot !== null && Math.abs(cbLight.tableTopFromRoot - 128) <= 1, 'tableTop=' + cbLight.tableTopFromRoot)
  const ctr1440 = await auditCheckCenter(root)
  t.ok('checkboxes: 1440 every row center matches the visible checkbox center (<=1.5px vertical)', ctr1440.rowCount === 50 && ctr1440.maxSpanOffset !== null && ctr1440.maxSpanOffset <= 1.5 && ctr1440.maxHitOffset !== null && ctr1440.maxHitOffset <= 1.5, JSON.stringify({ rowCount: ctr1440.rowCount, maxSpanOffset: ctr1440.maxSpanOffset, maxHitOffset: ctr1440.maxHitOffset, rowHeights: ctr1440.rowHeights }))
  t.ok('checkboxes: 1440 header select-all center matches th.skn_colCheck center (<=1px vertical)', ctr1440.headerVisible && ctr1440.header && Math.abs(ctr1440.header.hitOffset) <= 1 && Math.abs(ctr1440.header.spanOffset) <= 1 && ctr1440.header.hitH === 28, JSON.stringify(ctr1440.header))
  t.eq('AC-C1: 1440×1000 shows 11 complete rows in the first screen', m1440.fullRows, 11)
  const hdrBefore = await checkboxBoxState(root, 'header')
  await root.locator('[data-skn-skills-table] thead .skn_checkHit').hover()
  await page.waitForTimeout(200)
  const hdrHover = await checkboxBoxState(root, 'header')
  t.ok('checkboxes: hover changes the unchecked box border/background', hdrHover && hdrBefore && hdrHover.border !== hdrBefore.border && hdrHover.bg !== hdrBefore.bg, JSON.stringify({ before: hdrBefore, hover: hdrHover }))
  await page.mouse.move(2, 2)
  await page.waitForTimeout(150)
  await root.locator('[data-skn-skills-table] thead input[data-skn-select-all]').click()
  await page.waitForTimeout(400)
  const hdrChecked = await checkboxBoxState(root, 'header')
  t.ok('checkboxes: checked uses brand fill + tick (after=1, before=0, aria-checked=true)', hdrChecked && hdrChecked.checked === true && hdrChecked.ariaChecked === 'true' && hdrChecked.bg === 'rgb(15, 17, 21)' && hdrChecked.border === 'rgb(15, 17, 21)' && hdrChecked.after === '1' && hdrChecked.before === '0', JSON.stringify(hdrChecked))
  await root.locator('[data-skn-skills-table] thead input[data-skn-select-all]').click()
  await page.waitForTimeout(400)
  const hdrCleared = await checkboxBoxState(root, 'header')
  t.ok('checkboxes: unchecking restores the empty box and hides the tick', hdrCleared && hdrCleared.bg !== 'rgb(15, 17, 21)' && hdrCleared.after === '0' && hdrCleared.ariaChecked === 'false', JSON.stringify(hdrCleared))
  await rowCheckbox(skRows(root).nth(0)).click()
  await page.mouse.move(2, 2)
  await page.waitForTimeout(400)
  const hdrMixed = await checkboxBoxState(root, 'header')
  t.ok('checkboxes: selecting one row gives header mixed state (indeterminate + aria-checked=mixed + horizontal bar)', hdrMixed && hdrMixed.indeterminate === true && hdrMixed.ariaChecked === 'mixed' && hdrMixed.bg === 'rgb(15, 17, 21)' && hdrMixed.before === '1' && hdrMixed.after === '0', JSON.stringify(hdrMixed))
  await rowCheckbox(skRows(root).nth(0)).click()
  await page.waitForTimeout(400)
  const row2Input = rowCheckbox(skRows(root).nth(1))
  await row2Input.focus()
  await page.keyboard.press('Space')
  await page.waitForTimeout(400)
  t.ok('checkboxes: Space toggles the focused row checkbox and opens the bulk bar', (await row2Input.isChecked()) && (await bulkBar(root).count()) === 1, JSON.stringify({ checked: await row2Input.isChecked(), bulk: await bulkBar(root).count() }))
  await page.keyboard.press('Space')
  await page.waitForTimeout(350)
  t.eq('checkboxes: pressing Space again unchecks and removes the bulk bar', [await row2Input.isChecked(), await bulkBar(root).count()], [false, 0])

  // bulk bar spacing + row budget
  await rowCheckbox(skRows(root).nth(0)).click()
  await rowCheckbox(skRows(root).nth(1)).click()
  await page.waitForTimeout(400)
  const mBulk = await measure(root)
  t.ok('AC-C5: bulk bar renders between ToolBand and table', mBulk.bulk !== null, JSON.stringify(mBulk.bulk))
  const gapToolBulk = mBulk.bulk ? mBulk.bulk.top - mBulk.tool.bottom : null
  const gapBulkTable = mBulk.bulk ? mBulk.table.top - mBulk.bulk.bottom : null
  t.ok('AC-C5: gap ToolBand → bulk bar is 8px (±1)', gapToolBulk !== null && Math.abs(gapToolBulk - 8) <= 1, 'gap=' + gapToolBulk)
  t.ok('AC-C5: gap bulk bar → table is 12px (±1)', gapBulkTable !== null && Math.abs(gapBulkTable - 12) <= 1, 'gap=' + gapBulkTable)
  t.ok('AC-C1: with the bulk bar visible at least 9 skill rows remain in the first screen', mBulk.visibleRows >= 9, 'visibleRows=' + mBulk.visibleRows)
  await bulkClearButton(root).click()
  await page.waitForTimeout(350)

  // AC-C8 conflict duplication + alert count (N=non-conflict attention items only)
  t.eq('AC-C8: no legacy alert chips remain in the list', await root.locator('[data-skn-alert]').count(), 0)
  const toolText1440 = await rawText(root.locator('[data-skn-tool-band]'))
  t.notIncludes('AC-C8: skills tool band does not repeat 同名冲突', toolText1440, '同名冲突')
  t.notIncludes('AC-C8: skills tool band does not repeat 处同名冲突', toolText1440, '处同名冲突')
  const subnavConflicts = subnavButton(root, 'conflicts')
  const subnavText = await rawText(subnavConflicts)
  const subnavBadge = subnavConflicts.locator('.skn_subnavCount')
  t.ok('AC-C8: conflict count is carried by the subnav badge', subnavText.includes('1') && (await subnavBadge.count()) === 1, 'subnav=' + subnavText)
  t.ok('AC-C8: subnav badge aria-label carries the conflict count', /1\s*处同名冲突/.test(String(await subnavBadge.getAttribute('aria-label') || '')), await subnavBadge.getAttribute('aria-label'))
  const ab = alertButton(root)
  t.eq('AC-C7: alert button is rendered when N>0', await ab.count(), 1)
  t.ok('AC-C7: alert label reports the non-conflict attention count (1)', /1\s*个需要关注的问题/.test(String(await ab.getAttribute('aria-label') || '')), 'label=' + (await ab.getAttribute('aria-label')) + ' text=' + (await rawText(ab)))
  t.ok('AC-C7: alert button does not count the conflict (still 1, not 2)', !/2\s*个/.test(String(await ab.getAttribute('aria-label') || '')), await ab.getAttribute('aria-label'))
  t.eq('AC-C7: alert button starts collapsed with aria-haspopup=menu', await ab.getAttribute('aria-haspopup'), 'menu')
  t.eq('AC-C7: alert button starts aria-expanded=false', await ab.getAttribute('aria-expanded'), 'false')

  // ── AC-C7 alerts popover: open/Esc/outside/focus; items exclude conflicts ──
  await ab.click()
  await page.waitForTimeout(450)
  const pop = alertsPopover(root)
  t.ok('AC-C7: clicking ⚠ opens the inline alerts popover', await visible(pop))
  t.eq('AC-C7: popover is a role=menu list', await pop.getAttribute('role'), 'menu')
  t.eq('AC-C7: alert button points aria-controls at the open popover', await ab.getAttribute('aria-controls'), 'skn-alerts-popover')
  t.eq('AC-C7: alert button reports aria-expanded=true', await ab.getAttribute('aria-expanded'), 'true')
  const popItems = alertItems(root)
  t.eq('AC-C7: real sandbox attention list has exactly the unreadable-file item (conflict excluded)', await popItems.count(), 1)
  const item0 = popItems.first()
  t.eq('AC-C7: first attention item is the skipped-skill kind', await item0.getAttribute('data-skn-alert-item'), 'skipped-skill')
  t.ok('AC-C7: item text names the unreadable skill file count', /技能文件无法读取/.test(await rawText(item0)) && /1/.test(await rawText(item0)), await rawText(item0))
  t.eq('AC-C7: opening moves focus to the first attention item', (await getFocus(page))?.id, 'skn-alert-item-0')
  await page.keyboard.press('/')
  await page.waitForTimeout(350)
  t.eq('AC-C7: / does not steal focus while the alerts popover is open', (await getFocus(page))?.id, 'skn-alert-item-0')
  t.eq('AC-C7: alerts popover remains open after /', await visible(pop), true)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(400)
  t.eq('AC-C7: Esc closes the alerts popover', await visible(pop), false)
  t.eq('AC-C7: Esc returns focus to the alert button', (await getFocus(page))?.id, 'skn-alert-button')
  t.eq('AC-C7: alert button aria-controls is cleared when closed (no dangling ref)', await ab.getAttribute('aria-controls'), null)
  await ab.click()
  await page.waitForTimeout(350)
  await root.locator('h1').first().click()
  await page.waitForTimeout(400)
  t.eq('AC-C7: clicking outside closes the alerts popover', await visible(pop), false)

  // mock two attention items (skipped + missing root): keyboard + jump targets
  const mockTwo = JSON.parse(JSON.stringify(state))
  mockTwo.roots[0].exists = false
  await page.route(statePattern, stateHandler)
  setMock(mockTwo)
  await refreshButton(root).click()
  await page.waitForTimeout(1100)
  t.ok('AC-C7: mocked missing root raises the attention count to 2', /2\s*个需要关注的问题/.test(String(await alertButton(root).getAttribute('aria-label') || '')), await alertButton(root).getAttribute('aria-label'))
  await alertButton(root).click()
  await page.waitForTimeout(450)
  t.eq('AC-C7: mocked popover lists two attention items', await alertItems(root).count(), 2)
  t.eq('AC-C7: first item kind skipped-skill', await alertItems(root).nth(0).getAttribute('data-skn-alert-item'), 'skipped-skill')
  t.eq('AC-C7: second item kind missing-root', await alertItems(root).nth(1).getAttribute('data-skn-alert-item'), 'missing-root')
  t.includes('AC-C7: missing-root item shows the missing source path', await rawText(alertItems(root).nth(1)), state.config.roots[0])
  t.eq('AC-C7: opening focuses the first item', (await getFocus(page))?.id, 'skn-alert-item-0')
  await page.keyboard.press('ArrowDown')
  await page.waitForTimeout(200)
  t.eq('AC-C7: ArrowDown moves focus to the second attention item', (await getFocus(page))?.id, 'skn-alert-item-1')
  await page.keyboard.press('ArrowUp')
  await page.waitForTimeout(200)
  t.eq('AC-C7: ArrowUp moves focus back to the first item', (await getFocus(page))?.id, 'skn-alert-item-0')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(800)
  t.eq('AC-C7: Enter on skipped-skill opens settings', await settingsRoot(root).count(), 1)
  t.eq('AC-C7: skipped-skill item opens the health panel', await root.locator('[data-skn-health-panel]').count(), 1)
  await settingsBack(root).click()
  await page.waitForTimeout(700)
  await alertButton(root).click()
  await page.waitForTimeout(400)
  await page.keyboard.press('ArrowDown')
  await page.waitForTimeout(200)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(900)
  t.eq('AC-C7: Enter on missing-root opens settings', await settingsRoot(root).count(), 1)
  t.eq('AC-C7: missing-root item focuses the source add input', (await getFocus(page))?.id, 'skn-source-add-input')
  await settingsBack(root).click()
  await page.waitForTimeout(700)

  // N→0 while the popover is open: state clears; returning to N>0 must not auto-open it
  await alertButton(root).click()
  await page.waitForTimeout(450)
  t.eq('AC-C7: popover is open before the N→0 transition', await visible(alertsPopover(root)), true)
  const mockZero = JSON.parse(JSON.stringify(state))
  mockZero.errors = []
  for (const r of mockZero.roots || []) r.exists = true
  setMock(mockZero)
  await refreshButton(root).evaluate((el) => el.click())
  await page.waitForTimeout(1100)
  t.eq('AC-C7: alert button is not rendered when nothing needs attention', await alertButton(root).count(), 0)
  t.eq('AC-C8: conflict count still shows in the subnav badge when alerts are zero', await root.locator('[data-skn-subnav-item="conflicts"] .skn_subnavCount').count(), 1)
  t.eq('AC-C7: no alert button is visible for N=0', await visible(alertButton(root)), false)
  t.eq('AC-C7: popover unmounts when attention drops to zero', await alertsPopover(root).count(), 0)
  setMock(state)
  await refreshButton(root).evaluate((el) => el.click())
  await page.waitForTimeout(1100)
  t.eq('AC-C7: N>0 restores the alert button', await alertButton(root).count(), 1)
  t.eq('AC-C7: restored N>0 does not auto-open the alert popover', [await alertsPopover(root).count(), await alertButton(root).getAttribute('aria-expanded')], [0, 'false'])
  await clearMockAndRefresh()
  t.eq('AC-C7: real state restores the single attention item', await alertButton(root).count(), 1)

  // ── AC-C6 / C14: context tool bands + state retention + light/dark shots ──
  t.eq('AC-C6: skills context tool band is active', (await root.locator('[data-skn-tool-band]').getAttribute('data-skn-tool-band')), 'skills')
  t.eq('AC-C6: primary tablist has exactly 2 tabs (skills/MCP)', await root.locator('[data-skn-primary-tabs] [role="tab"]').count(), 2)
  t.eq('AC-C6: subnav has exactly 2 buttons (list/conflicts)', await root.locator('[data-skn-subnav] [data-skn-subnav-item]').count(), 2)
  t.eq('AC-C6: status group exposes 4 status options', await readHealth(root).then((h) => h.length), 4)
  t.eq('AC-C6: default status counts match state', Object.fromEntries((await readHealth(root)).map((e) => [e.key, parseCount(e)])), baseCounts)

  const search = searchInput(root)
  await search.fill('sandbox')
  await waitFor(async () => (await skRows(root).count()) === 3, 4000)
  await root.locator('[data-skn-status="enabled"]').click()
  await waitRows(root, 2)
  await page.waitForTimeout(350)
  t.eq('AC-C14: skills query+status filter narrows to 2 rows before switching', await rowNames(root), ['sandbox-conflict-demo', 'sandbox-only-b'])

  await subnavButton(root, 'conflicts').click()
  await page.waitForTimeout(700)
  const conflictTool = root.locator('[data-skn-tool-band]')
  t.eq('AC-C14: conflicts context tool band is active', await conflictTool.getAttribute('data-skn-tool-band'), 'conflicts')
  t.eq('AC-C14: conflicts view has no skills status group', await root.locator('[data-skn-status-group]').count(), 0)
  t.eq('AC-C14: conflicts tool band holds the conflict search', await root.locator('[data-skn-tool-band] #skn-conflicts-search').count(), 1)
  t.includes('AC-C14: conflicts tool band shows the total conflicts count', await rawText(conflictTool), '共 1 处同名冲突')
  t.eq('AC-C14: conflicts tool band has no skills search/category/source controls', await root.locator('[data-skn-tool-band] #skn-skills-search, [data-skn-tool-band] [data-skn-filter-category], [data-skn-tool-band] [data-skn-filter-root], [data-skn-tool-band] [data-skn-alert-button]').count(), 0)
  t.eq('AC-C14: conflicts view renders its card and toolbar-safe search', await root.locator('[data-skn-conflict]').count(), 1)
  t.eq('AC-C6: nav band keeps tabs/subnav/actions on the conflicts subview', await root.locator('[data-skn-nav-band] [data-skn-primary-tabs], [data-skn-nav-band] [data-skn-subnav], [data-skn-nav-band] #skn-settings-trigger, [data-skn-nav-band] #skn-page-subtitle').count(), 4)

  await subnavButton(root, 'skills').click()
  await page.waitForTimeout(650)
  t.eq('AC-C14: returning to the skills list keeps the search query', await search.inputValue(), 'sandbox')
  t.eq('AC-C14: returning to the skills list keeps the status filter', await root.locator('[data-skn-status="enabled"]').getAttribute('aria-checked'), 'true')
  t.eq('AC-C14: returning to the skills list keeps the filtered rows', await rowNames(root), ['sandbox-conflict-demo', 'sandbox-only-b'])
  t.eq('AC-C14: skills tool band returns to skills context', await root.locator('[data-skn-tool-band]').getAttribute('data-skn-tool-band'), 'skills')
  await clearFiltersButton(root).click()
  await waitRows(root, 50)
  await page.waitForTimeout(400)
  t.eq('AC-C14: 清除筛选 restores 50 rows and clears query/status', [await search.inputValue(), await root.locator('[data-skn-status="all"]').getAttribute('aria-checked')], ['', 'true'])

  // MCP tool band + state retention
  await root.getByRole('tab', { name: /^MCP$/ }).first().click()
  await page.waitForTimeout(750)
  const mcpTool = root.locator('[data-skn-tool-band]')
  t.eq('AC-C14: MCP context tool band is active', await mcpTool.getAttribute('data-skn-tool-band'), 'mcp')
  t.eq('AC-C14: MCP tool band holds the MCP search', await root.locator('[data-skn-tool-band] #skn-mcp-search').count(), 1)
  t.eq('AC-C14: MCP tool band holds the MCP status radiogroup', await root.locator('[data-skn-tool-band] [data-skn-mcp-status-group] [data-skn-mcp-status]').count(), 4)
  t.includes('AC-C14: MCP tool band shows the server count', await rawText(mcpTool), '4 个服务器')
  t.eq('AC-C14: MCP tool band has no skills status/category/source/alert controls', await root.locator('[data-skn-tool-band] [data-skn-status-group], [data-skn-tool-band] [data-skn-filter-category], [data-skn-tool-band] [data-skn-filter-root], [data-skn-tool-band] [data-skn-alert-button], [data-skn-tool-band] #skn-skills-search').count(), 0)
  t.eq('AC-C14: MCP page hides the skills subnav and status group in NavBand', await root.locator('[data-skn-nav-band] [data-skn-subnav], [data-skn-nav-band] [data-skn-status-group]').count(), 0)
  t.eq('AC-C14: MCP rows render', await root.locator('[data-skn-server]').count(), 4)
  const mcpSearch = root.locator('#skn-mcp-search')
  await mcpSearch.fill('bing')
  await page.waitForTimeout(500)
  t.eq('AC-C14: MCP search narrows rows', await root.locator('[data-skn-server]').count(), 1)
  await root.getByRole('tab', { name: /^技能$/ }).first().click()
  await page.waitForTimeout(650)
  t.eq('AC-C14: switching back to skills keeps skills search empty and 50 rows', [await search.inputValue(), await skRows(root).count()], ['', 50])
  await root.getByRole('tab', { name: /^MCP$/ }).first().click()
  await page.waitForTimeout(650)
  t.eq('AC-C14: returning to MCP keeps the MCP query', await root.locator('#skn-mcp-search').inputValue(), 'bing')
  await root.locator('#skn-mcp-search').fill('')
  await page.waitForTimeout(450)
  t.eq('AC-C14: clearing the MCP query restores 4 rows', await root.locator('[data-skn-server]').count(), 4)

  // light/dark screenshots for conflicts + MCP
  const themeInitial = await themeInfo(page)
  if (!themeInitial.themeSource || themeInitial.themeSource === 'system') {
    for (const scheme of ['light', 'dark']) {
      await setTheme(page, scheme)
      await root.getByRole('tab', { name: /^技能$/ }).first().click()
      await page.waitForTimeout(400)
      await subnavButton(root, 'conflicts').click()
      await page.waitForTimeout(600)
      await shot(page, outDir, 'chrome-conflicts-' + scheme)
      await root.getByRole('tab', { name: /^MCP$/ }).first().click()
      await page.waitForTimeout(650)
      await shot(page, outDir, 'chrome-mcp-' + scheme)
    }
    await setTheme(page, 'light')
    await root.getByRole('tab', { name: /^技能$/ }).first().click()
    await page.waitForTimeout(400)
    await subnavButton(root, 'skills').click()
    await page.waitForTimeout(500)
  } else {
    await root.getByRole('tab', { name: /^技能$/ }).first().click()
    await page.waitForTimeout(400)
    await subnavButton(root, 'skills').click()
    await page.waitForTimeout(500)
    t.skip('AC-C14 light/dark screenshots', 'host theme source fixed: ' + themeInitial.themeSource)
  }

  // Task-27: checkbox tokens flip with the theme (dark checked = light brand fill + dark tick)
  const cbLightNow = await auditCheckboxes(root)
  await setTheme(page, 'dark')
  await page.waitForTimeout(500)
  const cbDark = await auditCheckboxes(root)
  t.ok('checkboxes: dark unchecked box uses dark surface tokens (bg/border differ from light, still opaque)', cbDark.row.spanCs && cbLightNow.row.spanCs && cbDark.row.spanCs.backgroundColor !== cbLightNow.row.spanCs.backgroundColor && cbDark.row.spanCs.borderTopColor !== cbLightNow.row.spanCs.borderTopColor && cbDark.row.spanCs.backgroundColor !== 'rgba(0, 0, 0, 0)', JSON.stringify({ light: cbLightNow.row.spanCs, dark: cbDark.row.spanCs }))
  await rowCheckbox(skRows(root).nth(0)).click()
  await page.waitForTimeout(400)
  const darkChecked = await checkboxBoxState(root, 'row')
  t.ok('checkboxes: dark checked flips to light brand fill + dark tick', darkChecked && darkChecked.checked === true && darkChecked.bg === 'rgb(249, 250, 251)' && darkChecked.border === 'rgb(249, 250, 251)' && darkChecked.after === '1', JSON.stringify(darkChecked))
  await shot(page, outDir, 'chrome-dark-checkbox')
  await rowCheckbox(skRows(root).nth(0)).click()
  await page.waitForTimeout(350)
  await setTheme(page, 'light')
  await page.waitForTimeout(500)

  // ── AC-C13: settings mode uses Row1 only ──────────────────────────────────
  await root.getByRole('tab', { name: /^MCP$/ }).first().click()
  await page.waitForTimeout(650)
  await settingsTrigger(root).click()
  await page.waitForTimeout(750)
  t.eq('AC-C13: settings view renders from MCP', await settingsRoot(root).count(), 1)
  t.eq('AC-C13: entering settings from MCP moves initial focus to #skn-settings-back', (await getFocus(page))?.id, 'skn-settings-back')
  const settingsHeader = await root.evaluate((node) => {
    const visible = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none' && !String(el.className || '').includes('srOnly') }
    const h2 = [...node.querySelectorAll('h2')].find((el) => visible(el))
    const back = node.querySelector('#skn-settings-back')
    const nav = node.querySelector('[data-skn-nav-band]')
    return {
      backText: back ? (back.innerText || '').trim() : null,
      backVisible: visible(back),
      h2: h2 ? (h2.innerText || '').trim() : null,
      refresh: [...node.querySelectorAll('button')].filter((el) => /刷新|Refresh/.test(el.getAttribute('aria-label') || el.innerText || '') && visible(el)).length,
      toolBand: node.querySelectorAll('[data-skn-tool-band]').length,
      tabs: node.querySelectorAll('[role="tab"]').length,
      subnav: node.querySelectorAll('[data-skn-subnav]').length,
      statusGroup: node.querySelectorAll('[data-skn-status-group]').length,
      trigger: node.querySelectorAll('#skn-settings-trigger').length,
      navBand: !!nav,
      health: node.querySelectorAll('[data-skn-health-panel]').length,
      sources: node.querySelectorAll('[data-skn-sources]').length,
    }
  })
  t.ok('AC-C13: settings Row1 shows back + h2 来源与设置 + refresh', settingsHeader.backVisible && /返回/.test(settingsHeader.backText || '') && settingsHeader.h2 === '来源与设置' && settingsHeader.refresh >= 1, JSON.stringify(settingsHeader))
  t.ok('AC-C13: settings mode has no tool band / tabs / subnav / status / trigger', settingsHeader.toolBand === 0 && settingsHeader.tabs === 0 && settingsHeader.subnav === 0 && settingsHeader.statusGroup === 0 && settingsHeader.trigger === 0, JSON.stringify(settingsHeader))
  t.ok('AC-C13: settings content (health + sources) still renders', settingsHeader.health === 1 && settingsHeader.sources === 1)
  await settingsBack(root).click()
  await page.waitForTimeout(700)
  t.eq('AC-C13: back from settings entered via MCP returns to MCP', await root.locator('[role="tab"][aria-selected="true"]').first().getAttribute('id'), 'skn-page-tab-mcp')
  t.eq('AC-C13: MCP rows restored after back', await root.locator('[data-skn-server]').count(), 4)
  t.eq('AC-C13: MCP tool band restored after back', await root.locator('[data-skn-tool-band]').getAttribute('data-skn-tool-band'), 'mcp')
  await root.getByRole('tab', { name: /^技能$/ }).first().click()
  await page.waitForTimeout(650)
  await settingsTrigger(root).click()
  await page.waitForTimeout(700)
  t.eq('AC-C13: settings from skills hides the tool band', await root.locator('[data-skn-tool-band]').count(), 0)
  t.eq('AC-C13: entering settings from skills moves initial focus to #skn-settings-back', (await getFocus(page))?.id, 'skn-settings-back')
  await settingsBack(root).click()
  await page.waitForTimeout(650)
  t.eq('AC-C13: back from settings returns focus to the settings trigger', (await getFocus(page))?.id, 'skn-settings-trigger')

  // ── AC-C10 / C11: keyboard, ARIA, headings, focus ring ────────────────────
  await root.locator('h1').first().click()
  await page.keyboard.press('/')
  await page.waitForTimeout(350)
  t.eq('AC-C10: / focuses the skills search', (await getFocus(page))?.id, 'skn-skills-search')
  await search.focus()
  const tabStops = []
  let switchAt = -1
  let cbFocusRing = null
  for (let i = 1; i <= 10; i += 1) {
    await page.keyboard.press('Tab')
    await page.waitForTimeout(100)
    const f = await page.evaluate(() => {
      const el = document.activeElement
      if (!el) return null
      return { id: el.id || '', role: el.getAttribute('role') || '', type: el.getAttribute('type') || '', tag: el.tagName, label: el.getAttribute('aria-label') || '' }
    })
    tabStops.push(f)
    if (f && f.tag === 'INPUT' && /全选当前筛选结果/.test(f.label || '')) {
      cbFocusRing = await page.evaluate(() => { const box = document.activeElement?.nextElementSibling; if (!box) return null; const cs = getComputedStyle(box); return { outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, outlineColor: cs.outlineColor, outlineOffset: cs.outlineOffset } })
    }
    if (f && (f.role === 'switch' || (f.tag === 'INPUT' && f.role === 'switch'))) { switchAt = i; break }
  }
  t.eq('AC-C10: desktop search → first row switch is 6 Tab presses', switchAt, 6)
  t.note('AC-C10 desktop tab stops', JSON.stringify(tabStops))
  t.ok('checkboxes: keyboard focus on select-all draws a 2px focus ring on .skn_checkBox (offset 2px)', cbFocusRing && cbFocusRing.outlineStyle === 'solid' && parseFloat(cbFocusRing.outlineWidth) >= 2 && cbFocusRing.outlineOffset !== '0px' && cbFocusRing.outlineColor !== 'transparent', JSON.stringify(cbFocusRing))
  // clear-filters is left of search (DOM) so an active filter keeps desktop at 6 Tab presses
  await search.fill('sandbox')
  await waitFor(async () => (await root.locator('[data-skn-clear-filters]').count()) === 1, 3000)
  await page.waitForTimeout(400)
  const clearLayout = await root.evaluate((node) => {
    const clear = node.querySelector('[data-skn-clear-filters]')
    const input = node.querySelector('#skn-skills-search')
    if (!clear || !input) return null
    const cr = clear.getBoundingClientRect()
    const ir = input.getBoundingClientRect()
    return { clearVisible: cr.width > 2 && cr.height > 2, clearBeforeSearch: !!(clear.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING), clearLeft: cr.left, searchLeft: ir.left, searchWidth: ir.width, clearAria: clear.getAttribute('aria-label') }
  })
  t.ok('AC-C10: active 清除筛选 renders left of the search field (DOM + visual)', clearLayout && clearLayout.clearVisible && clearLayout.clearBeforeSearch && clearLayout.clearLeft < clearLayout.searchLeft, JSON.stringify(clearLayout))
  t.eq('AC-C10: desktop clear-filters button carries aria-label 清除筛选', clearLayout?.clearAria, '清除筛选')
  await search.focus()
  let switchActive = -1
  const activeStops = []
  for (let i = 1; i <= 10; i += 1) {
    await page.keyboard.press('Tab')
    await page.waitForTimeout(100)
    const f2 = await page.evaluate(() => {
      const el = document.activeElement
      if (!el) return null
      return { id: el.id || '', role: el.getAttribute('role') || '', tag: el.tagName, label: el.getAttribute('aria-label') || '' }
    })
    activeStops.push(f2)
    if (f2 && (f2.role === 'switch' || (f2.tag === 'INPUT' && f2.role === 'switch'))) { switchActive = i; break }
  }
  t.eq('AC-C10: with 清除筛选 active desktop search → first row switch is still 6 Tab presses', switchActive, 6)
  t.note('AC-C10 desktop tab stops with active clear', JSON.stringify(activeStops))
  await search.fill('')
  await waitRows(root, 50)
  await page.waitForTimeout(400)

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
  t.eq('AC-C10: no unnamed visible focusable elements in the chrome/list', unnamed, [])

  const ariaInfo = await root.evaluate((node) => {
    const tablist = node.querySelector('[data-skn-primary-tabs][role="tablist"]')
    const tabs = [...node.querySelectorAll('[data-skn-primary-tabs] [role="tab"]')]
    const subnav = node.querySelector('[data-skn-subnav]')
    const h1 = node.querySelector('h1')
    const sub = node.querySelector('#skn-page-subtitle')
    const hidden = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { w: r.width, h: r.height, cls: String(el.className || ''), clip: cs.clip, pos: cs.position, overflow: cs.overflow, text: (el.textContent || '').trim().slice(0, 50) } }
    return {
      tablist: !!tablist,
      tablistLabel: tablist?.getAttribute('aria-label'),
      tabCount: tabs.length,
      tabControls: tabs.map((t) => ({ id: t.id, selected: t.getAttribute('aria-selected'), tabindex: t.getAttribute('tabindex'), controls: t.getAttribute('aria-controls'), targetExists: t.getAttribute('aria-controls') ? !!node.querySelector('#' + CSS.escape(t.getAttribute('aria-controls'))) : false })),
      subnavTag: subnav?.tagName,
      subnavLabel: subnav?.getAttribute('aria-label'),
      subnavOutsideTablist: !!(subnav && tablist && !tablist.contains(subnav) && !subnav.contains(tablist)),
      h1: hidden(h1),
      subtitle: hidden(sub),
      groupRole: node.querySelector('[data-skn-status-group]')?.getAttribute('role'),
      groupLabel: node.querySelector('[data-skn-status-group]')?.getAttribute('aria-label'),
      singleTabStop: [...node.querySelectorAll('[data-skn-status-group] [data-skn-status]')].filter((el) => el.tabIndex >= 0).length,
      describedBySubtitle: [node, ...node.querySelectorAll('[aria-describedby]')].filter((el) => String(el.getAttribute('aria-describedby') || '').split(/\s+/).includes('skn-page-subtitle')).length,
    }
  })
  t.ok('AC-C11: primary tablist is a separate role=tablist with 2 tabs and roving tabindex', ariaInfo.tablist && ariaInfo.tabCount === 2 && ariaInfo.tabControls.every((t) => (t.selected === 'true' ? t.tabindex === '0' : t.tabindex === '-1')), JSON.stringify(ariaInfo))
  t.ok('AC-C11: tabs carry aria-controls pointing at existing tabpanels', ariaInfo.tabControls.every((t) => t.controls && t.targetExists), JSON.stringify(ariaInfo.tabControls))
  t.ok('AC-C11: subnav is a separate nav controlled by aria-current, not nested in the tablist', ariaInfo.subnavTag === 'NAV' && /技能子视图/.test(String(ariaInfo.subnavLabel || '')) && ariaInfo.subnavOutsideTablist, JSON.stringify({ tag: ariaInfo.subnavTag, label: ariaInfo.subnavLabel, outside: ariaInfo.subnavOutsideTablist }))
  t.ok('AC-C11: panel h1 is visible', ariaInfo.h1 && ariaInfo.h1.w > 10 && ariaInfo.h1.h > 10 && !/srOnly/.test(ariaInfo.h1.cls), JSON.stringify(ariaInfo.h1))
  t.ok('AC-C11: page subtitle exists as sr-only (not visible)', ariaInfo.subtitle && ariaInfo.subtitle.text.includes('查看来源与状态') && ariaInfo.subtitle.w <= 2 && ariaInfo.subtitle.h <= 2 && /srOnly/.test(ariaInfo.subtitle.cls), JSON.stringify(ariaInfo.subtitle))
  t.ok('AC-C11: status group is a labelled radiogroup with a single Tab stop', ariaInfo.groupRole === 'radiogroup' && (ariaInfo.groupLabel || '').length > 0 && ariaInfo.singleTabStop === 1, JSON.stringify({ role: ariaInfo.groupRole, label: ariaInfo.groupLabel, stops: ariaInfo.singleTabStop }))
  t.ok('AC-C11: the root is aria-describedby the sr-only page subtitle', ariaInfo.describedBySubtitle >= 1, 'describedBy=' + ariaInfo.describedBySubtitle)

  // status radiogroup arrow keys + single tab stop
  await root.locator('[data-skn-status="all"]').focus()
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(350)
  t.eq('AC-C10: ArrowRight moves the status radiogroup to 已启用', await root.locator('[data-skn-status="enabled"]').getAttribute('aria-checked'), 'true')
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(350)
  t.eq('AC-C10: ArrowLeft returns the status radiogroup to 全部', await root.locator('[data-skn-status="all"]').getAttribute('aria-checked'), 'true')

  // focus ring via keyboard: from search Shift+Tab reaches the alert button (or refresh)
  await search.focus()
  await page.keyboard.press('Shift+Tab')
  await page.waitForTimeout(300)
  const ringFocus = await focusInfo(page)
  const hasRing = ringFocus && ((ringFocus.outlineStyle !== 'none' && parseFloat(ringFocus.outlineWidth || '0') >= 1) || (ringFocus.boxShadow && ringFocus.boxShadow !== 'none'))
  t.ok('AC-C11: keyboard-focused chrome control shows a visible focus ring', !!hasRing, JSON.stringify(ringFocus))
  t.ok('AC-C11: Shift+Tab from search lands on the alert button', ringFocus && ringFocus.id === 'skn-alert-button', JSON.stringify(ringFocus))

  // ── AC-C3: 768 layout ─────────────────────────────────────────────────────
  await page.setViewportSize({ width: 768, height: 900 })
  await page.waitForTimeout(600)
  const m768 = await measure(root)
  const ov768 = await overflowInfo(page)
  t.ok('AC-C3: 768 chrome height is <=140px', m768.chromeHeight !== null && m768.chromeHeight <= 140.5, 'chromeHeight=' + m768.chromeHeight)
  t.ok('AC-C3: 768 first screen shows at least 8 skill rows', m768.visibleRows >= 8, 'visibleRows=' + m768.visibleRows + ' rowHeight=' + m768.rowHeight)
  t.eq('AC-C3: 768×900 shows exactly 8 complete rows in the first screen', m768.fullRows, 8)
  t.ok('AC-C3: 768 has no horizontal/root overflow and no clipped controls', !ov768.horizontalOverflow && !ov768.rootOverflow && !ov768.rootScrollOverflow && ov768.clippedCount === 0, JSON.stringify(ov768))
  t.ok('AC-C4: 768 search width is >=250px', m768.search !== null && m768.search.width >= 250, 'searchWidth=' + (m768.search && m768.search.width))
  t.eq('AC-C3: 768 keeps inline category/source selects (container >=640)', await visible(categorySelect(root)) && await visible(rootSelect(root)), true)
  t.eq('AC-C3: 768 hides the narrow filters button', await visible(filtersButton(root)), false)
  t.ok('AC-C3: 768 NavBand content stays compact/merged', m768.nav.height >= 40 && m768.nav.height <= 56 && m768.toolContext === 'skills', JSON.stringify({ nav: m768.nav, tool: m768.tool }))
  const r1_768 = await auditRow1(root)
  t.ok('AC-C15: 768 falls under the <860 rule with h1 sr-only (no half title)', r1_768.h1 && r1_768.h1.visible === false, JSON.stringify(r1_768.h1))
  await shot(page, outDir, 'chrome-768')

  // ── AC-C13: settings mode at 768 (<860) keeps the h2 visible and Row1 clean ──
  await settingsTrigger(root).click()
  await waitFor(async () => (await settingsRoot(root).count()) === 1, 4000)
  await page.waitForTimeout(500)
  t.eq('AC-C13: 768 settings entry focuses #skn-settings-back first', (await getFocus(page))?.id, 'skn-settings-back')
  const s768 = await auditSettingsRow1(root)
  t.ok('AC-C13: 768 settings h2 来源与设置 is visible (not sr-only/1x1/absolute) and Row1 has no overflow/overlap', settingsH2Ok(s768, '768'), JSON.stringify(s768))
  await shot(page, outDir, 'chrome-768-settings')
  await settingsBack(root).click()
  await waitFor(async () => (await settingsRoot(root).count()) === 0, 4000)
  await page.waitForTimeout(500)
  t.eq('AC-C13: 768 settings back returns to skills with focus on the settings trigger', (await getFocus(page))?.id, 'skn-settings-trigger')

  // ── AC-C2 / C9 / C10: 390 narrow layout + filters panel + Tab 5 + coarse ──
  await page.setViewportSize({ width: 390, height: 900 })
  await page.waitForTimeout(700)
  const m390 = await measure(root)
  const ov390 = await overflowInfo(page)
  t.ok('AC-C2: 390 chrome height is <=180px', m390.chromeHeight !== null && m390.chromeHeight <= 180.5, 'chromeHeight=' + m390.chromeHeight)
  t.ok('AC-C2: 390 first screen shows at least 6 skill rows', m390.visibleRows >= 6, 'visibleRows=' + m390.visibleRows + ' rowHeight=' + m390.rowHeight)
  t.eq('AC-C2: 390×900 fine shows exactly 7 complete rows in the first screen', m390.fullRows, 7)
  t.ok('AC-C2: 390 has no horizontal overflow, root scroll overflow, or clipped controls', !ov390.horizontalOverflow && !ov390.rootOverflow && !ov390.rootScrollOverflow && ov390.clippedCount === 0, JSON.stringify(ov390))
  t.eq('AC-C9: 390 keeps the alert button visible in the tool band', await visible(alertButton(root)), true)
  t.eq('AC-C9: 390 shows the inline filter button', await visible(filtersButton(root)), true)
  t.eq('AC-C9: filter button aria-label is 筛选 when 0 filters are active', await filtersButton(root).getAttribute('aria-label'), '筛选')
  t.eq('AC-C9: 390 hides the inline category/source selects until the panel opens', [await visible(categorySelect(root)), await visible(rootSelect(root))], [false, false])
  t.eq('AC-C9: 390 filter panel is closed by default', await visible(filtersPanel(root)), false)
  const statusSpread = Math.max(...m390.statusTops) - Math.min(...m390.statusTops)
  t.ok('AC-C2: 390 status segmented row stays on one line (horizontal, no wrap)', m390.statusTops.length === 4 && statusSpread <= 6, 'tops=' + JSON.stringify(m390.statusTops))
  t.ok('AC-C2: 390 status group remains inside the chrome', m390.statusInsideNav === true, JSON.stringify(m390.statusRect))
  const r1_390 = await auditRow1(root)
  t.ok('AC-C15: 390 falls under the <860 rule with h1 sr-only (no half title)', r1_390.h1 && r1_390.h1.visible === false, JSON.stringify(r1_390.h1))
  const nFine390 = await auditNarrowChrome(root)
  t.ok('AC-C9: 390 fine compact select-all is an icon-only ~44×44 target with no visible text', nFine390.compact && nFine390.compact.w >= 40 && nFine390.compact.w <= 48 && nFine390.compact.h >= 40 && nFine390.compact.h <= 48 && nFine390.compact.text === '' && nFine390.compact.textVisible === false && /全选当前筛选结果/.test(nFine390.compact.aria), JSON.stringify(nFine390.compact))
  t.ok('AC-C9: 390 fine Row3 status keeps >=120px visible width and stays in bounds', nFine390.status && nFine390.status.w >= 120 && nFine390.statusInsideRoot && nFine390.row3SameLine, JSON.stringify({ status: nFine390.status, statusInsideRoot: nFine390.statusInsideRoot, row3SameLine: nFine390.row3SameLine }))
  t.ok('AC-C9: 390 fine Row1 tabs/subnav/actions rectangles do not intersect', !nFine390.overlapTabsSubnav && !nFine390.overlapSubnavActions && !nFine390.overlapTabsActions, JSON.stringify({ tabs: nFine390.tabs, subnav: nFine390.subnav, actions: nFine390.actions }))
  const ctrFine390 = await auditCheckCenter(root)
  t.ok('checkboxes: 390 fine every card row center matches the visible checkbox center (<=1.5px vertical)', ctrFine390.rowCount === 50 && ctrFine390.maxSpanOffset !== null && ctrFine390.maxSpanOffset <= 1.5 && ctrFine390.maxHitOffset !== null && ctrFine390.maxHitOffset <= 1.5 && ctrFine390.headerVisible === false, JSON.stringify({ rowCount: ctrFine390.rowCount, maxSpanOffset: ctrFine390.maxSpanOffset, maxHitOffset: ctrFine390.maxHitOffset, rowHeights: ctrFine390.rowHeights }))
  t.ok('AC-C9: 390 shows the compact tri-state select-all and hides the table header select-all', await visible(root.locator('[data-skn-select-all-compact]').first()) && !(await visible(selectAllCheckbox(root))), JSON.stringify({ compact: await visible(root.locator('[data-skn-select-all-compact]').first()), headerSelectAll: await visible(selectAllCheckbox(root)) }))
  const cb390 = await auditCheckboxes(root)
  t.ok('checkboxes: 390 compact select-all label/input hit area is 44×44 with an 18×18 visible box and no visible text', cb390.compact && Math.abs(cb390.compact.label.w - 44) <= 0.6 && Math.abs(cb390.compact.label.h - 44) <= 0.6 && Math.abs(cb390.compact.input.w - 44) <= 0.6 && Math.abs(cb390.compact.input.h - 44) <= 0.6 && Math.abs(cb390.compact.span.w - 18) <= 0.6 && Math.abs(cb390.compact.span.h - 18) <= 0.6 && cb390.compact.spanCs && cb390.compact.spanCs.opacity === '1' && cb390.compact.text === '', JSON.stringify(cb390.compact))
  const compactInput = root.locator('[data-skn-select-all-compact-input]').first()
  t.eq('AC-C9: compact select-all starts unchecked', await compactInput.isChecked(), false)
  await rowCheckbox(skRows(root).nth(0)).click()
  await page.waitForTimeout(450)
  t.eq('AC-C9: selecting one row makes the compact select-all indeterminate/mixed', [await compactInput.evaluate((el) => el.indeterminate), await compactInput.getAttribute('aria-checked')], [true, 'mixed'])
  await compactInput.click()
  await page.waitForTimeout(600)
  t.ok('AC-C9: compact select-all selects the full filtered scope (206) and becomes checked', (await compactInput.isChecked()) && (await compactInput.getAttribute('aria-checked')) === 'true' && (await compactInput.evaluate((el) => el.indeterminate)) === false && /已选\s*206\s*\/\s*当前筛选\s*206/.test(await rawText(bulkBar(root))), await rawText(bulkBar(root)))
  await compactInput.click()
  await page.waitForTimeout(500)
  t.eq('AC-C9: clicking compact select-all again clears the selection', [await compactInput.isChecked(), await bulkBar(root).count()], [false, 0])
  await shot(page, outDir, 'chrome-390')

  // / focuses search at 390; search → first row switch = 5 tabs
  await page.evaluate(() => { try { if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur() } catch {} })
  await page.keyboard.press('/')
  await page.waitForTimeout(350)
  t.eq('AC-C10: / focuses the skills search at 390', (await getFocus(page))?.id, 'skn-skills-search')
  await search.focus()
  const stops390 = []
  let switch390 = -1
  for (let i = 1; i <= 9; i += 1) {
    await page.keyboard.press('Tab')
    await page.waitForTimeout(100)
    const f = await page.evaluate(() => {
      const el = document.activeElement
      if (!el) return null
      return { id: el.id || '', role: el.getAttribute('role') || '', tag: el.tagName, label: el.getAttribute('aria-label') || '', data: el.getAttribute('data-skn-filters-button') }
    })
    stops390.push(f)
    if (f && (f.role === 'switch' || (f.tag === 'INPUT' && f.role === 'switch'))) { switch390 = i; break }
  }
  t.ok('AC-C10: 390 search → first row switch is 5–6 Tab presses (target <=6, no tabpanel stop)', switch390 >= 5 && switch390 <= 6, 'actual=' + switch390 + ' stops=' + JSON.stringify(stops390))
  t.note('AC-C10 narrow tab stops', JSON.stringify(stops390))

  // filter panel interactions (AC-C9)
  await rowCheckbox(skRows(root).nth(0)).click()
  await page.waitForTimeout(400)
  t.eq('AC-C9: selecting a row at 390 shows the bulk bar', await bulkBar(root).isVisible(), true)
  const fb = filtersButton(root)
  await fb.click()
  await page.waitForTimeout(500)
  const panel = filtersPanel(root)
  t.eq('AC-C9: filter button opens the inline panel', await visible(panel), true)
  t.eq('AC-C9: filter button reports aria-expanded=true', await fb.getAttribute('aria-expanded'), 'true')
  t.eq('AC-C9: open filter button aria-controls points to the existing panel', await fb.getAttribute('aria-controls'), 'skn-filters-panel')
  t.eq('AC-C9: panel is a region with labelled selects', await panel.getAttribute('role'), 'region')
  const panelCat = panel.locator('[data-skn-filters-category]')
  const panelRoot = panel.locator('[data-skn-filters-root]')
  t.ok('AC-C9: panel contains category and source selects', (await panelCat.count()) === 1 && (await panelRoot.count()) === 1)
  await panelCat.focus()
  await page.waitForTimeout(150)
  const panelFocusBefore = (await getFocus(page))?.id
  await page.keyboard.press('/')
  await page.waitForTimeout(350)
  const panelFocusAfter = (await getFocus(page))?.id
  t.ok('AC-C9: / does not steal focus while the narrow filter panel is open', panelFocusBefore === 'skn-filters-panel-category' && panelFocusAfter === 'skn-filters-panel-category' && (await visible(panel)), JSON.stringify({ before: panelFocusBefore, after: panelFocusAfter, open: await visible(panel) }))
  await selectOptionContaining(panelCat, '.archive')
  await page.waitForTimeout(600)
  const archiveCounts = expectedCounts(state, { category: '.archive' })
  await waitHealthCounts(root, archiveCounts)
  await page.waitForTimeout(300)
  t.eq('AC-C9: choosing a category in the panel filters rows immediately', [await skRows(root).count(), await bulkBar(root).count()], [Math.min(50, archiveCounts.all), 0])
  t.eq('AC-C9: changing a scope filter clears the selection/bulk bar', await bulkBar(root).count(), 0)
  t.eq('AC-C9: filter button aria-label reports 1 active filter', await fb.getAttribute('aria-label'), '筛选，1 项生效')
  t.ok('AC-C9: health counts follow the narrow panel category scope', JSON.stringify(Object.fromEntries((await readHealth(root)).map((e) => [e.key, parseCount(e)]))) === JSON.stringify(archiveCounts))
  await shot(page, outDir, 'chrome-390-filters-open')
  const panelClear = panel.locator('[data-skn-filters-clear]')
  t.eq('AC-C9: clear-filters control is available inside the panel when filtering', await panelClear.count(), 1)
  t.eq('AC-C9: panel clear button carries aria-label 清除筛选', await panelClear.getAttribute('aria-label'), '清除筛选')
  if ((await panelClear.count()) > 0) {
    await panelClear.click()
    await waitRows(root, 50)
    await page.waitForTimeout(450)
    t.eq('AC-C9: clearing from the panel restores 50 rows and health counts', [await skRows(root).count(), JSON.stringify(Object.fromEntries((await readHealth(root)).map((e) => [e.key, parseCount(e)])))], [50, JSON.stringify(baseCounts)])
    t.eq('AC-C9: clearing restores the filter button aria-label to 筛选', await fb.getAttribute('aria-label'), '筛选')
    t.eq('AC-C9: clearing inside the panel moves focus to the 完成 button (not BODY)', (await getFocus(page))?.id, 'skn-filters-done')
  }
  const oldScroll = await page.evaluate(() => ({ h: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }))
  t.ok('AC-C9: no horizontal overflow with the filter panel open at 390', oldScroll.h <= oldScroll.c + 1, JSON.stringify(oldScroll))
  await page.keyboard.press('Escape')
  await page.waitForTimeout(450)
  t.eq('AC-C9: Esc closes the filter panel', await visible(panel), false)
  t.eq('AC-C9: Esc returns focus to the filter button', (await getFocus(page))?.id, 'skn-filters-button')
  const panelTargetCount = await root.locator('#skn-filters-panel').count()
  const filterControlsClosed = await filtersButton(root).getAttribute('aria-controls')
  t.ok('AC-C10: filter button aria-controls is not a dangling reference when closed', !filterControlsClosed || panelTargetCount > 0 || (await filtersButton(root).getAttribute('aria-expanded')) === 'true', JSON.stringify({ controls: filterControlsClosed, panelTargets: panelTargetCount }))

  // coarse pointer hit targets (CDP touch emulation switches media pointer to coarse)
  const cdp = await session.context.newCDPSession(page)
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
  await page.waitForTimeout(500)
  const coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches)
  t.eq('AC-C11: touch emulation engages coarse-pointer media query', coarse, true)
  const hit = await root.evaluate((node) => {
    const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } }
    const q = (sel) => node.querySelector(sel)
    const qa = (sel) => [...node.querySelectorAll(sel)]
    const refresh = qa('[data-skn-nav-band] button').find((el) => /刷新|Refresh/.test(el.getAttribute('aria-label') || el.innerText || ''))
    return {
      alert: box(q('[data-skn-alert-button]')),
      filters: box(q('[data-skn-filters-button]')),
      status: qa('[data-skn-status-group] [data-skn-status]').map((el) => box(el)),
      tabs: qa('[data-skn-primary-tabs] [role="tab"]').map((el) => box(el)),
      subnav: qa('[data-skn-subnav] [data-skn-subnav-item]').map((el) => box(el)),
      settings: box(q('#skn-settings-trigger')),
      refresh: box(refresh),
      search: box(q('#skn-skills-search')),
      compact: box(q('[data-skn-select-all-compact]')),
      rowSwitch: box(q('[data-skn-skills-table] [role="switch"]')),
      rowCheckHit: box(q('[data-skn-skills-table] tbody .skn_checkHit')),
    }
  })
  const geoOk = (b) => !!b && b.w >= 44 && b.h >= 44
  t.ok('AC-C11: coarse pointer enlarges the alert button to >=44×44', geoOk(hit.alert), JSON.stringify(hit.alert))
  t.ok('AC-C11: coarse pointer enlarges the filter button to >=44×44', geoOk(hit.filters), JSON.stringify(hit.filters))
  t.ok('AC-C11: coarse pointer enlarges status segmented targets (>=44 high, all 4)', hit.status.length === 4 && hit.status.every((b) => b && b.h >= 44), JSON.stringify(hit.status))
  t.ok('AC-C11: coarse pointer enlarges both primary tabs to >=44×44', hit.tabs.length === 2 && hit.tabs.every(geoOk), JSON.stringify(hit.tabs))
  t.ok('AC-C11: coarse pointer enlarges both subnav buttons to >=44×44', hit.subnav.length === 2 && hit.subnav.every(geoOk), JSON.stringify(hit.subnav))
  t.ok('AC-C11: coarse pointer enlarges settings + refresh actions to 44×44', geoOk(hit.settings) && geoOk(hit.refresh), JSON.stringify({ settings: hit.settings, refresh: hit.refresh }))
  t.ok('AC-C11: coarse pointer gives the search field >=44 height and wide width', hit.search && hit.search.h >= 44 && hit.search.w >= 44, JSON.stringify(hit.search))
  t.ok('AC-C11: coarse pointer enlarges the compact select-all to >=44×44', geoOk(hit.compact), JSON.stringify(hit.compact))
  t.ok('AC-C11: coarse pointer keeps row switch and checkbox hit targets >=44×44', geoOk(hit.rowSwitch) && geoOk(hit.rowCheckHit), JSON.stringify({ rowSwitch: hit.rowSwitch, rowCheckHit: hit.rowCheckHit }))
  const nCoarse390 = await auditNarrowChrome(root)
  t.ok('AC-C11: coarse compact select-all stays an icon-only ~44×44 target (no visible text)', nCoarse390.compact && nCoarse390.compact.w >= 43.5 && nCoarse390.compact.w <= 48 && nCoarse390.compact.h >= 43.5 && nCoarse390.compact.h <= 48 && nCoarse390.compact.textVisible === false, JSON.stringify(nCoarse390.compact))
  t.ok('AC-C11: coarse Row3 status keeps >=120px visible width and stays in bounds', nCoarse390.status && nCoarse390.status.w >= 120 && nCoarse390.statusInsideRoot && nCoarse390.row3SameLine, JSON.stringify({ status: nCoarse390.status, inside: nCoarse390.statusInsideRoot, sameLine: nCoarse390.row3SameLine }))
  t.ok('AC-C11: coarse Row1 tabs/subnav/actions rectangles do not intersect', !nCoarse390.overlapTabsSubnav && !nCoarse390.overlapSubnavActions && !nCoarse390.overlapTabsActions, JSON.stringify({ tabs: nCoarse390.tabs, subnav: nCoarse390.subnav, actions: nCoarse390.actions }))
  // coarse layout (panel closed): <=180px chrome height, no overflow
  const coarseM = await measure(root)
  const ovCoarse = await overflowInfo(page)
  t.ok('AC-C2: 390 coarse pointer layout stays within <=180px chrome height and no overflow', coarseM.chromeHeight !== null && coarseM.chromeHeight <= 180.5 && !ovCoarse.horizontalOverflow && !ovCoarse.rootOverflow && !ovCoarse.rootScrollOverflow && ovCoarse.clippedCount === 0, JSON.stringify({ chromeHeight: coarseM.chromeHeight, visibleRows: coarseM.visibleRows, fullRows: coarseM.fullRows, ov: { h: ovCoarse.horizontalOverflow, ro: ovCoarse.rootOverflow, rso: ovCoarse.rootScrollOverflow, cc: ovCoarse.clippedCount, examples: ovCoarse.clippedExamples } }))
  t.eq('AC-C2: 390×900 coarse shows 6 complete rows in the first screen', coarseM.fullRows, 6)
  const ctrCoarse390 = await auditCheckCenter(root)
  t.ok('checkboxes: 390 coarse every card row center matches the visible checkbox center (<=1.5px vertical)', ctrCoarse390.rowCount === 50 && ctrCoarse390.maxSpanOffset !== null && ctrCoarse390.maxSpanOffset <= 1.5 && ctrCoarse390.maxHitOffset !== null && ctrCoarse390.maxHitOffset <= 1.5 && ctrCoarse390.headerVisible === false, JSON.stringify({ rowCount: ctrCoarse390.rowCount, maxSpanOffset: ctrCoarse390.maxSpanOffset, maxHitOffset: ctrCoarse390.maxHitOffset, rowHeights: ctrCoarse390.rowHeights }))
  const coarseHits = await root.evaluate((node) => {
    const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } }
    const rows = [...node.querySelectorAll('[data-skn-skills-table] tbody tr[data-skn-skill]')].filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight })
    const compact = node.querySelector('[data-skn-select-all-compact]')
    const compactInput = node.querySelector('input[data-skn-select-all-compact-input]')
    const checkBox = node.querySelector('[data-skn-select-all-compact] .skn_checkBox')
    return {
      rows: rows.length,
      checks: rows.map((row) => ({ label: box(row.querySelector('.skn_checkHit')), input: box(row.querySelector('input.skn_rowCheck')), toggle: box(row.querySelector('[role="switch"]')), name: box(row.querySelector('[data-skn-skill-toggle]')) })),
      compactLabel: box(compact), compactInput: box(compactInput), compactBox: box(checkBox),
      compactText: compact ? (compact.innerText || '').trim() : null,
    }
  })
  t.ok('AC-C11: 390 coarse all visible row checkbox targets are 44×44 (7 of 7 labels + inputs)', coarseHits.rows === 7 && coarseHits.checks.every((c) => c.label && c.label.w >= 44 && c.label.h >= 44 && c.input && c.input.w >= 44 && c.input.h >= 44), JSON.stringify(coarseHits.checks))
  t.ok('AC-C11: 390 coarse row switches and name buttons keep >=44px height', coarseHits.checks.every((c) => c.toggle && c.toggle.h >= 44 && c.name && c.name.h >= 44), JSON.stringify(coarseHits.checks.map((c) => ({ toggle: c.toggle, name: c.name }))))
  t.ok('AC-C11: 390 coarse compact select-all hit area + input are 44×44 while the visible .skn_checkBox stays 18×18', coarseHits.compactLabel && coarseHits.compactLabel.w >= 44 && coarseHits.compactLabel.h >= 44 && coarseHits.compactInput && coarseHits.compactInput.w >= 44 && coarseHits.compactInput.h >= 44 && coarseHits.compactBox && Math.abs(coarseHits.compactBox.w - 18) <= 0.6 && Math.abs(coarseHits.compactBox.h - 18) <= 0.6 && coarseHits.compactText === '', JSON.stringify(coarseHits))
  // 390×844 coarse still shows 5 complete rows (known P2, shorter viewport)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(600)
  const coarse844 = await measure(root)
  const ovCoarse844 = await overflowInfo(page)
  t.ok('AC-C2: 390×844 coarse keeps 5 complete rows and <=180px chrome with no overflow', coarse844.fullRows === 5 && coarse844.chromeHeight !== null && coarse844.chromeHeight <= 180.5 && !ovCoarse844.horizontalOverflow && !ovCoarse844.rootOverflow && !ovCoarse844.rootScrollOverflow && ovCoarse844.clippedCount === 0, JSON.stringify({ fullRows: coarse844.fullRows, chromeHeight: coarse844.chromeHeight, ov: { h: ovCoarse844.horizontalOverflow, ro: ovCoarse844.rootOverflow, rso: ovCoarse844.rootScrollOverflow, cc: ovCoarse844.clippedCount } }))
  await page.setViewportSize({ width: 390, height: 900 })
  await page.waitForTimeout(600)
  // coarse filter panel: selects/done targets >=44 and Esc closes back to filter button
  await filtersButton(root).click()
  await page.waitForTimeout(500)
  const coarsePanel = await root.evaluate((node) => {
    const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } }
    return {
      cat: box(node.querySelector('[data-skn-filters-panel] [data-skn-filters-category]')),
      root: box(node.querySelector('[data-skn-filters-panel] [data-skn-filters-root]')),
      done: box(node.querySelector('#skn-filters-done')),
    }
  })
  t.ok('AC-C11: coarse filter panel selects and 完成 button keep >=44 height', coarsePanel.cat && coarsePanel.cat.h >= 44 && coarsePanel.root && coarsePanel.root.h >= 44 && coarsePanel.done && coarsePanel.done.h >= 44, JSON.stringify(coarsePanel))
  await page.keyboard.press('Escape')
  await page.waitForTimeout(450)
  t.eq('AC-C11: coarse filter panel closes on Esc back to the filter button', [await visible(filtersPanel(root)), (await getFocus(page))?.id], [false, 'skn-filters-button'])
  await shot(page, outDir, 'chrome-390-coarse')
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  await page.waitForTimeout(300)

  // ── AC-C13: settings mode at 390 (<860) keeps the h2 visible and Row1 clean ──
  await settingsTrigger(root).click()
  await waitFor(async () => (await settingsRoot(root).count()) === 1, 4000)
  await page.waitForTimeout(500)
  t.eq('AC-C13: 390 settings entry focuses #skn-settings-back first', (await getFocus(page))?.id, 'skn-settings-back')
  const s390 = await auditSettingsRow1(root)
  t.ok('AC-C13: 390 settings h2 来源与设置 is visible (not sr-only/1x1/absolute) and Row1 has no overflow/overlap', settingsH2Ok(s390, '390'), JSON.stringify(s390))
  await shot(page, outDir, 'chrome-390-settings')
  await settingsBack(root).click()
  await waitFor(async () => (await settingsRoot(root).count()) === 0, 4000)
  await page.waitForTimeout(500)
  t.eq('AC-C13: 390 settings back returns to skills with focus on the settings trigger', (await getFocus(page))?.id, 'skn-settings-trigger')

  // ── 1280 sanity + restore ────────────────────────────────────────────────
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.waitForTimeout(600)
  const m1280 = await measure(root)
  const ov1280 = await overflowInfo(page)
  t.ok('1280: no horizontal/root overflow or clipped controls', !ov1280.horizontalOverflow && !ov1280.rootOverflow && !ov1280.rootScrollOverflow && ov1280.clippedCount === 0, JSON.stringify(ov1280))
  t.ok('AC-C4: 1280 keeps the wide layout (search >=420, inline selects)', m1280.search && m1280.search.width >= 420 && await visible(categorySelect(root)), JSON.stringify(m1280.search))
  const r1_1280 = await auditRow1(root)
  t.ok('AC-C15: 1280 h1 is complete (no ellipsis/clip) and Row1 items all visible', r1_1280.h1 && r1_1280.h1.visible && r1_1280.h1.text === '技能与 MCP 管理' && r1_1280.h1.scrollW <= r1_1280.h1.clientW + 1 && r1_1280.h1.textOverflow !== 'ellipsis' && !r1_1280.h1.clipped && r1_1280.row1AllVisible && r1_1280.sameRow && Math.abs(r1_1280.navH - 44) <= 1 && r1_1280.tabs.length === 2 && r1_1280.subnav.length === 2 && r1_1280.status.length === 4 && r1_1280.toolSearch && r1_1280.toolSearch.w >= 420, JSON.stringify({ h1: r1_1280.h1, navH: r1_1280.navH, all: r1_1280.row1AllVisible, sameRow: r1_1280.sameRow, tabs: r1_1280.tabs, subnav: r1_1280.subnav, status: r1_1280.status, search: r1_1280.toolSearch }))
  await shot(page, outDir, 'chrome-1280')
  await page.setViewportSize(BASE)
  await page.waitForTimeout(500)
  const mBack = await measure(root)
  t.ok('1440: layout returns to the desktop chrome after resizing back', mBack.chromeHeight !== null && mBack.chromeHeight <= 130.5 && mBack.visibleRows >= 10, JSON.stringify({ chromeHeight: mBack.chromeHeight, visibleRows: mBack.visibleRows }))
  await shot(page, outDir, 'chrome-1440-final')

  // ── diagnostics ──────────────────────────────────────────────────────────
  const diag = session.diag.summary()
  t.eq('read-only chrome exploration sends no /apply requests', diag.applyRequests, 0, JSON.stringify(diag.applyResponses))
  t.eq('no console errors during chrome checks', diag.consoleErrors.length, 0, JSON.stringify(diag.consoleErrors))
  t.eq('no page errors during chrome checks', diag.pageErrors.length, 0, JSON.stringify(diag.pageErrors))
  t.eq('no failed requests during chrome checks', diag.failedRequests.length, 0, JSON.stringify(diag.failedRequests))
  t.ok('every /state response was 200', diag.stateResponses.length > 0 && diag.stateResponses.every((r) => r.status === 200), JSON.stringify(diag.stateResponses))
}
