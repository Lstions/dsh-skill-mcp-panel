import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { openEntry, switchInfo, shot, readState } from '../lib/harness.mjs'

export const meta = {
  id: 'write',
  title: 'Write flow (oneshot): skill toggle, browser 409 retry, stale revision fence, file untouched, persistence across restart',
  area: 'write',
  mode: 'oneshot',
  write: true,
}

function fileIdentity(path) {
  if (!path || !existsSync(path)) return { exists: false, path }
  const info = statSync(path)
  return {
    exists: true,
    path,
    md5: createHash('md5').update(readFileSync(path)).digest('hex'),
    mtimeMs: info.mtimeMs,
    size: info.size,
  }
}

function sameIdentity(a, b) {
  return a.exists === b.exists && a.md5 === b.md5 && a.mtimeMs === b.mtimeMs && a.size === b.size
}

async function apiApply(ctx, ops, revision) {
  const session = ctx.session
  const response = await session.context.request.post(session.baseUrl + '/skill-mcp-panel/apply', {
    headers: { origin: session.baseUrl, 'content-type': 'application/json' },
    data: { revision, ops },
  })
  let body
  try { body = await response.json() } catch {}
  return { status: response.status(), body }
}

async function findSwitch(pane, name, timeoutMs = 4000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    const all = pane.locator('[role="switch"]')
    const count = await all.count()
    for (let i = 0; i < count; i += 1) {
      const el = all.nth(i)
      const label = (await el.getAttribute('aria-label').catch(() => '')) || ''
      if (label.includes(name)) return el
    }
    await new Promise((resolve) => setTimeout(resolve, 120))
  }
  return null
}

async function openAndSearch(ctx, targetName) {
  const page = ctx.page
  const root = await openEntry(page, 'sidebar')
  await page.waitForTimeout(500)
  const pane = (await root.locator('[role="tabpanel"]:visible').count()) > 0 ? root.locator('[role="tabpanel"]:visible').first() : root
  let search = root.locator('#skn-skills-search').first()
  if ((await search.count()) === 0) {
    search = pane.locator('input[type="search"]').first()
  }
  if ((await search.count()) === 0) {
    search = pane.locator('input[aria-label*="搜索"], input[aria-label*="Search"], input[placeholder*="搜索"], input[placeholder*="Search"]').first()
  }
  if ((await search.count()) > 0) {
    await search.fill(targetName)
    await page.waitForTimeout(700)
  }
  return { root, pane }
}

export async function run(ctx) {
  const { t, outDir } = ctx
  const initial = await readState(ctx.session)
  t.eq('GET /state answers 200', initial.status, 200)
  const state = initial.body || {}
  const revision0 = state.revision
  const serverCount0 = (state.mcp && state.mcp.servers) ? state.mcp.servers.length : 0
  t.ok('initial state has a numeric revision', typeof revision0 === 'number', 'revision=' + revision0)
  const skills = state.skills || []
  const target = skills.find((s) => s.name === 'sandbox-only-b') || skills.find((s) => s.enabled && s.name.startsWith('sandbox-') && s.name !== 'sandbox-only-a')
  t.ok('fixture target skill exists and is enabled', !!target && target.enabled === true, 'target=' + (target && target.name) + ' skills=' + JSON.stringify(skills.map((s) => s.name)))
  if (!target) return
  const beforeFile = fileIdentity(target.path)
  t.ok('target SKILL.md is a real file in the isolated fixtures', beforeFile.exists, JSON.stringify(beforeFile))

  let page = ctx.page
  try {
    // ── 1. UI loads state at revision0 ──────────────────────────────────────
    const opened = await openAndSearch(ctx, target.name)
    let root = opened.root
    let pane = opened.pane
    let sw = await findSwitch(pane, target.name)
    t.ok('target switch is found in the UI', sw !== null)
    if (!sw) return
    let info = await switchInfo(sw)
    t.eq('target switch starts enabled', info.checked, true)
    const rootRevisionBefore = await root.getAttribute('data-skn-revision')
    if (rootRevisionBefore !== null) {
      t.eq('UI root reports the loaded revision', rootRevisionBefore, String(revision0))
    } else {
      t.skip('UI root revision attribute', 'new workbench does not expose data-skn-revision; revision fence covered by 409 + API checks')
    }

    // ── 2. deterministic 409 then retry: intercept the first POST ────────────
    const stateNow = await readState(ctx.session)
    let injected = 0
    const applyPattern = '**/skill-mcp-panel/apply'
    const conflictHandler = async (route) => {
      if (route.request().method() === 'POST' && injected === 0) {
        injected += 1
        await route.fulfill({
          status: 409,
          contentType: 'application/json',
          body: JSON.stringify({
            results: [{ kind: 'skill.toggle', ok: false, status: 'refused', detail: 'stale revision (qa-injected 409)' }],
            state: stateNow.body,
          }),
        })
        return
      }
      await route.continue()
    }
    await page.route(applyPattern, conflictHandler)
    const appliesBefore = ctx.session.diag.applyResponses.length
    const [okResponse] = await Promise.all([
      page.waitForResponse((res) => res.url().includes('/skill-mcp-panel/apply') && res.request().method() === 'POST' && res.status() === 200, { timeout: 20000 }),
      sw.click(),
    ])
    t.eq('UI toggle eventually answers 200 after the injected 409', okResponse.status(), 200)
    await page.waitForTimeout(900)
    await page.unroute(applyPattern, conflictHandler)
    t.eq('the injected stale write was sent exactly once', injected, 1)
    const uiApplies = ctx.session.diag.applyResponses.slice(appliesBefore)
    t.eq('browser sent 409 then retried with the fresh revision', uiApplies.map((r) => r.status), [409, 200])
    await shot(page, outDir, 'write-01-after-409-retry')

    // ── 3. state + file identity after the toggle ────────────────────────────
    const afterToggle = await readState(ctx.session)
    const rowTarget = afterToggle.body.skills.find((s) => s.name === target.name)
    t.eq('target is disabled in state', rowTarget && rowTarget.enabled, false)
    t.eq('target is not model-invocable', rowTarget && rowTarget.modelInvocable, false)
    t.eq('target is not user-invocable', rowTarget && rowTarget.userInvocable, false)
    t.eq('target toggle is effective', rowTarget && rowTarget.effective, true)
    t.ok('SKILL.md of target is byte-identical (md5/mtime/size)', sameIdentity(beforeFile, fileIdentity(target.path)), JSON.stringify({ before: beforeFile, after: fileIdentity(target.path) }))
    const revision2 = afterToggle.body.revision
    t.ok('revision advanced after the toggle', revision2 > revision0, revision0 + ' -> ' + revision2)

    sw = await findSwitch(pane, target.name)
    if (sw) {
      const now = await switchInfo(sw)
      t.eq('UI switch reflects disabled state after the retry', now.checked, false)
    } else {
      t.ok('target switch remains in the UI after toggle', false)
    }

    // ── 4. stale revision fence via API ──────────────────────────────────────
    const stale = await apiApply(ctx, [{ kind: 'skill.toggle', name: target.name, enabled: true }], revision0)
    t.eq('stale revision write is refused with 409', stale.status, 409)
    t.ok('409 body carries a refused result', JSON.stringify(stale.body || {}).includes('refused'), JSON.stringify(stale.body).slice(0, 300))
    const afterStale = await readState(ctx.session)
    t.eq('stale write did not re-enable the skill', afterStale.body.skills.find((s) => s.name === target.name).enabled, false)
    t.eq('stale write did not change the revision', afterStale.body.revision, revision2)

    // ── 5. persistence across a real host restart ────────────────────────────
    await ctx.restart()
    page = ctx.page
    const afterRestart = await readState(ctx.session)
    const rowRestart = afterRestart.body.skills.find((s) => s.name === target.name)
    t.eq('disabled target survives a real host restart', rowRestart && rowRestart.enabled, false)
    t.eq('target is still not model-invocable after restart', rowRestart && rowRestart.modelInvocable, false)
    t.ok('SKILL.md is still byte-identical after restart', sameIdentity(beforeFile, fileIdentity(target.path)))
    t.eq('MCP server count unchanged by restart', afterRestart.body.mcp.servers.length, serverCount0)

    const reopened = await openAndSearch(ctx, target.name)
    root = reopened.root
    pane = reopened.pane
    sw = await findSwitch(pane, target.name)
    t.ok('target switch is present after restart', sw !== null)
    if (sw) {
      const restartedInfo = await switchInfo(sw)
      t.eq('UI shows the persisted disabled state after restart', restartedInfo.checked, false)
      const [enableResponse] = await Promise.all([
        page.waitForResponse((res) => res.url().includes('/skill-mcp-panel/apply') && res.request().method() === 'POST' && res.status() === 200, { timeout: 20000 }),
        sw.click(),
      ])
      t.eq('re-enable click answers 200', enableResponse.status(), 200)
      await page.waitForTimeout(800)
      const reenabled = await readState(ctx.session)
      const rowEnabled = reenabled.body.skills.find((s) => s.name === target.name)
      t.eq('target is enabled again', rowEnabled && rowEnabled.enabled, true)
      t.eq('target is model-invocable again', rowEnabled && rowEnabled.modelInvocable, true)
      t.ok('SKILL.md unchanged after re-enable', sameIdentity(beforeFile, fileIdentity(target.path)))
      await shot(page, outDir, 'write-02-reenabled')
    }

    const diag = ctx.session.diag.summary()
    t.eq('no page errors during the write flow', diag.pageErrors.length, 0, JSON.stringify(diag.pageErrors))
    t.eq('no failed requests during the write flow', diag.failedRequests.length, 0, JSON.stringify(diag.failedRequests))
    if (diag.consoleErrors.length > 0) t.note('console errors during write flow: ' + JSON.stringify(diag.consoleErrors).slice(0, 300), '')
  } finally {
    // Restore every fixture the case touched, even on failure.
    try {
      const current = await readState(ctx.session)
      const ops = []
      const targetRow = current.body.skills.find((s) => s.name === target.name)
      if (targetRow && targetRow.enabled === false) ops.push({ kind: 'skill.toggle', name: target.name, enabled: true })
      if (ops.length > 0) {
        const restore = await apiApply(ctx, ops, current.body.revision)
        if (restore.status !== 200) t.note('restore of fixture skills answered ' + restore.status, JSON.stringify(restore.body || {}).slice(0, 200))
      }
    } catch {}
  }
}
