/**
 * Backend HTTP fence/queue + ApplyResult code acceptance tests.
 * Run: node test/backend-http.mjs
 *
 * Covers: serialized POST /apply with a stale revision -> exactly one 200 and
 * one 409 with the legacy body shape; success builds state once (no pre-build);
 * legacy deps without readRevision still work; error fallback state includes
 * pages: []; read-only 403 carries provider-unwritable; skill/config operation
 * detailCode coverage.
 */
import { pathToFileURL } from 'node:url'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHttpRoutes } from '../lib/http.js'
import { OP, ROUTE_APPLY, ROUTE_STATE, STATUS } from '../lib/contract.js'
import { createSkillMcpPanel } from '../lib/index.js'
import { makeCtx, makeFsService } from './harness.mjs'
import { makeRequest } from '../tests/verify/lib/http-harness.mjs'

let failures = 0
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (ok ? '' : '\n      expected ' + JSON.stringify(expected) + '\n      actual   ' + JSON.stringify(actual)))
  if (!ok) failures += 1
}
function checkTrue(label, value) {
  check(label, value === true, true)
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function makeRoutes(options = {}) {
  const handlers = new Map()
  const ctx = {
    inject(names, callback) {
      if (names.includes('webServer')) {
        callback({ webServer: { register(route) { handlers.set(route.path, route.handler); return () => handlers.delete(route.path) } } })
      }
    },
    effect() {},
  }
  let revision = 1
  let builds = 0
  let order = []
  let applied = []
  const buildState = async () => {
    builds += 1
    order.push('build')
    if (options.throwBuild === true) throw new Error('state explode')
    return {
      version: 1, revision, writable: true, writeAccess: 'same-origin',
      roots: [], skills: [], conflicts: [], errors: [],
      mcp: { servers: [], managerAvailable: false, mcpClientAvailable: false },
      pages: [], config: {},
    }
  }
  const applyOps = async (ops, meta) => {
    order.push('apply')
    await sleep(options.applyDelayMs ?? 0)
    applied.push(ops.map((op) => op.name ?? op.path?.[0] ?? op.kind))
    revision += 1
    return ops.map((op) => ({
      kind: op.kind, ok: true, status: STATUS.APPLIED,
      detail: 'applied ' + (op.name ?? ''),
      target: op.name,
      metaRevision: meta?.revision,
    }))
  }
  const deps = {
    ctx, buildState, applyOps,
    readWriteAccess: () => options.writeAccess ?? 'same-origin',
    isWritable: () => options.writable !== false,
  }
  if (options.withReadRevision !== false) deps.readRevision = () => revision
  createHttpRoutes(deps)
  async function request(route, opts) {
    const { req, res } = makeRequest(opts)
    await handlers.get(route)(req, res)
    return { status: res.statusCode, body: JSON.parse(res.capturedBody) }
  }
  return {
    handlers, request,
    get revision() { return revision },
    get builds() { return builds },
    get order() { return order },
    get applied() { return applied },
    reset() { builds = 0; order = []; applied = [] },
  }
}

// ── 1. success builds state exactly once, after the write ─────────────────
{
  const env = makeRoutes()
  const result = await env.request(ROUTE_APPLY, {
    method: 'POST', host: '127.0.0.1:3080', origin: 'http://127.0.0.1:3080',
    contentType: 'application/json',
    body: JSON.stringify({ revision: 1, ops: [{ kind: OP.SKILL_TOGGLE, name: 'alpha', enabled: false }] }),
  })
  check('successful apply responds 200', result.status, 200)
  check('successful apply builds state exactly once', env.builds, 1)
  check('fence/apply/build order is apply then build', env.order, ['apply', 'build'])
  check('successful apply echoes post-write revision', result.body.state.revision, 2)
  check('successful result keeps legacy fields', [result.body.results[0].status, result.body.results[0].target, result.body.results[0].detail], [STATUS.APPLIED, 'alpha', 'applied alpha'])
}

// ── 2. concurrent stale-revision writes: one 200 and one 409, no lost write ─
{
  const env = makeRoutes({ applyDelayMs: 25 })
  const makePost = () => env.request(ROUTE_APPLY, {
    method: 'POST', host: '127.0.0.1:3080', origin: 'http://127.0.0.1:3080',
    contentType: 'application/json',
    body: JSON.stringify({ revision: 1, ops: [{ kind: OP.SKILL_TOGGLE, name: 'race', enabled: false }] }),
  })
  const [left, right] = await Promise.all([makePost(), makePost()])
  const statuses = [left.status, right.status].sort((a, b) => a - b)
  check('concurrent same-revision writes give one 200 and one 409', statuses, [200, 409])
  const conflict = left.status === 409 ? left : right
  const accepted = left.status === 200 ? left : right
  check('only one write was applied', env.applied.length, 1)
  check('409 body keeps the legacy refusal shape', conflict.body.results[0], {
    kind: 'unknown', ok: false, status: 'refused',
    detail: 'Refused: the state moved from revision 1 to 2; re-read it and retry.',
  })
  check('409 echoes the current state revision', conflict.body.state.revision, 2)
  check('accepted write echoed revision 1 as its fence', accepted.body.results[0].metaRevision, 1)
  check('one post-batch build per accepted/conflict path', env.builds, 2)
  checkTrue('409 carries no success result', conflict.body.results.every((item) => item.ok === false))
}

// ── 3. concurrent writes WITHOUT revision serialize (no lost update) ──────
{
  const env = makeRoutes({ applyDelayMs: 15 })
  const makePost = (name) => env.request(ROUTE_APPLY, {
    method: 'POST', host: '127.0.0.1:3080', origin: 'http://127.0.0.1:3080',
    contentType: 'application/json',
    body: JSON.stringify({ ops: [{ kind: OP.SKILL_TOGGLE, name, enabled: false }] }),
  })
  const [one, two] = await Promise.all([makePost('one'), makePost('two')])
  check('revision-less concurrent writes both succeed', [one.status, two.status], [200, 200])
  check('revision-less writes apply in queue order', env.applied, [['one'], ['two']])
  check('revision advances once per accepted batch', env.revision, 3)
}

// ── 4. legacy deps without readRevision keep working (2 builds) ────────────
{
  const env = makeRoutes({ withReadRevision: false })
  const result = await env.request(ROUTE_APPLY, {
    method: 'POST', host: '127.0.0.1:3080', origin: 'http://127.0.0.1:3080',
    contentType: 'application/json',
    body: JSON.stringify({ revision: 1, ops: [{ kind: OP.SKILL_TOGGLE, name: 'legacy', enabled: false }] }),
  })
  check('legacy deps apply still returns 200', result.status, 200)
  check('legacy deps fall back to pre-build + post-build', env.builds, 2)
}

// ── 5. error fallback state is contract-complete (pages: []) ───────────────
{
  const env = makeRoutes({ writable: false })
  const readOnly = await env.request(ROUTE_APPLY, {
    method: 'POST', host: '127.0.0.1:3080', origin: 'http://127.0.0.1:3080',
    contentType: 'application/json',
    body: JSON.stringify({ ops: [] }),
  })
  check('read-only apply is 403', readOnly.status, 403)
  check('read-only refusal carries provider-unwritable', readOnly.body.results[0].detailCode, 'provider-unwritable')
  check('read-only refusal keeps the original detail', readOnly.body.results[0].detail, 'Refused: this host is read-only because its settings provider cannot persist writes.')
  check('read-only fallback state has pages array', readOnly.body.state.pages, [])

  const broken = makeRoutes({ throwBuild: true })
  const get = await broken.request(ROUTE_STATE, { method: 'GET', host: '127.0.0.1:3080' })
  check('state GET failure is 500', get.status, 500)
  check('state GET failure fallback includes pages', get.body.pages, [])
  checkTrue('state GET failure keeps original error text', get.body.errors[0].startsWith('the host could not build the state document:'))
  const failed = await broken.request(ROUTE_APPLY, {
    method: 'POST', host: '127.0.0.1:3080', origin: 'http://127.0.0.1:3080',
    contentType: 'application/json',
    body: JSON.stringify({ ops: [{ kind: OP.SKILL_TOGGLE, name: 'x', enabled: false }] }),
  })
  check('apply build failure is 500 with fallback state', [failed.status, failed.body.state.pages], [500, []])
  check('batch failure result keeps original detail prefix', failed.body.results[0].detail.startsWith('The batch failed:'), true)
}

// ── 6. skill/config operation detailCode coverage at the pipeline level ──
{
  // no settings service -> read-only operations refuse with provider-unwritable
  const readOnlyHarness = makeCtx(makeFsService())
  const readOnly = createSkillMcpPanel(readOnlyHarness.ctx, { roots: [], maxDepth: 4, rank: 300, duplicatePolicy: 'first-wins', providerName: 'nested-filesystem', skills: {}, mcpServers: [] })
  const skillRefused = await readOnly.applyOps([{ kind: OP.SKILL_TOGGLE, name: 'alpha', enabled: false }])
  check('skill toggle without writable settings is refused', skillRefused[0].status, STATUS.REFUSED)
  check('skill toggle refusal carries provider-unwritable', skillRefused[0].detailCode, 'provider-unwritable')
  const bulkRefused = await readOnly.applyOps([{ kind: OP.SKILL_BULK, skills: [{ name: 'a', enabled: false }, { name: 'b', enabled: true }] }])
  check('bulk refusals each carry provider-unwritable', bulkRefused.map((item) => item.detailCode), ['provider-unwritable', 'provider-unwritable'])
  const configSetRefused = await readOnly.applyOps([{ kind: OP.CONFIG_SET, path: ['maxDepth'], value: 5 }])
  check('config.set without settings carries provider-unwritable', configSetRefused[0].detailCode, 'provider-unwritable')
  const configUnsetRefused = await readOnly.applyOps([{ kind: OP.CONFIG_UNSET, path: ['maxDepth'] }])
  check('config.unset without settings carries provider-unwritable', configUnsetRefused[0].detailCode, 'provider-unwritable')

  // writable stub for config validation codes
  const resolvedBase = { roots: [], maxDepth: 4, rank: 300, includeHidden: false, includeFlatRootFiles: true, watch: false, watchDebounceMs: 250, duplicatePolicy: 'first-wins', providerName: 'nested-filesystem', skills: {}, writeAccess: 'same-origin', mcpServers: [], entryMode: 'sidebar' }
  let resolved = { ...resolvedBase }
  let hooksRef
  const settingsService = {
    writable: true,
    installSection(_owner, _ns, _schema, _entry, hooks) {
      hooksRef = hooks
      hooks.setSource(() => resolved)
      hooks.onChange?.()
    },
    async mutate(_ns, ops) {
      const next = { ...resolved, skills: { ...(resolved.skills ?? {}) } }
      for (const op of ops) {
        if (op.op === 'set') next[op.path[0]] = op.value
        else delete next[op.path[0]]
      }
      resolved = next
      hooksRef.onChange?.()
    },
  }
  const harness = makeCtx(makeFsService(), { settings: { settings: settingsService } })
  const handle = createSkillMcpPanel(harness.ctx, { ...resolvedBase })
  const badRange = await handle.applyOps([{ kind: OP.CONFIG_SET, path: ['maxDepth'], value: 0 }])
  check('invalid config.set value is refused', badRange[0].status, STATUS.REFUSED)
  check('invalid config.set carries config-invalid', badRange[0].detailCode, 'config-invalid')
  check('invalid config.set names the field in params', badRange[0].detailParams, { field: 'maxDepth' })
  const unknownField = await handle.applyOps([{ kind: OP.CONFIG_SET, path: ['notAField'], value: 1 }])
  check('unknown config field carries config-invalid', unknownField[0].detailCode, 'config-invalid')
  const specialField = await handle.applyOps([{ kind: OP.CONFIG_SET, path: ['skills'], value: {} }])
  check('managed config field carries config-invalid', specialField[0].detailCode, 'config-invalid')
  const missingKey = await handle.applyOps([{ kind: OP.CONFIG_UNSET, path: [] }])
  check('config.unset without path carries config-invalid', missingKey[0].detailCode, 'config-invalid')
  const generic = await handle.applyOps([{ kind: 'skill.nonsense' }])
  check('unknown operation carries generic', generic[0].detailCode, 'generic')
  check('unknown operation keeps original detail', generic[0].detail, 'Unknown operation kind "skill.nonsense".')
  const validSet = await handle.applyOps([{ kind: OP.CONFIG_SET, path: ['rank'], value: 350 }])
  check('valid config.set is applied', [validSet[0].status, validSet[0].detail], [STATUS.APPLIED, '"rank" is now in force; discovery re-reads it immediately.'])
  check('valid config.set reached configStore', handle.state.build ? (await handle.state.build()).config.rank : 0, 350)
}

console.log('\n' + (failures === 0 ? 'PASS backend-http (all checks passed)' : 'FAIL backend-http (' + failures + ' failed)'))
process.exit(failures === 0 ? 0 : 1)
