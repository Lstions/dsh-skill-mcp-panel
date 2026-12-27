/**
 * Backend MCP reliability + compatibility acceptance tests.
 * Run: node test/backend-mcp.mjs
 *
 * Covers: optional detailCode/detailParams on the major refusal paths,
 * per-row lastError (deep-sanitized, cleared after success/configure/reregister),
 * mount timeout + dispose cleanup, serialized declarations (concurrent add does
 * not lose updates), and dispose-during-mount cancellation.
 */
import { pathToFileURL } from 'node:url'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const imp = (name) => import(pathToFileURL(join(here, '..', 'lib', name)).href)
const { createMcpManager, MCP_CLIENT_MODULE } = await imp('mcp.js')
const { OP, STATUS } = await imp('contract.js')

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
const stdio = (extra = {}) => ({
  transport: 'stdio', command: process.execPath, args: ['srv.js'], env: {}, cwd: '', ...extra,
})

function makeEnv(options = {}) {
  let declared = []
  const writes = []
  let disposeCount = 0
  let pluginMode = options.mode ?? 'success'
  let pluginError = null
  let loaderService = options.loader === false
    ? undefined
    : { async import() { return { apply() {} } } }
  let mountStartedResolve
  const mountStarted = new Promise((resolve) => { mountStartedResolve = resolve })
  const writeDelayMs = options.writeDelayMs ?? 0
  const tools = {
    getAll() {
      return [
        { name: 'mcp__alpha__ping', description: 'alpha ping' },
        { name: 'mcp__beta__ping', description: 'beta ping' },
        { name: 'mcp__hang__ping', description: 'hang ping' },
        { name: 'mcp__leaky__ping', description: 'leaky ping' },
      ]
    },
  }
  const ctx = {
    get(name) {
      if (name === 'tools') return tools
      if (name === 'loader') return loaderService
      return undefined
    },
    plugin(_plugin, _config) {
      mountStartedResolve()
      if (pluginMode === 'hang') {
        return {
          then() {},
          dispose() { disposeCount += 1; return Promise.resolve() },
        }
      }
      if (pluginMode === 'throw') {
        return {
          then(resolve, reject) { reject(pluginError) },
          dispose() { disposeCount += 1; return Promise.resolve() },
        }
      }
      return {
        then(resolve) { resolve(undefined); return Promise.resolve() },
        dispose() { disposeCount += 1; return Promise.resolve() },
      }
    },
    logger: { info() {}, warn() {}, error() {} },
  }
  const manager = createMcpManager({
    ctx,
    readDeclared: () => declared,
    writeDeclared: async (next) => {
      if (writeDelayMs > 0) await sleep(writeDelayMs)
      writes.push(next.map((item) => item.serverName))
      declared = next.map((item) => ({ ...item, config: { ...item.config } }))
    },
    mountTimeoutMs: options.mountTimeoutMs ?? 40,
    log: () => {},
  })
  return {
    manager, ctx,
    get declared() { return declared },
    get writes() { return writes },
    get disposeCount() { return disposeCount },
    mountStarted,
    setMode(mode, error) { pluginMode = mode; pluginError = error ?? null },
    setLoader(value) { loaderService = value },
  }
}

// ── 1. refusal detailCode coverage (major paths) ──────────────────────────
{
  const env = makeEnv()
  const badCommand = await env.manager.apply({
    kind: OP.MCP_ADD, serverName: 'alpha', config: stdio({ command: '/nonexistent/definitely-no-command' }),
  })
  check('missing command is refused', badCommand.status, STATUS.REFUSED)
  check('missing command carries command-not-found', badCommand.detailCode, 'command-not-found')
  checkTrue('missing command detail keeps original English text', badCommand.detail.includes('was not added') && badCommand.detail.includes('does not exist or is not executable'))
  check('missing command persists nothing', env.declared.length, 0)

  const badConfig = await env.manager.apply({ kind: OP.MCP_ADD, serverName: 'badcfg', config: { transport: 'stdio', args: [] } })
  check('invalid config is refused', badConfig.status, STATUS.REFUSED)
  check('invalid config carries config-invalid', badConfig.detailCode, 'config-invalid')
  checkTrue('invalid config detail is unchanged', badConfig.detail.includes('command is required for a stdio server'))

  const templateToken = '$' + '{oops}'
  const badTemplate = await env.manager.apply({
    kind: OP.MCP_ADD,
    serverName: 'badtpl',
    config: { transport: 'streamable-http', url: 'http://127.0.0.1:1/mcp', headers: { Authorization: 'Bearer ' + templateToken }, expandTemplates: true },
  })
  check('malformed template is refused', badTemplate.status, STATUS.REFUSED)
  check('malformed template carries template-invalid', badTemplate.detailCode, 'template-invalid')
  checkTrue('template detail names the credential template rule', badTemplate.detail.includes('credential template'))

  const credentialToken = '$' + '{credential:NO_SUCH_KEY}'
  const missingCredential = await env.manager.apply({
    kind: OP.MCP_ADD,
    serverName: 'cred',
    config: { transport: 'streamable-http', url: 'http://127.0.0.1:1/mcp', headers: { Authorization: 'Bearer ' + credentialToken } },
  })
  check('missing credential is refused', missingCredential.status, STATUS.REFUSED)
  check('missing credential carries credential-missing', missingCredential.detailCode, 'credential-missing')
  check('credential refusal params carry name/credential for UI interpolation', missingCredential.detailParams, { serverName: 'cred', name: 'NO_SUCH_KEY', credential: 'NO_SUCH_KEY' })

  const added = await env.manager.apply({ kind: OP.MCP_ADD, serverName: 'alpha', config: stdio() })
  check('normal add is applied', added.status, STATUS.APPLIED)
  const duplicate = await env.manager.apply({ kind: OP.MCP_ADD, serverName: 'alpha', config: stdio() })
  check('duplicate add is refused', duplicate.status, STATUS.REFUSED)
  check('duplicate add carries name-duplicate', duplicate.detailCode, 'name-duplicate')
  check('duplicate add params carry name for UI interpolation', duplicate.detailParams, { serverName: 'alpha', name: 'alpha' })

  const multi = await env.manager.apply({
    kind: OP.MCP_IMPORT,
    name: 'one',
    json: JSON.stringify({ mcpServers: { a: { command: process.execPath, args: ['a.js'] }, b: { command: process.execPath, args: ['b.js'] } } }),
  })
  check('multi-server import with one name is import-multi', [multi[0].status, multi[0].detailCode], [STATUS.REFUSED, 'import-multi'])
  check('import-multi params carry the server count', multi[0].detailParams, { count: 2 })
  const unnamed = await env.manager.apply({ kind: OP.MCP_IMPORT, json: JSON.stringify({ command: process.execPath, args: ['a.js'] }) })
  check('unnamed single-server import is import-unnamed', [unnamed[0].status, unnamed[0].detailCode], [STATUS.REFUSED, 'import-unnamed'])
  const unnamedEntries = await env.manager.apply({ kind: OP.MCP_IMPORT, entries: [{ serverName: '', config: stdio() }] })
  check('unnamed reviewed entry is import-unnamed', [unnamedEntries[0].status, unnamedEntries[0].detailCode], [STATUS.REFUSED, 'import-unnamed'])
  const importDup = await env.manager.apply({
    kind: OP.MCP_IMPORT,
    json: JSON.stringify({ mcpServers: { one: { command: process.execPath, args: ['a.js'] }, two: { command: process.execPath, args: ['b.js'] } } }),
  })
  check('valid two-server import applies both', importDup.map((item) => item.status), [STATUS.APPLIED, STATUS.APPLIED])
  await env.manager.dispose()
}

// ── 2. command-not-found at mount + lastError cleared by reregister ───────
{
  const env = makeEnv()
  const declaredDisabled = await env.manager.apply({
    kind: OP.MCP_ADD,
    serverName: 'alpha',
    enabled: false,
    config: stdio({ command: '/nonexistent/definitely-no-command' }),
  })
  check('disabled add with missing command is stored without mounting', declaredDisabled.status, STATUS.APPLIED)
  const enable = await env.manager.apply({ kind: OP.MCP_TOGGLE, serverName: 'alpha', enabled: true })
  check('enabling mount failure is restart-required', enable.status, STATUS.RESTART_REQUIRED)
  check('mount command failure carries command-not-found', enable.detailCode, 'command-not-found')
  const inv1 = await env.manager.describe()
  checkTrue('failed mount surfaces sanitized lastError', typeof inv1.servers[0].lastError === 'string' && inv1.servers[0].lastError.includes('/nonexistent'))
  await env.manager.dispose()
}

// ── 3. mcp-client-unavailable + refresh + configure clears lastError ──────
{
  const env = makeEnv({ loader: false })
  const add = await env.manager.apply({ kind: OP.MCP_ADD, serverName: 'alpha', config: stdio() })
  check('missing client module is restart-required', add.status, STATUS.RESTART_REQUIRED)
  check('missing client module carries mcp-client-unavailable', add.detailCode, 'mcp-client-unavailable')
  const inv1 = await env.manager.describe()
  const row1 = inv1.servers[0]
  checkTrue('client failure visible in lastError', typeof row1.lastError === 'string' && row1.lastError.includes(MCP_CLIENT_MODULE))
  check('mcpClientAvailable is false', inv1.mcpClientAvailable, false)
  env.setLoader({ async import() { return { apply() {} } } })
  env.manager.refresh()
  const configured = await env.manager.apply({ kind: OP.MCP_CONFIGURE, serverName: 'alpha', config: stdio() })
  check('configure works after refresh when module becomes available', configured.status, STATUS.APPLIED)
  const inv2 = await env.manager.describe()
  check('configure success clears lastError field', Object.hasOwn(inv2.servers[0], 'lastError'), false)
  check('mcpClientAvailable true after module present', inv2.mcpClientAvailable, true)
  await env.manager.dispose()
}

// ── 4. mount timeout: dispose attempted, lastError set, reregister clears ─
{
  const env = makeEnv({ mode: 'hang' })
  const added = await env.manager.apply({ kind: OP.MCP_ADD, serverName: 'hang', config: stdio() })
  check('timed-out mount reports restart-required (never applied)', added.status, STATUS.RESTART_REQUIRED)
  check('timed-out mount detail names the timeout', added.detail.includes('timed out after 40ms'), true)
  check('timed-out fiber was disposed', env.disposeCount, 1)
  const inv1 = await env.manager.describe()
  check('timed-out row lastError equals the timeout reason', inv1.servers[0].lastError, 'mount timed out after 40ms')
  env.setMode('success')
  const rereg = await env.manager.apply({ kind: OP.MCP_REREGISTER, serverName: 'hang' })
  check('re-register succeeds once mount works', rereg.status, STATUS.APPLIED)
  const inv2 = await env.manager.describe()
  check('re-register success clears lastError', Object.hasOwn(inv2.servers[0], 'lastError'), false)
  await env.manager.dispose()
}

// ── 5. lastError sanitization: no secret values, no URL password ──────────
{
  const env = makeEnv({ mode: 'throw' })
  const secret = 'ghp_FTCHOI_SECRET_047'
  env.setMode('throw', new Error('connect failed ' + secret + ' https://user:pw-' + secret + '@host.example/mcp?token=' + secret))
  const added = await env.manager.apply({
    kind: OP.MCP_ADD, serverName: 'leaky', config: stdio({ env: { API_TOKEN: secret, PLAIN: 'visible' } }),
  })
  check('throwing mount is restart-required', added.status, STATUS.RESTART_REQUIRED)
  const inv = await env.manager.describe()
  const text = JSON.stringify(inv)
  check('describe output never contains the secret value', text.includes(secret), false)
  check('describe output never contains a raw URL password', text.includes('pw-' + secret), false)
  check('ApplyResult.detail never contains the secret value', added.detail.includes(secret), false)
  check('ApplyResult.detail never contains a raw URL password', added.detail.includes('pw-' + secret), false)
  check('ApplyResult.detail never contains a raw URL query token', added.detail.includes('token=' + secret), false)
  checkTrue('detail keeps ordinary error context', added.detail.includes('connect failed'))
  checkTrue('lastError exists and keeps non-secret context', typeof inv.servers[0].lastError === 'string' && inv.servers[0].lastError.includes('connect failed'))
  check('lastError equals the sanitized detail fragment', inv.servers[0].lastError.includes('host.example'), true)
  await env.manager.dispose()
}

// ── 5b. detail sanitization on toggle / configure / import / template errors ─
{
  const secret = 'ghp_DETAIL_SECRET_882'
  const leakError = () => new Error('boom ' + secret + ' https://user:pw-' + secret + '@host.example/mcp?token=' + secret)

  // toggle enable path: stored declaration config supplies the secret values
  const toggleEnv = makeEnv()
  const stored = await toggleEnv.manager.apply({
    kind: OP.MCP_ADD, serverName: 'toggle-leak', enabled: false, config: stdio({ env: { API_TOKEN: secret } }),
  })
  check('secret-bearing disabled declaration is stored', stored.status, STATUS.APPLIED)
  toggleEnv.setMode('throw', leakError())
  const toggleFail = await toggleEnv.manager.apply({ kind: OP.MCP_TOGGLE, serverName: 'toggle-leak', enabled: true })
  check('toggle mount failure is not applied', toggleFail.status === STATUS.RESTART_REQUIRED || toggleFail.status === STATUS.REFUSED, true)
  check('toggle detail never contains the env secret', toggleFail.detail.includes(secret), false)
  check('toggle detail never contains URL password/query secrets', toggleFail.detail.includes('pw-' + secret) || toggleFail.detail.includes('token=' + secret), false)
  checkTrue('toggle detail keeps the sanitized reason', toggleFail.detail.includes('boom ••••••'))
  await toggleEnv.manager.dispose()

  // configure path
  const configureEnv = makeEnv()
  const configured = await configureEnv.manager.apply({ kind: OP.MCP_ADD, serverName: 'cfg-leak', config: stdio({ env: { API_TOKEN: secret } }) })
  check('secret-bearing configure fixture is applied', configured.status, STATUS.APPLIED)
  configureEnv.setMode('throw', leakError())
  const configureFail = await configureEnv.manager.apply({ kind: OP.MCP_CONFIGURE, serverName: 'cfg-leak', config: stdio({ env: { API_TOKEN: secret } }) })
  check('configure failure is not applied', configureFail.status, STATUS.RESTART_REQUIRED)
  check('configure detail never contains the env secret', configureFail.detail.includes(secret), false)
  check('configure detail never contains URL password/query secrets', configureFail.detail.includes('pw-' + secret) || configureFail.detail.includes('token=' + secret), false)
  await configureEnv.manager.dispose()

  // import path (raw document carries the secret)
  const importEnv = makeEnv({ mode: 'throw' })
  importEnv.setMode('throw', leakError())
  const imported = await importEnv.manager.apply({
    kind: OP.MCP_IMPORT,
    json: JSON.stringify({ mcpServers: { 'import-leak': { command: process.execPath, args: ['x.js'], env: { API_TOKEN: secret } } } }),
  })
  check('secret-bearing import reaches mount failure', imported[0].status, STATUS.RESTART_REQUIRED)
  check('import detail never contains the env secret', imported[0].detail.includes(secret), false)
  check('import detail never contains URL password/query secrets', imported[0].detail.includes('pw-' + secret) || imported[0].detail.includes('token=' + secret), false)
  await importEnv.manager.dispose()

  // template syntax error echoing a secret-looking value under a secret key
  const tplEnv = makeEnv()
  const malformed = 'Bearer ' + secret + ' $' + '{oops}'
  const tplFail = await tplEnv.manager.apply({
    kind: OP.MCP_ADD,
    serverName: 'tpl-leak',
    config: stdio({ env: { API_TOKEN: malformed }, expandTemplates: true }),
  })
  check('template failure is refused with template-invalid', [tplFail.status, tplFail.detailCode], [STATUS.REFUSED, 'template-invalid'])
  check('template failure detail never contains the secret', tplFail.detail.includes(secret), false)
  await tplEnv.manager.dispose()
}

// ── 6. concurrent add operations do not lose declarations ─────────────────
{
  const env = makeEnv({ writeDelayMs: 25 })
  const [alpha, beta] = await Promise.all([
    env.manager.apply({ kind: OP.MCP_ADD, serverName: 'alpha', config: stdio() }),
    env.manager.apply({ kind: OP.MCP_ADD, serverName: 'beta', config: stdio() }),
  ])
  check('concurrent adds both report applied', [alpha.status, beta.status], [STATUS.APPLIED, STATUS.APPLIED])
  check('concurrent adds persist both declarations', env.declared.map((item) => item.serverName).sort(), ['alpha', 'beta'])
  check('second write observed the first declaration', env.writes, [['alpha'], ['alpha', 'beta']])
  await env.manager.dispose()
}

// ── 7. dispose during an in-flight mount: abort, dispose fiber, no leak ────
{
  const env = makeEnv({ mode: 'hang', mountTimeoutMs: 5000 })
  const pending = env.manager.apply({ kind: OP.MCP_ADD, serverName: 'hang', config: stdio() })
  await env.mountStarted
  const started = Date.now()
  const disposing = env.manager.dispose()
  const result = await pending
  await disposing
  checkTrue('dispose aborted the pending mount promptly', Date.now() - started < 500)
  check('aborted mount reports restart-required (declaration persisted, not live)', result.status, STATUS.RESTART_REQUIRED)
  check('fiber from aborted mount was disposed', env.disposeCount, 1)
  const after = await env.manager.apply({ kind: OP.MCP_ADD, serverName: 'alpha', config: stdio() })
  check('apply after dispose is refused', after.status, STATUS.REFUSED)
  check('apply after dispose carries generic detailCode', after.detailCode, 'generic')
  checkTrue('apply after dispose explains shutdown', after.detail.includes('shutting down'))
}

console.log('\n' + (failures === 0 ? 'PASS backend-mcp (all checks passed)' : 'FAIL backend-mcp (' + failures + ' failed)'))
process.exit(failures === 0 ? 0 : 1)
