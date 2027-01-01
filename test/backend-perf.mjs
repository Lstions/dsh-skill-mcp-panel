/**
 * Backend Phase 1 structural/performance acceptance tests.
 * Run: node test/backend-perf.mjs
 *
 * Measures, on a synthetic 139-skill / 24-category tree (same scale as the
 * requirements document) and on an MCP inventory with 16 rows x 40 tools:
 *   - warm GET config reads and zero full-config serialization
 *   - zero filesystem scans on warm GET and on skill toggle/bulk
 *   - exactly one whole-tree scan after explicit state.invalidate()
 *   - 139-skill warm GET P95 budget (strict 2ms, default gate 50ms)
 *   - 50 declared MCP servers warm GET P95 budget (strict 8ms, default gate 50ms)
 *   - describe() enumerates the tool registry exactly once
 *
 * Timing is env-configurable because the default `node test/all.mjs` gate must
 * not flake on a loaded machine: set DSH_PERF_STRICT=1 for the tight budgets
 * (2/8/5ms) used when producing acceptance numbers; structural counters
 * (zero scans, <=8 config reads, zero full-config stringify, single scan after
 * invalidate, describe enumerating the registry once) are always hard checks.
 */
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { performance } from 'node:perf_hooks'
import { createSkillMcpPanel } from '../lib/index.js'
import { createMcpManager, MCP_CLIENT_MODULE } from '../lib/mcp.js'
import { createStateBuilder } from '../lib/state.js'
import { OP, ROUTE_STATE, ROUTE_APPLY, STATUS } from '../lib/contract.js'
import { bootRegistry, makeFsService } from './host-harness.mjs'
import { makeRequest } from '../tests/verify/lib/http-harness.mjs'

const STRICT_TIMING = process.env.DSH_PERF_STRICT === '1'
const GET_139_P95_BUDGET = STRICT_TIMING ? 2 : 50
const GET_50MCP_P95_BUDGET = STRICT_TIMING ? 8 : 50
const DESCRIBE_P95_BUDGET = STRICT_TIMING ? 5 : 25

let failures = 0
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (ok ? '' : '\n      expected ' + JSON.stringify(expected) + '\n      actual   ' + JSON.stringify(actual)))
  if (!ok) failures += 1
}
function checkTrue(label, value) {
  check(label, value === true, true)
}
function pct(sorted, q) {
  return sorted[Math.min(sorted.length - 1, Math.ceil(q * sorted.length) - 1)]
}
function stat(values) {
  const sorted = [...values].sort((a, b) => a - b)
  return {
    n: sorted.length,
    p50: Number(pct(sorted, 0.5).toFixed(2)),
    p95: Number(pct(sorted, 0.95).toFixed(2)),
    max: Number(sorted[sorted.length - 1].toFixed(2)),
    mean: Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(2)),
  }
}
function fullConfigStringifySpy() {
  const original = JSON.stringify
  let count = 0
  JSON.stringify = function (value, ...rest) {
    if (
      value !== null && typeof value === 'object' && !Array.isArray(value) &&
      Object.hasOwn(value, 'skills') && Object.hasOwn(value, 'mcpServers') && Object.hasOwn(value, 'entryMode')
    ) count += 1
    return original.call(this, value, ...rest)
  }
  return {
    get count() { return count },
    restore() { JSON.stringify = original },
  }
}

const root = await mkdtemp(join(tmpdir(), 'backend-perf-'))
for (let c = 0; c < 24; c += 1) {
  const cat = 'cat-' + String(c).padStart(2, '0')
  for (let k = 0; k < 6; k += 1) {
    const n = c * 6 + k
    if (n >= 139) break
    const name = 'skill-' + String(n).padStart(3, '0')
    await mkdir(join(root, cat, name), { recursive: true })
    const body = '# ' + name + '\n\n' + 'body line for realism\n'.repeat(80)
    await writeFile(join(root, cat, name, 'SKILL.md'),
      '---\nname: ' + name + '\ndescription: "Benchmark skill ' + name + ' in ' + cat + '."\nversion: 1.0.0\n---\n\n' + body)
  }
}

const counts = { listDir: 0, readText: 0 }
const innerFs = makeFsService()
const countedFs = {
  resolve: (p) => innerFs.resolve(p),
  stat: (t) => innerFs.stat(t),
  listDir: (t) => { counts.listDir += 1; return innerFs.listDir(t) },
  readText: (t) => { counts.readText += 1; return innerFs.readText(t) },
}

async function boot(extra = {}) {
  const registry = await bootRegistry()
  const ctx = registry.ctx
  ctx.provide('fs', countedFs)
  ctx.logger = { info() {}, warn() {}, error() {} }
  const base = {
    roots: [root], maxDepth: 4, rank: 300, includeHidden: false, includeFlatRootFiles: true,
    watch: false, watchDebounceMs: 250, duplicatePolicy: 'first-wins',
    providerName: 'nested-filesystem', skills: {}, writeAccess: 'same-origin',
    mcpServers: [], entryMode: 'sidebar', ...extra,
  }
  let resolved = { ...base }
  let sourceCalls = 0
  let mutateCalls = 0
  let hooksRef
  const settingsService = {
    writable: true,
    installSection(_owner, _ns, _schema, _entry, hooks) {
      hooksRef = hooks
      hooks.setSource(() => { sourceCalls += 1; return resolved })
      hooks.onChange?.()
    },
    async mutate(_ns, ops) {
      mutateCalls += 1
      const next = { ...resolved, skills: { ...(resolved.skills ?? {}) } }
      for (const op of ops) {
        if (op.path[0] === 'skills') {
          if (op.op === 'set') next.skills[op.path[1]] = op.value
          else delete next.skills[op.path[1]]
        } else if (op.op === 'set') {
          next[op.path[0]] = op.value
        } else {
          delete next[op.path[0]]
        }
      }
      resolved = next
      hooksRef.onChange?.()
    },
  }
  const routes = new Map()
  let handle
  await ctx.plugin({
    name: 'backend-perf-host',
    inject: ['skills'],
    apply(pluginCtx) {
      pluginCtx.provide('settings', settingsService)
      pluginCtx.provide('webServer', {
        register(route) {
          routes.set(route.path, route.handler)
          return () => routes.delete(route.path)
        },
      })
      handle = createSkillMcpPanel(pluginCtx, base)
    },
  }, {})
  async function getState() {
    const { req, res } = makeRequest({ method: 'GET', host: '127.0.0.1:3080' })
    await routes.get(ROUTE_STATE)(req, res)
    return { status: res.statusCode, body: JSON.parse(res.capturedBody), bytes: Buffer.byteLength(res.capturedBody) }
  }
  async function postApply(payload) {
    const { req, res } = makeRequest({
      method: 'POST',
      host: '127.0.0.1:3080',
      origin: 'http://127.0.0.1:3080',
      contentType: 'application/json',
      body: JSON.stringify(payload),
    })
    await routes.get(ROUTE_APPLY)(req, res)
    return { status: res.statusCode, body: JSON.parse(res.capturedBody) }
  }
  return {
    ctx, handle, settingsService,
    getState, postApply,
    get sourceCalls() { return sourceCalls },
    get mutateCalls() { return mutateCalls },
    reset() { sourceCalls = 0; mutateCalls = 0; counts.listDir = 0; counts.readText = 0 },
    get counts() { return { ...counts } },
  }
}

const spot = await boot()
// ── 1. warm GET: zero scans, <=8 config reads, zero full-config stringify ──
await spot.getState()
spot.reset()
const spy = fullConfigStringifySpy()
let one
try {
  one = await spot.getState()
} finally {
  spy.restore()
}
check('warm GET returns 139 skills', one.body.skills.length, 139)
check('warm GET performs zero filesystem scans', spot.counts, { listDir: 0, readText: 0 })
checkTrue('warm GET config reads <= 8 (actual ' + spot.sourceCalls + ')', spot.sourceCalls <= 8)
check('warm GET performs zero full-config JSON.stringify', spy.count, 0)
check('139-skill payload is substantial', one.bytes > 40000, true)
console.log('  info  payload bytes=' + one.bytes)

// ── 2. GET latency over the real handler (10 warm-up, 60 samples) ─────────
const samples = []
for (let i = 0; i < 70; i += 1) {
  const start = performance.now()
  const res = await spot.getState()
  const elapsed = performance.now() - start
  if (i >= 10) samples.push(elapsed)
}
const getStat = stat(samples)
console.log('  info  139-skill GET timings ' + JSON.stringify(getStat))
checkTrue('139-skill warm GET P95 <= ' + GET_139_P95_BUDGET + 'ms (actual ' + getStat.p95 + 'ms, strict=' + STRICT_TIMING + ')', getStat.p95 <= GET_139_P95_BUDGET)

// ── 3. single HTTP toggle: zero scans, revision advances, row flipped ─────
let state = (await spot.getState()).body
spot.reset()
const beforeRevision = state.revision
const toggle = await spot.postApply({
  revision: state.revision,
  ops: [{ kind: OP.SKILL_TOGGLE, name: 'skill-000', enabled: false }],
})
check('toggle returns 200', toggle.status, 200)
check('toggle result is applied', toggle.body.results[0].status, STATUS.APPLIED)
checkTrue('toggle detail reports disabled', toggle.body.results[0].detail.includes('is disabled'))
check('toggle performs zero filesystem scans', spot.counts, { listDir: 0, readText: 0 })
check('toggle persisted exactly one settings write', spot.mutateCalls, 1)
checkTrue('toggle advances state revision', toggle.body.state.revision > beforeRevision)
const flipped = toggle.body.state.skills.find((row) => row.name === 'skill-000')
check('toggled row disabled/effective', [flipped.enabled, flipped.effective], [false, true])
checkTrue('toggled row invocation flags false', flipped.modelInvocable === false && flipped.userInvocable === false)

// ── 4. bulk toggle 50 rows: one write, zero scans ─────────────────────────
state = (await spot.getState()).body
spot.reset()
const bulkRows = []
for (let i = 1; i <= 50; i += 1) bulkRows.push({ name: 'skill-' + String(i).padStart(3, '0'), enabled: i % 2 === 0 })
const bulk = await spot.postApply({ revision: state.revision, ops: [{ kind: OP.SKILL_BULK, skills: bulkRows }] })
check('bulk returns 200 with one result per row', [bulk.status, bulk.body.results.length], [200, 50])
check('bulk performs zero filesystem scans', spot.counts, { listDir: 0, readText: 0 })
check('bulk persists in one settings write', spot.mutateCalls, 1)
const again = await spot.getState()
spot.reset()
const spy2 = fullConfigStringifySpy()
try { await spot.getState() } finally { spy2.restore() }
check('warm GET with 25 disabled names still zero scans', spot.counts, { listDir: 0, readText: 0 })
checkTrue('warm GET with disabled names config reads <= 8 (actual ' + spot.sourceCalls + ')', spot.sourceCalls <= 8)
check('warm GET with disabled names zero full-config stringify', spy2.count, 0)
check('25 disabled rows are effective', again.body.skills.filter((row) => row.enabled === false && row.effective === true).length >= 25, true)

// ── 4b. projection-only config change (rank) never walks the filesystem ───
state = (await spot.getState()).body
spot.reset()
const setRank = await spot.postApply({ revision: state.revision, ops: [{ kind: OP.CONFIG_SET, path: ['rank'], value: 350 }] })
check('rank config.set is applied', [setRank.status, setRank.body.results[0].status], [200, STATUS.APPLIED])
check('rank change performs zero filesystem scans', spot.counts, { listDir: 0, readText: 0 })
const ranked = await spot.getState()
check('rank change is reflected in skill rows without rescan', ranked.body.skills.find((row) => row.name === 'skill-060').rank, 350)

// ── 5. explicit invalidate(): still exactly ONE real rescan (compat gate) ─
spot.handle.state.invalidate()
spot.reset()
await spot.handle.state.build()
check('explicit state.invalidate() rescans exactly 139 files once', spot.counts.readText, 139)
check('explicit state.invalidate() walks exactly 164 directories once', spot.counts.listDir, 164)

await spot.ctx.fiber.dispose()

// ── 6. 50 declared MCP servers in config: bound warm GET cost ────────────
const decls = []
for (let s = 0; s < 50; s += 1) {
  const env = {}
  for (let k = 0; k < 10; k += 1) env['ENV_' + k] = k === 0 ? 'real-secret-value-' + s : 'plain-value-' + k
  decls.push({
    serverName: 'srv-' + s,
    enabled: true,
    note: 'note for server ' + s,
    config: { transport: 'stdio', command: 'node', args: ['srv-' + s + '.js'], env, cwd: '' },
  })
}
const big = await boot({ mcpServers: decls })
await big.getState()
const bigSamples = []
for (let i = 0; i < 40; i += 1) {
  const start = performance.now()
  await big.getState()
  const elapsed = performance.now() - start
  if (i >= 10) bigSamples.push(elapsed)
}
const bigStat = stat(bigSamples)
console.log('  info  50-MCP-server warm GET timings ' + JSON.stringify(bigStat))
big.reset()
const spy3 = fullConfigStringifySpy()
let bigOne
try { bigOne = await big.getState() } finally { spy3.restore() }
checkTrue('50-MCP warm GET P95 <= ' + GET_50MCP_P95_BUDGET + 'ms (actual ' + bigStat.p95 + 'ms, strict=' + STRICT_TIMING + ')', bigStat.p95 <= GET_50MCP_P95_BUDGET)
check('50-MCP warm GET zero scans', big.counts, { listDir: 0, readText: 0 })
checkTrue('50-MCP warm GET config reads <= 8 (actual ' + big.sourceCalls + ')', big.sourceCalls <= 8)
check('50-MCP warm GET zero full-config stringify', spy3.count, 0)
check('50 declared servers reported', bigOne.body.mcp.servers.filter((row) => row.declared === true).length, 50)
checkTrue('50-MCP payload stays compact (< 150KB)', bigOne.bytes < 150000)
console.log('  info  50-MCP payload bytes=' + bigOne.bytes)
await big.ctx.fiber.dispose()

// ── 7. MCP describe: ONE registry enumeration for 16 rows x 40 tools ──────
const T = 40
const S = 8
let getAllCalls = 0
const allTools = []
for (let s = 0; s < S; s += 1) {
  for (let t = 0; t < T; t += 1) {
    allTools.push({ name: 'mcp__srv' + s + '__tool_' + String(t).padStart(2, '0'), description: 'tool ' + t + ' of srv' + s })
  }
}
allTools.push({ name: 'builtin__unrelated', description: 'unrelated' })
const toolsRegistry = { getAll() { getAllCalls += 1; return allTools } }
const fakeDecls = []
const fakeLoaderRows = []
for (let s = 0; s < S; s += 1) {
  fakeDecls.push({ serverName: 'srv' + s, enabled: true, note: '', config: { transport: 'stdio', command: 'node', args: ['s' + s + '.js'], env: {}, cwd: '' } })
  fakeLoaderRows.push({
    id: String(s + 1),
    options: { name: MCP_CLIENT_MODULE, config: { serverName: 'outer' + s, transport: 'stdio', command: 'node', args: ['o.js'], env: {} }, disabled: false },
    fiber: { state: 2 },
  })
}
const fakeCtx = {
  get(name) {
    if (name === 'tools') return toolsRegistry
    if (name === 'pluginManager') return { async listPlugins() { return fakeLoaderRows.map((_, i) => ({ entryId: String(i + 1), enabled: true, patchId: 'p' + i })) } }
    if (name === 'loader') return { entries() { return fakeLoaderRows } }
    return undefined
  },
  logger: { info() {}, warn() {}, error() {} },
}
const manager = createMcpManager({ ctx: fakeCtx, readDeclared: () => fakeDecls, writeDeclared: async () => {}, log: () => {} })
getAllCalls = 0
const inventory = await manager.describe()
check('describe enumerates the tool registry exactly once', getAllCalls, 1)
check('16 MCP rows described', inventory.servers.length, 16)
check('declared rows expose 40 tools each', inventory.servers.filter((row) => row.declared).map((row) => row.toolCount), [40, 40, 40, 40, 40, 40, 40, 40])
check('tools grouped under the right server', inventory.servers.find((row) => row.serverName === 'srv7').tools[0].name, 'mcp__srv7__tool_00')
check('outer rows expose zero tools for srv namespaces', inventory.servers.find((row) => row.serverName === 'outer7').toolCount, 0)
check('normal inventory rows omit lastError', inventory.servers.some((row) => Object.hasOwn(row, 'lastError')), false)
const descSamples = []
for (let i = 0; i < 30; i += 1) {
  const start = performance.now()
  await manager.describe()
  descSamples.push(performance.now() - start)
}
const descStat = stat(descSamples)
console.log('  info  describe timings ' + JSON.stringify(descStat) + ' inventoryBytes=' + Buffer.byteLength(JSON.stringify(inventory)))
checkTrue('describe P95 <= ' + DESCRIBE_P95_BUDGET + 'ms (actual ' + descStat.p95 + 'ms, strict=' + STRICT_TIMING + ')', descStat.p95 <= DESCRIBE_P95_BUDGET)

// ── 8. concurrent state builds keep their own winner-rank layer index ──────
{
  const scopeKey = { id: 'scope' }
  let releaseA
  const gateA = new Promise((resolve) => { releaseA = resolve })
  let scopeReads = 0
  let layerCalls = 0
  const hostList = [{ name: 'x', provider: 'p', path: '/x/SKILL.md', description: 'X', invocation: { modelInvocable: true, userInvocable: true } }]
  const scopeList = [{ name: 'hidden', provider: 'other', path: '/hidden/SKILL.md', description: 'H', invocation: { modelInvocable: true, userInvocable: true } }]
  const scopeLayer = { id: 'scope' }
  const globalLayer = { id: 'global' }
  const ctx = {
    skills: {
      revision: 1,
      layers: {
        global: globalLayer,
        scoped: new Map([[scopeKey, scopeLayer]]),
        peek(key) { return key === scopeKey ? scopeLayer : undefined },
      },
      async list(options = {}) {
        if (options.scope === scopeKey) {
          scopeReads += 1
          if (scopeReads === 1) await gateA
          return scopeList
        }
        return hostList
      },
      async listLayerCandidates(layer) {
        if (layer.id !== 'global') return { entries: [] }
        layerCalls += 1
        return {
          entries: [{ candidate: { name: 'x', path: '/x/SKILL.md', rank: layerCalls === 1 ? 11 : 22 }, provider: { name: 'p' }, providerOrder: 0, localOrder: 0 }],
        }
      },
    },
  }
  const baseConfig = { providerName: 'nested-filesystem', roots: [], maxDepth: 4, rank: 300, includeHidden: false, includeFlatRootFiles: true, duplicatePolicy: 'first-wins', watch: false, watchDebounceMs: 250, writeAccess: 'same-origin', entryMode: 'sidebar' }
  let configCalls = 0
  const builder = createStateBuilder({
    ctx,
    provider: { lastReport: { roots: [], errors: [], skipped: [], duplicates: [] }, lastIndex: { byName: new Map(), roots: [] } },
    readConfig: () => { configCalls += 1; return configCalls === 1 ? { ...baseConfig, rank: 300 } : { ...baseConfig, rank: 400 } },
    readDisabled: () => new Set(['hidden']),
    readMcp: () => ({ servers: [], managerAvailable: false, mcpClientAvailable: false }),
    readWriteAccess: () => 'same-origin',
    isWritable: () => true,
    log: () => {},
  })
  const pendingA = builder.build()
  for (let i = 0; i < 50 && scopeReads === 0; i += 1) await new Promise((resolve) => setImmediate(resolve))
  check('build A reached its scope read', scopeReads, 1)
  const resultB = await builder.build()
  releaseA()
  const resultA = await pendingA
  check('overlapping state builds keep per-build winner ranks', [resultA.skills.find((row) => row.name === 'x').rank, resultB.skills.find((row) => row.name === 'x').rank], [11, 22])
}

await rm(root, { recursive: true, force: true })
console.log('\n' + (failures === 0 ? 'PASS backend-perf (' + 'all checks passed)' : 'FAIL backend-perf (' + failures + ' failed)'))
process.exit(failures === 0 ? 0 : 1)
