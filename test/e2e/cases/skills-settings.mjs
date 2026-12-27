import { openEntry, getFocus, shot, readState } from '../lib/harness.mjs'
import {
  isNewSkillsUi, gapLegacy, NEW_UI_SECTIONS, waitFor, searchInput, settingsTrigger, settingsBack,
  settingsRoot, sourceRows, sourceAddInput, sourceAddButton, sourcesSave, sourcesCancel, sourcesError,
  configField, rawText, healthPanel, refreshButton, noticeBar, noticeUndoButton, waitApply,
} from '../lib/skills.mjs'

export const meta = {
  id: 'skills-settings',
  title: 'Settings mode (oneshot): entry/back/focus, health panel, sources draft editor/validation/save/undo/failure/unsaved guard/drift banner, blur-no-write fields, advanced/reset, entry mode live',
  area: 'skills',
  mode: 'oneshot',
  write: true,
}

async function apiApply(ctx, ops) {
  const session = ctx.session
  const current = await readState(session)
  const revision = current.body && current.body.revision
  const response = await session.context.request.post(session.baseUrl + '/skill-mcp-panel/apply', {
    headers: { origin: session.baseUrl, 'content-type': 'application/json' },
    data: { revision, ops },
  })
  let body
  try { body = await response.json() } catch {}
  return { status: response.status(), body }
}

async function readDoc(ctx) {
  const res = await readState(ctx.session)
  return res.body || {}
}

async function waitNotice(root, pattern, timeoutMs = 5000) {
  return await waitFor(async () => {
    if ((await noticeBar(root).count()) === 0) return false
    const text = await rawText(noticeBar(root))
    return pattern.test(text) ? text : false
  }, timeoutMs)
}

function draftPaths(root) {
  return sourceRows(root).evaluateAll((els) => els.map((el) => el.getAttribute('data-skn-source-path') || (el.querySelector('code')?.innerText || '').trim()))
}

async function draftErrors(root) {
  return await root.evaluate((node) => {
    const scope = node.querySelector('[data-skn-sources]') || node
    const els = [...scope.querySelectorAll('[data-skn-sources-error], [role="alert"], [aria-invalid="true"]')]
    return els.filter((el) => {
      const r = el.getBoundingClientRect()
      return r.width > 0 && r.height > 0
    }).map((el) => (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 240))
  }).catch(() => [])
}

async function chooseEntryMode(root, value, labelRegex) {
  const field = root.locator('#skill-mcp-panel-entry-mode').first()
  const tag = await field.evaluate((el) => el.tagName)
  if (tag === 'SELECT') {
    await field.selectOption(value)
    return
  }
  const radio = field.locator('input[type="radio"][value="' + value + '"]').first()
  if ((await radio.count()) > 0) {
    // The input is controlled and its onChange awaits a config write; use click, not check(),
    // because check() asserts the DOM state synchronously after the click.
    await radio.click()
    return
  }
  const label = field.locator('label').filter({ hasText: labelRegex }).first()
  if ((await label.count()) > 0) {
    await label.click()
    return
  }
  const alt = root.locator('label').filter({ hasText: labelRegex }).first()
  await alt.click()
}

export async function run(ctx) {
  const { page, session, t, outDir } = ctx
  const initialRes = await readState(session)
  t.eq('GET /state answers 200', initialRes.status, 200)
  const initial = initialRes.body || {}
  const rootsA = initial.config.roots[0]
  const rootsB = initial.config.roots[1]
  const originalRoots = initial.config.roots.slice()
  const originalConfig = { maxDepth: initial.config.maxDepth, includeHidden: initial.config.includeHidden, includeFlatRootFiles: initial.config.includeFlatRootFiles, entryMode: initial.config.entryMode }
  const applyPattern = '**/skill-mcp-panel/apply'
  let activeMock = null
  const mockDispatcher = async (route) => {
    if (route.request().method() === 'POST' && activeMock) await activeMock(route)
    else await route.fallback()
  }
  await page.route(applyPattern, mockDispatcher)
  const setMock = (handler) => { activeMock = handler }
  const applyCount = () => session.diag.applyResponses.length

  const root = await openEntry(page, 'sidebar')
  await page.waitForTimeout(700)
  if (!(await isNewSkillsUi(page))) {
    gapLegacy(t, NEW_UI_SECTIONS)
    await shot(page, outDir, 'skills-settings-legacy-ui')
    return
  }

  try {
    // ── 1. enter settings mode: structure, hidden tabs/subnav, back focus ─────
    const trigger = settingsTrigger(root)
    t.ok('settings trigger is present in the header', (await trigger.count()) === 1)
    await trigger.click()
    await page.waitForTimeout(700)
    t.eq('settings view root renders', await settingsRoot(root).count(), 1)
    t.eq('page tabs are hidden in settings mode', await root.locator('[role="tab"]').count(), 0)
    t.eq('skills subnav is hidden in settings mode', await root.locator('[data-skn-subnav]').count(), 0)
    t.eq('back button renders in settings mode', await settingsBack(root).count(), 1)
    const settingsHeadings = await root.locator('h1, h2, h3').evaluateAll((els) => els.map((el) => ({ level: Number(el.tagName.slice(1)), text: (el.innerText || '').trim().slice(0, 40) })))
    t.ok('settings mode has an h2 来源与设置', settingsHeadings.some((h) => h.level === 2 && h.text.includes('来源与设置')), JSON.stringify(settingsHeadings))
    t.eq('settings mode has no h1', settingsHeadings.filter((h) => h.level === 1).length, 0)
    await shot(page, outDir, 'skills-settings-01-open')

    // health panel: conflict entry, no MCP error bar
    const health = healthPanel(root)
    t.eq('health panel renders', await health.count(), 1)
    const healthText = await rawText(health)
    t.includes('health panel reports the fixture conflict', healthText, '同名冲突')
    t.ok('health panel offers a conflict entry', /查看\s*\d+\s*处同名冲突|1\s*处同名冲突/.test(healthText), healthText.slice(0, 300))

    await settingsBack(root).click()
    await page.waitForTimeout(650)
    t.eq('back closes settings and returns to the skills list', await settingsRoot(root).count(), 0)
    t.ok('skills subnav is visible again after back', (await root.locator('[data-skn-subnav]').count()) > 0)
    t.eq('focus returns to the 来源与设置 trigger after back', (await getFocus(page))?.id, 'skn-settings-trigger')
    await settingsTrigger(root).click()
    await page.waitForTimeout(600)

    // ── 2. sources editor: read-only reorder + unsaved guard + cancel ─────────
    t.eq('sources editor lists the two source rows', await sourceRows(root).count(), originalRoots.length)
    t.eq('initial draft order matches config.roots', await draftPaths(root), originalRoots)
    const upA = root.getByRole('button', { name: '上移来源目录 ' + rootsA })
    const downA = root.getByRole('button', { name: '下移来源目录 ' + rootsA })
    const removeA = root.getByRole('button', { name: '移除来源目录 ' + rootsA })
    t.ok('source row buttons carry path-based aria-labels', (await upA.count()) === 1 && (await downA.count()) === 1 && (await removeA.count()) === 1)
    t.eq('first row up button is aria-disabled', await upA.getAttribute('aria-disabled'), 'true')
    const beforeDraftWrites = applyCount()
    await downA.click()
    await page.waitForTimeout(500)
    t.eq('moving a source down only updates the draft order', await draftPaths(root), [rootsB, rootsA])
    t.eq('draft reordering sends zero /apply requests', applyCount(), beforeDraftWrites)
    const focusAfterDown = await page.evaluate(() => {
      const el = document.activeElement
      return { tag: el?.tagName || '', label: el?.getAttribute?.('aria-label') || '', text: (el?.innerText || '').trim().slice(0, 20), inSources: !!el?.closest?.('[data-skn-sources]'), id: el?.id || '' }
    })
    t.ok('moving a source down keeps focus inside the sources editor (not BODY)', focusAfterDown.tag !== 'BODY' && focusAfterDown.inSources === true, JSON.stringify(focusAfterDown))
    t.ok('save bar appears once the draft is dirty', (await sourcesSave(root).count()) === 1)
    await root.getByRole('button', { name: '上移来源目录 ' + rootsA }).click()
    await page.waitForTimeout(400)
    t.eq('moving a source back up restores the draft order', await draftPaths(root), [rootsA, rootsB])
    const focusAfterUp = await page.evaluate(() => {
      const el = document.activeElement
      return { tag: el?.tagName || '', label: el?.getAttribute?.('aria-label') || '', inSources: !!el?.closest?.('[data-skn-sources]'), id: el?.id || '' }
    })
    t.ok('moving a source up keeps focus inside the sources editor (not BODY)', focusAfterUp.tag !== 'BODY' && focusAfterUp.inSources === true, JSON.stringify(focusAfterUp))
    await root.getByRole('button', { name: '下移来源目录 ' + rootsA }).click()
    await page.waitForTimeout(400)

    // leave while dirty: draft retained, trigger shows unsaved marker
    await settingsBack(root).click()
    await page.waitForTimeout(700)
    const triggerAria = await settingsTrigger(root).getAttribute('aria-label')
    t.ok('settings trigger marks unsaved changes', /未保存|unsaved/i.test(String(triggerAria || '')), 'aria-label=' + triggerAria)
    const noticeDraft = await rawText(noticeBar(root)).catch(() => '')
    t.ok('leaving settings with a dirty draft keeps the user informed', /保留|未保存/.test(noticeDraft) || /未保存|unsaved/i.test(String(triggerAria || '')), noticeDraft || String(triggerAria))
    await settingsTrigger(root).click()
    await page.waitForTimeout(650)
    t.eq('reopening settings keeps the unsaved draft order', await draftPaths(root), [rootsB, rootsA])
    await sourcesCancel(root).click()
    await page.waitForTimeout(500)
    t.eq('取消 restores the server order', await draftPaths(root), originalRoots)
    t.eq('cancel sends zero /apply requests', applyCount(), beforeDraftWrites)
    await settingsBack(root).click()
    await page.waitForTimeout(600)
    const triggerAria2 = await settingsTrigger(root).getAttribute('aria-label')
    t.ok('cancel clears the unsaved marker', !/未保存|unsaved/i.test(String(triggerAria2 || '')), 'aria-label=' + triggerAria2)
    await settingsTrigger(root).click()
    await page.waitForTimeout(650)

    // ── 3. sources validation + add ──────────────────────────────────────────
    const addInput = sourceAddInput(root)
    const addBtn = sourceAddButton(root)
    t.ok('source add input and button render', (await addInput.count()) === 1 && (await addBtn.count()) === 1)
    const writesBeforeValidation = applyCount()
    await addInput.fill('relative/not-absolute')
    await addBtn.click()
    await page.waitForTimeout(400)
    const errRelative = await draftErrors(root)
    t.ok('relative source path is rejected inline', errRelative.length > 0 && /绝对路径|absolute/i.test(errRelative.join(' ')), JSON.stringify(errRelative))
    t.eq('invalid relative path is not appended', await sourceRows(root).count(), originalRoots.length)
    await addInput.fill('')
    await addBtn.click()
    await page.waitForTimeout(350)
    const errEmpty = await draftErrors(root)
    t.ok('empty source path is rejected inline', errEmpty.length > 0, JSON.stringify(errEmpty))
    await addInput.fill(rootsA)
    await addBtn.click()
    await page.waitForTimeout(400)
    const errDup = await draftErrors(root)
    t.ok('duplicate source path is rejected inline', errDup.length > 0 && /重复|duplicate|已存在|已在列表/i.test(errDup.join(' ')), JSON.stringify(errDup))
    t.eq('duplicate path is not appended', await sourceRows(root).count(), originalRoots.length)
    const newRoot = '/tmp/qa-skills-settings-new-root'
    await addInput.fill(newRoot)
    await addBtn.click()
    await page.waitForTimeout(450)
    t.eq('valid absolute path is appended to the draft', await draftPaths(root), [rootsA, rootsB, newRoot])
    t.eq('adding a source sends zero /apply requests', applyCount(), writesBeforeValidation)
    t.eq('valid add clears the input', await addInput.inputValue(), '')

    // ── 4. save sources, notice + undo ───────────────────────────────────────
    let beforeApply = applyCount()
    await Promise.all([waitApply(page, 200), sourcesSave(root).click()])
    await page.waitForTimeout(1100)
    const afterSave = await readDoc(ctx)
    t.eq('保存来源目录 persists the new roots order', afterSave.config.roots, [rootsA, rootsB, newRoot])
    const saveNotice = await waitNotice(root, /来源目录已保存/)
    t.ok('sources save notices 来源目录已保存', !!saveNotice, saveNotice || (await rawText(noticeBar(root))))
    t.eq('sources save notice offers undo', (await noticeUndoButton(root).count()), 1)
    await shot(page, outDir, 'skills-settings-02-sources-saved')
    await Promise.all([waitApply(page, 200), noticeUndoButton(root).click()])
    await page.waitForTimeout(1100)
    const afterUndo = await readDoc(ctx)
    t.eq('undoing the sources save restores the previous roots', afterUndo.config.roots, originalRoots)
    const undoNotice = await waitNotice(root, /已撤销/)
    t.ok('sources undo notices 已撤销', !!undoNotice, undoNotice || (await rawText(noticeBar(root))))
    t.eq('draft returns to the restored server roots', await draftPaths(root), originalRoots)

    // ── 5. save failure keeps the draft + shows a retryable error ─────────────
    const currentDoc = await readDoc(ctx)
    await root.getByRole('button', { name: '移除来源目录 ' + rootsB }).click()
    await page.waitForTimeout(450)
    t.eq('removing a source updates the draft only', await draftPaths(root), [rootsA])
    const focusAfterRemove = await page.evaluate(() => {
      const el = document.activeElement
      return { tag: el?.tagName || '', id: el?.id || '', inSources: !!el?.closest?.('[data-skn-sources]'), isAdd: el?.id === 'skn-source-add-input' }
    })
    t.ok('removing a source moves focus to an adjacent row control or the add input (not BODY)', focusAfterRemove.tag !== 'BODY' && (focusAfterRemove.inSources || focusAfterRemove.isAdd), JSON.stringify(focusAfterRemove))
    const draftDoc = await readDoc(ctx)
    setMock(async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ results: [{ kind: 'config.set', ok: false, status: 'refused', detail: 'Refused: simulated QA save failure' }], state: draftDoc }),
      })
    })
    beforeApply = applyCount()
    await sourcesSave(root).click()
    await page.waitForTimeout(1200)
    setMock(null)
    const errSave = await draftErrors(root)
    t.ok('failed save shows a readable error', errSave.length > 0 && /保存失败|修改已保留|simulated QA|Refused/i.test(errSave.join(' ')), JSON.stringify(errSave))
    t.eq('failed save keeps the draft', await draftPaths(root), [rootsA])
    const afterFailDoc = await readDoc(ctx)
    t.eq('failed save leaves the server roots unchanged', afterFailDoc.config.roots, originalRoots)
    await Promise.all([waitApply(page, 200), sourcesSave(root).click()])
    await page.waitForTimeout(1200)
    t.eq('retrying the save succeeds', (await readDoc(ctx)).config.roots, [rootsA])
    await Promise.all([waitApply(page, 200), noticeUndoButton(root).click()])
    await page.waitForTimeout(1200)
    t.eq('undo after retry restores the original roots', (await readDoc(ctx)).config.roots, originalRoots)

    // ── 5b. leaving with a dirty draft must not keep the previous undo action (P1) ─
    await root.getByRole('button', { name: '下移来源目录 ' + rootsA }).click()
    await page.waitForTimeout(450)
    t.eq('reorder to [B, A] before saving', await draftPaths(root), [rootsB, rootsA])
    await Promise.all([waitApply(page, 200), sourcesSave(root).click()])
    await page.waitForTimeout(1200)
    t.eq('saving the reordered roots persists [B, A]', (await readDoc(ctx)).config.roots, [rootsB, rootsA])
    const savedNotice = await waitNotice(root, /来源目录已保存/)
    t.ok('saved roots notice offers undo before leaving', !!savedNotice && (await noticeUndoButton(root).count()) === 1, savedNotice || '')
    await root.getByRole('button', { name: '下移来源目录 ' + rootsB }).click()
    await page.waitForTimeout(450)
    t.eq('new dirty draft after the save is [A, B]', await draftPaths(root), [rootsA, rootsB])
    await settingsBack(root).click()
    await page.waitForTimeout(800)
    const keptNotice = await waitNotice(root, /保留|未保存/)
    t.ok('leaving settings with a dirty draft shows the draft-kept notice', !!keptNotice, keptNotice || (await rawText(noticeBar(root))))
    t.eq('draft-kept notice does not carry 撤销 from the previous write', await noticeUndoButton(root).count(), 0)
    const keptTriggerAria = await settingsTrigger(root).getAttribute('aria-label')
    t.ok('trigger still marks the unsaved draft after leaving', /未保存|unsaved/i.test(String(keptTriggerAria || '')), 'aria-label=' + keptTriggerAria)
    await shot(page, outDir, 'skills-settings-03-draft-kept-no-undo')
    await settingsTrigger(root).click()
    await page.waitForTimeout(650)
    t.eq('dirty draft order survives the leave/reopen', await draftPaths(root), [rootsA, rootsB])
    await sourcesCancel(root).click()
    await page.waitForTimeout(450)
    t.eq('cancel returns to the saved [B, A] order', await draftPaths(root), [rootsB, rootsA])
    const restoreRoots = await apiApply(ctx, [{ kind: 'config.set', key: 'roots', value: originalRoots }])
    t.eq('API restores the original roots after the draft-kept scenario', [restoreRoots.status, restoreRoots.body?.results?.[0]?.status], [200, 'applied'])
    await refreshButton(root).click()
    await page.waitForTimeout(1000)
    t.eq('roots are back to the original order before drift tests', (await readDoc(ctx)).config.roots, originalRoots)

    // ── 6. server drift banner: reload vs keep ───────────────────────────────
    await refreshButton(root).click()
    await page.waitForTimeout(900)
    t.eq('draft is back to the server order before the drift test', await draftPaths(root), originalRoots)
    await root.getByRole('button', { name: '下移来源目录 ' + rootsA }).click()
    await page.waitForTimeout(400)
    const driftDraft = await draftPaths(root)
    t.eq('drift test starts from a dirty draft', driftDraft, [rootsB, rootsA])
    const ext1 = await apiApply(ctx, [{ kind: 'config.set', key: 'roots', value: [rootsB, rootsA] }])
    t.eq('external roots change accepted by the server', [ext1.status, ext1.body?.results?.[0]?.status], [200, 'applied'])
    await refreshButton(root).click()
    await page.waitForTimeout(1200)
    const driftBanner = root.locator('[data-skn-sources-server-changed]')
    t.eq('server-drift banner appears after an external roots change', await driftBanner.count(), 1)
    t.ok('server-drift banner explains the situation', /别处更新|server|changed|已在别处/i.test(await rawText(driftBanner)), await rawText(driftBanner))
    const reloadBtn = root.locator('[data-skn-sources-reload]').first()
    const keepBtn = root.locator('[data-skn-sources-keep]').first()
    t.ok('drift banner offers 重新载入 and 保留我的修改', (await reloadBtn.count()) === 1 && (await keepBtn.count()) === 1)
    const writesBeforeDrift = applyCount()
    await reloadBtn.click()
    await page.waitForTimeout(500)
    t.eq('重新载入 replaces the draft with the server order', await draftPaths(root), [rootsB, rootsA])
    t.eq('重新载入 sends zero /apply requests', applyCount(), writesBeforeDrift)
    t.eq('重新载入 clears the drift banner', await root.locator('[data-skn-sources-server-changed]').count(), 0)
    // second drift: keep my changes
    await root.getByRole('button', { name: '下移来源目录 ' + rootsB }).click()
    await page.waitForTimeout(400)
    t.eq('second drift draft order', await draftPaths(root), [rootsA, rootsB])
    const ext2 = await apiApply(ctx, [{ kind: 'config.set', key: 'roots', value: [rootsA, rootsB] }])
    t.eq('external roots change (second) accepted', [ext2.status, ext2.body?.results?.[0]?.status], [200, 'applied'])
    await refreshButton(root).click()
    await page.waitForTimeout(1200)
    t.eq('server-drift banner appears again', await root.locator('[data-skn-sources-server-changed]').count(), 1)
    await root.locator('[data-skn-sources-keep]').first().click()
    await page.waitForTimeout(450)
    t.eq('保留我的修改 keeps the draft', await draftPaths(root), [rootsA, rootsB])
    t.eq('保留我的修改 dismisses the banner', await root.locator('[data-skn-sources-server-changed]').count(), 0)
    await sourcesCancel(root).click().catch(() => {})
    await page.waitForTimeout(450)
    await refreshButton(root).click()
    await page.waitForTimeout(900)
    t.eq('roots are back to the original order after drift checks', (await readDoc(ctx)).config.roots, originalRoots)
    if (await sourcesCancel(root).count()) await sourcesCancel(root).click()
    await page.waitForTimeout(300)

    // ── 7. simple fields: unchanged blur = 0 writes; changed blur/Enter = 1 ──
    const maxDepth = configField(root, 'maxDepth')
    t.eq('maxDepth field renders with the current value', await maxDepth.inputValue(), String(initial.config.maxDepth))
    beforeApply = applyCount()
    await maxDepth.focus()
    await maxDepth.blur()
    await page.waitForTimeout(500)
    t.eq('unchanged blur on maxDepth sends zero /apply requests', applyCount(), beforeApply)
    await maxDepth.fill('5')
    await maxDepth.blur()
    await waitFor(() => applyCount() > beforeApply, 5000)
    await page.waitForTimeout(700)
    t.eq('changed blur on maxDepth persists via one config.set', (await readDoc(ctx)).config.maxDepth, 5)
    t.eq('changed blur on maxDepth sends one /apply', applyCount() - beforeApply, 1)
    await maxDepth.fill('4')
    await maxDepth.press('Enter')
    await waitFor(async () => (await readDoc(ctx)).config.maxDepth === 4, 5000)
    await page.waitForTimeout(600)
    t.eq('Enter commits the changed maxDepth', (await readDoc(ctx)).config.maxDepth, 4)
    beforeApply = applyCount()
    await maxDepth.fill('99')
    await maxDepth.blur()
    await page.waitForTimeout(600)
    t.eq('invalid maxDepth sends zero /apply requests', applyCount(), beforeApply)
    t.eq('invalid maxDepth does not change state', (await readDoc(ctx)).config.maxDepth, 4)
    const maxDepthValidity = await maxDepth.evaluate((el) => ({ invalid: el.getAttribute('aria-invalid'), valid: el.checkValidity(), described: el.getAttribute('aria-describedby') }))
    const maxDepthErrors = await draftErrors(root).catch(() => [])
    const maxDepthInline = await root.evaluate((node) => {
      const field = node.querySelector('#skill-mcp-panel-page-maxDepth')
      if (!field) return ''
      const container = field.closest('[data-skn-field], .skn_field, div')
      return (container?.innerText || '').slice(0, 200)
    })
    t.ok('invalid maxDepth shows an inline error or invalid state', Boolean(maxDepthValidity.invalid) || maxDepthValidity.valid === false || /1|12|范围|整数|无效/.test(maxDepthInline) || maxDepthErrors.length > 0, JSON.stringify({ maxDepthValidity, maxDepthInline, maxDepthErrors }))
    await maxDepth.fill('4')
    await maxDepth.blur()
    await page.waitForTimeout(500)
    t.eq('restoring maxDepth to the current value sends no write', applyCount(), beforeApply)

    // checkbox immediate write
    const includeHidden = configField(root, 'includeHidden')
    t.eq('includeHidden checkbox starts unchecked', await includeHidden.isChecked(), false)
    beforeApply = applyCount()
    await includeHidden.click()
    await waitFor(async () => (await readDoc(ctx)).config.includeHidden === true, 5000)
    await page.waitForTimeout(700)
    t.eq('toggling includeHidden persists immediately', (await readDoc(ctx)).config.includeHidden, true)
    t.eq('toggling includeHidden sends one /apply', applyCount() - beforeApply, 1)
    await includeHidden.click()
    await waitFor(async () => (await readDoc(ctx)).config.includeHidden === false, 5000)
    await page.waitForTimeout(600)
    t.eq('toggling includeHidden back persists false', (await readDoc(ctx)).config.includeHidden, false)

    // advanced details + reset buttons
    const advanced = root.locator('[data-skn-advanced]').first()
    t.eq('advanced section renders', await advanced.count(), 1)
    const advTag = await advanced.evaluate((el) => el.tagName)
    const advOpenBefore = await advanced.evaluate((el) => (el.tagName === 'DETAILS' ? el.open : el.querySelector('details')?.open ?? el.getAttribute('aria-expanded') === 'true'))
    t.ok('advanced section is collapsed by default', advOpenBefore === false, 'tag=' + advTag + ' open=' + advOpenBefore)
    const advSummary = advanced.locator('summary').first()
    if ((await advSummary.count()) > 0) await advSummary.click()
    else await advanced.locator('button[aria-expanded]').first().click()
    await page.waitForTimeout(450)
    const advOpenAfter = await advanced.evaluate((el) => (el.tagName === 'DETAILS' ? el.open : el.querySelector('details')?.open ?? el.getAttribute('aria-expanded') === 'true'))
    t.eq('advanced section opens on click', advOpenAfter, true)
    const resetKeys = await root.locator('[data-skn-reset]').evaluateAll((els) => els.map((el) => el.getAttribute('data-skn-reset')).sort())
    t.eq('exactly the 9 non-roots fields expose restore-default buttons', resetKeys, ['duplicatePolicy', 'includeFlatRootFiles', 'includeHidden', 'maxDepth', 'providerName', 'rank', 'watch', 'watchDebounceMs', 'writeAccess'])
    t.eq('roots has no restore-default button', await root.locator('[data-skn-reset="roots"]').count(), 0)
    // explicit reset click writes config.unset once
    beforeApply = applyCount()
    await root.locator('[data-skn-reset="includeHidden"]').click()
    await waitFor(() => applyCount() > beforeApply, 5000)
    await page.waitForTimeout(700)
    t.ok('explicit reset sends config.unset for includeHidden', session.diag.applyResponses.length > beforeApply && (await readDoc(ctx)).config.includeHidden !== true)
    const resetOpsCaptured = await readDoc(ctx)
    t.eq('reset did not re-enable includeHidden', resetOpsCaptured.config.includeHidden === true, false)

    // ── 8. entry mode: radiogroup, immediate config.set, sidebar unmount/mount ─
    const modeField = root.locator('#skill-mcp-panel-entry-mode').first()
    t.eq('entry mode field renders in settings', await modeField.count(), 1)
    beforeApply = applyCount()
    await chooseEntryMode(root, 'settings', /仅插件页/)
    await waitFor(async () => (await readDoc(ctx)).config.entryMode === 'settings', 5000)
    await page.waitForTimeout(900)
    t.eq('choosing 仅插件页 persists entryMode=settings', (await readDoc(ctx)).config.entryMode, 'settings')
    t.eq('entry mode change sends one /apply', applyCount() - beforeApply, 1)
    const sidebarGone = await waitFor(async () => (await page.locator('button[aria-label="技能与 MCP"], button[aria-label="Skills & MCP"]').count()) === 0, 3500)
    t.ok('sidebar entry unmounts immediately after choosing 仅插件页', !!sidebarGone, 'sidebar buttons=' + (await page.locator('button[aria-label="技能与 MCP"], button[aria-label="Skills & MCP"]').count()))
    await shot(page, outDir, 'skills-settings-03-entry-settings-mode')
    // restore through the UI; if the panel was closed, reopen via plugins tab
    let settingsVisible = (await settingsRoot(root).count()) > 0 && (await root.isVisible().catch(() => false))
    if (!settingsVisible) {
      const root2 = await openEntry(page, 'pluginsTab')
      await settingsTrigger(root2).click()
      await page.waitForTimeout(650)
      await chooseEntryMode(root2, 'sidebar', /侧边栏/)
    } else {
      await chooseEntryMode(root, 'sidebar', /侧边栏/)
    }
    await waitFor(async () => (await readDoc(ctx)).config.entryMode === 'sidebar', 5000)
    await page.waitForTimeout(900)
    t.eq('choosing 侧边栏 restores entryMode=sidebar', (await readDoc(ctx)).config.entryMode, 'sidebar')
    const sidebarBack = await waitFor(async () => (await page.locator('button[aria-label="技能与 MCP"], button[aria-label="Skills & MCP"]').count()) > 0, 3500)
    t.ok('sidebar entry mounts immediately after restoring 侧边栏', !!sidebarBack)

    // ── 9. diagnostics ────────────────────────────────────────────────────────
    const diag = session.diag.summary()
    t.eq('no page errors during skills-settings', diag.pageErrors.length, 0, JSON.stringify(diag.pageErrors))
    t.eq('no failed requests during skills-settings', diag.failedRequests.length, 0, JSON.stringify(diag.failedRequests))
    if (diag.consoleErrors.length > 0) t.note('console errors during skills-settings: ' + JSON.stringify(diag.consoleErrors).slice(0, 300), '')
    t.skip('AC-23 beforeunload guard', 'beforeunload prompt is unit-tested; triggering a real navigation would discard the isolated session')
  } finally {
    setMock(null)
    try { await page.unroute(applyPattern, mockDispatcher) } catch {}
    try {
      const current = await readDoc(ctx)
      const rootsNow = (current.config && current.config.roots) || []
      if (JSON.stringify(rootsNow) !== JSON.stringify(originalRoots)) {
        await apiApply(ctx, [{ kind: 'config.set', key: 'roots', value: originalRoots }])
      }
      const cfg = current.config || {}
      if (cfg.entryMode !== originalConfig.entryMode) await apiApply(ctx, [{ kind: 'config.set', key: 'entryMode', value: originalConfig.entryMode }])
      if (cfg.maxDepth !== originalConfig.maxDepth) await apiApply(ctx, [{ kind: 'config.set', key: 'maxDepth', value: originalConfig.maxDepth }])
      if (cfg.includeHidden !== originalConfig.includeHidden) await apiApply(ctx, [{ kind: 'config.set', key: 'includeHidden', value: originalConfig.includeHidden }])
      if (cfg.includeFlatRootFiles !== originalConfig.includeFlatRootFiles) await apiApply(ctx, [{ kind: 'config.set', key: 'includeFlatRootFiles', value: originalConfig.includeFlatRootFiles }])
    } catch {}
  }
}
