import {
  openEntry, rootInfo, switchInfo, getFocus, overflowInfo,
  themeInfo, setTheme, shot, readState,
} from '../lib/harness.mjs'
import { isNewSkillsUi, readHealth, parseCount, skRows, searchInput as skSearch, waitRows, expectedCounts } from '../lib/skills.mjs'

export const meta = {
  id: 'smoke',
  title: 'Management page read-only smoke (tabs, subnav, list/search, MCP, theme, responsive, keyboard, a11y)',
  area: 'smoke',
  mode: 'sandbox',
  write: false,
}

async function groupToggles(pane) {
  const modern = pane.locator('[data-skn-group] .skn_groupToggle')
  if ((await modern.count()) > 0) return modern
  return pane.locator('.skn_groupHead')
}

async function serverRows(root) {
  const byData = root.locator('[data-skn-server]')
  if ((await byData.count()) > 0) return byData
  return root.locator('.skn_server')
}

async function waitTextIncludes(locator, needle, timeoutMs = 2500) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    const text = await locator.innerText().catch(() => '')
    if (text.includes(needle)) return true
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  return false
}

export async function run(ctx) {
  const { page, session, t, outDir } = ctx

  // ── 0. state endpoint ────────────────────────────────────────────────────
  const stateRes = await readState(session)
  t.eq('GET /skill-mcp-panel/state answers 200', stateRes.status, 200, 'body/text: ' + String(stateRes.text || stateRes.error || '').slice(0, 200))
  const state = stateRes.body || {}
  t.eq('state.version is 1', state.version, 1)
  t.ok('state carries skills/conflicts/mcp/pages', Array.isArray(state.skills) && Array.isArray(state.conflicts) && state.mcp && Array.isArray(state.pages), 'keys=' + Object.keys(state).join(','))
  t.ok('state lists at least one skill', Array.isArray(state.skills) && state.skills.length > 0, 'skills=' + (state.skills || []).length)
  const servers = (state.mcp && Array.isArray(state.mcp.servers)) ? state.mcp.servers : []

  // ── 1. open the sidebar entry ─────────────────────────────────────────────
  const root = await openEntry(page, 'sidebar')
  await page.waitForTimeout(500)
  const isNew = await isNewSkillsUi(page)
  let info = await rootInfo(root)
  t.eq('two page tabs are rendered', info.tabs.length, 2)
  t.eq('first page tab is selected by default', info.tabs[0] && info.tabs[0].selected, 'true')
  t.eq('skills pane visible / mcp pane hidden initially', info.panels.map((p) => p.visible), [true, false])
  const countRe = new RegExp('共\\s*' + state.skills.length + '\\s*个技能|' + state.skills.length + '\\s*skills')
  if (isNew) {
    const health = await readHealth(root)
    const map = Object.fromEntries(health.map((entry) => [entry.key, parseCount(entry)]))
    t.eq('new skills workbench surfaces state counts in the health strip', map, expectedCounts(state))
    t.ok('flat table renders 50 rows by default', (await skRows(root).count()) === 50, 'rows=' + (await skRows(root).count()))
    const newSubnav = await root.locator('[data-skn-subnav] [data-skn-subnav-item]').evaluateAll((els) => els.map((el) => el.getAttribute('data-skn-subnav-item')))
    t.eq('new subnav exposes skills and conflicts only', newSubnav, ['skills', 'conflicts'])
  } else {
    t.ok('page shows the skill count from state (' + state.skills.length + ')', countRe.test(info.text), 'panel text: ' + info.text.slice(0, 300))
  }

  // ── 1b. conflicts live in their own subnav ───────────────────────────────
  const conflictSubnav = root.locator('[data-skn-subnav-item="conflicts"]')
  const skillsSubnav = root.locator('[data-skn-subnav-item="skills"]')
  if ((await conflictSubnav.count()) > 0) {
    await conflictSubnav.click()
    await page.waitForTimeout(600)
  }
  const conflictText = await root.innerText()
  for (const conflict of state.conflicts) {
    t.includes('conflict listed: ' + conflict.name, conflictText, conflict.name)
    if (conflict.winner && conflict.winner.path) t.includes('conflict winner path shown', conflictText, conflict.winner.path)
  }
  if (isNew) {
    t.ok('new conflicts view uses the conflicts list anchor', (await root.locator('[data-skn-conflicts-list]').count()) === 1)
    t.ok('new conflicts view has its own search field', (await root.locator('#skn-conflicts-search').count()) === 1)
  }
  if ((await skillsSubnav.count()) > 0) {
    await skillsSubnav.click()
    await page.waitForTimeout(500)
  }

  // ── 2. list rendering: flat table (new UI) or collapsed groups (legacy) ───
  const skillsPane = root.locator('[role="tabpanel"]:visible').first()
  if (!isNew) {
    const toggles = await groupToggles(skillsPane)
    const groupToggleCount = await toggles.count()
    t.ok('skill groups are rendered', groupToggleCount >= 2, 'groupToggles=' + groupToggleCount)
    const collapsedBefore = await toggles.evaluateAll((els) => els.every((el) => el.getAttribute('aria-expanded') === 'false'))
    t.true('skill groups are collapsed by default', collapsedBefore)
    t.eq('no switches render while groups are collapsed', await skillsPane.locator('[role="switch"]').count(), 0)

    const categoryCounts = new Map()
    for (const skill of state.skills) {
      const key = skill.category || '(empty)'
      categoryCounts.set(key, (categoryCounts.get(key) || 0) + 1)
    }
    const target = [...categoryCounts.entries()].filter(([key]) => key !== '(empty)').sort((a, b) => b[1] - a[1])[0] || [...categoryCounts.entries()][0]
    const targetCategory = target ? target[0] : ''
    const targetCount = target ? target[1] : 0
    const targetSkills = state.skills.filter((skill) => (skill.category || '(empty)') === targetCategory)
    let groupToggle = toggles.filter({ hasText: targetCategory }).first()
    if ((await groupToggle.count()) === 0) groupToggle = toggles.first()
    await groupToggle.click()
    await page.waitForTimeout(500)
    const switches = skillsPane.locator('[role="switch"]')
    const switchCount = await switches.count()
    t.eq('expanding group "' + targetCategory + '" reveals its switches', switchCount, targetCount)
    t.eq('the opened group reports aria-expanded=true', await groupToggle.getAttribute('aria-expanded'), 'true')
    if (switchCount > 0) {
      const firstSwitch = switches.first()
      const sw = await switchInfo(firstSwitch)
      t.ok('first switch exposes a checked state for its input/button', sw.checked === true || sw.checked === false, JSON.stringify(sw))
      const label = (await firstSwitch.getAttribute('aria-label')) || ''
      const names = targetSkills.map((s) => s.name)
      t.ok('switch aria-label names its skill', names.some((name) => label.includes(name)), 'label=' + label + ' expected one of ' + names.slice(0, 3).join(','))
      const snap = await firstSwitch.ariaSnapshot().catch(() => '')
      t.ok('switch checked state is exposed in the a11y tree', snap.includes('[checked]') || snap.includes('checked'), 'snapshot=' + snap)
    }
    await groupToggle.click()
    await page.waitForTimeout(350)
    t.eq('collapsing the group removes its switches again', await skillsPane.locator('[role="switch"]').count(), 0)
  } else {
    const rows = skRows(root)
    t.eq('flat workbench renders 50 rows without a collapse wall', await rows.count(), 50)
    t.eq('no legacy category groups remain in the new UI', await root.locator('.skn_group, [data-skn-group]').count(), 0)
    const firstSwitch = root.locator('[data-skn-skills-table] [role="switch"]').first()
    t.ok('flat rows expose switches directly', (await firstSwitch.count()) === 1)
    if ((await firstSwitch.count()) > 0) {
      const sw = await switchInfo(firstSwitch)
      t.ok('first switch exposes a checked state for its input/button', sw.checked === true || sw.checked === false, JSON.stringify(sw))
      const label = (await firstSwitch.getAttribute('aria-label')) || ''
      t.ok('switch aria-label follows 关闭/启用 convention', /^(关闭|启用|取消关闭)「/.test(label) || /^(Disable|Enable|Cancel disable) "/.test(label), 'label=' + label)
      const snap = await firstSwitch.ariaSnapshot().catch(() => '')
      t.ok('switch checked state is exposed in the a11y tree', snap.includes('checked') || snap.includes('[checked]'), 'snapshot=' + snap)
    }
  }

  // ── 3. search filter (read-only) ──────────────────────────────────────────
  if (!isNew) {
    let search = skillsPane.locator('input[type="search"]').first()
    if ((await search.count()) === 0) {
      search = skillsPane.locator('input[aria-label*="搜索"], input[aria-label*="Search"], input[placeholder*="搜索"], input[placeholder*="Search"]').first()
    }
    t.ok('skill search input exists', (await search.count()) > 0)
    if ((await search.count()) > 0) {
      const allNames = state.skills.map((s) => s.name)
      const first = allNames[0]
      const second = allNames[1]
      await search.fill(first)
      const appeared = await waitTextIncludes(skillsPane, first)
      t.ok('search reveals the matching skill "' + first + '"', appeared, (await skillsPane.innerText()).slice(0, 300))
      const filteredText = await skillsPane.innerText()
      t.ok('search hides non-matching skill "' + second + '"', !filteredText.includes(second), filteredText.slice(0, 300))
      t.ok('search updates the skill count', new RegExp('共\\s*\\d+\\s*个技能|\\d+\\s*skills').test(filteredText), filteredText.slice(0, 200))
      await search.fill('')
      await page.waitForTimeout(400)
      const restoredText = await skillsPane.innerText()
      t.ok('clearing search restores the full skill count', countRe.test(restoredText), restoredText.slice(0, 200))
    }
  } else {
    const search = skSearch(root)
    t.ok('skill search input exists', (await search.count()) === 1)
    const target = state.skills.find((s) => s.name === 'sandbox-only-b') || state.skills[0]
    await search.fill(target.name)
    await waitRows(root, 1)
    await page.waitForTimeout(250)
    const filteredText = await skillsPane.innerText()
    t.includes('search reveals the matching skill "' + target.name + '"', filteredText, target.name)
    t.ok('search narrows the table to matching rows only', (await skRows(root).count()) === 1, 'rows=' + (await skRows(root).count()))
    const other = state.skills.find((s) => s.name !== target.name)
    if (other) t.ok('non-matching skill "' + other.name + '" is not rendered', !(await skRows(root).evaluateAll((els, needle) => els.some((el) => (el.getAttribute('data-skn-skill') || '').includes(needle)), other.name)), 'filtered rows: ' + (await skRows(root).count()))
    await search.fill('')
    await waitRows(root, 50)
    await page.waitForTimeout(300)
    t.ok('clearing search restores the 50-row default', (await skRows(root).count()) === 50)
  }

  // ── 4. MCP tab: rows, phases, tool counts, expand tools ───────────────────
  await root.getByRole('tab', { name: /^MCP$/ }).first().click()
  await page.waitForTimeout(700)
  info = await rootInfo(root)
  t.eq('MCP tab selects its panel', info.panels.map((p) => p.visible), [false, true])
  const mcpPane = root.locator('[role="tabpanel"]:visible').first()
  const rows = await serverRows(mcpPane)
  const rowCount = await rows.count()
  t.eq('MCP rows equal state.mcp.servers (' + servers.length + ')', rowCount, servers.length)
  const mcpText = await mcpPane.innerText()
  for (const server of servers) t.includes('MCP row lists ' + server.serverName, mcpText, server.serverName)
  for (const server of servers) {
    const tools = Array.isArray(server.tools) ? server.tools : []
    if (server.phase === 'active' && tools.length > 0) {
      const re = new RegExp('(^|\\D)' + tools.length + '\\s*(个工具|tools?)')
      t.ok('tool count for ' + server.serverName + ' is ' + tools.length, re.test(mcpText.replace(/\n/g, ' ')), 'text: ' + mcpText.replace(/\n/g, ' ').slice(0, 500))
    }
  }
  t.notIncludes('MCP phase text is not a mixed-language "状态: active"', mcpText, '状态: active')
  const expandTarget = servers.find((s) => s.phase === 'active' && Array.isArray(s.tools) && s.tools.length > 0) || servers[0]
  if (expandTarget) {
    const row = rows.filter({ hasText: expandTarget.serverName }).first()
    let expandBtn = row.locator('button[aria-expanded]').first()
    if ((await expandBtn.count()) === 0) {
      expandBtn = row.locator('button').filter({ hasText: /展开分组|Show details|展开详情|Expand/ }).first()
    }
    if ((await expandBtn.count()) > 0) {
      await expandBtn.click()
      await page.waitForTimeout(650)
      const rowText = await row.innerText()
      const tools = Array.isArray(expandTarget.tools) ? expandTarget.tools : []
      for (const tool of tools.slice(0, 3)) {
        const toolName = typeof tool === 'string' ? tool : tool.name
        t.includes('expanded ' + expandTarget.serverName + ' lists tool ' + toolName, rowText, toolName)
      }
      const toolList = row.locator('.skn_toolList, [data-skn-tool-list]')
      t.ok('expanded server owns a dedicated tool list', (await toolList.count()) > 0, 'row text: ' + rowText.slice(0, 300))
      await shot(page, outDir, 'smoke-mcp-expanded')
    } else {
      t.ok('server row offers an expand button', false, 'row text: ' + (await row.innerText()).slice(0, 200))
    }
  }

  // ── 5. MCP failure reason is exposed (state + DOM) ────────────────────────
  const broken = servers.find((s) => s.serverName === 'broken-fixture') || servers.find((s) => s.enabled && s.phase == null)
  if (broken) {
    const errorKeys = ['error', 'errorMessage', 'lastError', 'detail', 'reason', 'failure', 'lastFailure', 'errorDetail', 'failureReason', 'phaseDetail']
    const hasStateError = errorKeys.some((key) => broken[key] !== undefined && broken[key] !== null && String(broken[key]).trim() !== '')
    t.ok('state exposes a failure reason for enabled-but-unconnected MCP "' + broken.serverName + '"', hasStateError, 'fields: ' + JSON.stringify(Object.keys(broken)))
    const row = rows.filter({ hasText: broken.serverName }).first()
    const rowTextRaw = (await row.count()) > 0 ? await row.innerText() : ''
    const note = String(broken.note || '')
    const textWithoutNote = note ? rowTextRaw.split(note).join(' ') : rowTextRaw
    const errorEls = (await row.count()) > 0 ? await row.locator('.skn_error, [role="alert"], [data-skn-error], [class*="skn_error"], [class*="skn_failed"]').count() : 0
    const causePattern = /not found|ENOENT|不存在|启动失败|failed to start|cannot start|spawn|无法启动|未找到|连接失败|failed to connect|启动预检|does not exist|not executable/i
    const causeVisible = errorEls > 0 || causePattern.test(textWithoutNote)
    t.ok('MCP row "' + broken.serverName + '" shows a failure cause distinct from its note', causeVisible, 'row text without note: ' + textWithoutNote.replace(/\n/g, ' ').slice(0, 300))
  } else {
    t.skip('MCP failure reason', 'no enabled-but-unconnected server in state')
  }
  // new UI keeps the MCP page free of skill settings / entry cards
  if (isNew) {
    t.notIncludes('MCP tab has no entry/appearance card', mcpText, '入口与外观')
    t.notIncludes('MCP tab has no skill-only source editor', mcpText, '来源目录')
  }

  // ── 6. theme light/dark ───────────────────────────────────────────────────
  const themeInitial = await themeInfo(page)
  if (!themeInitial.themeSource || themeInitial.themeSource === 'system') {
    await setTheme(page, 'dark')
    const dark = await themeInfo(page)
    await shot(page, outDir, 'smoke-theme-dark')
    await setTheme(page, 'light')
    const light = await themeInfo(page)
    await shot(page, outDir, 'smoke-theme-light')
    t.ok('dark and light themes change the body background', dark.bodyBg !== light.bodyBg, JSON.stringify({ dark, light }))
    t.ok('dark theme sets body[data-ds-dark-theme]', dark.bodyDarkAttr === true, JSON.stringify(dark))
    t.ok('light theme clears body[data-ds-dark-theme]', light.bodyDarkAttr === false, JSON.stringify(light))
  } else {
    t.skip('theme switch via prefers-color-scheme', 'host theme source is fixed: ' + themeInitial.themeSource)
  }

  // ── 7. responsive viewports ───────────────────────────────────────────────
  const sizes = [[1440, 900], [1280, 800], [1024, 768], [768, 1024], [390, 844]]
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(300)
    const metrics = await overflowInfo(page)
    t.ok('document has no horizontal overflow at ' + width + 'x' + height, !metrics.horizontalOverflow, JSON.stringify(metrics))
    t.ok('management root fits the viewport at ' + width + 'x' + height, !metrics.rootOverflow && !metrics.rootScrollOverflow, JSON.stringify({ rootRect: metrics.rootRect, rootScrollWidth: metrics.rootScrollWidth, rootClientWidth: metrics.rootClientWidth, clippedByAncestor: metrics.clippedByAncestor }))
    t.ok('no management control is clipped at ' + width + 'x' + height, metrics.clippedCount === 0, JSON.stringify({ clippedCount: metrics.clippedCount, examples: metrics.clippedExamples }))
    if (width === 390 || width === 768) await shot(page, outDir, 'smoke-viewport-' + width)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(300)

  // ── 8. keyboard navigation of the page tabs ───────────────────────────────
  await page.getByRole('tab', { name: /^技能$|^Skills$/ }).first().click()
  await page.waitForTimeout(500)
  let tabs = root.locator('[role="tab"]')
  let tabsBefore = await rootInfo(root)
  await tabs.first().focus()
  const focusBefore = await getFocus(page)
  t.ok('first tab can receive keyboard focus', focusBefore && focusBefore.id === tabsBefore.tabs[0].id, JSON.stringify(focusBefore))
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(350)
  let tabsAfter = await rootInfo(root)
  let focusAfter = await getFocus(page)
  t.eq('ArrowRight selects the next page tab', tabsAfter.tabs[1] && tabsAfter.tabs[1].selected, 'true')
  t.ok('ArrowRight moves focus to the next page tab', !!(focusAfter && tabsAfter.tabs[1] && focusAfter.id === tabsAfter.tabs[1].id), JSON.stringify(focusAfter))
  const roving = tabsBefore.tabs.every((tab, index) => tab.tabindex === (index === 0 ? '0' : '-1'))
  t.ok('page tabs use roving tabindex (selected 0, others -1)', roving, 'tabindex=' + JSON.stringify(tabsBefore.tabs.map((tab) => tab.tabindex)))
  const controlsOk = tabsBefore.tabs.every((tab) => tab.controls && tabsBefore.panels.some((panel) => panel.id === tab.controls))
  t.ok('page tabs carry aria-controls pointing at their tabpanel', controlsOk, 'controls=' + JSON.stringify(tabsBefore.tabs.map((tab) => tab.controls)) + ' panelIds=' + JSON.stringify(tabsBefore.panels.map((panel) => panel.id)))
  const rovingAfter = tabsAfter.tabs.every((tab, index) => tab.tabindex === (index === 1 ? '0' : '-1'))
  t.ok('roving tabindex follows the selected tab', rovingAfter, 'tabindex=' + JSON.stringify(tabsAfter.tabs.map((tab) => tab.tabindex)))
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(300)
  const tabsBack = await rootInfo(root)
  t.eq('ArrowLeft returns to the first tab', tabsBack.tabs[0] && tabsBack.tabs[0].selected, 'true')
  await page.keyboard.press('End')
  await page.waitForTimeout(300)
  const tabsEnd = await rootInfo(root)
  t.eq('End selects the last tab', tabsEnd.tabs[tabsEnd.tabs.length - 1] && tabsEnd.tabs[tabsEnd.tabs.length - 1].selected, 'true')
  await page.keyboard.press('Home')
  await page.waitForTimeout(300)
  const tabsHome = await rootInfo(root)
  t.eq('Home selects the first tab', tabsHome.tabs[0] && tabsHome.tabs[0].selected, 'true')

  // ── 9. a11y snapshots + final diagnostics ─────────────────────────────────
  const tablistSnap = await root.locator('[role="tablist"]').first().ariaSnapshot().catch(() => '')
  t.ok('tablist aria snapshot lists the tabs', tablistSnap.includes('tab') && (tablistSnap.includes('技能') || tablistSnap.includes('Skills')), tablistSnap.replace(/\n/g, ' ').slice(0, 200))

  const diag = session.diag.summary()
  t.eq('no console errors during smoke', diag.consoleErrors.length, 0, JSON.stringify(diag.consoleErrors))
  t.eq('no page errors during smoke', diag.pageErrors.length, 0, JSON.stringify(diag.pageErrors))
  t.eq('no failed requests during smoke', diag.failedRequests.length, 0, JSON.stringify(diag.failedRequests))
  t.eq('read-only smoke sends no write (POST /apply) requests', diag.applyRequests, 0, JSON.stringify(diag.applyResponses))
  t.ok('every /state response was 200', diag.stateResponses.length > 0 && diag.stateResponses.every((r) => r.status === 200), JSON.stringify(diag.stateResponses))
  if (diag.consoleWarnings.length > 0) t.note('console warnings observed (non-fatal): ' + JSON.stringify(diag.consoleWarnings).slice(0, 300), '')

  await shot(page, outDir, 'smoke-end')
}
