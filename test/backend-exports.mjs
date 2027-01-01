/**
 * Backend Phase 2 facade compatibility test.
 * Run: node test/backend-exports.mjs
 *
 * Ensures splitting the implementation into config/provider/watcher/mcp-*
 * modules preserved every legacy module path and export the shipped tests and
 * acceptance suite import, and that the live setup handle keeps its keys.
 */
import { pathToFileURL } from 'node:url'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const load = (name) => import(pathToFileURL(join(here, '..', 'lib', name)).href)

let failures = 0
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (ok ? '' : '\n      expected ' + JSON.stringify(expected) + '\n      actual   ' + JSON.stringify(actual)))
  if (!ok) failures += 1
}
function checkTrue(label, value) {
  check(label, value === true, true)
}
function hasAll(moduleExports, names, label) {
  const missing = names.filter((name) => !(name in moduleExports))
  check(label, missing, [])
}

const index = await load('index.js')
hasAll(index, ['name', 'inject', 'Config', 'SETTINGS_NAMESPACE', 'apply', 'createSkillMcpPanel'], 'index.js exports')
check('index name unchanged', index.name, 'skill-mcp-panel')
check('index inject unchanged', index.inject, ['skills'])
check('SETTINGS_NAMESPACE unchanged', index.SETTINGS_NAMESPACE, 'skill-mcp-panel')

const state = await load('state.js')
hasAll(state, ['createStateBuilder', 'maskDeep', 'categoryOf', 'relativeTo', 'UNKNOWN_RANK', 'allowsWrite'], 'state.js exports')
const toggle = await load('toggle.js')
hasAll(toggle, ['SUPPRESS_RANK', 'INVOCATION_OFF', 'SHADOW_NEARER_LAYER', 'SHADOW_UNNAMED', 'readToggles', 'togglesSignature', 'planToggle', 'Suppressor', 'discoverScopes', 'readCatalog', 'readOne', 'judgeHidden', 'verifyDisabled', 'verifyEnabled', 'describeVerdict'], 'toggle.js exports')
const http = await load('http.js')
hasAll(http, ['createHttpRoutes', 'refusal'], 'http.js exports')
const mcp = await load('mcp.js')
hasAll(mcp, ['MCP_CLIENT_MODULE', 'NOTE_MAX_LENGTH', 'SERVER_NAME_PATTERN', 'TRANSPORTS', 'configTemplateStrings', 'createMcpManager', 'default', 'describeFailure', 'describeTarget', 'normalizeConfig', 'normalizeNote', 'parseMcpServers', 'redactUrl', 'resolveCommand'], 'mcp.js facade exports')
check('mcp default export is createMcpManager', mcp.default === mcp.createMcpManager, true)
const pages = await load('pages.js')
hasAll(pages, ['PAGES_SERVICE', 'createPageRegistry'], 'pages.js exports')
const contract = await load('contract.js')
hasAll(contract, ['NS', 'HTTP_PREFIX', 'ROUTE_STATE', 'ROUTE_APPLY', 'STATE_VERSION', 'OP', 'STATUS', 'WRITE_ACCESS', 'maskDict', 'unmaskDict', 'isSameOriginWrite'], 'contract.js exports')

// New internal modules load cleanly and expose the interfaces tests rely on.
const config = await load('config.js')
hasAll(config, ['Config', 'SETTINGS_NAMESPACE', 'createConfigStore', 'normaliseRoots', 'resolveConfig', 'unwrapVolatile'], 'config.js exports')
const provider = await load('provider.js')
hasAll(provider, ['SkillProviderCore', 'parseSkill'], 'provider.js exports')
const watcher = await load('watcher.js')
hasAll(watcher, ['createRootWatcher'], 'watcher.js exports')
const operations = await load('operations.js')
hasAll(operations, ['createApplyOperations'], 'operations.js exports')
const concurrency = await load('concurrency.js')
hasAll(concurrency, ['RevisionClock', 'SerialQueue', 'KeyedMutex', 'withTimeout', 'TimeoutError', 'createAbortError'], 'concurrency.js exports')
const mask = await load('mask.js')
hasAll(mask, ['maskDeep'], 'mask.js exports')

// Live setup handle shape preserved; the Cordis entry itself must return no
// effect, otherwise DSH 0.4.1's Cordis fails the plugin with "Invalid effect".
{
  const { makeCtx, makeFsService } = await load('../test/harness.js').catch(async () => import(pathToFileURL(join(here, 'harness.mjs')).href))
  const harness = makeCtx(makeFsService())
  const handle = index.createSkillMcpPanel(harness.ctx, { roots: [] })
  hasAll(handle, ['provider', 'state', 'http', 'mcp', 'applyOps', 'readWriteAccess', 'isWritable', 'readMcp', 'currentConfig'], 'createSkillMcpPanel() live handle keys')
  checkTrue('handle.state exposes build/invalidate/markChanged/readRevision', typeof handle.state.build === 'function' && typeof handle.state.invalidate === 'function' && typeof handle.state.markChanged === 'function' && typeof handle.state.readRevision === 'function')
  checkTrue('legacy state exports remain the same implementation', state.maskDeep(await import(pathToFileURL(join(here, '..', 'lib', 'mask.js')).href)).maskDeep === state.maskDeep)

  const entryHarness = makeCtx(makeFsService())
  check('apply() returns no effect value', index.apply(entryHarness.ctx, { roots: [] }), undefined)
}

console.log('\n' + (failures === 0 ? 'PASS backend-exports (all checks passed)' : 'FAIL backend-exports (' + failures + ' failed)'))
process.exit(failures === 0 ? 0 : 1)
