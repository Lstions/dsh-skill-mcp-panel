/** PanelApi contract tests: revision fence, single 409 retry, error envelope, version refusal. */
import { PanelApi } from '../src/client/api/panel-api.js'
import { PanelError } from '../src/client/api/errors.js'

const results = []
const check = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  results.push({ label, ok })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : `\n      expected ${JSON.stringify(expected)}\n      actual   ${JSON.stringify(actual)}`}`)
}
const state = (revision) => ({ version: 1, revision, writable: true, skills: [], roots: [], conflicts: [], errors: [], mcp: { servers: [], managerAvailable: true, mcpClientAvailable: true }, config: {} })

// read
{
  const calls = []
  const api = new PanelApi(async (input, init) => { calls.push({ input, init }); return { ok: true, status: 200, json: async () => state(7) } })
  const s = await api.read()
  check('read returns the state and stores the revision', [s.revision, api.revision], [7, 7])
  check('read uses GET /skill-mcp-panel/state', [calls[0].input, calls[0].init.headers.accept], ['/skill-mcp-panel/state', 'application/json'])
}
{
  const api = new PanelApi(async () => ({ ok: true, status: 200, json: async () => ({ version: 99 }) }))
  let message
  try { await api.read() } catch (error) { message = error.message; check('version mismatch is a PanelError with kind version', error instanceof PanelError && error.kind, 'version') }
  check('version mismatch keeps the original wording', message, 'unsupported state version 99')
}
{
  const api = new PanelApi(async () => ({ ok: false, status: 404, json: async () => ({}) }))
  let error
  try { await api.read() } catch (problem) { error = problem }
  check('404 read is an http PanelError', [error instanceof PanelError, error.kind, error.status], [true, 'http', 404])
}
{
  const api = new PanelApi(async () => { throw new TypeError('Failed to fetch') })
  let error
  try { await api.read() } catch (problem) { error = problem }
  check('network read is wrapped as network PanelError', [error instanceof PanelError, error.kind], [true, 'network'])
}

// apply: normal and 409 retry once
{
  const calls = []
  const api = new PanelApi(async (input, init) => {
    calls.push({ input, init })
    if (input === '/skill-mcp-panel/state') return { ok: true, status: 200, json: async () => state(3) }
    const body = JSON.parse(init.body)
    return { ok: true, status: 200, json: async () => ({ results: [{ kind: body.ops[0].kind, ok: true, status: 'applied', detail: 'ok' }], state: state(body.revision + 1) }) }
  })
  const outcome = await api.apply([{ kind: 'skill.toggle', name: 'a', enabled: false }])
  check('apply reads the revision first when unset', calls.map((c) => c.input), ['/skill-mcp-panel/state', '/skill-mcp-panel/apply'])
  check('apply returns results/state/retried', [outcome.results[0].status, outcome.state.revision, outcome.retried, api.revision], ['applied', 4, false, 4])
  check('apply sends the JSON content type', calls[1].init.headers['content-type'], 'application/json')
  check('apply body carries revision and ops', JSON.parse(calls[1].init.body), { revision: 3, ops: [{ kind: 'skill.toggle', name: 'a', enabled: false }] })
}
{
  const posts = []
  let first = true
  const api = new PanelApi(async (input, init) => {
    if (input === '/skill-mcp-panel/state') return { ok: true, status: 200, json: async () => state(3) }
    const body = JSON.parse(init.body)
    posts.push(body)
    if (first) { first = false; return { ok: false, status: 409, json: async () => ({ results: [{ kind: 'unknown', ok: false, status: 'refused', detail: 'stale' }], state: state(9) }) } }
    return { ok: true, status: 200, json: async () => ({ results: [{ kind: body.ops[0].kind, ok: true, status: 'applied', detail: 'ok' }], state: state(10) }) }
  })
  const outcome = await api.apply([{ kind: 'config.set', key: 'rank', value: 5 }])
  check('a 409 retries exactly once', posts.length, 2)
  check('the retry uses the fresh revision', [posts[0].revision, posts[1].revision], [3, 9])
  check('the retry outcome is marked retried', [outcome.retried, outcome.state.revision, api.revision], [true, 10, 10])
}
{
  let count = 0
  const api = new PanelApi(async (input, init) => {
    if (input === '/skill-mcp-panel/state') return { ok: true, status: 200, json: async () => state(3) }
    count += 1
    return { ok: false, status: 409, json: async () => ({ results: [{ kind: 'unknown', ok: false, status: 'refused', detail: 'still stale' }], state: state(20 + count) }) }
  })
  let error
  try { await api.apply([{ kind: 'config.set', key: 'rank', value: 5 }]) } catch (problem) { error = problem }
  check('a second 409 surfaces as a conflict error', [error instanceof PanelError, error.kind, count], [true, 'conflict', 2])
  check('the conflict error keeps body state/results', [error.body.state.revision, error.body.results[0].detail], [22, 'still stale'])
}
{
  const api = new PanelApi(async (input) => {
    if (input === '/skill-mcp-panel/state') return { ok: true, status: 200, json: async () => state(3) }
    return { ok: false, status: 403, json: async () => ({ results: [{ kind: 'unknown', ok: false, status: 'refused', detail: 'read-only host' }], state: { ...state(3), writable: false } }) }
  })
  let error
  try { await api.apply([{ kind: 'mcp.toggle', serverName: 's', enabled: true }]) } catch (problem) { error = problem }
  check('a non-2xx write carries detail and state', [error.kind, error.status, error.body.results[0].detail, error.body.state.writable], ['http', 403, 'read-only host', false])
}

const failed = results.filter((entry) => entry.ok !== true)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
if (failed.length > 0) { console.log('FAILED:\n' + failed.map((e) => '  - ' + e.label).join('\n')); process.exit(1) }
