import { openEntry, rootInfo, shot, readState, getFocus } from '../lib/harness.mjs'
import {
  isNewSkillsUi, waitFor, rawText, healthPanel, settingsTrigger, settingsBack,
  settingsRoot, subnavButton, conflictCard, conflictPreview, quickFixButton, sourceRows,
  sourceAddInput, sourceAddButton, sourcesCancel, refreshButton, configField,
  readHealth, parseCount,
} from '../lib/skills.mjs'

export const meta = {
  id: 'subnav',
  title: 'New IA read-only: skills/conflicts subnav, conflicts view + preview/Esc + AC-18 mocks, settings mode read-only (health/sources/fields/blur), MCP regression',
  area: 'ui',
  mode: 'sandbox',
  write: false,
}

const CONFIG_KEYS = ['roots', 'maxDepth', 'rank', 'watchDebounceMs', 'providerName', 'watch', 'includeHidden', 'includeFlatRootFiles', 'duplicatePolicy', 'writeAccess']

async function draftPaths(root) {
  return await root.locator('[data-skn-sources] [data-skn-source-row]').evaluateAll((els) => els.map((el) => el.getAttribute('data-skn-source-path') || (el.querySelector('code')?.innerText || '').trim()))
}

async function saveExists(root) { return (await root.locator('[data-skn-sources-save]').count()) > 0 }

async function readDraft(root) {
  return await root.locator('[data-skn-sources]').evaluate((node) => ({
    text: (node.innerText || ''),
    alerts: [...node.querySelectorAll('[data-skn-sources-error], [role="alert"], [aria-invalid="true"]')].filter((el) => {
      const r = el.getBoundingClientRect()
      return r.width > 0 && r.height > 0
    }).map((el) => (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 200)),
  })).catch(() => ({ text: '', alerts: [] }))
}

async function runLegacy(ctx, root, state) {
  const { page, session, t, outDir } = ctx
  const total = (state.skills || []).length
  const info = await rootInfo(root)
  t.eq('top page tabs remain exactly two roles', info.tabs.length, 2)

  const skillsBtn = root.locator('[data-skn-subnav-item="skills"]')
  const conflictsBtn = root.locator('[data-skn-subnav-item="conflicts"]')
  const configBtn = root.locator('[data-skn-subnav-item="config"]')
  t.ok('legacy subnav exposes list/conflicts/config', (await skillsBtn.count()) === 1 && (await conflictsBtn.count()) === 1 && (await configBtn.count()) === 1)
  t.eq('legacy skills list subnav is active by default', await skillsBtn.getAttribute('aria-current'), 'true')
  t.eq('legacy conflicts subnav is not active by default', await conflictsBtn.getAttribute('aria-current'), null)
  t.ok('legacy skill count is shown in the list view', new RegExp('共\\s*' + total + '\\s*个技能').test(info.text), info.text.slice(0, 200))

  const allChip = root.locator('[data-skn-skill-filter="all"]')
  const disabledChip = root.locator('[data-skn-skill-filter="disabled"]')
  t.ok('legacy status filter chips exist', (await allChip.count()) === 1 && (await disabledChip.count()) === 1)
  const disabledSkill = (state.skills || []).find((s) => s.enabled === false)
  if (disabledSkill && (await disabledChip.count()) > 0) {
    await disabledChip.click()
    await page.waitForTimeout(450)
    t.eq('legacy disabled filter becomes active', await disabledChip.getAttribute('aria-pressed'), 'true')
    const filtered = await root.innerText()
    t.includes('legacy disabled filter lists the disabled skill', filtered, disabledSkill.name)
    await allChip.click()
    await page.waitForTimeout(450)
    t.eq('legacy all filter restores the list', await allChip.getAttribute('aria-pressed'), 'true')
  } else {
    t.skip('legacy disabled status filter', 'no disabled skill in state or chip missing')
  }

  await conflictsBtn.click()
  await page.waitForTimeout(500)
  t.eq('legacy conflicts subnav becomes active', await conflictsBtn.getAttribute('aria-current'), 'true')
  const conflictText = await root.innerText()
  if ((state.conflicts || []).length > 0) {
    for (const conflict of state.conflicts) {
      t.includes('legacy conflicts subnav lists ' + conflict.name, conflictText, conflict.name)
      t.includes('legacy conflicts subnav shows the winner path', conflictText, conflict.winner && conflict.winner.path)
      for (const loser of conflict.losers || []) t.includes('legacy conflicts subnav shows a loser path', conflictText, loser.path)
    }
  } else {
    t.skip('legacy conflict details', 'state has no conflicts')
  }
  await shot(page, outDir, 'subnav-legacy-01-conflicts')

  await configBtn.click()
  await page.waitForTimeout(500)
  t.eq('legacy config subnav becomes active', await configBtn.getAttribute('aria-current'), 'true')
  for (const key of CONFIG_KEYS) {
    t.ok('legacy config field rendered: ' + key, (await root.locator('#skill-mcp-panel-page-' + key).count()) === 1)
  }
  const configText = await root.innerText()
  t.ok('legacy config view shows the roots setting', (state.config && state.config.roots || []).every((entry) => configText.includes(entry)), configText.slice(0, 300))
  await shot(page, outDir, 'subnav-legacy-02-config')

  await skillsBtn.click()
  await page.waitForTimeout(450)
  t.eq('legacy skills list subnav becomes active again', await skillsBtn.getAttribute('aria-current'), 'true')
  t.ok('legacy skill list is visible again', /共\s*\+?\d+\s*个技能/.test(await root.innerText()))
}

export async function run(ctx) {
  const { page, session, t, outDir } = ctx
  const stateRes = await readState(session)
  t.eq('GET /state answers 200', stateRes.status, 200)
  const state = stateRes.body || {}
  const total = (state.skills || []).length
  const root = await openEntry(page, 'sidebar')
  await page.waitForTimeout(600)
  if (!(await isNewSkillsUi(page))) {
    await runLegacy(ctx, root, state)
    return
  }
  const info = await rootInfo(root)
  t.eq('top page tabs remain exactly two roles', info.tabs.length, 2)

  // ── 1. subnav structure (skills + conflicts only) ─────────────────────────
  const skillsBtn = subnavButton(root, 'skills')
  const conflictsBtn = subnavButton(root, 'conflicts')
  t.ok('subnav exposes skills and conflicts', (await skillsBtn.count()) === 1 && (await conflictsBtn.count()) === 1)
  t.eq('subnav has exactly two items', await root.locator('[data-skn-subnav] [data-skn-subnav-item]').count(), 2)
  t.eq('skills list subnav is active by default', await skillsBtn.getAttribute('aria-current'), 'true')
  t.eq('conflicts subnav is not active by default', await conflictsBtn.getAttribute('aria-current'), null)
  t.ok('conflict subnav carries the count label', /1/.test(String(await conflictsBtn.getAttribute('aria-label') || '') + ' ' + String(await rawText(conflictsBtn))), await rawText(conflictsBtn))
  const mainText = await root.innerText()
  t.notIncludes('main view has no 入口与外观 card', mainText, '入口与外观')
  t.notIncludes('main view has no entry-mode control', mainText, '入口位置')

  // ── 2. conflicts view: cards, candidates, preview/cancel/Esc, search ──────
  await conflictsBtn.click()
  await page.waitForTimeout(650)
  t.eq('conflicts subnav becomes active', await conflictsBtn.getAttribute('aria-current'), 'true')
  t.eq('conflicts list renders', await root.locator('[data-skn-conflicts-list]').count(), 1)
  const conflicts = state.conflicts || []
  if (conflicts.length > 0) {
    const conflict = conflicts[0]
    const card = conflictCard(root, conflict.name)
    t.eq('conflict card renders for ' + conflict.name, await card.count(), 1)
    const cardText = await rawText(card)
    t.includes('card shows the conflict name', cardText, conflict.name)
    t.includes('card shows the current winner full path', cardText, conflict.winner.path)
    for (const loser of conflict.losers || []) {
      t.includes('card shows a covered candidate full path', cardText, loser.path)
      t.includes('card labels the covered candidate short root', cardText, loser.root.split('/').filter(Boolean).slice(-2).join('/'))
    }
    t.ok('card shows policy and resolvability', /先到先得|first-wins/.test(cardText) && /可解决/.test(cardText), cardText.slice(0, 400))
    const eligibleBadge = card.locator('.skn_badge').first()
    t.eq('conflict badge (eligible) is ok-toned 可解决', [await eligibleBadge.getAttribute('class'), (await rawText(eligibleBadge)).trim()], ['skn_badge skn_badge-ok', '可解决'])
    t.ok('candidate rows are marked with data-skn-conflict-row', (await card.locator('[data-skn-conflict-row]').count()) >= 2)
    t.ok('candidate labels distinguish 当前生效 / 被覆盖', /当前生效|生效/.test(cardText) && /被覆盖/.test(cardText), cardText.slice(0, 300))
    t.ok('card does not use #N index notation', !/#\d+\b/.test(cardText), cardText.slice(0, 300))
    const useBtn = quickFixButton(root, conflict.name)
    t.eq('resolvable conflict offers 改用此文件 for the covered root', await useBtn.count(), 1)
    t.eq('改用此文件 exposes the target root', await useBtn.getAttribute('data-skn-conflict-use-root'), (conflict.losers || [])[0]?.root)
    await useBtn.focus()
    await useBtn.click()
    await page.waitForTimeout(500)
    const preview = conflictPreview(root)
    t.eq('改用此文件 opens an inline preview', await preview.count(), 1)
    const previewText = await rawText(preview)
    t.ok('preview says which root moves to the front', /移到第\s*1\s*位|移到最前/.test(previewText), previewText.slice(0, 300))
    t.ok('preview states the new winner file', previewText.includes('skills-b/sandbox-conflict-demo/SKILL.md') || previewText.includes('生效'), previewText.slice(0, 300))
    t.ok('preview mentions global effect / affected conflicts', /所有同名技能|同名冲突|全局/.test(previewText), previewText.slice(0, 300))
    const previewFocus = await page.evaluate(() => !!document.activeElement && document.activeElement.hasAttribute('data-skn-conflict-cancel'))
    t.eq('preview default focus is 取消', previewFocus, true)
    await page.locator('[data-skn-conflict-cancel]').first().click()
    await page.waitForTimeout(400)
    t.eq('preview 取消 closes the preview', await conflictPreview(root).count(), 0)
    await quickFixButton(root, conflict.name).click()
    await page.waitForTimeout(450)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(400)
    t.eq('preview Esc closes the preview', await conflictPreview(root).count(), 0)
    t.eq('preview Esc returns focus to 改用此文件', await page.evaluate(() => !!document.activeElement && document.activeElement.hasAttribute('data-skn-conflict-use')), true)
    await shot(page, outDir, 'subnav-01-conflicts')

    // conflicts search + empty state + clear
    const cSearch = root.locator('#skn-conflicts-search').first()
    t.eq('conflict search input exists', await cSearch.count(), 1)
    await cSearch.fill('zzzz-no-conflict')
    await waitFor(async () => (await root.locator('[data-skn-conflict]').count()) === 0, 3000)
    await page.waitForTimeout(300)
    const emptyText = await root.innerText()
    t.ok('conflict search empty state is shown', /没有|无匹配|未找到|无结果/.test(emptyText), emptyText.slice(0, 250))
    const clearSearch = root.locator('[data-skn-clear-search], button').filter({ hasText: /清除搜索|Clear search/ }).first()
    t.ok('conflict empty state offers 清除搜索', (await clearSearch.count()) === 1, emptyText.slice(0, 250))
    if ((await clearSearch.count()) > 0) {
      await clearSearch.click()
      await page.waitForTimeout(400)
      t.eq('清除搜索 restores the conflict card', await conflictCard(root, conflict.name).count(), 1)
    }
    await cSearch.fill(conflict.name)
    await page.waitForTimeout(400)
    t.eq('conflict search narrows to the matching conflict', await root.locator('[data-skn-conflict]').count(), 1)
    await cSearch.fill('')
    await page.waitForTimeout(300)
  } else {
    t.skip('conflict cards', 'state has no conflicts')
  }

  // ── 3. AC-18 mock: unresolvable + policy=error remove 改用此文件 ───────────
  if (conflicts.length > 0) {
    const conflict = conflicts[0]
    const statePattern = '**/skill-mcp-panel/state'
    let mocked = null
    const handler = async (route) => {
      if (route.request().method() === 'GET' && mocked) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mocked) })
      } else {
        await route.continue()
      }
    }
    await page.route(statePattern, handler)
    const goConflicts = async () => {
      if ((await root.locator('[data-skn-conflicts-list]').count()) === 0) {
        await conflictsBtn.click()
        await page.waitForTimeout(500)
      }
    }
    // unresolvable variant
    const unresolvable = JSON.parse(JSON.stringify(state))
    unresolvable.conflicts[0].resolvable = false
    mocked = unresolvable
    await refreshButton(root).click()
    await page.waitForTimeout(1200)
    await goConflicts()
    const cardUnres = conflictCard(root, conflict.name)
    t.eq('AC-18: unresolvable mock still renders the conflict card', await cardUnres.count(), 1)
    t.eq('AC-18: unresolvable conflict hides 改用此文件', await cardUnres.locator('[data-skn-conflict-use]').count(), 0)
    const unresText = await rawText(cardUnres)
    t.ok('AC-18: unresolvable conflict explains why (本插件无法改变 / 更近的注册表层)', /本插件无法改变|无法改变这个结果|更近的注册表层|无法调整/.test(unresText), unresText.slice(0, 400))
    t.notIncludes('AC-18: no 改用此文件 text when unresolvable', unresText, '改用此文件')
    const unresBadge = cardUnres.locator('.skn_badge').first()
    t.eq('AC-18: unresolvable badge is muted 本插件无法改变', [await unresBadge.getAttribute('class'), (await rawText(unresBadge)).trim()], ['skn_badge skn_badge-muted', '本插件无法改变'])
    await shot(page, outDir, 'subnav-02-conflict-unresolvable')
    // policy=error variant
    const policyError = JSON.parse(JSON.stringify(state))
    policyError.conflicts[0].policy = 'error'
    if (policyError.config) policyError.config.duplicatePolicy = 'error'
    mocked = policyError
    await refreshButton(root).click()
    await page.waitForTimeout(1200)
    await goConflicts()
    const cardPolicy = conflictCard(root, conflict.name)
    t.eq('AC-18: policy=error mock still renders the conflict card', await cardPolicy.count(), 1)
    t.eq('AC-18: policy=error hides 改用此文件', await cardPolicy.locator('[data-skn-conflict-use]').count(), 0)
    const policyText = await rawText(cardPolicy)
    t.ok('AC-18: policy=error explains the current policy is 报错', /当前策略[：:]\s*报错|报错（同名技能整组撤下）|整组撤下/.test(policyText), policyText.slice(0, 400))
    t.ok('AC-18: policy=error points at settings to change the policy', /来源与设置|更改冲突策略|调整来源顺序不会改变结果/.test(policyText), policyText.slice(0, 400))
    const settingsLink = cardPolicy.locator('a, button').filter({ hasText: /设置|更改冲突策略/ }).first()
    t.ok('AC-18: policy=error offers a settings action', (await settingsLink.count()) > 0, policyText.slice(0, 300))
    const policyBadge = cardPolicy.locator('.skn_badge').first()
    t.eq('AC-18: policy=error badge is muted 需调整策略', [await policyBadge.getAttribute('class'), (await rawText(policyBadge)).trim()], ['skn_badge skn_badge-muted', '需调整策略'])
    await shot(page, outDir, 'subnav-03-conflict-policy-error')
    mocked = null
    await page.unroute(statePattern, handler)
    await refreshButton(root).click()
    await page.waitForTimeout(1200)
    await goConflicts()
    t.eq('AC-18: after restoring real state the quick-fix button is back', await quickFixButton(root, conflict.name).count(), 1)
  }

  // ── 4. settings mode read-only: health panel, sources draft, fields, guard ─
  const writesBefore = session.diag.applyRequests
  await settingsTrigger(root).click()
  await page.waitForTimeout(700)
  t.eq('settings view opens', await settingsRoot(root).count(), 1)
  t.eq('settings mode hides page tabs', await root.locator('[role="tab"]').count(), 0)
  t.eq('settings mode hides the subnav', await root.locator('[data-skn-subnav]').count(), 0)
  const health = healthPanel(root)
  t.eq('health panel renders in settings', await health.count(), 1)
  const healthText = await rawText(health)
  t.ok('health panel localizes the skipped-skill error', /无法读取|读取失败|技能文件|跳过|忽略|未能读取/.test(healthText), healthText.slice(0, 400))
  t.includes('health panel shows the offending path', healthText, 'openclaw-imports/self-improving/SKILL.md')
  t.ok('health panel offers a copy-path action', (await health.getByRole('button', { name: /复制路径|Copy path/i }).count()) > 0 || (await health.locator('button').filter({ hasText: /复制/ }).count()) > 0, healthText.slice(0, 400))
  const rawDetails = health.locator('details')
  t.ok('health panel folds raw detail in <details>', (await rawDetails.count()) >= 1, healthText.slice(0, 400))
  if ((await rawDetails.count()) > 0) {
    const firstDetails = rawDetails.first()
    const summary = firstDetails.locator('summary').first()
    t.ok('raw details summary reads 原始信息', /原始信息/.test(await rawText(summary)), await rawText(summary))
    await summary.click()
    await page.waitForTimeout(350)
    const rawTextValue = await rawText(firstDetails)
    t.includes('raw details reveal the original host message', rawTextValue, 'skipped unreadable or invalid skill file')
    await summary.click()
    await page.waitForTimeout(200)
  }
  const missingRoot = (state.roots || []).some((entry) => entry.exists === false)
  if (!missingRoot) {
    t.ok('health panel lists no missing source (none in state)', true)
  } else {
    t.ok('health panel lists the missing source directory', /来源目录不存在/.test(healthText), healthText.slice(0, 400))
  }
  await shot(page, outDir, 'subnav-04-settings-health')

  // sources editor: draft-only reorder + validation + cancel
  const rootsNow = (state.config && state.config.roots) || []
  t.eq('sources editor lists every configured root', await sourceRows(root).count(), rootsNow.length)
  t.eq('draft order matches config.roots', await draftPaths(root), rootsNow)
  const firstPath = rootsNow[0]
  const downFirst = root.getByRole('button', { name: '下移来源目录 ' + firstPath })
  const upFirst = root.getByRole('button', { name: '上移来源目录 ' + firstPath })
  t.ok('source buttons carry path-based aria-labels', (await downFirst.count()) === 1 && (await upFirst.count()) === 1)
  t.eq('first row up is aria-disabled', await upFirst.getAttribute('aria-disabled'), 'true')
  await downFirst.click()
  await page.waitForTimeout(450)
  t.eq('moving a source down only changes the draft', await draftPaths(root), [rootsNow[1], rootsNow[0]].concat(rootsNow.slice(2)))
  const addInput = sourceAddInput(root)
  const addBtn = sourceAddButton(root)
  await addInput.fill('not/absolute')
  await addBtn.click()
  await page.waitForTimeout(400)
  const draftErr = await readDraft(root)
  t.ok('relative source path is rejected inline without writing', draftErr.alerts.some((text) => /绝对路径|absolute|无效|必须/.test(text)) || /绝对路径|absolute/.test(draftErr.text), JSON.stringify(draftErr.alerts))
  t.eq('invalid path is not appended to the draft', await sourceRows(root).count(), rootsNow.length)
  await sourcesCancel(root).click()
  await page.waitForTimeout(450)
  t.eq('取消 restores the configured order', await draftPaths(root), rootsNow)

  // unchanged blur on maxDepth sends zero writes
  const maxDepth = configField(root, 'maxDepth')
  t.eq('maxDepth field renders', await maxDepth.count(), 1)
  await maxDepth.focus()
  await maxDepth.blur()
  await page.waitForTimeout(500)
  t.eq('unchanged blur on maxDepth sends zero /apply requests', session.diag.applyRequests, writesBefore)

  // all settings fields present, advanced collapsed, 9 restore buttons
  for (const key of CONFIG_KEYS.filter((k) => k !== 'roots')) {
    t.ok('settings field exists: ' + key, (await configField(root, key).count()) === 1)
  }
  t.eq('entry-mode field exists in settings only', await root.locator('#skill-mcp-panel-entry-mode').count(), 1)
  const advanced = root.locator('[data-skn-advanced]').first()
  t.eq('advanced section renders', await advanced.count(), 1)
  const advOpen = await advanced.evaluate((el) => (el.tagName === 'DETAILS' ? el.open : el.querySelector('details')?.open ?? el.getAttribute('aria-expanded') === 'true'))
  t.eq('advanced options are collapsed by default', advOpen, false)
  const advSummary = advanced.locator('summary').first()
  if ((await advSummary.count()) > 0) await advSummary.click()
  else await advanced.locator('button[aria-expanded]').first().click()
  await page.waitForTimeout(400)
  const resetKeys = await root.locator('[data-skn-reset]').evaluateAll((els) => els.map((el) => el.getAttribute('data-skn-reset')).sort())
  t.eq('exactly 9 restore-default buttons (no roots)', resetKeys, ['duplicatePolicy', 'includeFlatRootFiles', 'includeHidden', 'maxDepth', 'providerName', 'rank', 'watch', 'watchDebounceMs', 'writeAccess'])
  t.eq('roots has no restore-default button', await root.locator('[data-skn-reset="roots"]').count(), 0)

  // unsaved guard: dirty draft persists across leaving settings + trigger marker
  await root.getByRole('button', { name: '下移来源目录 ' + firstPath }).click()
  await page.waitForTimeout(450)
  await settingsBack(root).click()
  await page.waitForTimeout(700)
  t.eq('back returns to the skills list', await settingsRoot(root).count(), 0)
  const triggerAria = await settingsTrigger(root).getAttribute('aria-label')
  t.ok('settings trigger shows a dirty marker/aria-label after leaving a dirty draft', /未保存|unsaved/i.test(String(triggerAria || '')), 'aria-label=' + triggerAria)
  await settingsTrigger(root).click()
  await page.waitForTimeout(650)
  t.eq('dirty draft survives leaving and reopening settings', await draftPaths(root), [rootsNow[1], rootsNow[0]].concat(rootsNow.slice(2)))
  await sourcesCancel(root).click().catch(() => {})
  await page.waitForTimeout(350)
  await settingsBack(root).click()
  await page.waitForTimeout(650)
  t.eq('focus returns to the 来源与设置 trigger', (await getFocus(page))?.id, 'skn-settings-trigger')
  const triggerAria2 = await settingsTrigger(root).getAttribute('aria-label')
  t.ok('cancel clears the dirty marker', !/未保存|unsaved/i.test(String(triggerAria2 || '')), 'aria-label=' + triggerAria2)

  // ── 4b. AC-16 read-only state (mock): no writable controls, 0 writes, browsing ok
  {
    const readonlyState = JSON.parse(JSON.stringify(state))
    readonlyState.writable = false
    const statePattern = '**/skill-mcp-panel/state'
    let roMocked = null
    const roHandler = async (route) => {
      if (route.request().method() === 'GET' && roMocked) await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(roMocked) })
      else await route.continue()
    }
    await page.route(statePattern, roHandler)
    roMocked = readonlyState
    const baseApplies = session.diag.applyRequests
    if ((await root.locator('[data-skn-skills-table]').count()) === 0) {
      const skillsSub = subnavButton(root, 'skills')
      if ((await skillsSub.count()) > 0) {
        await skillsSub.click()
        await page.waitForTimeout(500)
      }
    }
    await refreshButton(root).click()
    await page.waitForTimeout(1200)
    const roText = await root.innerText()
    t.ok('AC-16: read-only banner explains browsing is allowed but writes are not', /只读|read.?only/i.test(roText) && /不能修改|不能更改|cannot (modify|change)|can view/i.test(roText), roText.slice(0, 300))
    const roSwitches = await root.locator('[data-skn-skills-table] [role="switch"]').evaluateAll((els) => els.map((el) => ({ disabled: el.disabled === true, ariaDisabled: el.getAttribute('aria-disabled'), label: el.getAttribute('aria-label') })))
    t.ok('AC-16: every skill switch is disabled in read-only mode', roSwitches.length > 0 && roSwitches.every((sw) => sw.disabled || sw.ariaDisabled === 'true'), JSON.stringify(roSwitches.slice(0, 3)))
    const roChecks = await root.locator('[data-skn-skills-table] input[type="checkbox"]').evaluateAll((els) => els.map((el) => el.disabled === true))
    t.ok('AC-16: row and select-all checkboxes are disabled in read-only mode', roChecks.length > 0 && roChecks.every(Boolean), 'count=' + roChecks.length)
    const roBoxes = await root.evaluate((node) => [...node.querySelectorAll('[data-skn-skills-table] .skn_checkHit')].slice(0, 3).map((label) => { const input = label.querySelector('input'); const box = label.querySelector('.skn_checkBox'); const cs = box ? getComputedStyle(box) : null; return { labelCursor: getComputedStyle(label).cursor, inputDisabled: !!input && input.disabled === true, boxOpacity: cs ? cs.opacity : null, cursor: cs ? cs.cursor : null } }))
    t.ok('AC-16: read-only checkboxes are faded (box opacity .5) with not-allowed cursor', roBoxes.length > 0 && roBoxes.every((b) => b.inputDisabled && b.boxOpacity === '0.5' && (b.labelCursor === 'not-allowed' || b.cursor === 'not-allowed')), JSON.stringify(roBoxes))
    const firstToggle = root.locator('[data-skn-skills-table] [data-skn-skill-toggle]').first()
    await firstToggle.click()
    await page.waitForTimeout(450)
    t.eq('AC-16: read-only mode still allows expanding a row', await root.locator('[data-skn-skill-detail]').count(), 1)
    t.ok('AC-16: expanded detail still exposes copy-path/copy-name controls', (await root.locator('[data-skn-skill-detail] button[aria-label*="复制"]').count()) >= 2, 'copyButtons=' + (await root.locator('[data-skn-skill-detail] button[aria-label*="复制"]').count()))
    await firstToggle.click()
    await page.waitForTimeout(300)
    t.eq('AC-16: read-only list interactions send no /apply request', session.diag.applyRequests, baseApplies)

    await settingsTrigger(root).click()
    await page.waitForTimeout(700)
    const roMaxDepth = configField(root, 'maxDepth')
    t.eq('AC-16: settings discovery field is disabled in read-only mode', await roMaxDepth.isDisabled(), true)
    const roEntry = root.locator('#skill-mcp-panel-entry-mode input[type="radio"]').first()
    t.eq('AC-16: settings entry-mode radios are disabled in read-only mode', await roEntry.isDisabled(), true)
    const roReset = root.locator('[data-skn-reset="includeHidden"]').first()
    t.ok('AC-16: restore-default button is disabled in read-only mode', (await roReset.isDisabled().catch(() => false)) || (await roReset.getAttribute('aria-disabled')) === 'true', 'disabled=' + (await roReset.isDisabled().catch(() => false)) + ' aria-disabled=' + (await roReset.getAttribute('aria-disabled')))
    const roRoots = (await draftPaths(root))
    const roDown = root.getByRole('button', { name: '下移来源目录 ' + roRoots[0] }).first()
    const roDownDisabled = (await roDown.isDisabled().catch(() => false)) || (await roDown.getAttribute('aria-disabled')) === 'true'
    t.ok('AC-16: source directory reordering is disabled in read-only mode', roDownDisabled, 'aria-disabled=' + (await roDown.getAttribute('aria-disabled')))
    const roMoveTexts = await root.locator('[data-skn-sources] [data-skn-source-row]').evaluateAll((rows) => rows.map((row) => [...row.querySelectorAll('button')].map((btn) => ({ label: btn.getAttribute('aria-label'), disabled: btn.disabled === true, ariaDisabled: btn.getAttribute('aria-disabled') }))))
    const roSourceButtonsDisabled = roMoveTexts.every((buttons) => buttons.every((btn) => btn.disabled || btn.ariaDisabled === 'true'))
    t.ok('AC-16: all source-row move/remove buttons are disabled in read-only mode', roSourceButtonsDisabled, JSON.stringify(roMoveTexts.slice(0, 1)))
    const roAddInput = sourceAddInput(root)
    const roAddBtn = sourceAddButton(root)
    t.eq('AC-16: source add input is disabled in read-only mode', await roAddInput.isDisabled(), true)
    t.ok('AC-16: source add button is disabled in read-only mode', (await roAddBtn.isDisabled().catch(() => false)) || (await roAddBtn.getAttribute('aria-disabled')) === 'true', 'aria-disabled=' + (await roAddBtn.getAttribute('aria-disabled')))
    const roSaveExists = await saveExists(root)
    const roSave = root.locator('[data-skn-sources-save]').first()
    const roSaveDisabled = !roSaveExists || (await roSave.isDisabled().catch(() => false)) || (await roSave.getAttribute('aria-disabled')) === 'true'
    t.ok('AC-16: sources editor cannot be saved in read-only mode', roSaveDisabled, 'saveBar=' + roSaveExists + ' aria-disabled=' + (roSaveExists ? await roSave.getAttribute('aria-disabled') : 'n/a'))
    await shot(page, outDir, 'subnav-05-readonly')
    // read-only conflict quick-fix must not be usable (still browsable)
    await settingsBack(root).click()
    await page.waitForTimeout(600)
    const cfSub = subnavButton(root, 'conflicts')
    if ((await cfSub.count()) > 0) {
      await cfSub.click()
      await page.waitForTimeout(600)
    }
    const roConflict = state.conflicts && state.conflicts[0]
    t.ok('AC-16: read-only conflicts view remains browsable', !roConflict || (await root.locator('[data-skn-conflict]').count()) >= 1, 'cards=' + (await root.locator('[data-skn-conflict]').count()))
    const roFix = await root.locator('[data-skn-conflict-use]').evaluateAll((els) => els.map((el) => ({ disabled: el.disabled === true, ariaDisabled: el.getAttribute('aria-disabled'), text: (el.innerText || '').trim() })))
    t.ok('AC-16: read-only conflict quick-fix buttons are absent or disabled', roFix.every((btn) => btn.disabled || btn.ariaDisabled === 'true'), JSON.stringify(roFix))
    t.eq('AC-16: read-only settings + conflicts send no /apply request', session.diag.applyRequests, baseApplies)
    await shot(page, outDir, 'subnav-06-readonly-conflicts')

    roMocked = null
    await page.unroute(statePattern, roHandler)
    await refreshButton(root).click()
    await page.waitForTimeout(1000)
    if (await settingsRoot(root).count()) await settingsBack(root).click().catch(() => {})
    await page.waitForTimeout(500)
    if ((await root.locator('[data-skn-skills-table]').count()) === 0) {
      const skillsSub = subnavButton(root, 'skills')
      if (await skillsSub.count()) await skillsSub.click()
      await page.waitForTimeout(500)
    }
    const restoredSwitch = root.locator('[data-skn-skills-table] [role="switch"]').first()
    t.ok('AC-16: real state restores writable skill switches', (await restoredSwitch.count()) === 1 && (await restoredSwitch.isDisabled().catch(() => true)) === false, 'count=' + (await restoredSwitch.count()) + ' disabled=' + (await restoredSwitch.isDisabled().catch(() => 'n/a')))
  }

  // ── 5. MCP tab regression: rows, expand tools, failure reason ─────────────
  await root.getByRole('tab', { name: /^MCP$/ }).first().click()
  await page.waitForTimeout(700)
  const servers = (state.mcp && state.mcp.servers) || []
  const mcpRows = root.locator('[data-skn-server]')
  t.eq('MCP rows count matches state', await mcpRows.count(), servers.length)
  const live = servers.find((s) => s.phase === 'active' && Array.isArray(s.tools) && s.tools.length > 0)
  if (live) {
    const row = mcpRows.filter({ hasText: live.serverName }).first()
    const expand = row.locator('button[aria-expanded]').first()
    await expand.click()
    await page.waitForTimeout(600)
    t.eq('MCP expand-details button reports aria-expanded=true', await expand.getAttribute('aria-expanded'), 'true')
    const rowText = await row.innerText()
    const firstTool = live.tools[0]
    const toolName = typeof firstTool === 'string' ? firstTool : firstTool.name
    t.includes('expanded MCP details list the tool ' + toolName, rowText, toolName)
    t.ok('expanded MCP details render a scrollable tool list', (await row.locator('.skn_toolList, [data-skn-tool-list]').count()) > 0)
    await expand.click()
    await page.waitForTimeout(350)
    t.eq('collapsing MCP details reports aria-expanded=false', await expand.getAttribute('aria-expanded'), 'false')
  }
  const broken = servers.find((s) => s.serverName === 'broken-fixture') || servers.find((s) => s.enabled && s.phase == null)
  if (broken) {
    const row = mcpRows.filter({ hasText: broken.serverName }).first()
    const rowText = await row.innerText()
    t.includes('failed MCP row is badged as a connection failure', rowText, '连接失败')
    t.ok('failed MCP row carries the last error text', /does not exist|not executable|不存在|ENOENT/i.test(rowText), rowText.replace(/\n/g, ' ').slice(0, 300))
  } else {
    t.skip('failed MCP row', 'no failed server in state')
  }
  t.notIncludes('MCP page has no new error bar (failure stays per row)', await root.innerText(), '无法读取 MCP 清单')

  // ── 6. MCP → 来源与设置 → 健康检查 → 查看冲突 / 查看未生效 (P1-1) ─────────
  {
    const mcpTab = root.getByRole('tab', { name: /^MCP$/ }).first()
    await mcpTab.click()
    await page.waitForTimeout(650)
    await settingsTrigger(root).click()
    await page.waitForTimeout(700)
    const hp = healthPanel(root)
    const conflictLink = hp.getByRole('button', { name: /查看\s*\d+\s*处同名冲突/ }).first()
    t.ok('P1-1: health panel offers 查看 N 处同名冲突 from the MCP page', (await conflictLink.count()) === 1, await rawText(hp))
    await conflictLink.click()
    await page.waitForTimeout(900)
    t.eq('P1-1: conflict link closes settings', await settingsRoot(root).count(), 0)
    const tabAfterConflict = await root.locator('[role="tab"][aria-selected="true"]').first().getAttribute('id').catch(() => '')
    t.eq('P1-1: conflict link falls back to the skills page from MCP', tabAfterConflict, 'skn-page-tab-skills')
    t.eq('P1-1: conflict link opens the conflicts subview', await subnavButton(root, 'conflicts').getAttribute('aria-current'), 'true')
    t.eq('P1-1: conflict link shows the conflicts list', await root.locator('[data-skn-conflicts-list]').count(), 1)
    t.ok('P1-1: conflict cards render after the MCP health link', (await root.locator('[data-skn-conflict]').count()) >= 1)
    await shot(page, outDir, 'subnav-07-mcp-health-conflicts')

    const ineffTarget = state.skills.find((s) => s.enabled === false)
    if (!ineffTarget) {
      t.skip('P1-1: 查看未生效 link', 'no disabled skill in state')
    } else {
      const statePattern = '**/skill-mcp-panel/state'
      let mockDoc = null
      const handler = async (route) => {
        if (route.request().method() === 'GET' && mockDoc) await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockDoc) })
        else await route.continue()
      }
      await page.route(statePattern, handler)
      const clone = JSON.parse(JSON.stringify(state))
      const row = clone.skills.find((s) => s.name === ineffTarget.name)
      row.effective = false
      mockDoc = clone
      await mcpTab.click()
      await page.waitForTimeout(650)
      await refreshButton(root).click()
      await page.waitForTimeout(1100)
      await settingsTrigger(root).click()
      await page.waitForTimeout(700)
      const hp2 = healthPanel(root)
      const ineffLink = hp2.getByRole('button', { name: /查看\s*1\s*个关闭未生效/ }).first()
      t.ok('P1-1: health panel offers 查看 1 个关闭未生效 from the MCP page (mock)', (await ineffLink.count()) === 1, await rawText(hp2))
      await ineffLink.click()
      await page.waitForTimeout(900)
      t.eq('P1-1: ineffective link closes settings', await settingsRoot(root).count(), 0)
      const tabAfterIneff = await root.locator('[role="tab"][aria-selected="true"]').first().getAttribute('id').catch(() => '')
      t.eq('P1-1: ineffective link falls back to the skills page from MCP', tabAfterIneff, 'skn-page-tab-skills')
      t.eq('P1-1: ineffective link activates the ineffective status filter', await root.locator('[data-skn-status="ineffective"]').first().getAttribute('aria-checked'), 'true')
      await waitFor(async () => (await root.locator('[data-skn-skills-table] [data-skn-skill]').count()) === 1, 3000)
      await page.waitForTimeout(300)
      const roww = root.locator('[data-skn-skills-table] [data-skn-skill]').first()
      t.eq('P1-1: ineffective filter renders the single ineffective skill', await roww.count(), 1)
      t.eq('P1-1: the rendered row is marked ineffective', await roww.getAttribute('data-skn-skill-state'), 'ineffective')
      t.eq('P1-1: the ineffective row matches the mocked skill', await roww.getAttribute('data-skn-skill'), ineffTarget.name)
      const healthAfterIneff = await readHealth(root)
      const mapsAfterIneff = Object.fromEntries(healthAfterIneff.map((entry) => [entry.key, parseCount(entry)]))
      t.eq('P1-1: health counts reflect the ineffective mock (all 206 / enabled 205 / off 0 / ineffective 1)', mapsAfterIneff, { all: 206, enabled: 205, disabled: 0, ineffective: 1 })
      await shot(page, outDir, 'subnav-08-mcp-health-ineffective')
      mockDoc = null
      await page.unroute(statePattern, handler)
      await refreshButton(root).click()
      await page.waitForTimeout(1000)
      const allRadio = root.locator('[data-skn-status="all"]').first()
      if (await allRadio.count()) {
        await allRadio.click()
        await page.waitForTimeout(500)
      }
    }
  }

  const diag = session.diag.summary()
  t.eq('no console errors in the new IA read-only case', diag.consoleErrors.length, 0, JSON.stringify(diag.consoleErrors))
  t.eq('no page errors in the new IA read-only case', diag.pageErrors.length, 0, JSON.stringify(diag.pageErrors))
  t.eq('no failed requests in the new IA read-only case', diag.failedRequests.length, 0, JSON.stringify(diag.failedRequests))
  t.eq('subnav/conflict/settings exploration sends no writes', diag.applyRequests, 0, JSON.stringify(diag.applyResponses))
  await shot(page, outDir, 'subnav-end')
}
