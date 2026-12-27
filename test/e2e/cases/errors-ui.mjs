import { join } from 'node:path'
import { openEntry, shot, readState } from '../lib/harness.mjs'

export const meta = {
  id: 'errors-ui',
  title: 'Localized error mapping (oneshot): command-not-found, duplicate name, missing credential via import; forms stay open and no raw codes leak',
  area: 'errors',
  mode: 'oneshot',
  write: true,
}

async function stateOf(ctx) {
  const res = await readState(ctx.session)
  return { status: res.status, body: res.body || {} }
}

async function waitApply(page, timeoutMs = 20000) {
  return await page.waitForResponse((res) => res.url().includes('/skill-mcp-panel/apply') && res.request().method() === 'POST' && res.status() === 200, { timeout: timeoutMs })
}

export async function run(ctx) {
  const { page, t, outDir } = ctx
  const fixtureServer = join(ctx.oneshot.fixtures, 'mcp-fixture-server.mjs')
  const initial = await stateOf(ctx)
  t.eq('GET /state answers 200', initial.status, 200)
  const serverCount0 = initial.body.mcp.servers.length
  const root = await openEntry(page, 'sidebar')
  await root.getByRole('tab', { name: /^MCP$/ }).first().click()
  await page.waitForTimeout(700)
  t.eq('MCP rows equal state servers before error flows', await root.locator('[data-skn-server]').count(), serverCount0)

  // ── 1. missing command: localized commandNotFound + raw detail kept ───────
  await root.getByRole('button', { name: /^(添加服务器|Add server)$/ }).first().click()
  await page.waitForTimeout(400)
  const missingCmd = '/nonexistent/qa-missing-command'
  await root.locator('#skill-mcp-panel-mcp-new-name').fill('qa-missing-cmd')
  await root.locator('#skill-mcp-panel-mcp-new-command').fill(missingCmd)
  const formCard = root.locator('.skn_mcpFormCard').first()
  const [badCmdResponse] = await Promise.all([waitApply(page), formCard.locator('button').filter({ hasText: /^(添加|Add)$/ }).first().click()])
  const badCmdBody = await badCmdResponse.json().catch(() => ({}))
  const badCmdResult = badCmdBody.results && badCmdBody.results[0]
  t.eq('missing command refusal status', badCmdResult && badCmdResult.status, 'refused')
  t.eq('missing command refusal carries command-not-found', badCmdResult && badCmdResult.detailCode, 'command-not-found')
  await page.waitForTimeout(700)
  const afterBadCmd = await root.innerText()
  t.includes('missing command error is localized (zh)', afterBadCmd, '找不到命令「' + missingCmd + '」')
  t.includes('localized error keeps the original host detail visible', afterBadCmd, 'does not exist or is not executable')
  t.notIncludes('raw detailCode enum is not shown to the user', afterBadCmd, 'command-not-found')
  t.ok('failed add keeps the add form open', (await root.locator('#skill-mcp-panel-mcp-new-name').count()) === 1)
  await shot(page, outDir, 'errors-ui-01-command-not-found')
  const cancel1 = formCard.locator('button').filter({ hasText: /^(取消|Cancel)$/ }).first()
  if ((await cancel1.count()) > 0) await cancel1.click()
  await page.waitForTimeout(400)
  const afterCancel = await stateOf(ctx)
  t.eq('failed add wrote no server', afterCancel.body.mcp.servers.some((s) => s.serverName === 'qa-missing-cmd'), false)

  // ── 2. duplicate name: localized nameDuplicate ────────────────────────────
  await root.getByRole('button', { name: /^(添加服务器|Add server)$/ }).first().click()
  await page.waitForTimeout(400)
  await root.locator('#skill-mcp-panel-mcp-new-name').fill('sandbox-echo')
  await root.locator('#skill-mcp-panel-mcp-new-command').fill(ctx.oneshot.node)
  await root.locator('#skill-mcp-panel-mcp-new-args').fill(fixtureServer)
  const formCard2 = root.locator('.skn_mcpFormCard').first()
  const [dupResponse] = await Promise.all([waitApply(page), formCard2.locator('button').filter({ hasText: /^(添加|Add)$/ }).first().click()])
  const dupBody = await dupResponse.json().catch(() => ({}))
  const dupResult = dupBody.results && dupBody.results[0]
  t.eq('duplicate name refusal status', dupResult && dupResult.status, 'refused')
  t.eq('duplicate name refusal carries name-duplicate', dupResult && dupResult.detailCode, 'name-duplicate')
  await page.waitForTimeout(700)
  const afterDup = await root.innerText()
  t.includes('duplicate name error is localized (zh)', afterDup, '名称「sandbox-echo」已被占用')
  t.notIncludes('raw name-duplicate enum is not shown', afterDup, 'name-duplicate')
  t.ok('duplicate add keeps the form open', (await root.locator('#skill-mcp-panel-mcp-new-name').count()) === 1)
  await shot(page, outDir, 'errors-ui-02-name-duplicate')
  const cancel2 = formCard2.locator('button').filter({ hasText: /^(取消|Cancel)$/ }).first()
  if ((await cancel2.count()) > 0) await cancel2.click()
  await page.waitForTimeout(400)

  // ── 3. missing credential via JSON import: localized credentialMissing ────
  await root.getByRole('button', { name: /^(导入 JSON|Import JSON)$/ }).first().click()
  await page.waitForTimeout(400)
  const credential = 'QA_NO_SUCH_KEY'
  const document = JSON.stringify({ mcpServers: { 'qa-cred': { command: ctx.oneshot.node, args: [fixtureServer], env: { TOKEN: '$' + '{credential:' + credential + '}' } } } })
  await root.locator('#skill-mcp-panel-mcp-import-json').fill(document)
  await root.locator('#skill-mcp-panel-mcp-import-name').fill('qa-cred')
  const importForm = root.locator('.skn_mcpForm').first()
  const [credResponse] = await Promise.all([waitApply(page), importForm.locator('button').filter({ hasText: /^(导入|Import)$/ }).first().click()])
  const credBody = await credResponse.json().catch(() => ({}))
  const credResult = credBody.results && credBody.results[0]
  t.eq('missing credential refusal status', credResult && credResult.status, 'refused')
  t.eq('missing credential refusal carries credential-missing', credResult && credResult.detailCode, 'credential-missing')
  await page.waitForTimeout(700)
  const afterCred = await root.innerText()
  t.includes('missing credential error is localized (zh)', afterCred, '凭据「' + credential + '」尚未配置')
  t.notIncludes('raw credential-missing enum is not shown', afterCred, 'credential-missing')
  t.ok('refused import keeps the import form open', (await root.locator('#skill-mcp-panel-mcp-import-json').count()) === 1)
  t.ok('refused import keeps the pasted document', (await root.locator('#skill-mcp-panel-mcp-import-json').inputValue()) === document)
  await shot(page, outDir, 'errors-ui-03-credential-missing')
  const cancel3 = root.locator('.skn_mcpForm button').filter({ hasText: /^(取消|Cancel)$/ }).first()
  if ((await cancel3.count()) > 0) await cancel3.click()
  await page.waitForTimeout(300)

  // ── 4. malformed JSON import: stays refused, form kept, readable error ────
  await root.getByRole('button', { name: /^(导入 JSON|Import JSON)$/ }).first().click()
  await page.waitForTimeout(400)
  await root.locator('#skill-mcp-panel-mcp-import-json').fill('{ not json at all')
  await root.locator('#skill-mcp-panel-mcp-import-name').fill('qa-bad-json')
  const badForm = root.locator('.skn_mcpForm').first()
  const [badJsonResponse] = await Promise.all([waitApply(page), badForm.locator('button').filter({ hasText: /^(导入|Import)$/ }).first().click()])
  const badJsonBody = await badJsonResponse.json().catch(() => ({}))
  const badJsonResult = badJsonBody.results && badJsonBody.results[0]
  t.eq('malformed JSON import is refused', badJsonResult && badJsonResult.status, 'refused')
  await page.waitForTimeout(600)
  const afterBadJson = await root.innerText()
  t.ok('malformed JSON shows a readable error', /JSON|解析|无效|未保存|refused/i.test(afterBadJson), afterBadJson.slice(0, 300))
  t.ok('malformed JSON keeps the form open', (await root.locator('#skill-mcp-panel-mcp-import-json').count()) === 1)
  const cancel4 = root.locator('.skn_mcpForm button').filter({ hasText: /^(取消|Cancel)$/ }).first()
  if ((await cancel4.count()) > 0) await cancel4.click()

  const after = await stateOf(ctx)
  t.eq('error flows wrote no new MCP server', after.body.mcp.servers.length, serverCount0)
  t.eq('error flows left no qa-* server behind', after.body.mcp.servers.some((s) => String(s.serverName).startsWith('qa-')), false)
  t.eq('no page errors in error-localization flows', ctx.session.diag.summary().pageErrors.length, 0, JSON.stringify(ctx.session.diag.summary().pageErrors))
  t.eq('no failed requests in error-localization flows', ctx.session.diag.summary().failedRequests.length, 0, JSON.stringify(ctx.session.diag.summary().failedRequests))
  if (ctx.session.diag.summary().consoleErrors.length > 0) t.note('console errors in error-localization flows: ' + JSON.stringify(ctx.session.diag.summary().consoleErrors).slice(0, 300), '')
}
