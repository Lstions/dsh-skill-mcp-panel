import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { openEntry, getFocus, shot, readState } from '../lib/harness.mjs'
import {
  isNewSkillsUi, gapLegacy, NEW_UI_SECTIONS, waitFor, waitRows, skRows, rowNames, findRow,
  searchInput, rowCheckbox, bulkBar, bulkConfirm, bulkEnableButton, bulkDisableButton,
  bulkClearButton, bulkConfirmButton, bulkCancelButton, noticeBar, noticeUndoButton,
  noticeDismissButton, refreshButton, settingsRoot, skillToggleButton, rawText,
  quickFixButton, conflictCard, conflictPreview, subnavButton, waitApply,
} from '../lib/skills.mjs'

export const meta = {
  id: 'skills-write',
  title: 'Skills workbench writes (oneshot): single toggle focus/undo/dismiss, bulk close confirm+undo, enable without confirm, partial failure keeps selection, applied ineffective, network unknown, conflict quick-fix + undo',
  area: 'skills',
  mode: 'oneshot',
  write: true,
}

const QA_ROOT_NAME = 'qa-bulk'
const QA_NAMES = ['qa-bulk-1', 'qa-bulk-2', 'qa-bulk-3', 'qa-bulk-4', 'qa-bulk-5']

function switchByName(root, name) {
  return root.locator('[role="switch"][aria-label*="' + name + '"]').first()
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

function qaSkillMd(name) {
  return ['---', 'name: ' + name, 'description: QA bulk fixture ' + name + ' created by skills-write E2E; safe to remove.', '---', '', '# ' + name, '', 'Fixture content.'].join('\n') + '\n'
}

function cloneState(doc) {
  return JSON.parse(JSON.stringify(doc))
}

function modifiedDoc(doc, updates) {
  const next = cloneState(doc)
  next.revision = (Number(doc.revision) || 0) + 1
  for (const name of Object.keys(updates)) {
    const row = next.skills.find((skill) => skill.name === name)
    if (row) Object.assign(row, updates[name])
  }
  return next
}

export async function run(ctx) {
  const { page, session, t, outDir } = ctx
  const initial = await readState(session)
  t.eq('GET /state answers 200', initial.status, 200)
  const doc0 = initial.body || {}
  const originalRoots = Array.isArray(doc0.config && doc0.config.roots) ? doc0.config.roots.slice() : []
  const qaDir = join(ctx.oneshot.fixtures, QA_ROOT_NAME)
  const applyPattern = '**/skill-mcp-panel/apply'
  const sent = []
  const recorder = async (route) => {
    if (route.request().method() === 'POST') {
      try { sent.push(route.request().postDataJSON()) } catch { sent.push({ raw: route.request().postData() }) }
    }
    await route.continue()
  }
  let activeMock = null
  const mockDispatcher = async (route) => {
    if (route.request().method() === 'POST' && activeMock) await activeMock(route)
    else await route.fallback()
  }
  await page.route(applyPattern, recorder)
  await page.route(applyPattern, mockDispatcher)
  const setMock = (handler) => { activeMock = handler }
  const lastOps = () => (sent.length > 0 && sent[sent.length - 1] && Array.isArray(sent[sent.length - 1].ops)) ? sent[sent.length - 1].ops : []
  const resetSent = () => { sent.length = 0 }

  try {
    // Extra fixtures for bulk tests, in an isolated root that is removed afterwards.
    if (!existsSync(qaDir)) mkdirSync(qaDir, { recursive: true })
    for (const name of QA_NAMES) {
      mkdirSync(join(qaDir, name), { recursive: true })
      writeFileSync(join(qaDir, name, 'SKILL.md'), qaSkillMd(name))
    }
    const addRoot = await apiApply(ctx, [{ kind: 'config.set', key: 'roots', value: originalRoots.concat([qaDir]) }])
    t.eq('config.set roots adds the QA fixture root', [addRoot.status, addRoot.body?.results?.[0]?.status], [200, 'applied'])
    await waitFor(async () => {
      const doc = await readDoc(ctx)
      return QA_NAMES.every((name) => doc.skills.some((skill) => skill.name === name)) ? doc : false
    }, 6000)

    const root = await openEntry(page, 'sidebar')
    await page.waitForTimeout(700)
    if (!(await isNewSkillsUi(page))) {
      gapLegacy(t, NEW_UI_SECTIONS)
      await shot(page, outDir, 'skills-write-legacy-ui')
      return
    }
    const search = searchInput(root)

    // ── 1. single toggle: focus stays on switch, undo, notice dismiss ─────────
    const target = 'sandbox-only-b'
    await search.fill(target)
    await waitRows(root, 1)
    await page.waitForTimeout(300)
    resetSent()
    let sw = switchByName(root, target)
    t.ok('single toggle: target switch found', (await sw.count()) === 1)
    await sw.click()
    await waitFor(async () => (await readDoc(ctx)).skills.find((skill) => skill.name === target)?.enabled === false, 5000)
    await page.waitForTimeout(700)
    let doc = await readDoc(ctx)
    t.eq('single toggle: skill is disabled in state', doc.skills.find((skill) => skill.name === target)?.enabled, false)
    t.eq('single toggle: exactly one skill.toggle op was sent', lastOps().map((op) => ({ kind: op.kind, name: op.name, enabled: op.enabled })), [{ kind: 'skill.toggle', name: target, enabled: false }])
    const noticeOff = await waitNotice(root, /已关闭「sandbox-only-b」/)
    t.ok('single toggle: notice says 已关闭「sandbox-only-b」', !!noticeOff, noticeOff || '')
    const focusAfterToggle = await getFocus(page)
    t.ok('single toggle: focus stays on the switch, not BODY', focusAfterToggle && focusAfterToggle.role === 'switch' && String(focusAfterToggle.label || '').includes(target), JSON.stringify(focusAfterToggle))
    t.eq('single toggle: undo button is offered', (await noticeUndoButton(root).count()) === 1, true)
    const noticeRole = await noticeBar(root).getAttribute('role')
    t.ok('single toggle: success notice uses role=status', noticeRole === 'status', 'role=' + noticeRole)
    await shot(page, outDir, 'skills-write-01-toggle-off')

    resetSent()
    await noticeUndoButton(root).click()
    await waitFor(async () => (await readDoc(ctx)).skills.find((skill) => skill.name === target)?.enabled === true, 5000)
    await page.waitForTimeout(700)
    t.eq('undo restores the skill', (await readDoc(ctx)).skills.find((skill) => skill.name === target)?.enabled, true)
    t.eq('undo sent one reverse skill.toggle', lastOps().map((op) => ({ kind: op.kind, name: op.name, enabled: op.enabled })), [{ kind: 'skill.toggle', name: target, enabled: true }])
    const noticeUndone = await waitNotice(root, /已撤销/)
    t.ok('undo notices 已撤销', !!noticeUndone, noticeUndone || '')
    t.eq('undone notice offers no further undo', await noticeUndoButton(root).count(), 0)

    // A newer write replaces the previous undo target.
    resetSent()
    sw = switchByName(root, target)
    await sw.click()
    await waitFor(async () => (await readDoc(ctx)).skills.find((skill) => skill.name === target)?.enabled === false, 5000)
    await page.waitForTimeout(700)
    resetSent()
    sw = switchByName(root, target)
    await sw.click()
    await waitFor(async () => (await readDoc(ctx)).skills.find((skill) => skill.name === target)?.enabled === true, 5000)
    await page.waitForTimeout(700)
    const noticeOn = await waitNotice(root, /已启用「sandbox-only-b」/)
    t.ok('single toggle: enabling notices 已启用「sandbox-only-b」', !!noticeOn, noticeOn || '')
    resetSent()
    await noticeUndoButton(root).click()
    await page.waitForTimeout(900)
    t.eq('newest undo reverses the latest write (enable → disable)', (await readDoc(ctx)).skills.find((skill) => skill.name === target)?.enabled, false)
    t.eq('newest undo sent only the reverse of the latest write', lastOps().map((op) => ({ kind: op.kind, name: op.name, enabled: op.enabled })), [{ kind: 'skill.toggle', name: target, enabled: false }])

    // restore + dismiss notice without undoing
    resetSent()
    sw = switchByName(root, target)
    await sw.click()
    await waitFor(async () => (await readDoc(ctx)).skills.find((skill) => skill.name === target)?.enabled === true, 5000)
    await page.waitForTimeout(700)
    await waitNotice(root, /已启用「sandbox-only-b」/)
    const dismiss = noticeDismissButton(root)
    t.ok('notice exposes a dismiss button', (await dismiss.count()) === 1)
    if ((await dismiss.count()) > 0) {
      await dismiss.click()
      await page.waitForTimeout(500)
      t.eq('dismissing closes the notice', await noticeBar(root).count(), 0)
      t.eq('dismissing does not change the skill', (await readDoc(ctx)).skills.find((skill) => skill.name === target)?.enabled, true)
    }

    // ── 2. bulk close: inline confirm, Esc 0 writes, confirm 1 write, undo ────
    await search.fill('qa-bulk')
    await waitRows(root, QA_NAMES.length)
    await page.waitForTimeout(350)
    const closeNames = QA_NAMES.slice(0, 3)
    for (const name of closeNames) {
      const row = await findRow(root, name)
      await rowCheckbox(row).click()
    }
    await page.waitForTimeout(400)
    t.ok('bulk close: bulk bar shows 3 selected', /已选\s*3\s*\/\s*当前筛选\s*5/.test(await rawText(bulkBar(root))), await rawText(bulkBar(root)))
    resetSent()
    await bulkDisableButton(root).click()
    await page.waitForTimeout(350)
    t.eq('bulk close: first click only opens the confirmation', await bulkConfirm(root).count(), 1)
    t.eq('bulk close: opening confirmation sends no request', sent.length, 0)
    const focusInConfirm = await page.evaluate(() => !!document.activeElement && document.activeElement.hasAttribute('data-skn-bulk-cancel'))
    t.eq('bulk close: default focus is 取消', focusInConfirm, true)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(400)
    t.eq('bulk close: Esc closes the confirmation', await bulkConfirm(root).count(), 0)
    t.eq('bulk close: Esc sends no request', sent.length, 0)
    await bulkDisableButton(root).click()
    await page.waitForTimeout(350)
    resetSent()
    await bulkConfirmButton(root).click()
    await waitFor(async () => {
      const d = await readDoc(ctx)
      return closeNames.every((name) => d.skills.find((skill) => skill.name === name)?.enabled === false)
    }, 6000)
    await page.waitForTimeout(800)
    const bulkOps = lastOps()
    t.eq('bulk close: confirm sends exactly one skill.bulk op', bulkOps.length, 1)
    t.eq('bulk close: op targets the 3 selected enabled names with enabled=false', { kind: bulkOps[0]?.kind, enabled: bulkOps[0]?.enabled, names: (bulkOps[0]?.names || []).slice().sort() }, { kind: 'skill.bulk', enabled: false, names: closeNames.slice().sort() })
    t.eq('bulk close: selection is cleared after success', await bulkBar(root).count(), 0)
    const noticeBulk = await waitNotice(root, /已关闭\s*3\s*个技能/)
    t.ok('bulk close: notice reports 已关闭 3 个技能', !!noticeBulk, noticeBulk || '')
    t.eq('bulk close: notice offers undo', (await noticeUndoButton(root).count()) === 1, true)
    resetSent()
    await noticeUndoButton(root).click()
    await waitFor(async () => {
      const d = await readDoc(ctx)
      return closeNames.every((name) => d.skills.find((skill) => skill.name === name)?.enabled === true)
    }, 6000)
    await page.waitForTimeout(800)
    t.eq('bulk undo: one skill.bulk restores the previous enabled state', { kinds: lastOps().map((op) => op.kind), enabled: lastOps()[0]?.enabled, names: (lastOps()[0]?.names || []).slice().sort() }, { kinds: ['skill.bulk'], enabled: true, names: closeNames.slice().sort() })
    const noticeBulkUndone = await waitNotice(root, /已撤销/)
    t.ok('bulk undo: notice says 已撤销', !!noticeBulkUndone, noticeBulkUndone || '')

    // ── 3. bulk enable: no confirmation, only disabled names ──────────────────
    const enableNames = QA_NAMES.slice(3, 5)
    const preDisable = await apiApply(ctx, [{ kind: 'skill.bulk', names: enableNames, enabled: false }])
    t.eq('fixture setup: two QA skills disabled via API', preDisable.status, 200)
    await refreshButton(root).click()
    await page.waitForTimeout(1100)
    await search.fill('qa-bulk')
    await waitRows(root, QA_NAMES.length)
    for (const name of enableNames) {
      const row = await findRow(root, name)
      await rowCheckbox(row).click()
    }
    await page.waitForTimeout(400)
    t.eq('bulk enable: no confirmation bar before clicking', await bulkConfirm(root).count(), 0)
    resetSent()
    const [enableResp] = await Promise.all([
      waitApply(page, 200),
      bulkEnableButton(root).click(),
    ])
    t.eq('bulk enable: click answers 200 directly', enableResp.status(), 200)
    await waitFor(async () => {
      const d = await readDoc(ctx)
      return enableNames.every((name) => d.skills.find((skill) => skill.name === name)?.enabled === true)
    }, 6000)
    await page.waitForTimeout(700)
    t.eq('bulk enable: exactly one skill.bulk op targets only currently-disabled names', { kind: lastOps()[0]?.kind, enabled: lastOps()[0]?.enabled, names: (lastOps()[0]?.names || []).slice().sort() }, { kind: 'skill.bulk', enabled: true, names: enableNames.slice().sort() })
    const noticeEnable = await waitNotice(root, /已启用\s*2\s*个技能/)
    t.ok('bulk enable: notice reports 已启用 2 个技能', !!noticeEnable, noticeEnable || '')
    t.eq('bulk enable: selection clears after success', await bulkBar(root).count(), 0)

    // ── 4. partial failure (mock): failed names stay selected, applied removed ─
    await search.fill('qa-bulk')
    await waitRows(root, QA_NAMES.length)
    await page.locator('[data-skn-select-all]').click()
    await page.waitForTimeout(450)
    t.ok('partial mock: all 5 QA skills selected', /已选\s*5\s*\/\s*当前筛选\s*5/.test(await rawText(bulkBar(root))), await rawText(bulkBar(root)))
    const docBeforePartial = await readDoc(ctx)
    const refusedNames = QA_NAMES.slice(0, 2)
    const appliedNames = QA_NAMES.slice(2, 5)
    const partialUpdates = {}
    for (const name of appliedNames) partialUpdates[name] = { enabled: false, modelInvocable: false, userInvocable: false, effective: true }
    const partialDoc = modifiedDoc(docBeforePartial, partialUpdates)
    const partialResults = QA_NAMES.map((name) => refusedNames.includes(name)
      ? { kind: 'skill.bulk', ok: false, status: 'refused', detail: 'Refused: simulated QA permission denied', detailCode: 'generic', target: name }
      : { kind: 'skill.bulk', ok: true, status: 'applied', detail: '', target: name })
    setMock(async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: partialResults, state: partialDoc }) })
    })
    await bulkDisableButton(root).click()
    await page.waitForTimeout(300)
    resetSent()
    const [partialResp] = await Promise.all([
      waitApply(page, 200),
      bulkConfirmButton(root).click(),
    ])
    t.eq('partial mock: mocked apply answers 200', partialResp.status(), 200)
    await page.waitForTimeout(900)
    const partialNotice = await waitNotice(root, /已(关闭|处理).*3.*2.*失败|已关闭\s*3\s*个，\s*2\s*个失败/)
    t.ok('partial mock: notice reports 3 processed and 2 failed', !!partialNotice, partialNotice || (await rawText(noticeBar(root))))
    const partialNoticeText = await rawText(noticeBar(root))
    const partialDetail = await noticeBar(root).locator('details code').first().textContent().catch(() => '')
    t.ok('partial mock: notice carries the first failure reason (expanded details)', /permission denied|Refused|拒绝/.test(String(partialDetail || '')), JSON.stringify({ text: partialNoticeText.slice(0, 200), detail: String(partialDetail || '').slice(0, 200) }))
    const partialNoticeMain = await noticeBar(root).locator('.skn_noticeText').innerText()
    t.ok('partial mock: generic failure notice omits 未保存，请查看原因。', !/未保存/.test(partialNoticeMain), partialNoticeMain)
    t.ok('partial mock: generic raw detail stays in technical details only', (await noticeBar(root).locator('details.skn_noticeTech code').count()) === 1 && /permission denied/i.test(String(partialDetail || '')), JSON.stringify({ main: partialNoticeMain, detail: String(partialDetail || '').slice(0, 160) }))
    t.ok('partial mock: bulk bar keeps 2 selected', /已选\s*2\s*\/\s*当前筛选\s*5/.test(await rawText(bulkBar(root))), await rawText(bulkBar(root)))
    const failedRow1 = await findRow(root, refusedNames[0])
    t.eq('partial mock: refused row stays checked', await rowCheckbox(failedRow1).isChecked(), true)
    const appliedRow = await findRow(root, appliedNames[0])
    t.eq('partial mock: applied row becomes disabled in the UI', await appliedRow.getAttribute('data-skn-skill-state'), 'disabled')
    t.eq('partial mock: applied row checkbox is no longer selected', await rowCheckbox(appliedRow).isChecked(), false)
    await shot(page, outDir, 'skills-write-02-partial-failure')

    setMock(null)
    await refreshButton(root).click()
    await page.waitForTimeout(1200)
    const afterPartialRefresh = await readDoc(ctx)
    t.ok('partial mock: refresh re-reads the real server state (all 5 enabled)', QA_NAMES.every((name) => afterPartialRefresh.skills.find((skill) => skill.name === name)?.enabled === true))
    await search.fill('qa-bulk')
    await waitRows(root, QA_NAMES.length)
    await page.waitForTimeout(300)
    t.ok('partial mock: selection converges to the 2 refused names after refresh', /已选\s*2\s*\/\s*当前筛选\s*5/.test(await rawText(bulkBar(root))), await rawText(bulkBar(root)))
    await bulkClearButton(root).click()
    await page.waitForTimeout(300)

    // ── 5. applied + ok=false (ineffective close) variant (mock) ──────────────
    const ineffName = QA_NAMES[0]
    const ineffRow = await findRow(root, ineffName)
    await rowCheckbox(ineffRow).click()
    await page.waitForTimeout(300)
    const docBeforeIneff = await readDoc(ctx)
    const ineffDoc = modifiedDoc(docBeforeIneff, { [ineffName]: { enabled: false, effective: false, modelInvocable: false, userInvocable: false } })
    const ineffResults = [{ kind: 'skill.bulk', ok: false, status: 'applied', detail: 'Refused: recorded but ineffective in QA mock', target: ineffName }]
    setMock(async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: ineffResults, state: ineffDoc }) })
    })
    await bulkDisableButton(root).click()
    await page.waitForTimeout(300)
    const [ineffResp] = await Promise.all([waitApply(page, 200), bulkConfirmButton(root).click()])
    t.eq('ineffective mock: mocked apply answers 200', ineffResp.status(), 200)
    await page.waitForTimeout(900)
    const ineffRowAfter = await findRow(root, ineffName)
    t.eq('ineffective mock: row state becomes ineffective', await ineffRowAfter.getAttribute('data-skn-skill-state'), 'ineffective')
    const ineffNotice = await waitNotice(root, /未生效/)
    t.ok('ineffective mock: notice mentions 未生效', !!ineffNotice, ineffNotice || (await rawText(noticeBar(root))))
    t.eq('ineffective mock: processed ineffective item leaves the selection', await bulkBar(root).count(), 0)
    t.eq('ineffective mock: undo is still offered to cancel the close record', (await noticeUndoButton(root).count()) === 1, true)
    setMock(null)
    await refreshButton(root).click()
    await page.waitForTimeout(1200)
    await search.fill('qa-bulk')
    await waitRows(root, QA_NAMES.length)

    // ── 6. network failure (mock abort): no resend, selection retained, unknown notice
    const netNames = QA_NAMES.slice(0, 2)
    for (const name of netNames) {
      const row = await findRow(root, name)
      await rowCheckbox(row).click()
    }
    await page.waitForTimeout(300)
    t.ok('network mock: 2 rows selected', /已选\s*2/.test(await rawText(bulkBar(root))), await rawText(bulkBar(root)))
    let attempts = 0
    setMock(async (route) => {
      attempts += 1
      await route.abort('failed')
    })
    await bulkDisableButton(root).click()
    await page.waitForTimeout(300)
    await bulkConfirmButton(root).click()
    await page.waitForTimeout(1600)
    setMock(null)
    t.eq('network mock: the failing write is attempted exactly once (no auto-resend)', attempts, 1)
    const netNotice = await waitNotice(root, /写入结果未知|结果未知|unknown/i)
    t.ok('network mock: notice reports 写入结果未知', !!netNotice, netNotice || (await rawText(noticeBar(root))))
    t.ok('network mock: selection is retained after unknown result', /已选\s*2/.test(await rawText(bulkBar(root))), await rawText(bulkBar(root)))
    const afterNet = await readDoc(ctx)
    t.ok('network mock: server state is unchanged', netNames.every((name) => afterNet.skills.find((skill) => skill.name === name)?.enabled === true))
    await refreshButton(root).click()
    await page.waitForTimeout(1100)
    await bulkClearButton(root).click().catch(() => {})
    await page.waitForTimeout(250)

    // ── 7. conflict quick-fix: preview, Esc/cancel, confirm, undo ─────────────
    const conflictsBtn = subnavButton(root, 'conflicts')
    await conflictsBtn.click()
    await page.waitForTimeout(700)
    const conflictName = 'sandbox-conflict-demo'
    const card = conflictCard(root, conflictName)
    t.ok('conflict: fixture card is rendered', (await card.count()) === 1)
    const skillsARoot = join(ctx.oneshot.fixtures, 'skills-a')
    const skillsBRoot = join(ctx.oneshot.fixtures, 'skills-b')
    const preConflict = await readDoc(ctx)
    const preConflictInfo = (preConflict.conflicts || []).find((c) => c.name === conflictName)
    t.eq('conflict: fixture winner is skills-a before the fix', preConflictInfo?.winner?.root, skillsARoot)
    const useBtn = quickFixButton(root, conflictName)
    t.eq('conflict: 改用此文件 is offered for the covered skills-b candidate', await useBtn.getAttribute('data-skn-conflict-use-root'), skillsBRoot)
    await useBtn.focus()
    await useBtn.click()
    await page.waitForTimeout(500)
    const preview = conflictPreview(root)
    t.eq('conflict: preview opens inline', await preview.count(), 1)
    const previewText = await rawText(preview)
    t.ok('conflict: preview moves the target root to the front', /移到第\s*1\s*位|移到最前|第\s*1\s*位/.test(previewText), previewText.slice(0, 300))
    t.includes('conflict: preview names the new winning file', previewText, 'skills-b/sandbox-conflict-demo/SKILL.md')
    t.ok('conflict: preview warns the order is global', /全局|所有同名技能/.test(previewText), previewText.slice(0, 300))
    const previewFocus = await page.evaluate(() => !!document.activeElement && document.activeElement.hasAttribute('data-skn-conflict-cancel'))
    t.eq('conflict: default focus in the preview is 取消', previewFocus, true)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(450)
    t.eq('conflict: Esc closes the preview', await conflictPreview(root).count(), 0)
    const focusAfterPreviewEsc = await page.evaluate(() => !!document.activeElement && document.activeElement.hasAttribute('data-skn-conflict-use'))
    t.eq('conflict: Esc returns focus to 改用此文件', focusAfterPreviewEsc, true)
    const preConflictRoots = (await readDoc(ctx)).config.roots.slice()
    resetSent()
    await quickFixButton(root, conflictName).click()
    await page.waitForTimeout(400)
    await root.locator('[data-skn-conflict-cancel]').first().click()
    await page.waitForTimeout(350)
    t.eq('conflict: 取消 closes the preview', await conflictPreview(root).count(), 0)
    t.eq('conflict: cancel sends no request', sent.length, 0)
    await quickFixButton(root, conflictName).click()
    await page.waitForTimeout(450)
    const [fixResp] = await Promise.all([
      waitApply(page, 200),
      root.locator('[data-skn-conflict-confirm]').first().click(),
    ])
    t.eq('conflict: confirm answers 200', fixResp.status(), 200)
    await page.waitForTimeout(1100)
    const fixOps = lastOps()
    t.eq('conflict: confirm sends exactly one config.set roots op', fixOps.length, 1)
    t.eq('conflict: the new roots move skills-b to index 0', { kind: fixOps[0]?.kind, key: fixOps[0]?.key, roots: fixOps[0]?.value }, { kind: 'config.set', key: 'roots', roots: [skillsBRoot].concat(preConflictRoots.filter((r) => r !== skillsBRoot)) })
    const afterFix = await readDoc(ctx)
    t.eq('conflict: server roots put skills-b first', afterFix.config.roots[0], skillsBRoot)
    const fixedConflict = (afterFix.conflicts || []).find((c) => c.name === conflictName)
    t.eq('conflict: the winner switches to skills-b', fixedConflict?.winner?.root, skillsBRoot)
    const fixNotice = await waitNotice(root, /已将.*移到最前|已将.*移到第/)
    t.ok('conflict: success notice reports the moved source', !!fixNotice, fixNotice || (await rawText(noticeBar(root))))
    t.eq('conflict: success notice offers undo', (await noticeUndoButton(root).count()) === 1, true)
    await shot(page, outDir, 'skills-write-03-conflict-fixed')
    resetSent()
    await noticeUndoButton(root).click()
    await page.waitForTimeout(1100)
    const undoOps = lastOps()
    t.eq('conflict undo: sends one config.set roots restoring the previous order', { kind: undoOps[0]?.kind, key: undoOps[0]?.key, roots: undoOps[0]?.value, count: undoOps.length }, { kind: 'config.set', key: 'roots', roots: preConflictRoots, count: 1 })
    const afterFixUndo = await readDoc(ctx)
    t.eq('conflict undo: skills-a is the winner again', (afterFixUndo.conflicts || []).find((c) => c.name === conflictName)?.winner?.root, skillsARoot)
    const undoNotice = await waitNotice(root, /已撤销/)
    t.ok('conflict undo: notice says 已撤销', !!undoNotice, undoNotice || '')

    // ── 8. diagnostics ────────────────────────────────────────────────────────
    const diag = session.diag.summary()
    t.eq('no page errors during skills-write', diag.pageErrors.length, 0, JSON.stringify(diag.pageErrors))
    const nonApplyFailures = diag.failedRequests.filter((r) => !String(r.url || '').includes('/skill-mcp-panel/apply'))
    t.eq('no failed requests other than the intentional aborted /apply', nonApplyFailures.length, 0, JSON.stringify(nonApplyFailures))
    t.eq('only the intentional network mock aborted an /apply request', diag.failedRequests.filter((r) => String(r.url || '').includes('/skill-mcp-panel/apply')).length, 1, JSON.stringify(diag.failedRequests))
    if (diag.consoleErrors.length > 0) t.note('console errors during skills-write: ' + JSON.stringify(diag.consoleErrors).slice(0, 300), '')
  } finally {
    setMock(null)
    try { await page.unroute(applyPattern, mockDispatcher) } catch {}
    try { await page.unroute(applyPattern, recorder) } catch {}
    try {
      const current = await readDoc(ctx)
      const rootsNow = (current.config && current.config.roots) || []
      if (JSON.stringify(rootsNow) !== JSON.stringify(originalRoots)) {
        const restored = await apiApply(ctx, [{ kind: 'config.set', key: 'roots', value: originalRoots }])
        if (restored.status !== 200) t.note('cleanup: restoring roots answered ' + restored.status, '')
      }
      const after = await readDoc(ctx)
      const enableBack = []
      for (const name of ['sandbox-only-b', conflictName].concat(QA_NAMES)) {
        const row = after.skills.find((skill) => skill.name === name)
        if (row && row.enabled === false && row.name !== 'sandbox-only-a') enableBack.push(name)
      }
      if (enableBack.length > 0) {
        await apiApply(ctx, [{ kind: 'skill.bulk', names: enableBack, enabled: true }])
      }
    } catch {}
    if (existsSync(qaDir)) {
      // Only remove the isolated fixture root this case created.
      const resolved = qaDir
      if (resolved.startsWith(ctx.oneshot.fixtures)) rmSync(resolved, { recursive: true, force: true })
    }
  }
}
