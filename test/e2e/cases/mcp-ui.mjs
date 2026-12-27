import { join } from 'node:path'
import { openEntry, shot, readState } from '../lib/harness.mjs'

export const meta = {
  id: 'mcp-ui',
  title: 'MCP UI flows (oneshot): add form, expand details, edit note, reregister, two-step delete, import JSON + refused keeps the form',
  area: 'mcp',
  mode: 'oneshot',
  write: true,
}

async function stateOf(ctx) {
  const res = await readState(ctx.session)
  return { status: res.status, body: res.body || {} }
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

async function waitForRow(root, name, timeoutMs = 3000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    const row = root.locator('[data-skn-server="' + name + '"]')
    if ((await row.count()) > 0) return row.first()
    const legacy = root.locator('.skn_server').filter({ hasText: name })
    if ((await legacy.count()) > 0) return legacy.first()
    await new Promise((resolve) => setTimeout(resolve, 120))
  }
  return null
}

async function waitApply(page, timeoutMs = 20000) {
  return await page.waitForResponse((res) => res.url().includes('/skill-mcp-panel/apply') && res.request().method() === 'POST' && res.status() === 200, { timeout: timeoutMs })
}

export async function run(ctx) {
  const { page, t, outDir } = ctx
  const initial = await stateOf(ctx)
  t.eq('GET /state answers 200', initial.status, 200)
  let revision = initial.body.revision
  const serverCount0 = initial.body.mcp.servers.length
  const fixtureServer = join(ctx.oneshot.fixtures, 'mcp-fixture-server.mjs')
  const root = await openEntry(page, 'sidebar')
  await root.getByRole('tab', { name: /^MCP$/ }).first().click()
  await page.waitForTimeout(700)
  t.eq('MCP rows equal state servers before writes', await root.locator('[data-skn-server]').count(), serverCount0)

  try {
    // ── 1. add server through the UI form ───────────────────────────────────
    const addBtn = root.getByRole('button', { name: /^(添加服务器|Add server)$/ }).first()
    t.ok('Add server control is present', (await addBtn.count()) > 0)
    await addBtn.click()
    await page.waitForTimeout(450)
    await root.locator('#skill-mcp-panel-mcp-new-name').fill('qa-ui-echo')
    await root.locator('#skill-mcp-panel-mcp-new-command').fill(ctx.oneshot.node)
    await root.locator('#skill-mcp-panel-mcp-new-args').fill(fixtureServer)
    await root.locator('#skill-mcp-panel-mcp-new-note').fill('qa ui note')
    const formCard = root.locator('.skn_mcpFormCard').first()
    const submit = formCard.locator('button').filter({ hasText: /^(添加|Add)$/ }).first()
    t.ok('Add form submit button exists and is enabled', (await submit.count()) > 0 && (await submit.isEnabled()), 'form text: ' + (await formCard.innerText().catch(() => '')).slice(0, 200))
    const [addResponse] = await Promise.all([waitApply(page), submit.click()])
    const addBody = await addResponse.json().catch(() => ({}))
    t.eq('UI mcp.add result is applied', addBody.results && addBody.results[0] && addBody.results[0].status, 'applied')
    await page.waitForTimeout(800)
    let current = await stateOf(ctx)
    revision = current.body.revision
    const added = current.body.mcp.servers.find((s) => s.serverName === 'qa-ui-echo')
    t.ok('qa-ui-echo is listed in state after UI add', !!added, JSON.stringify(current.body.mcp.servers.map((s) => s.serverName)))
    t.eq('qa-ui-echo is active', added && added.phase, 'active')
    t.eq('qa-ui-echo note was persisted', added && added.note, 'qa ui note')
    t.eq('qa-ui-echo has one registered tool', added && added.tools && added.tools.length, 1)
    let row = await waitForRow(root, 'qa-ui-echo')
    t.ok('qa-ui-echo row appears in the list', row !== null)
    if (!row) return
    t.includes('new row shows the tool count', await row.innerText(), '1 个工具')
    await shot(page, outDir, 'mcp-01-added')

    // ── 2. expand details ───────────────────────────────────────────────────
    const expand = row.locator('button[aria-expanded]').first()
    await expand.click()
    await page.waitForTimeout(550)
    t.eq('row expand-details button reports aria-expanded=true', await expand.getAttribute('aria-expanded'), 'true')
    const expandedText = await row.innerText()
    t.ok('expanded row lists the ping tool', /ping/i.test(expandedText), expandedText.replace(/\n/g, ' ').slice(0, 300))
    t.ok('expanded row renders the scrollable tool list', (await row.locator('.skn_toolList, [data-skn-tool-list]').count()) > 0)

    // ── 3. edit note inline ─────────────────────────────────────────────────
    const editBtn = row.getByRole('button', { name: /^(编辑|Edit):/ }).first()
    if ((await editBtn.count()) === 0) {
      await row.getByRole('button', { name: /编辑|Edit/ }).first().click()
    } else {
      await editBtn.click()
    }
    await page.waitForTimeout(450)
    const noteInput = root.locator('#skill-mcp-panel-mcp-qa-ui-echo-note')
    t.ok('edit form pre-fills the note field', (await noteInput.count()) === 1 && (await noteInput.inputValue()) === 'qa ui note', 'value=' + (await noteInput.inputValue().catch(() => '?')))
    await noteInput.fill('edited by e2e')
    const saveBtn = root.locator('.skn_mcpForm button').filter({ hasText: /^(保存|Save)$/ }).first()
    const [editResponse] = await Promise.all([waitApply(page), saveBtn.click()])
    const editBody = await editResponse.json().catch(() => ({}))
    t.eq('UI mcp.configure result is applied', editBody.results && editBody.results[0] && editBody.results[0].status, 'applied')
    await page.waitForTimeout(700)
    current = await stateOf(ctx)
    revision = current.body.revision
    const edited = current.body.mcp.servers.find((s) => s.serverName === 'qa-ui-echo')
    t.eq('edited note is persisted in state', edited && edited.note, 'edited by e2e')
    row = await waitForRow(root, 'qa-ui-echo')
    t.includes('edited note is shown in the row', await row.innerText(), 'edited by e2e')
    await shot(page, outDir, 'mcp-02-edited')

    // ── 4. reregister tools ─────────────────────────────────────────────────
    const reregBtn = row.locator('button').filter({ hasText: /重新注册工具|Re-register/ }).first()
    let reregResponse
    if ((await reregBtn.count()) === 0) {
      const byLabel = row.getByRole('button', { name: /重新连接|重新注册|Re-register|reregister/i }).first()
      ;[reregResponse] = await Promise.all([waitApply(page), byLabel.click()])
    } else {
      ;[reregResponse] = await Promise.all([waitApply(page), reregBtn.click()])
    }
    const reregBody = await reregResponse.json().catch(() => ({}))
    t.eq('UI mcp.reregister result is applied', reregBody.results && reregBody.results[0] && reregBody.results[0].status, 'applied')
    t.ok('reregister detail reports the tool count', /1\s*(个工具|tool)/i.test(String(reregBody.results && reregBody.results[0] && reregBody.results[0].detail)), JSON.stringify(reregBody.results).slice(0, 300))
    await page.waitForTimeout(700)
    current = await stateOf(ctx)
    revision = current.body.revision
    const reregistered = current.body.mcp.servers.find((s) => s.serverName === 'qa-ui-echo')
    t.eq('reregister leaves exactly one tool', reregistered && reregistered.tools && reregistered.tools.length, 1)

    // ── 5. two-step inline delete ───────────────────────────────────────────
    row = await waitForRow(root, 'qa-ui-echo')
    const appliesBefore = ctx.session.diag.applyResponses.length
    const removeBtn = row.locator('button').filter({ hasText: /^(删除|Remove)$/ }).first()
    await removeBtn.click()
    await page.waitForTimeout(500)
    const confirms = await row.locator('[data-skn-confirming="true"], .skn_confirmBar').count()
    t.ok('first Remove click opens an inline confirmation', confirms > 0, 'row text: ' + (await row.innerText()).slice(0, 250))
    t.eq('first Remove click sends no write request', ctx.session.diag.applyResponses.length, appliesBefore)
    const confirmBtn = row.locator('button').filter({ hasText: /^(删除|Remove)$/ }).last()
    const [removeResponse] = await Promise.all([waitApply(page), confirmBtn.click()])
    const removeBody = await removeResponse.json().catch(() => ({}))
    t.eq('confirmed mcp.remove result is applied', removeBody.results && removeBody.results[0] && removeBody.results[0].status, 'applied')
    await page.waitForTimeout(800)
    current = await stateOf(ctx)
    revision = current.body.revision
    t.eq('qa-ui-echo is gone from state after confirmed remove', current.body.mcp.servers.some((s) => s.serverName === 'qa-ui-echo'), false)
    t.eq('qa-ui-echo row is gone from the list', await root.locator('[data-skn-server="qa-ui-echo"]').count(), 0)
    await shot(page, outDir, 'mcp-03-removed')

    // ── 6. import JSON through the UI form ──────────────────────────────────
    const importBtn = root.getByRole('button', { name: /^(导入 JSON|Import JSON)$/ }).first()
    await importBtn.click()
    await page.waitForTimeout(450)
    const document = JSON.stringify({ mcpServers: { 'qa-import': { command: ctx.oneshot.node, args: [fixtureServer] } } })
    await root.locator('#skill-mcp-panel-mcp-import-json').fill(document)
    await root.locator('#skill-mcp-panel-mcp-import-name').fill('qa-import')
    await root.locator('#skill-mcp-panel-mcp-import-note').fill('imported by e2e')
    const importForm = root.locator('.skn_mcpForm').first()
    const importSubmit = importForm.locator('button').filter({ hasText: /^(导入|Import)$/ }).first()
    const [importResponse] = await Promise.all([waitApply(page), importSubmit.click()])
    const importBody = await importResponse.json().catch(() => ({}))
    t.eq('UI mcp.import result is applied', importBody.results && importBody.results[0] && importBody.results[0].status, 'applied')
    await page.waitForTimeout(1000)
    current = await stateOf(ctx)
    revision = current.body.revision
    const imported = current.body.mcp.servers.find((s) => s.serverName === 'qa-import')
    t.ok('imported server is listed in state', !!imported, JSON.stringify(current.body.mcp.servers.map((s) => s.serverName)))
    t.eq('imported server is active', imported && imported.phase, 'active')
    t.eq('imported server carry the note', imported && imported.note, 'imported by e2e')
    t.eq('import form closed and cleared after success', await root.locator('#skill-mcp-panel-mcp-import-json').count(), 0)
    await shot(page, outDir, 'mcp-04-imported')

    // ── 7. refused import keeps the form and shows the error ────────────────
    await root.getByRole('button', { name: /^(导入 JSON|Import JSON)$/ }).first().click()
    await page.waitForTimeout(400)
    await root.locator('#skill-mcp-panel-mcp-import-json').fill('{ this is not json')
    await root.locator('#skill-mcp-panel-mcp-import-name').fill('qa-bad')
    const badForm = root.locator('.skn_mcpForm').first()
    const badSubmit = badForm.locator('button').filter({ hasText: /^(导入|Import)$/ }).first()
    const [badResponse] = await Promise.all([waitApply(page), badSubmit.click()])
    const badBody = await badResponse.json().catch(() => ({}))
    t.ok('malformed import answers with a refused result', badBody.results && badBody.results[0] && badBody.results[0].status === 'refused', JSON.stringify(badBody.results).slice(0, 300))
    await page.waitForTimeout(600)
    t.ok('refused import keeps the form open', (await root.locator('#skill-mcp-panel-mcp-import-json').count()) === 1)
    t.ok('refused import keeps the pasted text', (await root.locator('#skill-mcp-panel-mcp-import-json').inputValue()) === '{ this is not json')
    t.ok('refused import shows an error', /JSON|解析|无效|refused|错误|invalid/i.test(await root.innerText()), (await root.innerText()).slice(0, 300))
    await shot(page, outDir, 'mcp-05-refused-import')
    const cancelBad = root.locator('.skn_mcpForm button').filter({ hasText: /^(取消|Cancel)$/ }).first()
    if ((await cancelBad.count()) > 0) await cancelBad.click()

    // ── 8. diagnostics + cleanup ────────────────────────────────────────────
    const diag = ctx.session.diag.summary()
    t.eq('no page errors in MCP UI flows', diag.pageErrors.length, 0, JSON.stringify(diag.pageErrors))
    t.eq('no failed requests in MCP UI flows', diag.failedRequests.length, 0, JSON.stringify(diag.failedRequests))
    if (diag.consoleErrors.length > 0) t.note('console errors in MCP UI flows: ' + JSON.stringify(diag.consoleErrors).slice(0, 300), '')
  } finally {
    try {
      const current = await stateOf(ctx)
      const ops = []
      for (const name of ['qa-ui-echo', 'qa-import', 'qa-bad']) {
        if (current.body.mcp.servers.some((s) => s.serverName === name)) ops.push({ kind: 'mcp.remove', serverName: name })
      }
      if (ops.length > 0) await apiApply(ctx, ops, current.body.revision)
    } catch {}
  }
}
