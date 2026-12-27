import { openEntry, rootInfo, shot, readState } from '../lib/harness.mjs'
import { isNewSkillsUi, readHealth, parseCount, expectedCounts } from '../lib/skills.mjs'

export const meta = {
  id: 'errors',
  title: 'Error handling and retry: injected GET 500 and network failure (read-only)',
  area: 'errors',
  mode: 'sandbox',
  write: false,
}

function countRe(n) {
  return new RegExp('共\\s*' + n + '\\s*个技能|' + n + '\\s*skills')
}

async function recovered(root, isNew, state, total) {
  if (!isNew) return countRe(total).test(await root.innerText())
  const health = await readHealth(root)
  const map = Object.fromEntries(health.map((entry) => [entry.key, parseCount(entry)]))
  return JSON.stringify(map) === JSON.stringify(expectedCounts(state))
}

export async function run(ctx) {
  const { page, session, t, outDir } = ctx
  const stateRes = await readState(session)
  t.eq('GET /state answers 200', stateRes.status, 200)
  const state = stateRes.body || {}
  const total = (state.skills || []).length
  const root = await openEntry(page, 'sidebar')
  await page.waitForTimeout(500)
  const isNew = await isNewSkillsUi(page)
  const info = await rootInfo(root)
  t.ok('panel renders before error injection', await recovered(root, isNew, state, total), info.text.slice(0, 200))
  const refresh = root.getByRole('button', { name: /刷新|Refresh/ }).first()
  t.ok('refresh control exists', (await refresh.count()) > 0)

  const statePattern = '**/skill-mcp-panel/state'

  // ── 1. HTTP 500 on refresh ────────────────────────────────────────────────
  const failHandler = async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: 'qa-injected-500' }) })
    } else {
      await route.continue()
    }
  }
  await page.route(statePattern, failHandler)
  await refresh.click()
  await page.waitForTimeout(1000)
  await shot(page, outDir, 'errors-500')
  const afterError = await root.innerText()
  const errorVisible = /could not be read|无法读取|读取[^\n]{0,12}失败|读取宿主状态|HTTP 500|server error|服务器错误|加载失败/i.test(afterError)
  t.ok('failed state read shows a readable error', errorVisible, afterError.slice(0, 400))
  const retry = root.getByRole('button', { name: /重试|Retry/ }).first()
  t.ok('failed state read offers a Retry control', (await retry.count()) > 0, afterError.slice(0, 400))
  t.ok('page is not blank after a failed read', (await root.locator('button').count()) > 0)
  await page.unroute(statePattern, failHandler)
  if ((await retry.count()) > 0) {
    await retry.click()
    await page.waitForTimeout(1400)
  }
  t.ok('Retry recovers the list after a 500', await recovered(root, isNew, state, total), await root.innerText().then((text) => text.slice(0, 300)).catch((error) => 'root text unavailable: ' + error.message))
  await shot(page, outDir, 'errors-recovered')

  // ── 2. network failure on refresh ─────────────────────────────────────────
  const abortHandler = async (route) => {
    if (route.request().method() === 'GET') await route.abort('failed')
    else await route.continue()
  }
  await page.route(statePattern, abortHandler)
  const refreshAgain = root.getByRole('button', { name: /刷新|Refresh/ }).first()
  await refreshAgain.click()
  await page.waitForTimeout(1100)
  const offlineText = await root.innerText()
  t.ok('network failure shows a readable error', /could not be read|无法读取|读取[^\n]{0,12}失败|network|网络|fetch|加载失败/i.test(offlineText), offlineText.slice(0, 400))
  const retry2 = root.getByRole('button', { name: /重试|Retry/ }).first()
  t.ok('network failure offers a Retry control', (await retry2.count()) > 0, offlineText.slice(0, 400))
  await page.unroute(statePattern, abortHandler)
  if ((await retry2.count()) > 0) {
    await retry2.click()
    await page.waitForTimeout(1500)
  }
  t.ok('Retry recovers after a network failure', await recovered(root, isNew, state, total), await root.innerText().then((text) => text.slice(0, 300)).catch((error) => 'root text unavailable: ' + error.message))
  await shot(page, outDir, 'errors-recovered-2')

  const diag = session.diag.summary()
  t.eq('no page errors from injected failures', diag.pageErrors.length, 0, JSON.stringify(diag.pageErrors))
  t.eq('injected error case performs no writes', diag.applyRequests, 0, JSON.stringify(diag.applyResponses))
  if (diag.consoleErrors.length > 0) t.note('console errors during injected failures: ' + JSON.stringify(diag.consoleErrors).slice(0, 300), '')
}
