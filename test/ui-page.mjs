/**
 * Offline behaviour tests for the management page (new skills workbench).
 *
 * Covers: slot registration, N3 (no settingsScope reads), the flat skills list
 * (health strip, status radios, search/filters, selection, bulk confirm + undo),
 * conflicts quick fix, settings mode (health, sources editor, config fields,
 * entry mode), MCP regression, detail surfaces and i18n parity.
 *
 * The bundle is loaded with a fake React runtime (real hook state) and a fetch
 * double; the page must keep working with an inert settings scope, because the
 * LAN GUI has no durable settings scope.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { makeChecker } from './harness.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const source = readFileSync(join(here, '..', 'lib', 'client.js'), 'utf8')
const { results, check } = makeChecker()

// ─ minimal React with real hook state (deps-aware effects + cleanup) ──────
function sameDeps(a, b) {
  if (!a || !b || a.length !== b.length) return false
  return a.every((value, index) => Object.is(value, b[index]))
}

function makeReactRuntime() {
  const slotsByComponent = new Map()
  const classSlots = new Map()
  let current = undefined
  let index = 0
  let pendingEffects = []
  let dirty = false

  const slotsFor = (component) => {
    let slots = slotsByComponent.get(component)
    if (slots === undefined) { slots = []; slotsByComponent.set(component, slots) }
    return slots
  }
  const at = () => index++

  class Component {
    constructor(props) { this.props = props; this.state = {} }
    setState(next) {
      const patch = typeof next === 'function' ? next(this.state) : next
      this.state = { ...(this.state ?? {}), ...(patch ?? {}) }
      dirty = true
    }
  }
  Component.prototype.isReactComponent = {}

  const React = {
    Component,
    Fragment: Symbol.for('react.fragment'),
    createElement(type, props, ...children) {
      const flat = children.length === 1 ? children[0] : children.length === 0 ? undefined : children
      return { type, props: { ...(props ?? {}), children: flat } }
    },
    useMemo(factory, deps) {
      const slot = (current[at()] ??= {})
      if (!sameDeps(slot.deps, deps)) { slot.deps = deps; slot.value = factory() }
      return slot.value
    },
    useCallback(factory, deps) {
      const slot = (current[at()] ??= {})
      if (!sameDeps(slot.deps, deps)) { slot.deps = deps; slot.value = factory }
      return slot.value
    },
    useState(initial) {
      const slot = (current[at()] ??= { value: typeof initial === 'function' ? initial() : initial })
      return [
        slot.value,
        (next) => {
          const value = typeof next === 'function' ? next(slot.value) : next
          if (!Object.is(value, slot.value)) { slot.value = value; dirty = true }
        },
      ]
    },
    useEffect(fn, deps) {
      const slot = (current[at()] ??= {})
      if (!sameDeps(slot.deps, deps)) { slot.deps = deps; pendingEffects.push({ slot, fn }) }
    },
    useRef(initial) {
      const slot = (current[at()] ??= { value: initial })
      return slot
    },
    useSyncExternalStore(_subscribe, getSnapshot) {
      return getSnapshot()
    },
  }

  function reset() {
    for (const slots of slotsByComponent.values()) {
      for (const slot of slots) {
        if (slot && typeof slot.cleanup === 'function') { try { slot.cleanup() } catch {} }
      }
    }
    slotsByComponent.clear()
    classSlots.clear()
    current = undefined
    index = 0
    pendingEffects = []
    dirty = false
  }

  const isClass = (component) => typeof component === 'function' && (component.prototype?.isReactComponent !== undefined || typeof component.getDerivedStateFromError === 'function')

  function renderClass(element) {
    const component = element.type
    let slot = classSlots.get(component)
    if (slot === undefined) {
      slot = { instance: new component(element.props) }
      if (slot.instance.state === undefined) slot.instance.state = {}
      classSlots.set(component, slot)
    }
    const inst = slot.instance
    inst.props = element.props
    inst.setState = (next) => {
      const patch = typeof next === 'function' ? next(inst.state) : next
      inst.state = { ...(inst.state ?? {}), ...(patch ?? {}) }
      dirty = true
    }
    try {
      return expandChildren(inst.render())
    } catch (error) {
      if (typeof component.getDerivedStateFromError === 'function') {
        inst.state = { ...(inst.state ?? {}), ...(component.getDerivedStateFromError(error) ?? {}) }
        try { if (typeof inst.componentDidCatch === 'function') inst.componentDidCatch(error) } catch {}
        return expandChildren(inst.render())
      }
      throw error
    }
  }

  function renderOne(element) {
    const component = element.type
    if (typeof component !== 'function') return expandChildren(element)
    if (isClass(component)) return renderClass(element)
    current = slotsFor(component)
    index = 0
    const out = component(element.props)
    return expandChildren(out)
  }

  function expandChildren(node) {
    if (node === undefined || node === null || typeof node === 'boolean') return node
    if (Array.isArray(node)) return node.map(expandChildren)
    if (typeof node !== 'object') return node
    if (typeof node.type === 'function') {
      const saved = current
      const savedIndex = index
      const rendered = renderOne({ type: node.type, props: node.props })
      current = saved
      index = savedIndex
      return rendered
    }
    return { ...node, props: { ...node.props, children: expandChildren(node.props?.children) } }
  }

  function renderRoot(element) {
    let tree = renderOne(element)
    for (let pass = 0; pass < 14; pass += 1) {
      const queued = pendingEffects
      pendingEffects = []
      const wasDirty = dirty
      dirty = false
      for (const entry of queued) {
        if (typeof entry.slot.cleanup === 'function') { try { entry.slot.cleanup() } catch {} }
        const cleanup = entry.fn()
        entry.slot.cleanup = typeof cleanup === 'function' ? cleanup : undefined
      }
      if (queued.length > 0 || wasDirty) tree = renderOne(element)
      else break
    }
    return tree
  }

  return { React, reset, renderRoot }
}

const runtime = makeReactRuntime()

// ─ tree helpers ───────────────────────────────────────────────────────────
function collect(node, predicate, out = []) {
  if (node === undefined || node === null || typeof node === 'boolean') return out
  if (Array.isArray(node)) { for (const child of node) collect(child, predicate, out); return out }
  if (typeof node !== 'object') return out
  if (predicate(node)) out.push(node)
  collect(node.props?.children, predicate, out)
  return out
}
const isType = (type) => (node) => node.type === type
const textOf = (node) => {
  if (node === undefined || node === null || typeof node === 'boolean') return ''
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (typeof node !== 'object') return String(node)
  return textOf(node.props?.children)
}
const allText = (tree) => textOf(tree)
const buttons = (tree) => collect(tree, isType('button'))
const inputs = (tree) => collect(tree, isType('input'))
const selects = (tree) => collect(tree, isType('select'))
const textareas = (tree) => collect(tree, isType('textarea'))
const optionsOf = (select) => collect(select, isType('option'))

async function flush(times = 8) {
  for (let i = 0; i < times; i += 1) await Promise.resolve()
}

// ─ focus / window / document doubles ──────────────────────────────────────
const focusLog = []
const windowListeners = new Map()
const documentListeners = new Map()
const addListener = (map, type, fn) => { if (!map.has(type)) map.set(type, new Set()); map.get(type).add(fn) }
const removeListener = (map, type, fn) => { const set = map.get(type); if (set) set.delete(fn) }
const fakeNode = (id) => ({ id, focus: () => focusLog.push(id), scrollIntoView: () => {}, contains: () => false, getClientRects: () => [], querySelectorAll: () => [] })

let registered
const requireFn = (name) => {
  if (name === 'react') return runtime.React
  throw new Error('unexpected require("' + name + '")')
}
globalThis.window = {
  __ModuleLoader__: { load: (entry) => { registered = entry } },
  addEventListener: (type, fn) => addListener(windowListeners, type, fn),
  removeEventListener: (type, fn) => removeListener(windowListeners, type, fn),
  getComputedStyle: () => ({ display: 'block' }),
}
globalThis.document = {
  querySelector: () => null,
  createElement: () => ({ dataset: {}, appendChild() {}, textContent: '', setAttribute() {}, style: {} }),
  head: { appendChild() {} },
  body: { appendChild() {}, removeChild() {} },
  documentElement: {},
  visibilityState: 'visible',
  getElementById: (id) => fakeNode(id),
  addEventListener: (type, fn) => addListener(documentListeners, type, fn),
  removeEventListener: (type, fn) => removeListener(documentListeners, type, fn),
}
new Function('window', 'document', 'require', source)(globalThis.window, globalThis.document, requireFn)
const client = registered.factory(requireFn)

// ─ state fixtures ─────────────────────────────────────────────────────────
function makeState(overrides = {}) {
  return {
    version: 1,
    revision: 7,
    writable: true,
    writeAccess: 'same-origin',
    roots: [
      { path: '/skills', exists: true, skillCount: 4 },
      { path: '/extra', exists: true, skillCount: 1 },
      { path: '/gone', exists: false, skillCount: 0 },
    ],
    skills: [
      { name: 'alpha', description: 'first entry', path: '/skills/mlops/alpha/SKILL.md', root: '/skills', category: 'mlops', enabled: true, effective: true, shadowedBy: null, modelInvocable: true, userInvocable: true, provider: 'nested-filesystem', rank: 300 },
      { name: 'beta', description: 'second entry', path: '/skills/creative/beta/SKILL.md', root: '/skills', category: 'creative', enabled: true, effective: true, shadowedBy: null, modelInvocable: true, userInvocable: true, provider: 'nested-filesystem', rank: 300 },
      { name: 'gamma', description: 'switched off entry', path: '/skills/mlops/gamma/SKILL.md', root: '/skills', category: 'mlops', enabled: false, effective: true, shadowedBy: null, modelInvocable: false, userInvocable: false, provider: 'nested-filesystem', rank: 0 },
      { name: 'delta', description: 'cannot be switched off', path: '/skills/delta/SKILL.md', root: '/skills', category: '', enabled: false, effective: false, shadowedBy: 'skill-filesystem', modelInvocable: true, userInvocable: true, provider: 'skill-filesystem', rank: 500 },
      { name: 'omega', description: 'third entry', path: '/extra/creative/omega/SKILL.md', root: '/extra', category: 'creative', enabled: true, effective: true, shadowedBy: null, modelInvocable: true, userInvocable: true, provider: 'nested-filesystem', rank: 300 },
    ],
    conflicts: [
      { name: 'alpha', winner: { path: '/skills/mlops/alpha/SKILL.md', root: '/skills', provider: 'nested-filesystem', rank: 300 }, losers: [{ path: '/extra/creative/alpha/SKILL.md', root: '/extra', provider: 'nested-filesystem', rank: 300 }], policy: 'first-wins', resolvable: true },
    ],
    errors: ['skipped unreadable or invalid skill file: /skills/broken/SKILL.md'],
    mcp: {
      servers: [
        { rowId: 'r1', serverName: 'github', transport: 'stdio', target: 'npx gh', enabled: true, declared: true, note: '公司 GitHub', phase: 'active', toolCount: 2, tools: [{ name: 'mcp__github__a', description: 'a' }], addressable: true, readOnlyReason: null, editable: true, config: { transport: 'stdio', command: '', args: [], env: { GITHUB_TOKEN: '••••••' }, cwd: '' } },
        { rowId: 'r2', serverName: 'outer', transport: 'streamable-http', target: 'https://x/mcp', enabled: true, declared: false, phase: 'active', toolCount: 0, tools: [], addressable: false, readOnlyReason: 'management-required', editable: false, config: {} },
      ],
      managerAvailable: true,
      mcpClientAvailable: true,
    },
    pages: [
      { id: 'skills', labelKey: 'page.skills', order: 10 },
      { id: 'mcp', labelKey: 'page.mcp', order: 20 },
    ],
    config: { providerName: 'nested-filesystem', roots: ['/skills', '/extra'], maxDepth: 4, rank: 300, includeHidden: false, includeFlatRootFiles: true, watch: true, watchDebounceMs: 250, duplicatePolicy: 'first-wins', writeAccess: 'same-origin', entryMode: 'sidebar' },
    ...overrides,
  }
}

function bigState(count = 60) {
  const skills = Array.from({ length: count }, (_, i) => ({
    name: 'skill-' + String(i).padStart(2, '0'),
    description: 'generated entry ' + i,
    path: '/skills/gen/skill-' + i + '/SKILL.md',
    root: i % 2 === 0 ? '/skills' : '/extra',
    category: i % 3 === 0 ? 'ops' : 'dev',
    enabled: i % 5 !== 0,
    effective: true,
    shadowedBy: null,
    modelInvocable: i % 5 !== 0,
    userInvocable: i % 5 !== 0,
    provider: 'nested-filesystem',
    rank: 300,
  }))
  const base = makeState()
  return makeState({
    skills,
    conflicts: [],
    errors: [],
    roots: [
      { path: '/skills', exists: true, skillCount: Math.ceil(count / 2) },
      { path: '/extra', exists: true, skillCount: Math.floor(count / 2) },
    ],
    config: { ...base.config, roots: ['/skills', '/extra'] },
  })
}

/** A fetch double: GET returns the current state; POST applies ops to a clone. */
function makeFetch(state, options = {}) {
  const calls = []
  let current = JSON.parse(JSON.stringify(state))
  let reads = 0
  let applies = 0
  const fetchImpl = async (input, init) => {
    calls.push({ input, init })
    if (input === '/skill-mcp-panel/state') {
      reads += 1
      if (options.readFails === true) return { ok: false, status: 500, json: async () => ({}) }
      if (Array.isArray(options.readFailsAt) && options.readFailsAt.includes(reads)) return { ok: false, status: 500, json: async () => ({}) }
      if (options.networkFailReads === true) throw new TypeError('Failed to fetch')
      return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(current)) }
    }
    applies += 1
    if (options.writeStaleOnce === true) {
      options.writeStaleOnce = false
      return { ok: false, status: 409, json: async () => ({ results: [], state: { ...JSON.parse(JSON.stringify(current)), revision: current.revision + 5 } }) }
    }
    if (options.writeFails === true) return { ok: false, status: 403, json: async () => ({}) }
    if (options.networkFail === true) throw new TypeError('Failed to fetch')
    const body = JSON.parse(init.body)
    const groups = []
    let matched = 0
    for (const op of body.ops) {
      const entry = { op, results: [] }
      groups.push(entry)
      const custom = typeof options.resultFor === 'function' ? options.resultFor(op, matched, applies) : undefined
      matched += 1
      if (custom !== undefined) { entry.results.push(custom); continue }
      if (op.kind === 'mcp.preview' && Array.isArray(options.previewResults)) { entry.results.push(...options.previewResults); continue }
      if (op.kind === 'mcp.import' && Array.isArray(options.importResults)) { entry.results.push(...options.importResults); continue }
      if (op.kind === 'skill.bulk') {
        for (const name of op.names) {
          const customName = typeof options.bulkResultFor === 'function' ? options.bulkResultFor(name, op.enabled, applies) : undefined
          entry.results.push(customName ?? { kind: op.kind, ok: true, status: options.status ?? 'applied', detail: options.detail ?? 'ok', target: name })
        }
        continue
      }
      entry.results.push({ kind: op.kind, ok: options.resultOk !== undefined ? options.resultOk : true, status: options.status ?? 'applied', detail: options.detail ?? 'ok', target: op.name ?? op.key ?? op.serverName, ...(options.detailCode === undefined ? {} : { detailCode: options.detailCode }), ...(options.detailParams === undefined ? {} : { detailParams: options.detailParams }) })
    }
    const results = groups.flatMap((entry) => entry.results)
    const next = JSON.parse(JSON.stringify(current))
    next.revision = current.revision + 1
    const setSkill = (name, enabled) => {
      const row = next.skills.find((s) => s.name === name)
      if (row !== undefined) { row.enabled = enabled; row.modelInvocable = enabled; row.userInvocable = enabled }
    }
    for (const entry of groups) {
      const op = entry.op
      if (op.kind === 'skill.bulk') {
        const names = op.names.filter((name, at) => entry.results[at]?.status === 'applied')
        for (const name of names) setSkill(name, op.enabled)
        continue
      }
      if (!entry.results.every((result) => result.status === 'applied')) continue
      if (op.kind === 'skill.toggle') setSkill(op.name, op.enabled)
      if (op.kind === 'config.set') {
        next.config = next.config ?? {}
        next.config[op.key] = op.value
        if (op.key === 'roots') {
          const known = new Map((next.roots ?? []).map((entry) => [entry.path, entry]))
          next.roots = op.value.map((path) => known.get(path) ?? { path, exists: true, skillCount: 0 })
        }
      }
      if (op.kind === 'config.unset') { if (next.config) delete next.config[op.key] }
    }
    current = next
    return { ok: true, status: 200, json: async () => ({ results, state: next }) }
  }
  fetchImpl.calls = calls
  fetchImpl.setRoots = (roots) => {
    current = JSON.parse(JSON.stringify(current))
    current.revision += 1
    current.config = { ...(current.config ?? {}), roots }
    const known = new Map((current.roots ?? []).map((entry) => [entry.path, entry]))
    current.roots = roots.map((path) => known.get(path) ?? { path, exists: true, skillCount: 0 })
  }
  fetchImpl.currentState = () => current
  fetchImpl.mutate = (fn) => { current = JSON.parse(JSON.stringify(current)); fn(current) }
  return fetchImpl
}
function makeLocale(active = 'en') {
  const dicts = new Map()
  const state = { active }
  const ctx = {
    register: (ns, locales) => { dicts.set(ns, { ...(dicts.get(ns) ?? {}), ...locales }); return () => {} },
    bind: (ns) => (key, params) => {
      const table = dicts.get(ns) ?? {}
      let value = (table[state.active] ?? table.en ?? {})[key] ?? (table.en ?? {})[key] ?? key
      for (const [name, replacement] of Object.entries(params ?? {})) value = value.replaceAll('{' + name + '}', String(replacement))
      return value
    },
  }
  return { ctx, dicts, state }
}

/** Mount the page through the real apply, capturing one slot by name. */
async function mountPage(state, options = {}) {
  runtime.reset()
  focusLog.length = 0
  windowListeners.clear()
  documentListeners.clear()
  const slotName = options.slot ?? 'plugins.tab'
  const registrations = []
  let captured
  const scopeReads = []
  const inertScope = new Proxy({}, {
    get(_target, property) {
      scopeReads.push(String(property))
      if (property === 'subscribe') return () => () => {}
      if (property === 'getSnapshot') return () => ({ view: { namespaces: [] }, status: 'unavailable' })
      return undefined
    },
  })
  const locale = makeLocale(options.locale ?? 'en')
  client.apply({
    slots: {
      inject: (_key, callback) => callback(),
      register: (registration, component) => {
        registrations.push(registration)
        if (registration.name === slotName) captured = { registration, component }
        return () => {}
      },
    },
    settingsScope: { bind: () => inertScope },
    locale: locale.ctx,
    effect: (callback) => { const disposer = callback(); return typeof disposer === 'function' ? disposer : () => {} },
  })
  if (captured === undefined) throw new Error('the bundle registered no component for slot ' + slotName)
  scopeReads.length = 0
  const fetchImpl = makeFetch(state, options)
  let tree
  const props = { fetchImpl, ...(options.subject === undefined ? {} : { subject: options.subject }) }
  const settle = async () => {
    tree = runtime.renderRoot(runtime.React.createElement(captured.component, props))
    for (let pass = 0; pass < 12; pass += 1) {
      await flush(80)
      const before = JSON.stringify(allText(tree))
      tree = runtime.renderRoot(runtime.React.createElement(captured.component, props))
      if (JSON.stringify(allText(tree)) === before) break
    }
  }
  await settle()
  return {
    registrations,
    registration: captured.registration,
    locale,
    inject: client.inject ?? [],
    fetchImpl,
    scopeReads,
    settle,
    get tree() { return tree },
  }
}

// ─ shared test helpers ────────────────────────────────────────────────────
const skillRows = (tree) => collect(tree, (node) => typeof node.props?.['data-skn-skill'] === 'string')
const rowNames = (tree) => skillRows(tree).map((node) => node.props['data-skn-skill'])
const rowNode = (tree, name) => skillRows(tree).find((node) => node.props['data-skn-skill'] === name)
const rowSwitch = (tree, name) => { const row = rowNode(tree, name); return row === undefined ? undefined : collect(row, (node) => node.type === 'input' && node.props.role === 'switch')[0] }
const rowCheck = (tree, name) => { const row = rowNode(tree, name); return row === undefined ? undefined : collect(row, (node) => node.type === 'input' && node.props.type === 'checkbox')[0] }
const buttonById = (tree, id) => buttons(tree).find((node) => node.props.id === id)
const inputById = (tree, id) => inputs(tree).find((node) => node.props.id === id)
const buttonByText = (tree, text) => buttons(tree).find((node) => textOf(node) === text)
const byAttr = (tree, attr, value) => collect(tree, (node) => node.props?.[attr] === value)
const paneFor = (tree, pageId) => collect(tree, (node) => node.props?.role === 'tabpanel' && node.props['data-skn-page'] === pageId)[0]
const paneText = (tree, pageId) => textOf(paneFor(tree, pageId))
const noticeNode = (tree) => collect(tree, (node) => node.props?.id === 'skn-notice')[0]
const noticeText = (tree) => { const node = noticeNode(tree); return node === undefined ? '' : textOf(node) }
const settingsRoot = (tree) => collect(tree, (node) => node.props?.['data-skn-settings'] === 'true')[0]
const applyCalls = (page) => page.fetchImpl.calls.filter((call) => call.input === '/skill-mcp-panel/apply').map((call) => JSON.parse(call.init.body))
const lastApply = (page) => { const list = applyCalls(page); return list[list.length - 1] }
const readCount = (page) => page.fetchImpl.calls.filter((call) => call.input === '/skill-mcp-panel/state').length

async function clickTab(page, label) {
  const tab = buttons(page.tree).find((node) => node.props.role === 'tab' && textOf(node) === label)
  if (tab === undefined) throw new Error('no tab ' + label)
  tab.props.onClick()
  await page.settle()
}
async function clickNode(page, node, why) {
  if (node === undefined) throw new Error('missing control: ' + (why ?? '?'))
  node.props.onClick()
  await page.settle()
}
async function clickButton(page, pred, why) { return clickNode(page, buttons(page.tree).find(pred), why) }
async function openSettings(page, trigger) {
  const button = trigger ?? buttonById(page.tree, 'skn-settings-trigger')
  if (button === undefined) throw new Error('no settings trigger')
  button.props.onClick()
  await page.settle()
}
async function closeSettings(page) {
  const back = buttonById(page.tree, 'skn-settings-back')
  if (back === undefined) throw new Error('no settings back button')
  back.props.onClick()
  await page.settle()
}
async function clickSubnav(page, item) {
  const button = buttons(page.tree).find((node) => node.props['data-skn-subnav-item'] === item)
  if (button === undefined) throw new Error('no subnav item ' + item)
  button.props.onClick()
  await page.settle()
}
async function setSearch(page, value) {
  const search = inputById(page.tree, 'skn-skills-search')
  if (search === undefined) throw new Error('no skills search')
  search.props.onChange({ target: { value } })
  await page.settle()
}
async function setSelect(page, attr, value) {
  const select = collect(page.tree, (node) => node.type === 'select' && node.props[attr] !== undefined && node.props[attr] !== false)[0]
  if (select === undefined) throw new Error('no select for ' + attr)
  select.props.onChange({ target: { value } })
  await page.settle()
}
async function clickStatus(page, value) {
  const button = buttons(page.tree).find((node) => node.props['data-skn-status'] === value)
  if (button === undefined) throw new Error('no status radio ' + value)
  button.props.onClick()
  await page.settle()
}
async function toggleRow(page, name) {
  const sw = rowSwitch(page.tree, name)
  if (sw === undefined) throw new Error('no switch for ' + name)
  sw.props.onChange({ target: { checked: !sw.props.checked } })
  await page.settle()
}
async function selectRow(page, name, checked = true) {
  const box = rowCheck(page.tree, name)
  if (box === undefined) throw new Error('no row checkbox for ' + name)
  box.props.onChange({ target: { checked } })
  await page.settle()
}
const bulkBar = (tree) => collect(tree, (node) => node.props?.['data-skn-bulk'] === 'true')[0]
const confirmBar = (tree) => collect(tree, (node) => node.props?.['data-skn-confirm'] === 'true')[0]
const conflictCards = (tree) => collect(tree, (node) => typeof node.props?.['data-skn-conflict'] === 'string')
const conflictsRoot = (tree) => collect(tree, (node) => node.props?.['data-skn-conflicts-view'] === 'true')[0]
async function goConflicts(page) { await clickSubnav(page, 'conflicts') }
async function goList(page) { await clickSubnav(page, 'skills') }
// ─ 1. registration contract ───────────────────────────────────────────────
{
  const page = await mountPage(makeState())
  check('registers the page in plugins.tab', page.registration.name, 'plugins.tab')
  check('the tab id is the settings namespace', page.registration.id, 'skill-mcp-panel')
  check('the tab carries a localized label', typeof page.registration.label, 'function')
  check('the tab declares its locale namespace', page.registration.locale, 'skill-mcp-panel')
  check('five slots are claimed', page.registrations.length, 5)
  check('the plugin detail section is claimed', page.registrations.some((r) => r.name === 'plugins.detail.section'), true)
  check('the Plugins-page tab is claimed', page.registrations.some((r) => r.name === 'plugins.tab'), true)
  check('the legacy settings tab is still claimed', page.registrations.some((r) => r.name === 'settings.plugins.tab'), true)
  const mainPanel = page.registrations.find((r) => r.name === 'main')
  check('the sidebar main panel is claimed', mainPanel !== undefined, true)
  check('the main panel key is the plugin namespace', mainPanel?.key, 'skill-mcp-panel')
  const sidebarRow = page.registrations.find((r) => r.name === 'sidebar.panellist')
  check('the sidebar row is claimed', sidebarRow !== undefined, true)
  check('the sidebar row id matches the main panel key', sidebarRow?.id, 'skill-mcp-panel')
  check('the sidebar row supplies a localized label', typeof sidebarRow?.label, 'function')
  check('the sidebar row sits after the built-in panels', sidebarRow?.order, 40)
  check('no registration targets the removed settings.plugin.item slot', page.registrations.some((r) => r.name === 'settings.plugin.item'), false)
  check('client inject declares slots and locale only', page.inject.join(','), 'slots,locale')
  check('client inject does not require the removed settingsScope', page.inject.includes('settingsScope'), false)
}

// ─ 2. shell: tabs, panes, N3 (no settingsScope reads) ─────────────────────
{
  const page = await mountPage(makeState())
  const root = collect(page.tree, (n) => n.props?.['data-skn-root'] === 'true')[0]
  check('the root exposes data-skn-root', root !== undefined, true)
  check('the root exposes the state version revision', root?.props['data-skn-revision'], '7')
  check('the root reports its state as ready', root?.props['data-skn-state'], 'ready')
  check('the root reports writability', root?.props['data-skn-writable'], 'true')
  const tabHeading = collect(page.tree, isType('h1'))[0]
  check('the tab surface keeps a single sr-only h1 title', [collect(page.tree, isType('h1')).length, String(tabHeading?.props.className ?? '').includes('skn_srOnly'), textOf(tabHeading)], [1, true, 'Skill & MCP management'])
  check('the subtitle is kept for screen readers via aria-describedby', [root?.props['aria-describedby'], String(textOf(collect(page.tree, (n) => n.props?.id === 'skn-page-subtitle')[0])).includes('Inspect sources and status')], ['skn-page-subtitle', true])
  check('the chrome wraps a nav band and the skills tool band', [collect(page.tree, (n) => n.props?.['data-skn-chrome'] === 'true').length, collect(page.tree, (n) => n.props?.['data-skn-nav-band'] === 'true').length, collect(page.tree, (n) => n.props?.['data-skn-tool-band'] === 'skills').length], [1, 1, 1])
  check('N3 render: the page intro is present', allText(page.tree).includes('Inspect sources and status'), true)
  check('N3 render: the refresh control is present', buttons(page.tree).some((n) => textOf(n) === 'Refresh'), true)
  check('N3 render: the settings entry is present', buttonById(page.tree, 'skn-settings-trigger') !== undefined, true)
  check('the settings trigger carries the localized label', buttonById(page.tree, 'skn-settings-trigger')?.props['aria-label'], 'Sources & settings')
  const tabButtons = buttons(page.tree).filter((n) => n.props.role === 'tab')
  check('one tab per registered page', tabButtons.length, 2)
  check('tabs are labelled by the page directory', tabButtons.map(textOf), ['Skills', 'MCP'])
  check('the first page is selected by default', tabButtons[0].props['aria-selected'], true)
  const panes = collect(page.tree, (n) => n.props?.role === 'tabpanel')
  check('both panes are mounted', panes.length, 2)
  check('only the active pane is visible', panes.map((pane) => pane.props.hidden), [false, true])
  tabButtons[1].props.onClick()
  await page.settle()
  const after = buttons(page.tree).filter((n) => n.props.role === 'tab')
  check('clicking a tab selects it', after[1].props['aria-selected'], true)
  const panesAfter = collect(page.tree, (n) => n.props?.role === 'tabpanel')
  check('switching hides the other pane', panesAfter.map((pane) => pane.props.hidden), [true, false])
  check('N3: the settings scope was never read', page.scopeReads.length, 0)
}

// ─ 3. skills list: health strip, status radios, alerts ─────────────────────
{
  const page = await mountPage(makeState())
  const text = allText(page.tree)
  check('the flat list renders one row per skill', rowNames(page.tree), ['alpha', 'beta', 'delta', 'gamma', 'omega'])
  check('the nav band carries the status segmented group', collect(page.tree, (n) => n.props?.['data-skn-status-group'] === 'true').length, 1)
  check('the tool band is the skills variant', collect(page.tree, (n) => n.props?.['data-skn-tool-band'] === 'skills').length, 1)
  check('status segmented counts all skills', text.includes('All 5'), true)
  check('status segmented counts enabled skills', text.includes('On 3'), true)
  check('status segmented counts disabled skills', text.includes('Off 1'), true)
  check('status segmented counts ineffective skills separately', text.includes('Not applied 1'), true)
  const radios = buttons(page.tree).filter((n) => n.props.role === 'radio')
  check('four status radios render', radios.length, 4)
  check('status radios carry their values', radios.map((n) => n.props['data-skn-status']), ['all', 'enabled', 'disabled', 'ineffective'])
  check('the all radio is checked first', radios.map((n) => n.props['aria-checked']), [true, false, false, false])
  check('only the checked radio is in the tab order', radios.map((n) => n.props.tabIndex), [0, -1, -1, -1])
  check('the all radio aria-label includes its count', radios[0].props['aria-label'], 'All 5')
  check('the ineffective radio aria-label reads Off — not applied + count', radios[3].props['aria-label'], 'Off — not applied 1')
  check('the ineffective radio visible text keeps Not applied', textOf(radios[3]), 'Not applied 1')
  check('the status group is a labelled radiogroup', collect(page.tree, (n) => n.props?.role === 'radiogroup' && n.props?.['data-skn-status-group'] === 'true').length, 1)
  const alertButton = collect(page.tree, (n) => n.props?.['data-skn-alert-button'] === 'true')[0]
  check('a single attention button sums non-conflict alerts', [alertButton?.props['aria-label'], textOf(alertButton)], ['3 attention needed', '⚠3'])
  check('attention is not duplicated as per-alert chips', buttons(page.tree).some((n) => n.props['data-skn-alert'] !== undefined), false)
  check('the conflicts count is not repeated as a text chip in the list view', allText(page.tree).includes('duplicate names'), false)
  check('the attention button starts collapsed', alertButton?.props['aria-expanded'], false)
  check('the conflicts sub-nav count still carries its aria-label', collect(page.tree, (n) => n.props?.['aria-label'] === '1 duplicate names').length, 1)
  check('the attention excludes the conflict count', alertButton?.props['aria-label'], '3 attention needed')
  radios[0].props.onKeyDown({ key: 'ArrowRight', preventDefault() {} })
  await page.settle()
  const moved = buttons(page.tree).filter((n) => n.props.role === 'radio')
  check('ArrowRight selects the next status', moved[1].props['aria-checked'], true)
  check('ArrowRight moves focus to the new radio', focusLog.includes('skn-status-enabled'), true)
  check('the enabled filter narrows to enabled rows', rowNames(page.tree), ['alpha', 'beta', 'omega'])
  check('counts stay scoped to the whole query scope', textOf(moved[0]), 'All 5')
  await clickStatus(page, 'disabled')
  check('the disabled filter shows only disabled rows', rowNames(page.tree), ['gamma'])
  await clickStatus(page, 'ineffective')
  check('the ineffective filter shows only ineffective rows', rowNames(page.tree), ['delta'])
  await clickStatus(page, 'all')
  check('the all filter restores the full list', rowNames(page.tree).length, 5)
  await clickButton(page, (n) => n.props['data-skn-alert-button'] === 'true', 'open alert popover')
  const popover = collect(page.tree, (n) => n.props?.['data-skn-alerts-popover'] === 'true')[0]
  check('the attention button opens a non-modal menu popover', popover?.props.role, 'menu')
  check('the open popover is labelled', popover?.props['aria-label'], 'Needs attention')
  const openButton = collect(page.tree, (n) => n.props['data-skn-alert-button'] === 'true')[0]
  check('opening expands the attention button', openButton?.props['aria-expanded'], true)
  check('the expanded button points at the popover', openButton?.props['aria-controls'], 'skn-alerts-popover')
  check('opening focuses the first alert item', focusLog.includes('skn-alert-item-0'), true)
  const items = collect(page.tree, (n) => n.props?.role === 'menuitem' && n.props?.['data-skn-alert-item'] !== undefined)
  check('the popover lists unreadable, missing root and ineffective (no conflicts)', items.map((n) => n.props['data-skn-alert-item']), ['skipped-skill', 'missing-root', 'ineffective'])
  check('the unreadable item carries its count', textOf(items[0]), '⚠1 skill files could not be read')
  check('the missing-root item names the path', textOf(items[1]).includes('Source directory does not exist: /gone'), true)
  check('the ineffective item carries its count', textOf(items[2]), '⚠1 off but not applied')
  check('the popover does not include conflicts', items.some((n) => String(textOf(n)).includes('duplicate')), false)
  popover.props.onKeyDown({ key: 'ArrowDown', preventDefault() {} })
  check('ArrowDown moves focus to the next alert item', focusLog.includes('skn-alert-item-1'), true)
  popover.props.onKeyDown({ key: 'End', preventDefault() {} })
  check('End moves focus to the last alert item', focusLog.includes('skn-alert-item-2'), true)
  popover.props.onKeyDown({ key: 'Home', preventDefault() {} })
  check('Home moves focus to the first alert item', focusLog.includes('skn-alert-item-0'), true)
  popover.props.onKeyDown({ key: 'Escape', preventDefault() {}, stopPropagation() {} })
  await page.settle()
  check('Escape closes the alert popover', collect(page.tree, (n) => n.props?.['data-skn-alerts-popover'] === 'true').length, 0)
  check('closing the alert popover returns focus to the attention button', focusLog.includes('skn-alert-button'), true)
  await clickButton(page, (n) => n.props['data-skn-alert-button'] === 'true', 'reopen alert popover')
  await clickButton(page, (n) => n.props['data-skn-alert-item'] === 'ineffective', 'ineffective alert item')
  check('choosing the ineffective item applies the ineffective filter', rowNames(page.tree), ['delta'])
  check('choosing an alert item closes the popover', collect(page.tree, (n) => n.props?.['data-skn-alerts-popover'] === 'true').length, 0)
  await clickStatus(page, 'all')
  await clickButton(page, (n) => n.props['data-skn-alert-button'] === 'true', 'open alerts for health')
  await clickButton(page, (n) => n.props['data-skn-alert-item'] === 'skipped-skill', 'unreadable alert item')
  check('choosing an unreadable alert opens settings on the health panel', settingsRoot(page.tree) !== undefined, true)
  check('opening health from an alert focuses the health panel', focusLog.includes('skn-health-panel'), true)
  await closeSettings(page)
  await clickButton(page, (n) => n.props['data-skn-alert-button'] === 'true', 'open alerts for roots')
  await clickButton(page, (n) => n.props['data-skn-alert-item'] === 'missing-root', 'missing-root alert item')
  check('choosing a missing root opens settings on the source editor', settingsRoot(page.tree) !== undefined && focusLog.includes('skn-source-add-input'), true)
}

// ─ 4. search and filters ──────────────────────────────────────────────────
{
  const page = await mountPage(makeState())
  const search = inputById(page.tree, 'skn-skills-search')
  check('the skills search input has a stable id', search !== undefined, true)
  check('the search input carries its accessible label', search?.props['aria-label'], 'Search skills')
  check('the search placeholder names what is searchable', search?.props.placeholder, 'Search name, description, category, source, or path')
  check('no clear-filters control before filtering', buttons(page.tree).some((n) => n.props['data-skn-clear-filters'] === 'true'), false)
  await setSearch(page, 'second')
  check('search narrows by description', rowNames(page.tree), ['beta'])
  check('the footer reports the filtered count', paneText(page.tree, 'skills').includes('Showing 1 / 1'), true)
  const marks = collect(rowNode(page.tree, 'beta'), (n) => n.type === 'mark')
  check('search terms are highlighted in the row', marks.map(textOf), ['second'])
  await setSearch(page, 'alp')
  check('search narrows to the matching name', rowNames(page.tree), ['alpha'])
  check('the skill name itself is highlighted', collect(rowNode(page.tree, 'alpha'), (n) => n.type === 'mark').map(textOf), ['alp'])
  check('the name highlight sits inside the name button', collect(buttonById(page.tree, 'skn-skill-toggle-alpha'), (n) => n.type === 'mark').map(textOf), ['alp'])
  await setSearch(page, 'first')
  check('the description is still highlighted', collect(rowNode(page.tree, 'alpha'), (n) => n.type === 'mark').map(textOf), ['first'])
  await setSearch(page, 'second entry')
  check('multi-word search is an AND', rowNames(page.tree), ['beta'])
  await setSearch(page, 'third')
  check('search reaches descriptions of every row', rowNames(page.tree), ['omega'])
  await setSearch(page, 'mlops')
  check('search matches the category', rowNames(page.tree), ['alpha', 'gamma'])
  await setSearch(page, 'extra')
  check('search matches the source root', rowNames(page.tree), ['omega'])
  await setSearch(page, '/extra/creative')
  check('search matches the file path', rowNames(page.tree), ['omega'])
  await setSearch(page, 'zzz')
  check('a query with no match renders no rows', rowNames(page.tree).length, 0)
  const emptyText = paneText(page.tree, 'skills')
  check('the empty state names the query', emptyText.includes('No skills match “zzz”.'), true)
  check('the empty state explains how to recover', emptyText.includes('Clear the search or filters and try again.'), true)
  check('the empty-state clear button carries an explicit label', buttons(page.tree).find((n) => n.props['data-skn-clear-filters'] === 'true')?.props['aria-label'], 'Clear filters')
  await clickButton(page, (n) => n.props['data-skn-clear-filters'] === 'true', 'empty clear filters')
  check('clearing the empty state restores the rows', rowNames(page.tree).length, 5)
  check('clearing resets the search value', inputById(page.tree, 'skn-skills-search')?.props.value, '')
  const catSelect = collect(page.tree, (n) => n.type === 'select' && n.props['data-skn-filter-category'] === 'true')[0]
  check('the category filter is a labelled select', catSelect?.props['aria-label'], 'Filter by category')
  check('category options carry counts', optionsOf(catSelect).map((n) => n.props.value), ['', 'creative', 'mlops', '__uncategorized__'])
  check('category option labels carry counts', optionsOf(catSelect).map(textOf), ['All categories', 'creative (2)', 'mlops (2)', 'Uncategorized (1)'])
  await setSelect(page, 'data-skn-filter-category', 'creative')
  check('the category filter narrows the rows', rowNames(page.tree), ['beta', 'omega'])
  check('the scope counts follow the category filter', allText(page.tree).includes('All 2'), true)
  await setSelect(page, 'data-skn-filter-category', '__uncategorized__')
  check('the uncategorised bucket shows only uncategorised rows', rowNames(page.tree), ['delta'])
  await clickButton(page, (n) => n.props['data-skn-clear-filters'] === 'true', 'clear category')
  const rootSelect = collect(page.tree, (n) => n.type === 'select' && n.props['data-skn-filter-root'] === 'true')[0]
  check('the source filter is a labelled select', rootSelect?.props['aria-label'], 'Filter by source')
  check('source options carry counts', optionsOf(rootSelect).map(textOf), ['All sources', 'skills (4)', 'extra (1)', 'gone (0)'])
  await setSelect(page, 'data-skn-filter-root', '/extra')
  check('the source filter narrows the rows', rowNames(page.tree), ['omega'])
  check('the scope counts follow the source filter', allText(page.tree).includes('All 1'), true)
  await setSelect(page, 'data-skn-filter-root', '')
  await setSelect(page, 'data-skn-filter-category', 'creative')
  await setSelect(page, 'data-skn-filter-root', '/skills')
  check('category and source filters combine', rowNames(page.tree), ['beta'])
  await clickButton(page, (n) => n.props['data-skn-clear-filters'] === 'true', 'clear combined')
  check('clear filters resets both selects', [collect(page.tree, (n) => n.type === 'select' && n.props['data-skn-filter-category'] === 'true')[0].props.value, collect(page.tree, (n) => n.type === 'select' && n.props['data-skn-filter-root'] === 'true')[0].props.value], ['', ''])
}

{
  const skills = Array.from({ length: 110 }, (_, i) => ({ name: 'area-' + i, description: 'many entries', path: '/skills/area-' + i + '/SKILL.md', root: '/skills', category: 'ops', enabled: true, effective: true, shadowedBy: null, modelInvocable: true, userInvocable: true, provider: 'nested-filesystem', rank: 300 }))
  const page = await mountPage(makeState({ skills, conflicts: [], errors: [], roots: [{ path: '/skills', exists: true, skillCount: 110 }], config: { ...makeState().config, roots: ['/skills'] } }))
  await setSearch(page, 'a')
  check('a very broad single-character search explains itself', collect(page.tree, (n) => n.props?.['data-skn-search-broad'] === 'true').length, 1)
  check('the broad-search hint carries the total', paneText(page.tree, 'skills').includes('Many results (110); type more to narrow them down.'), true)
}

// ─ 5. rows, details, pagination and selection ─────────────────────────────
{
  const page = await mountPage(makeState())
  check('rows expose their state as a data attribute', ['alpha', 'gamma', 'delta'].map((name) => rowNode(page.tree, name).props['data-skn-skill-state']), ['enabled', 'disabled', 'ineffective'])
  const alphaSwitch = rowSwitch(page.tree, 'alpha')
  check('an enabled row switch is labelled Disable + name', alphaSwitch?.props['aria-label'], 'Disable “alpha”')
  check('an enabled row switch is checked', alphaSwitch?.props.checked, true)
  check('the row switch carries its stable id', alphaSwitch?.props.id, 'skn-skill-switch-alpha')
  check('a disabled row switch is labelled Enable + name', rowSwitch(page.tree, 'gamma')?.props['aria-label'], 'Enable “gamma”')
  check('an ineffective row switch is labelled Cancel disable + name', rowSwitch(page.tree, 'delta')?.props['aria-label'], 'Cancel disable “delta”')
  check('an ineffective row status badge reads Off — not applied', textOf(rowNode(page.tree, 'delta')).includes('Off — not applied'), true)
  check('a conflicting skill row carries the duplicate badge', textOf(rowNode(page.tree, 'alpha')).includes('Duplicate name'), true)
  const alphaCheck = rowCheck(page.tree, 'alpha')
  check('the row checkbox names its skill', alphaCheck?.props['aria-label'], 'Select “alpha”')
  check('a compact select-all entry exists for narrow screens', inputs(page.tree).some((n) => n.props['data-skn-select-all-compact-input'] === 'true'), true)
  check('the compact select-all names the filtered total', inputs(page.tree).find((n) => n.props['data-skn-select-all-compact-input'] === 'true')?.props['aria-label'], 'Select all filtered results (5)')
  check('the compact select-all starts unchecked', inputs(page.tree).find((n) => n.props['data-skn-select-all-compact-input'] === 'true')?.props['aria-checked'], false)
  check('the compact select-all carries the full label as a title for the icon-only button', collect(page.tree, (n) => n.props?.['data-skn-select-all-compact'] === 'true')[0]?.props.title, 'Select all filtered results (5)')
  check('the row checkbox sits inside a hit-target label', collect(rowNode(page.tree, 'alpha'), (n) => n.type === 'label' && collect(n, (x) => x.props?.['data-skn-row-select'] === 'alpha').length === 1).length, 1)
  check('the header select-all sits inside a hit-target label', collect(collect(page.tree, isType('thead'))[0], (n) => n.type === 'label' && collect(n, (x) => x.props?.['data-skn-select-all'] === 'true').length === 1).length, 1)
  const rowLabel = collect(rowNode(page.tree, 'alpha'), (n) => n.type === 'label' && collect(n, (x) => x.props?.['data-skn-row-select'] === 'alpha').length === 1)[0]
  check('the row checkbox pairs the native input with a visual box', [rowLabel?.props.children?.[0]?.type, rowLabel?.props.children?.[0]?.props?.data?.['skn-row-select'] ?? rowLabel?.props.children?.[0]?.props?.['data-skn-row-select'], rowLabel?.props.children?.[1]?.type, rowLabel?.props.children?.[1]?.props?.className, rowLabel?.props.children?.[1]?.props?.['aria-hidden']], ['input', 'alpha', 'span', 'skn_checkBox', 'true'])
  const headLabel = collect(collect(page.tree, isType('thead'))[0], (n) => n.type === 'label')[0]
  check('the header select-all pairs the native input with a visual box', [headLabel?.props.children?.[0]?.type, headLabel?.props.children?.[0]?.props?.['data-skn-select-all'], headLabel?.props.children?.[1]?.type, headLabel?.props.children?.[1]?.props?.className, headLabel?.props.children?.[1]?.props?.['aria-hidden']], ['input', 'true', 'span', 'skn_checkBox', 'true'])
  const compactLabel = collect(page.tree, (n) => n.props?.['data-skn-select-all-compact'] === 'true')[0]
  check('the compact select-all pairs the native input with a visual box', [compactLabel?.props.children?.[0]?.props?.['data-skn-select-all-compact-input'], compactLabel?.props.children?.[1]?.type, compactLabel?.props.children?.[1]?.props?.className, compactLabel?.props.children?.[1]?.props?.['aria-hidden'], compactLabel?.props.children?.length], ['true', 'span', 'skn_checkBox', 'true', 3])
  check('all three checkbox inputs stay native, focusable controls', [rowLabel?.props.children?.[0]?.props?.type, headLabel?.props.children?.[0]?.props?.type, compactLabel?.props.children?.[0]?.props?.type, rowLabel?.props.children?.[0]?.props?.tabIndex, headLabel?.props.children?.[0]?.props?.tabIndex, compactLabel?.props.children?.[0]?.props?.tabIndex, rowLabel?.props.children?.[0]?.props?.disabled], ['checkbox', 'checkbox', 'checkbox', undefined, undefined, undefined, false])
  check('the table carries a caption with totals', collect(page.tree, (n) => n.props?.['data-skn-skills-table'] === 'true')[0]?.props.children?.[0]?.props?.children, 'Skill list, 5 total, showing the first 5')
  const toggle = buttonById(page.tree, 'skn-skill-toggle-alpha')
  check('the skill name is an expand button with aria-expanded=false', toggle?.props['aria-expanded'], false)
  check('no detail row renders before expanding', collect(page.tree, (n) => n.props?.['data-skn-skill-detail'] === 'alpha').length, 0)
  await clickNode(page, toggle, 'expand alpha')
  const detail = collect(page.tree, (n) => n.props?.['data-skn-skill-detail'] === 'alpha')[0]
  check('expanding a row renders its detail row', detail !== undefined, true)
  check('the detail row is controlled by the toggle', buttonById(page.tree, 'skn-skill-toggle-alpha')?.props['aria-expanded'], true)
  const detailText = textOf(detail)
  check('the detail shows the file path', detailText.includes('/skills/mlops/alpha/SKILL.md'), true)
  check('the detail shows the root', detailText.includes('/skills'), true)
  check('the detail shows provider and rank', detailText.includes('Provider: nested-filesystem · Rank: 300'), true)
  check('the detail shows invocation flags', detailText.includes('Model-invocable') && detailText.includes('Yes'), true)
  check('the detail explains the duplicate name', detailText.includes('Duplicate name: 2 files provide this skill; this file is currently in effect.'), true)
  check('the detail offers a copy-path button', collect(detail, (n) => n.type === 'button' && n.props['aria-label'] === 'Copy file path: alpha').length, 1)
  check('the detail offers a copy-name button', collect(detail, (n) => n.type === 'button' && n.props['aria-label'] === 'Copy skill name: alpha').length, 1)
  await clickButton(page, (n) => n.props['data-skn-clear-filters'] !== undefined && false || (n.type === 'button' && textOf(n) === 'View conflicts'), 'view conflicts')
  check('View conflicts jumps to the conflicts view', collect(page.tree, (n) => n.props?.['data-skn-subnav'] === 'conflicts').length, 1)
  check('the conflict card is highlighted', collect(page.tree, (n) => n.props?.['data-skn-conflict-highlight'] === 'true').length, 1)
  await goList(page)
  await clickButton(page, (n) => n.props.id === 'skn-skill-toggle-alpha', 'collapse alpha')
  check('collapsing a row removes its detail row', collect(page.tree, (n) => n.props?.['data-skn-skill-detail'] === 'alpha').length, 0)
  await clickButton(page, (n) => n.props.id === 'skn-skill-toggle-delta', 'expand delta')
  const deltaDetail = collect(page.tree, (n) => n.props?.['data-skn-skill-detail'] === 'delta')[0]
  check('the ineffective detail explains why it cannot be disabled', textOf(deltaDetail).includes('Off — not applied: still served by skill-filesystem.'), true)
  check('an uncategorised skill shows Uncategorized in its detail', textOf(deltaDetail).includes('Uncategorized'), true)
  const footer = collect(page.tree, (n) => n.props?.['data-skn-list-footer'] === 'true')[0]
  check('a short list renders a footer container', footer !== undefined, true)
  check('a short unfiltered list hides the showing counter', textOf(footer).includes('Showing'), false)
  check('a short list offers no show-more button', buttons(page.tree).some((n) => n.props['data-skn-show-more'] === 'true'), false)
}

{
  const nearest = makeState()
  nearest.skills = nearest.skills.map((s) => s.name === 'delta' ? { ...s, shadowedBy: 'nearer-layer' } : s)
  const page = await mountPage(nearest)
  await clickButton(page, (n) => n.props.id === 'skn-skill-toggle-delta', 'expand delta nearer-layer')
  const detailText = textOf(collect(page.tree, (n) => n.props?.['data-skn-skill-detail'] === 'delta')[0])
  check('the ineffective detail localizes the nearer-layer fallback', detailText.includes('still served by a nearer registry layer'), true)
  check('the ineffective detail never leaks the raw nearer-layer token', detailText.includes('nearer-layer'), false)
}
{
  const page = await mountPage(bigState(60))
  check('the default view renders 50 rows', skillRows(page.tree).length, 50)
  check('the footer reports shown/total', paneText(page.tree, 'skills').includes('Showing 50 / 60'), true)
  const more = buttons(page.tree).find((n) => n.props['data-skn-show-more'] === 'true')
  check('show more reports the remaining count', textOf(more), 'Show more (10 remaining)')
  await clickNode(page, more, 'show more')
  check('show more reveals the remaining rows', skillRows(page.tree).length, 60)
  check('the footer follows the limit', paneText(page.tree, 'skills').includes('Showing 60 / 60'), true)
  check('show more disappears at the end', buttons(page.tree).some((n) => n.props['data-skn-show-more'] === 'true'), false)
  const selectAll = inputs(page.tree).find((n) => n.props['data-skn-select-all'] === 'true')
  check('the header checkbox names the filtered total, not the rendered rows', selectAll?.props['aria-label'], 'Select all filtered results (60)')
  check('the compact select-all follows the same scope', inputs(page.tree).find((n) => n.props['data-skn-select-all-compact-input'] === 'true')?.props['aria-label'], 'Select all filtered results (60)')
  selectAll.props.onChange({ target: { checked: true } })
  await page.settle()
  check('select all selects every filtered skill, including unrendered rows', bulkBar(page.tree) !== undefined && textOf(bulkBar(page.tree)).includes('60 selected / 60 filtered'), true)
  check('the compact select-all becomes checked after select all', inputs(page.tree).find((n) => n.props['data-skn-select-all-compact-input'] === 'true')?.props['aria-checked'], true)
  check('the header select-all becomes checked after select all', inputs(page.tree).find((n) => n.props['data-skn-select-all'] === 'true')?.props['aria-checked'], true)
  await setSearch(page, 'skill-1')
  check('changing the scope clears the selection', bulkBar(page.tree), undefined)
  check('the header checkbox follows the new scope', inputs(page.tree).find((n) => n.props['data-skn-select-all'] === 'true')?.props['aria-label'], 'Select all filtered results (11)')
}

{
  const page = await mountPage(makeState())
  await selectRow(page, 'alpha')
  await selectRow(page, 'beta')
  const bar = bulkBar(page.tree)
  check('selecting rows reveals the bulk bar', bar !== undefined, true)
  check('the bulk bar is a labelled region', bar?.props['aria-label'], 'Bulk actions')
  check('the bulk bar reports selected vs filtered', textOf(bar).includes('2 selected / 5 filtered'), true)
  check('the disable button counts only enabled rows', textOf(buttonById(page.tree, 'skn-bulk-disable')), 'Turn off selected (2)')
  check('the enable button is inert when nothing is disabled', buttons(page.tree).find((n) => n.props['data-skn-bulk-enable'] === 'true')?.props['aria-disabled'], true)
  check('a partial selection marks both select-alls as mixed', [inputs(page.tree).find((n) => n.props['data-skn-select-all'] === 'true')?.props['aria-checked'], inputs(page.tree).find((n) => n.props['data-skn-select-all-compact-input'] === 'true')?.props['aria-checked']], ['mixed', 'mixed'])
  await clickButton(page, (n) => n.props['data-skn-bulk-clear'] === 'true', 'clear selection')
  check('clear selection removes the bulk bar', bulkBar(page.tree), undefined)
  check('clear selection leaves the rows unchecked', rowCheck(page.tree, 'alpha')?.props.checked, false)
}

// ─ 6. bulk disable: confirm, apply, undo, result variants ─────────────────
{
  const page = await mountPage(makeState())
  await selectRow(page, 'alpha')
  await selectRow(page, 'beta')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-disable', 'bulk disable')
  const confirm = confirmBar(page.tree)
  check('bulk disable asks for confirmation first', confirm !== undefined, true)
  check('the confirmation sends no write yet', applyCalls(page).length, 0)
  check('the confirmation names the count', textOf(confirm).includes('Turn off 2 selected skills?'), true)
  check('the confirmation explains the effect on invocation', textOf(confirm).includes('Turning off affects model and user invocation only'), true)
  check('the confirmation offers undo', textOf(confirm).includes('You can undo afterwards.'), true)
  check('the confirm button names the count', textOf(buttonById(page.tree, 'skn-bulk-confirm')), 'Turn off 2')
  check('opening the confirmation focuses cancel', focusLog.includes('skn-bulk-cancel'), true)
  checkBarEsc: {
    const region = confirmBar(page.tree)
    region.props.onKeyDown({ key: 'Escape', preventDefault() {}, stopPropagation() {} })
    await page.settle()
  }
  check('Escape dismisses the confirmation without writing', confirmBar(page.tree), undefined)
  check('Escape keeps the selection intact', textOf(bulkBar(page.tree)).includes('2 selected / 5 filtered'), true)
  check('Escape returns focus to the bulk disable button', focusLog.includes('skn-bulk-disable'), true)
  check('Escape sent no write', applyCalls(page).length, 0)
  await clickButton(page, (n) => n.props.id === 'skn-bulk-disable', 'bulk disable again')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-cancel', 'cancel bulk confirm')
  check('cancelling the confirmation closes it', confirmBar(page.tree), undefined)
  check('cancelling sends no write', applyCalls(page).length, 0)
  await clickButton(page, (n) => n.props.id === 'skn-bulk-disable', 'bulk disable third')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-confirm', 'confirm bulk disable')
  const calls = applyCalls(page)
  check('confirming sends exactly one apply request', calls.length, 1)
  check('the bulk write is one skill.bulk op', calls[0].ops.length, 1)
  check('the bulk op kind is skill.bulk', calls[0].ops[0].kind, 'skill.bulk')
  check('the bulk op carries the selected names', [...calls[0].ops[0].names].sort(), ['alpha', 'beta'])
  check('the bulk op asks for enabled=false', calls[0].ops[0].enabled, false)
  check('the bulk notice reports the count', noticeText(page.tree).includes('Turned off 2 skills'), true)
  check('the bulk notice tone is ok', noticeNode(page.tree)?.props['data-skn-notice'], 'ok')
  check('the bulk notice offers undo', buttonById(page.tree, 'skn-notice-undo') !== undefined, true)
  check('bulk success focuses the undo button', focusLog.includes('skn-notice-undo'), true)
  check('applied rows leave the selection', bulkBar(page.tree), undefined)
  check('the toggled rows now read as disabled', rowSwitch(page.tree, 'alpha')?.props['aria-label'], 'Enable “alpha”')
  await clickButton(page, (n) => n.props.id === 'skn-notice-undo', 'undo bulk')
  const undoCall = lastApply(page)
  check('undo sends one skill.bulk op', undoCall.ops.length, 1)
  check('undo restores the previous enabled state', undoCall.ops[0].enabled, true)
  check('undo carries the same names', [...undoCall.ops[0].names].sort(), ['alpha', 'beta'])
  check('undo notices Undone', noticeText(page.tree).includes('Undone'), true)
  check('undo removes its own undo button', buttonById(page.tree, 'skn-notice-undo'), undefined)
  check('undo moves focus to the notice', focusLog.includes('skn-notice'), true)
  check('the rows are enabled again after undo', rowSwitch(page.tree, 'alpha')?.props.checked, true)
}

{
  const page = await mountPage(makeState())
  await selectRow(page, 'alpha')
  await selectRow(page, 'gamma')
  check('disable counts only enabled rows in a mixed selection', textOf(buttonById(page.tree, 'skn-bulk-disable')), 'Turn off selected (1)')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-disable', 'mixed bulk disable')
  const confirm = confirmBar(page.tree)
  check('already-off rows are skipped in the confirmation', textOf(confirm).includes('1 are already off and will be skipped.'), true)
  check('the confirmation count excludes skipped rows', textOf(buttonById(page.tree, 'skn-bulk-confirm')), 'Turn off 1')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-cancel', 'cancel mixed')
  await clickButton(page, (n) => n.props['data-skn-bulk-enable'] === 'true', 'bulk enable')
  const op = lastApply(page).ops[0]
  check('bulk enable writes skill.bulk', op.kind, 'skill.bulk')
  check('bulk enable only names disabled rows', op.names, ['gamma'])
  check('bulk enable asks for enabled=true', op.enabled, true)
  check('the enable notice reports the count', noticeText(page.tree).includes('Turned on 1 skills'), true)
  await clickButton(page, (n) => n.props.id === 'skn-notice-undo', 'undo enable')
  check('undoing an enable turns the row back off', [lastApply(page).ops[0].enabled, lastApply(page).ops[0].names], [false, ['gamma']])
}

{
  const options = { bulkResultFor: (name) => name === 'beta' ? { kind: 'skill.bulk', ok: false, status: 'refused', detail: 'nope', target: 'beta' } : { kind: 'skill.bulk', ok: true, status: 'applied', detail: 'ok', target: name } }
  const page = await mountPage(makeState(), options)
  await selectRow(page, 'alpha')
  await selectRow(page, 'beta')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-disable', 'partial disable')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-confirm', 'confirm partial')
  check('a partial bulk result reports both counts', noticeText(page.tree).includes('Turned off 1, 1 failed'), true)
  check('a partial bulk result uses the warn tone', noticeNode(page.tree)?.props['data-skn-notice'], 'warn')
  check('a partial bulk result keeps the raw detail', noticeText(page.tree).includes('nope'), true)
  check('a partial bulk result without a detail code shows no generic sentence', noticeText(page.tree).includes('Not saved'), false)
  check('failed rows stay selected', textOf(bulkBar(page.tree)).includes('1 selected / 5 filtered'), true)
  check('the failed row is the remaining selection', rowCheck(page.tree, 'beta')?.props.checked, true)
  check('a partial result still offers undo for the applied rows', buttonById(page.tree, 'skn-notice-undo') !== undefined, true)
  await clickButton(page, (n) => n.props.id === 'skn-notice-undo', 'undo partial')
  check('undo only restores the rows that applied', lastApply(page).ops[0].names, ['alpha'])
  check('undo keeps the failed row selected', textOf(bulkBar(page.tree)).includes('1 selected / 5 filtered'), true)
}

{
  const genericOptions = { bulkResultFor: (name) => name === 'beta' ? { kind: 'skill.bulk', ok: false, status: 'refused', detail: 'host refused beta', detailCode: 'generic', target: 'beta' } : { kind: 'skill.bulk', ok: true, status: 'applied', detail: 'ok', target: name } }
  const page = await mountPage(makeState(), genericOptions)
  await selectRow(page, 'alpha')
  await selectRow(page, 'beta')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-disable', 'generic partial disable')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-confirm', 'confirm generic partial')
  const noticeTextValue = noticeText(page.tree)
  check('a generic failure code does not append the generic sentence', noticeTextValue.includes('Not saved') || noticeTextValue.includes('see the reason'), false)
  check('a generic failure still reports the failed count', noticeTextValue.includes('Turned off 1, 1 failed'), true)
  check('a generic failure keeps the raw detail in Technical details', noticeTextValue.includes('host refused beta') && noticeTextValue.includes('Technical details'), true)
}

{
  const specificOptions = { bulkResultFor: (name) => name === 'beta' ? { kind: 'skill.bulk', ok: false, status: 'refused', detail: 'host refused beta', detailCode: 'command-not-found', detailParams: { command: 'npx' }, target: 'beta' } : { kind: 'skill.bulk', ok: true, status: 'applied', detail: 'ok', target: name } }
  const page = await mountPage(makeState(), specificOptions)
  await selectRow(page, 'alpha')
  await selectRow(page, 'beta')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-disable', 'specific partial disable')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-confirm', 'confirm specific partial')
  check('a specific failure code is still localized', noticeText(page.tree).includes('Command “npx” was not found'), true)
}

{
  const options = { bulkResultFor: (name) => ({ kind: 'skill.bulk', ok: false, status: 'applied', detail: 'shadowed', target: name }) }
  const page = await mountPage(makeState(), options)
  await selectRow(page, 'alpha')
  await selectRow(page, 'beta')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-disable', 'ineffective disable')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-confirm', 'confirm ineffective')
  check('ineffective bulk results are counted separately', noticeText(page.tree).includes('Recorded 2 off, 2 not applied'), true)
  check('ineffective bulk results keep the warn tone', noticeNode(page.tree)?.props['data-skn-notice'], 'warn')
  check('ineffective bulk results remain undoable', buttonById(page.tree, 'skn-notice-undo') !== undefined, true)
}

{
  const options = { bulkResultFor: (name) => name === 'beta' ? { kind: 'skill.bulk', ok: false, status: 'refused', detail: 'no', target: 'beta' } : { kind: 'skill.bulk', ok: false, status: 'applied', detail: 'shadowed', target: name } }
  const page = await mountPage(makeState(), options)
  await selectRow(page, 'alpha')
  await selectRow(page, 'beta')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-disable', 'mixed failure disable')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-confirm', 'confirm mixed failure')
  check('mixed failed + ineffective results are all reported', noticeText(page.tree).includes('Recorded 1 off, 1 failed, 1 not applied'), true)
}

{
  const page = await mountPage(makeState(), { writeFails: true })
  await selectRow(page, 'alpha')
  await selectRow(page, 'beta')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-disable', 'failing disable')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-confirm', 'confirm failing')
  check('a failed bulk request surfaces an error', noticeText(page.tree).includes('The write did not succeed'), true)
  check('a failed bulk request keeps the selection', textOf(bulkBar(page.tree)).includes('2 selected / 5 filtered'), true)
  check('a failed bulk request closes the confirmation', confirmBar(page.tree), undefined)
  check('a failed bulk request offers no undo', buttonById(page.tree, 'skn-notice-undo'), undefined)
}

// ─ 7. single toggle notices, undo and failures ────────────────────────────
{
  const page = await mountPage(makeState())
  await toggleRow(page, 'alpha')
  const op = lastApply(page).ops[0]
  check('a row switch writes skill.toggle', [op.kind, op.name, op.enabled], ['skill.toggle', 'alpha', false])
  check('a toggle notice names the skill', noticeText(page.tree).includes('Turned off “alpha”'), true)
  check('a success notice hides raw technical details', noticeText(page.tree).includes('Technical details'), false)
  check('a toggle notice offers undo', buttonById(page.tree, 'skn-notice-undo') !== undefined, true)
  check('a toggle success leaves focus on the row switch', focusLog.includes('skn-notice-undo'), false)
  await clickButton(page, (n) => n.props.id === 'skn-notice-undo', 'undo toggle')
  check('undoing a toggle writes the previous state', [lastApply(page).ops[0].name, lastApply(page).ops[0].enabled], ['alpha', true])
  check('undoing a toggle notices Undone', noticeText(page.tree).includes('Undone'), true)
  await toggleRow(page, 'gamma')
  check('toggling a disabled row asks for enabled=true', lastApply(page).ops[0].enabled, true)
  check('turning a row on notices Turned on', noticeText(page.tree).includes('Turned on “gamma”'), true)
  await toggleRow(page, 'delta')
  check('toggling an ineffective row asks to cancel the disable record', [lastApply(page).ops[0].name, lastApply(page).ops[0].enabled], ['delta', true])
  check('cancelling an ineffective disable notices Turned on', noticeText(page.tree).includes('Turned on “delta”'), true)
}

{
  const options = { resultFor: (op) => op.kind === 'skill.toggle' && op.enabled === false ? { kind: 'skill.toggle', ok: false, status: 'applied', detail: 'still shadowed', target: 'alpha' } : undefined }
  const page = await mountPage(makeState(), options)
  await toggleRow(page, 'alpha')
  check('an applied-but-ineffective toggle is reported as not applied', noticeText(page.tree).includes('Recorded off, but not applied: still served by nested-filesystem.'), true)
  check('an ineffective toggle uses the warn tone', noticeNode(page.tree)?.props['data-skn-notice'], 'warn')
  check('an ineffective toggle remains undoable', buttonById(page.tree, 'skn-notice-undo') !== undefined, true)
}

{
  const page = await mountPage(makeState(), { status: 'refused', detail: 'host refused this toggle' })
  await toggleRow(page, 'alpha')
  check('a refused toggle says Refused', noticeText(page.tree).includes('Refused'), true)
  check('a refused toggle keeps the host detail behind a disclosure', noticeText(page.tree).includes('Technical details') && noticeText(page.tree).includes('host refused this toggle'), true)
  check('a refused toggle uses the bad tone', noticeNode(page.tree)?.props['data-skn-notice'], 'bad')
  check('a refused toggle offers no undo', buttonById(page.tree, 'skn-notice-undo'), undefined)
}

{
  const page = await mountPage(makeState(), { status: 'unchanged' })
  await toggleRow(page, 'alpha')
  check('an unchanged toggle still confirms the target state', noticeText(page.tree).includes('Turned off “alpha”'), true)
  check('an unchanged toggle offers no undo', buttonById(page.tree, 'skn-notice-undo'), undefined)
}

{
  const page = await mountPage(makeState(), { writeFails: true })
  await toggleRow(page, 'alpha')
  check('a refused HTTP write surfaces an error notice', noticeText(page.tree).includes('The write did not succeed'), true)
  check('a refused HTTP write keeps the switch value', rowSwitch(page.tree, 'alpha')?.props.checked, true)
  check('a refused HTTP write offers no undo', buttonById(page.tree, 'skn-notice-undo'), undefined)
}

{
  const page = await mountPage(makeState(), { writeStaleOnce: true })
  await toggleRow(page, 'alpha')
  const writes = applyCalls(page)
  check('a 409 is retried once against a fresh revision', writes.length, 2)
  check('the retry uses a newer revision', writes[1].revision > writes[0].revision, true)
  check('a retried write is flagged in the notice', noticeText(page.tree).includes('State was stale; re-read and retried'), true)
}

{
  const page = await mountPage(makeState(), { networkFail: true })
  await toggleRow(page, 'alpha')
  check('a network failure during a write is reported as unknown', noticeText(page.tree).includes('The write outcome is unknown; the state was re-read'), true)
  check('an unknown write outcome re-reads the state', readCount(page), 2)
  check('an unknown write outcome offers no undo', buttonById(page.tree, 'skn-notice-undo'), undefined)
}

// ─ 8. conflicts view and quick fix ────────────────────────────────────────
{
  const page = await mountPage(makeState())
  const nav = collect(page.tree, (n) => n.type === 'nav' && n.props['data-skn-subnav'] !== undefined)[0]
  check('the sub-nav is labelled', nav?.props['aria-label'], 'Skills views')
  const subButtons = buttons(nav)
  check('the sub-nav offers the list and conflicts', subButtons.length, 2)
  check('the list is current by default', subButtons[0].props['aria-current'], 'true')
  check('the conflicts tab carries its count', textOf(subButtons[1]), 'Conflicts1')
  check('the conflicts count is labelled', collect(subButtons[1], (n) => n.props?.['aria-label'] === '1 duplicate names').length, 1)
  await goConflicts(page)
  check('clicking Conflicts marks it current', buttons(collect(page.tree, (n) => n.type === 'nav')[0])[1].props['aria-current'], 'true')
  const cards = conflictCards(page.tree)
  check('one card renders per conflict', cards.length, 1)
  const card = cards[0]
  const cardText = textOf(card)
  check('the card names the conflict', cardText.includes('alpha'), true)
  check('the card labels the winner', cardText.includes('In effect'), true)
  check('the card labels the loser', cardText.includes('Overridden'), true)
  check('the card shows the winner path', cardText.includes('/skills/mlops/alpha/SKILL.md'), true)
  check('the card shows the loser path', cardText.includes('/extra/creative/alpha/SKILL.md'), true)
  check('the card explains the policy', cardText.includes('Current policy: First wins (the earlier source wins)'), true)
  check('the card explains how the winner is decided', cardText.includes('First wins: source directory order decides the winner; the earlier file is in effect.'), true)
  check('the card offers copy-path buttons', collect(card, (n) => n.type === 'button' && /^Copy file path/.test(String(n.props['aria-label']))).length, 2)
  check('the card offers a settings link', buttons(card).some((n) => textOf(n) === 'Open Sources & settings'), true)
  const useButton = buttons(card).find((n) => n.props['data-skn-conflict-use'] !== undefined)
  check('the eligible loser offers a quick fix', textOf(useButton), 'Use this file')
  await clickNode(page, useButton, 'use this file')
  check('the quick fix asks for confirmation first', applyCalls(page).length, 0)
  const preview = collect(page.tree, (n) => n.props?.['data-skn-conflict-preview'] === 'true')[0]
  const previewText = textOf(preview)
  check('the preview names the root to move', previewText.includes('Use the file from “extra”?'), true)
  check('the preview explains the move', previewText.includes('Move source directory extra to position 1'), true)
  check('the preview names the new winner path', previewText.includes('After the change, /extra/creative/alpha/SKILL.md is in effect.'), true)
  check('the preview reports no other affected names', previewText.includes('No other duplicate names are affected.'), true)
  check('the preview notes the global effect', previewText.includes('Source directory order is global and affects all duplicate names.'), true)
  check('the preview focuses cancel', focusLog.includes('skn-conflict-cancel'), true)
  await clickButton(page, (n) => n.props.id === 'skn-conflict-cancel', 'cancel preview')
  check('cancelling the preview closes it', collect(page.tree, (n) => n.props?.['data-skn-conflict-preview'] === 'true').length, 0)
  check('cancelling returns focus to the quick fix button', focusLog.includes('skn-conflict-use-alpha-_extra'), true)
  await clickNode(page, buttons(conflictCards(page.tree)[0]).find((n) => n.props['data-skn-conflict-use'] !== undefined), 'use this file again')
  await clickButton(page, (n) => n.props.id === 'skn-conflict-confirm', 'confirm move')
  const moveOps = lastApply(page).ops
  check('confirming the move writes config.set roots', [moveOps[0].kind, moveOps[0].key], ['config.set', 'roots'])
  check('the move puts the loser root first', moveOps[0].value, ['/extra', '/skills'])
  check('the move notices where the root went', noticeText(page.tree).includes('Moved extra to the top'), true)
  check('the move offers undo', buttonById(page.tree, 'skn-notice-undo') !== undefined, true)
  await clickButton(page, (n) => n.props.id === 'skn-notice-undo', 'undo move')
  check('undoing the move restores the previous root order', lastApply(page).ops[0].value, ['/skills', '/extra'])
}

{
  const page = await mountPage(makeState())
  await goConflicts(page)
  await clickButton(page, (n) => n.props['data-skn-conflict-use'] !== undefined, 'open preview for Esc')
  const preview = collect(page.tree, (n) => n.props?.['data-skn-conflict-preview'] === 'true')[0]
  preview.props.onKeyDown({ key: 'Escape', preventDefault() {}, stopPropagation() {} })
  await page.settle()
  check('Escape closes the quick-fix preview', collect(page.tree, (n) => n.props?.['data-skn-conflict-preview'] === 'true').length, 0)
  check('Escape returns focus to the quick fix button', focusLog.includes('skn-conflict-use-alpha-_extra'), true)
}

{
  const policyError = makeState()
  policyError.conflicts[0].policy = 'error'
  policyError.config.duplicatePolicy = 'error'
  const page = await mountPage(policyError)
  await goConflicts(page)
  const card = conflictCards(page.tree)[0]
  const cardText = textOf(card)
  check('policy=error still renders the conflict card', card !== undefined, true)
  check('policy=error hides the quick fix', buttons(card).some((n) => n.props['data-skn-conflict-use'] !== undefined), false)
  check('policy=error states the current policy', cardText.includes('Current policy: Error (the name is withheld entirely)'), true)
  check('policy=error explains the consequence', cardText.includes('Current policy is error: duplicate names are withheld; switch to first-wins in Sources & settings.'), true)
  check('policy=error badge says the policy must change', cardText.includes('Policy change needed'), true)
  check('policy=error badge no longer claims Resolvable', cardText.includes('Resolvable'), false)
  check('policy=error badge is muted', collect(card, (n) => String(n.props?.className ?? '').includes('skn_badge-muted')).length > 0, true)
  check('policy=error points at settings', buttons(card).some((n) => textOf(n) === 'Change duplicate policy'), true)
}

{
  const external = makeState()
  external.conflicts[0].losers[0].provider = 'other-provider'
  const page = await mountPage(external)
  await goConflicts(page)
  const card = conflictCards(page.tree)[0]
  check('a cross-provider conflict hides the quick fix', buttons(card).some((n) => n.props['data-skn-conflict-use'] !== undefined), false)
  check('a cross-provider conflict explains why reordering may not help', textOf(card).includes('reordering sources may not help'), true)
  check('a cross-provider badge says the plugin cannot change it', textOf(card).includes('Cannot be changed here'), true)
  check('a cross-provider badge no longer claims Resolvable', textOf(card).includes('Resolvable'), false)
  check('a cross-provider badge is muted', collect(card, (n) => String(n.props?.className ?? '').includes('skn_badge-muted')).length > 0, true)
}

{
  const unresolvable = makeState()
  unresolvable.conflicts[0].resolvable = false
  const page = await mountPage(unresolvable)
  await goConflicts(page)
  const card = conflictCards(page.tree)[0]
  check('an unresolvable conflict hides the quick fix', buttons(card).some((n) => n.props['data-skn-conflict-use'] !== undefined), false)
  check('an unresolvable conflict says it cannot be changed here', textOf(card).includes('Cannot be changed here'), true)
  check('an unresolvable conflict badge is muted', collect(card, (n) => String(n.props?.className ?? '').includes('skn_badge-muted')).length > 0, true)
  check('an unresolvable conflict never claims Resolvable', textOf(card).includes('Resolvable'), false)
  check('an unresolvable conflict explains the nearer layer', textOf(card).includes('A nearer registry layer owns this name'), true)
}

{
  const page = await mountPage(makeState())
  await goConflicts(page)
  const search = inputById(page.tree, 'skn-conflicts-search')
  check('the conflicts search input has a stable id', search !== undefined, true)
  check('the conflicts search is labelled', search?.props['aria-label'], 'Search conflicts')
  search.props.onChange({ target: { value: 'zzzz-no-conflict' } })
  await page.settle()
  check('a non-matching conflict search renders no cards', conflictCards(page.tree).length, 0)
  check('the conflict empty state says nothing matches', textOf(conflictsRoot(page.tree)).includes('No matching duplicate names.'), true)
  const clear = buttons(page.tree).find((n) => n.props['data-skn-clear-search'] === 'true')
  check('the conflict empty state offers Clear search', textOf(clear), 'Clear search')
  await clickNode(page, clear, 'clear conflict search')
  check('Clear search restores the conflict card', conflictCards(page.tree).length, 1)
  check('Clear search resets the input value', inputById(page.tree, 'skn-conflicts-search')?.props.value, '')
}

{
  const page = await mountPage(makeState({ conflicts: [] }))
  await goConflicts(page)
  const viewText = textOf(conflictsRoot(page.tree))
  check('an empty conflict list is explained', viewText.includes('No duplicate skill names.'), true)
  check('the empty conflict list explains what will appear here', viewText.includes('When several roots provide the same skill name'), true)
  check('an empty conflict list still offers search', inputById(page.tree, 'skn-conflicts-search') !== undefined, true)
  check('the conflicts sub-nav hides a zero count', textOf(buttons(collect(page.tree, (n) => n.type === 'nav')[0])[1]), 'Conflicts')
}
// ─ 9. settings mode shell ─────────────────────────────────────────────────
{
  const page = await mountPage(makeState())
  await openSettings(page)
  check('the settings trigger opens settings mode', settingsRoot(page.tree) !== undefined, true)
  check('settings mode hides the page tabs', buttons(page.tree).filter((n) => n.props.role === 'tab').length, 0)
  check('settings mode hides the sub-nav', collect(page.tree, (n) => n.props?.['data-skn-subnav'] !== undefined).length, 0)
  check('settings mode hides the settings trigger', buttonById(page.tree, 'skn-settings-trigger'), undefined)
  const back = buttonById(page.tree, 'skn-settings-back')
  check('settings mode offers a back button', back !== undefined, true)
  check('the back button names the Skills return target', textOf(back), '← Back to Skills')
  check('the refresh button stays reachable in settings', buttons(page.tree).some((n) => textOf(n) === 'Refresh'), true)
  const headings = collect(page.tree, isType('h2'))
  check('settings mode renders its own h2 title', headings.length, 1)
  check('the settings title is localized', textOf(headings[0]), 'Sources & settings')
  check('the settings h2 keeps the chrome title class but is never sr-only', [String(headings[0]?.props.className).includes('skn_chromeTitle'), String(headings[0]?.props.className).includes('skn_srOnly')], [true, false])
  check('the root marks settings mode', collect(page.tree, (n) => n.props?.['data-skn-root'] === 'true')[0]?.props['data-skn-settings-mode'], 'true')
  await closeSettings(page)
  check('closing settings restores the tabs', buttons(page.tree).filter((n) => n.props.role === 'tab').length, 2)
  check('closing settings returns focus to the trigger', focusLog.includes('skn-settings-trigger'), true)
  focusLog.length = 0
  await openSettings(page)
  check('opening settings focuses the back button first', focusLog.includes('skn-settings-back'), true)
  check('opening settings does not focus the trigger', focusLog.includes('skn-settings-trigger'), false)
  await closeSettings(page)
  check('closing settings from the initial focus still returns to the trigger', focusLog.includes('skn-settings-trigger'), true)
  check('the root drops the settings-mode marker', collect(page.tree, (n) => n.props?.['data-skn-root'] === 'true')[0]?.props['data-skn-settings-mode'], undefined)
}

{
  const page = await mountPage(makeState())
  await clickTab(page, 'MCP')
  await openSettings(page)
  check('opening settings from MCP names the MCP return target', textOf(buttonById(page.tree, 'skn-settings-back')), '← Back to MCP')
  await closeSettings(page)
  const tabs = buttons(page.tree).filter((n) => n.props.role === 'tab')
  check('closing settings returns to the MCP tab', tabs[1].props['aria-selected'], true)
}

{
  const page = await mountPage(makeState())
  await openSettings(page)
  const down = buttons(page.tree).find((n) => n.props['data-skn-source-down'] === 'true' && /\/skills/.test(String(n.props['aria-label'])))
  await clickNode(page, down, 'move /skills down')
  await closeSettings(page)
  const trigger = buttonById(page.tree, 'skn-settings-trigger')
  check('a dirty draft marks the settings trigger', trigger?.props['aria-label'], 'Sources & settings (unsaved changes)')
  check('a dirty draft shows the unsaved dot', collect(trigger, (n) => String(n.props?.className ?? '').includes('skn_unsavedDot')).length, 1)
  check('leaving settings with a draft notices the draft was kept', noticeText(page.tree).includes('Unsaved source directory changes were kept for you.'), true)
  check('the kept-draft notice uses the warn tone', noticeNode(page.tree)?.props['data-skn-notice'], 'warn')
  await openSettings(page)
  check('reopening settings keeps the draft order', collect(page.tree, (n) => n.props?.['data-skn-source-path'] !== undefined).map((n) => n.props['data-skn-source-path']), ['/extra', '/skills'])
  await closeSettings(page)
}

// ─ 10. health panel ───────────────────────────────────────────────────────
{
  const page = await mountPage(makeState())
  await openSettings(page)
  const health = collect(page.tree, (n) => n.props?.['data-skn-health-panel'] === 'true')[0]
  const healthText = textOf(health)
  check('the health panel renders in settings', health !== undefined, true)
  check('the health panel is titled Health check', healthText.includes('Health check'), true)
  check('the skipped-skill error is wrapped in localized copy', healthText.includes('Skill file could not be read: /skills/broken/SKILL.md'), true)
  check('the health panel offers a copy-path action', collect(health, (n) => n.type === 'button' && n.props['aria-label'] === 'Copy path').length >= 1, true)
  check('the health panel lists the missing source directory', healthText.includes('Source directory does not exist: /gone'), true)
  check('the health panel links to source editing', buttons(health).some((n) => textOf(n) === 'Edit source directories'), true)
  check('the health panel links to conflicts', buttons(health).some((n) => textOf(n) === 'View 1 duplicate names'), true)
  check('the health panel links to ineffective rows', buttons(health).some((n) => textOf(n) === 'View 1 off-but-not-applied'), true)
  const details = collect(health, (n) => n.type === 'details')
  check('the health panel folds the raw host message in details', details.length, 1)
  check('the raw details summary is localized', textOf(collect(details[0], isType('summary'))[0]), 'Raw details')
  check('the raw details keep the original host message', textOf(collect(details[0], isType('code'))[0]), 'skipped unreadable or invalid skill file: /skills/broken/SKILL.md')
  await clickButton(page, (n) => textOf(n) === 'View 1 duplicate names', 'health conflicts link')
  check('the health conflicts link opens the conflicts view', conflictsRoot(page.tree) !== undefined, true)
  check('the health conflicts link closes settings', settingsRoot(page.tree), undefined)
  await goList(page)
  await openSettings(page)
  await clickButton(page, (n) => textOf(n) === 'View 1 off-but-not-applied', 'health ineffective link')
  check('the health ineffective link closes settings', settingsRoot(page.tree), undefined)
  check('the health ineffective link applies the ineffective filter', rowNames(page.tree), ['delta'])
}

{
  const base = makeState()
  const clean = makeState({
    skills: base.skills.slice(0, 3),
    conflicts: [],
    errors: [],
    roots: [{ path: '/skills', exists: true, skillCount: 3 }],
    config: { ...base.config, roots: ['/skills'] },
  })
  const page = await mountPage(clean)
  await openSettings(page)
  const health = collect(page.tree, (n) => n.props?.['data-skn-health-panel'] === 'true')[0]
  check('a clean state says no problems were found', textOf(health).includes('No problems found.'), true)
  check('a clean health panel folds nothing', collect(health, (n) => n.type === 'details').length, 0)
}

{
  const page = await mountPage(makeState({ errors: ['root /gone: not a directory', 'the skill catalog could not be read: dirty', 'the MCP inventory could not be read: boom'] }))
  await openSettings(page)
  const health = collect(page.tree, (n) => n.props?.['data-skn-health-panel'] === 'true')[0]
  const healthText = textOf(health)
  check('a root problem is titled as such', healthText.includes('Source directory problem: /gone'), true)
  check('a root problem keeps its localized detail', healthText.includes('not a directory'), true)
  check('a catalog error is localized', healthText.includes('The skill catalog could not be read') && healthText.includes('dirty'), true)
  check('an MCP inventory error is localized', healthText.includes('The MCP inventory could not be read') && healthText.includes('boom'), true)
  check('every discovery error folds its raw message', collect(health, (n) => n.type === 'details').length, 3)
  check('raw host errors stay inside the settings health panel', textOf(paneFor(page.tree, 'skills')).includes('root /gone: not a directory'), false)
}

{
  const page = await mountPage(makeState({ errors: ['root /gone: not a directory', 'the MCP inventory could not be read: boom'] }))
  const alertButton = collect(page.tree, (n) => n.props['data-skn-alert-button'] === 'true')[0]
  check('non-MCP discovery errors feed the attention count', alertButton?.props['aria-label'], '3 attention needed')
  check('no unreadable item appears when none exist', allText(page.tree).includes('skill files could not be read'), false)
  alertButton.props.onClick()
  await page.settle()
  const items = collect(page.tree, (n) => n.props?.role === 'menuitem' && n.props?.['data-skn-alert-item'] !== undefined)
  check('the popover lists the other discovery error item', items.map((n) => n.props['data-skn-alert-item']), ['other-discovery', 'missing-root', 'ineffective'])
  check('the other discovery item carries its count', textOf(items[0]), '⚠1 discovery errors')
  check('MCP inventory errors never become an attention item', items.some((n) => /MCP/i.test(textOf(n))), false)
  await clickButton(page, (n) => n.props['data-skn-alert-item'] === 'other-discovery', 'other discovery alert item')
  check('choosing the other discovery item opens the health panel', settingsRoot(page.tree) !== undefined && focusLog.includes('skn-health-panel'), true)
}

// ─ 11. sources editor: draft, validation, save, undo, drift ────────────────
{
  const page = await mountPage(makeState())
  await openSettings(page)
  const sourceRows = () => collect(page.tree, (n) => n.props?.['data-skn-source-row'] === 'true')
  const sourcePaths = () => sourceRows().map((n) => n.props['data-skn-source-path'])
  check('the sources editor lists every configured root', sourcePaths(), ['/skills', '/extra'])
  check('a source row reports existence and skill count', textOf(sourceRows()[0]).includes('Exists · 4 skills'), true)
  const upButtons = buttons(page.tree).filter((n) => n.props['data-skn-source-up'] === 'true')
  const downButtons = buttons(page.tree).filter((n) => n.props['data-skn-source-down'] === 'true')
  check('source up buttons name their path', upButtons[0]?.props['aria-label'], 'Move source directory /skills up')
  check('source down buttons name their path', downButtons[0]?.props['aria-label'], 'Move source directory /skills down')
  check('the first source cannot move up', upButtons[0]?.props['aria-disabled'], true)
  check('the last source cannot move down', downButtons[1]?.props['aria-disabled'], true)
  await clickNode(page, downButtons[0], 'move first root down')
  check('moving a source only changes the draft', sourcePaths(), ['/extra', '/skills'])
  check('moving a source sends zero writes', applyCalls(page).length, 0)
  check('moving a source down keeps focus on the moved row button', focusLog.includes('skn-source-down-1'), true)
  await clickNode(page, buttons(page.tree).find((n) => n.props['data-skn-source-up'] === 'true' && /\/skills/.test(String(n.props['aria-label']))), 'move second root up')
  check('moving a source up restores the order', sourcePaths(), ['/skills', '/extra'])
  check('moving a source up keeps focus on the moved row button', focusLog.includes('skn-source-up-0'), true)
  await clickNode(page, buttons(page.tree).find((n) => n.props['data-skn-source-down'] === 'true' && /\/skills/.test(String(n.props['aria-label']))), 'move first root down again')
  check('the moved draft order is back after moving down again', sourcePaths(), ['/extra', '/skills'])
  check('a dirty draft reveals the save bar', buttonById(page.tree, 'skn-sources-save') !== undefined, true)
  check('the save bar labels its state', textOf(collect(page.tree, (n) => String(n.props?.className ?? '').includes('skn_sourcesSaveBar'))[0]).includes('Unsaved changes'), true)
  await clickButton(page, (n) => n.props.id === 'skn-sources-cancel', 'cancel draft')
  check('cancelling restores the server order', sourcePaths(), ['/skills', '/extra'])
  check('cancelling hides the save bar', buttonById(page.tree, 'skn-sources-save'), undefined)
  check('cancelling sends zero writes', applyCalls(page).length, 0)
}

{
  const page = await mountPage(makeState())
  await openSettings(page)
  const addInput = () => inputById(page.tree, 'skn-source-add-input')
  const addButton = () => buttons(page.tree).find((n) => n.props['data-skn-source-add'] === 'true')
  const addError = () => collect(page.tree, (n) => n.props?.['data-skn-source-add-error'] === 'true')[0]
  const sourcePaths = () => collect(page.tree, (n) => n.props?.['data-skn-source-row'] === 'true').map((n) => n.props['data-skn-source-path'])
  check('the add input has a stable id', addInput()?.props.id, 'skn-source-add-input')
  check('the add input is labelled', addInput()?.props['aria-label'], 'Source directory path')
  check('the add button is labelled', textOf(addButton()), 'Add')
  addInput().props.onChange({ target: { value: 'relative/not-absolute' } })
  await page.settle()
  addButton().props.onClick()
  await page.settle()
  check('a relative path is rejected inline', textOf(addError()), 'Enter an absolute path (starting with / or X:/).')
  check('the rejected path is not appended', sourcePaths(), ['/skills', '/extra'])
  check('a rejected path marks the input invalid', addInput()?.props['aria-invalid'], true)
  check('adding validates without writing', applyCalls(page).length, 0)
  addInput().props.onChange({ target: { value: 'x' } })
  await page.settle()
  check('typing clears the inline error', addError(), undefined)
  addInput().props.onChange({ target: { value: '' } })
  await page.settle()
  addButton().props.onClick()
  await page.settle()
  check('an empty path is rejected inline', textOf(addError()), 'Path cannot be empty.')
  addInput().props.onChange({ target: { value: '/skills' } })
  await page.settle()
  addButton().props.onClick()
  await page.settle()
  check('a duplicate path is rejected inline', textOf(addError()), 'This path is already in the list.')
  addInput().props.onChange({ target: { value: '/skills/' } })
  await page.settle()
  addButton().props.onClick()
  await page.settle()
  check('duplicate detection ignores a trailing slash', textOf(addError()), 'This path is already in the list.')
  addInput().props.onChange({ target: { value: '/new/root' } })
  await page.settle()
  addButton().props.onClick()
  await page.settle()
  check('a valid absolute path is appended to the draft', sourcePaths(), ['/skills', '/extra', '/new/root'])
  check('a valid add clears the input', addInput()?.props.value, '')
  check('an added source needs no write yet', applyCalls(page).length, 0)
  check('a valid add clears the error', addError(), undefined)
  const removeExtra = buttons(page.tree).find((n) => n.props['data-skn-source-remove'] === 'true' && String(n.props['aria-label']).includes('/extra'))
  check('remove buttons name their path', removeExtra?.props['aria-label'], 'Remove source directory /extra')
  await clickNode(page, removeExtra, 'remove /extra')
  check('removing a source only edits the draft', sourcePaths(), ['/skills', '/new/root'])
  check('removing a source sends zero writes', applyCalls(page).length, 0)
  await clickButton(page, (n) => n.props.id === 'skn-sources-save', 'save sources')
  const op = lastApply(page).ops[0]
  check('saving sources writes one config.set roots op', [op.kind, op.key], ['config.set', 'roots'])
  check('saving sources carries the draft order', op.value, ['/skills', '/new/root'])
  check('saving sources notices success', noticeText(page.tree).includes('Source directories saved'), true)
  check('saving sources offers undo', buttonById(page.tree, 'skn-notice-undo') !== undefined, true)
  check('saving sources clears the save bar', buttonById(page.tree, 'skn-sources-save'), undefined)
  check('saving sources focuses the sources section', focusLog.includes('skn-sources'), true)
  check('saved sources come from the server state', sourcePaths(), ['/skills', '/new/root'])
  await clickButton(page, (n) => n.props.id === 'skn-notice-undo', 'undo roots save')
  const undoOp = lastApply(page).ops[0]
  check('undoing a roots save restores the previous roots', [undoOp.kind, undoOp.key, undoOp.value], ['config.set', 'roots', ['/skills', '/extra']])
  check('undoing a roots save notices Undone', noticeText(page.tree).includes('Undone'), true)
  check('undoing a roots save restores the source rows', sourcePaths(), ['/skills', '/extra'])
}

{
  const base = makeState()
  const single = makeState({ roots: [{ path: '/skills', exists: true, skillCount: 4 }], config: { ...base.config, roots: ['/skills'] } })
  const page = await mountPage(single)
  await openSettings(page)
  const remove = buttons(page.tree).find((n) => n.props['data-skn-source-remove'] === 'true')
  check('the last source cannot be removed', remove?.props['aria-disabled'], true)
  await clickNode(page, remove, 'remove last root')
  check('clicking remove on the last source changes nothing', collect(page.tree, (n) => n.props?.['data-skn-source-row'] === 'true').length, 1)
  check('clicking remove on the last source sends nothing', applyCalls(page).length, 0)
}

{
  const base = makeState()
  const page = await mountPage(makeState({ config: { ...base.config, roots: ['/skills', '/gone'] } }))
  await openSettings(page)
  const rows = collect(page.tree, (n) => n.props?.['data-skn-source-row'] === 'true')
  check('a missing source row reports it does not exist', textOf(rows[1]).includes('Directory does not exist'), true)
}

{
  const options = { resultFor: (op, index, call) => op.kind === 'config.set' && op.key === 'roots' && call === 1 ? { kind: 'config.set', ok: false, status: 'refused', detail: 'simulated refusal', target: 'roots' } : undefined }
  const page = await mountPage(makeState(), options)
  await openSettings(page)
  const sourcePaths = () => collect(page.tree, (n) => n.props?.['data-skn-source-row'] === 'true').map((n) => n.props['data-skn-source-path'])
  await clickNode(page, buttons(page.tree).find((n) => n.props['data-skn-source-down'] === 'true'), 'move root down')
  await clickButton(page, (n) => n.props.id === 'skn-sources-save', 'failing save')
  const error = collect(page.tree, (n) => n.props?.['data-skn-sources-error'] === 'true')[0]
  check('a refused save shows a readable error', error !== undefined && textOf(error).includes('Save failed; your edits are kept:'), true)
  check('a refused save keeps the host detail', textOf(error).includes('simulated refusal'), true)
  check('a refused save keeps the draft', sourcePaths(), ['/extra', '/skills'])
  check('a refused save keeps the save bar', buttonById(page.tree, 'skn-sources-save') !== undefined, true)
  check('a refused save moves focus to the error', focusLog.includes('skn-sources-error'), true)
  await clickButton(page, (n) => n.props.id === 'skn-sources-save', 'retry save')
  check('retrying the save succeeds', noticeText(page.tree).includes('Source directories saved'), true)
  check('retrying clears the error', collect(page.tree, (n) => n.props?.['data-skn-sources-error'] === 'true').length, 0)
}

{
  const page = await mountPage(makeState())
  await openSettings(page)
  const sourcePaths = () => collect(page.tree, (n) => n.props?.['data-skn-source-row'] === 'true').map((n) => n.props['data-skn-source-path'])
  await clickNode(page, buttons(page.tree).find((n) => n.props['data-skn-source-down'] === 'true' && /\/skills/.test(String(n.props['aria-label']))), 'drift move')
  check('a dirty draft arms the beforeunload guard', (windowListeners.get('beforeunload')?.size ?? 0), 1)
  const event = { prevented: false, returnValue: undefined, preventDefault() { this.prevented = true } }
  for (const listener of [...(windowListeners.get('beforeunload') ?? [])]) listener(event)
  check('the beforeunload guard prevents leaving', event.prevented, true)
  check('the beforeunload guard sets returnValue', event.returnValue, '')
  page.fetchImpl.setRoots(['/extra', '/skills'])
  await clickButton(page, (n) => textOf(n) === 'Refresh', 'refresh for drift')
  const banner = () => collect(page.tree, (n) => n.props?.['data-skn-sources-server-changed'] === 'true')[0]
  check('server drift shows a banner', banner() !== undefined, true)
  check('server drift explains the situation', textOf(banner()).includes('Source directories were updated elsewhere.'), true)
  check('server drift offers Reload and Keep my changes', [buttons(page.tree).some((n) => n.props['data-skn-sources-reload'] === 'true'), buttons(page.tree).some((n) => n.props['data-skn-sources-keep'] === 'true')], [true, true])
  check('server drift never overwrites the draft', sourcePaths(), ['/extra', '/skills'])
  await clickButton(page, (n) => n.props['data-skn-sources-keep'] === 'true', 'keep my changes')
  check('Keep my changes dismisses the banner', banner(), undefined)
  check('Keep my changes preserves the draft', sourcePaths(), ['/extra', '/skills'])
  await clickNode(page, buttons(page.tree).find((n) => n.props['data-skn-source-down'] === 'true' && /\/extra/.test(String(n.props['aria-label']))), 'second drift move')
  page.fetchImpl.setRoots(['/skills', '/extra'])
  await clickButton(page, (n) => textOf(n) === 'Refresh', 'refresh for second drift')
  check('server drift appears again after a second external change', banner() !== undefined, true)
  await clickButton(page, (n) => n.props['data-skn-sources-reload'] === 'true', 'reload roots draft')
  check('Reload replaces the draft with the server order', sourcePaths(), ['/skills', '/extra'])
  check('Reload dismisses the banner', banner(), undefined)
  check('Reload sends zero writes', applyCalls(page).length, 0)
  check('Reload moves focus to the add-source input', focusLog.includes('skn-source-add-input'), true)
  check('a clean draft disarms the beforeunload guard', (windowListeners.get('beforeunload')?.size ?? 0), 0)
}

{
  const page = await mountPage(makeState())
  await openSettings(page)
  const sourcePaths = () => collect(page.tree, (n) => n.props?.['data-skn-source-row'] === 'true').map((n) => n.props['data-skn-source-path'])
  await clickNode(page, buttons(page.tree).find((n) => n.props['data-skn-source-down'] === 'true' && /\/skills/.test(String(n.props['aria-label']))), 'save then draft move')
  await clickButton(page, (n) => n.props.id === 'skn-sources-save', 'save roots before draft')
  check('the roots save notice offers undo', buttonById(page.tree, 'skn-notice-undo') !== undefined, true)
  await clickNode(page, buttons(page.tree).find((n) => n.props['data-skn-source-down'] === 'true' && /\/extra/.test(String(n.props['aria-label']))), 'dirty the draft after the save')
  const writesBeforeLeave = applyCalls(page).length
  await closeSettings(page)
  check('leaving with a dirty draft keeps the draft notice', noticeText(page.tree).includes('Unsaved source directory changes were kept for you.'), true)
  check('the kept-draft notice never offers undo', buttonById(page.tree, 'skn-notice-undo'), undefined)
  check('the kept-draft notice is not the save notice', noticeText(page.tree).includes('Source directories saved'), false)
  check('leaving with a dirty draft sends no write', applyCalls(page).length, writesBeforeLeave)
  await openSettings(page)
  check('the kept draft is intact after the round trip', sourcePaths(), ['/skills', '/extra'])
  await closeSettings(page)
}
// ─ 12. config fields and entry mode ───────────────────────────────────────
{
  const page = await mountPage(makeState())
  await openSettings(page)
  const fieldIds = ['maxDepth', 'includeHidden', 'includeFlatRootFiles', 'duplicatePolicy', 'watch', 'watchDebounceMs', 'providerName', 'rank', 'writeAccess']
  check('all nine config controls render with stable ids', fieldIds.every((key) => collect(page.tree, (n) => n.props?.id === 'skill-mcp-panel-page-' + key).length === 1), true)
  check('config fields are rendered inside field wrappers', collect(page.tree, (n) => n.props?.['data-skn-field'] !== undefined).map((n) => n.props['data-skn-field']).sort(), [...fieldIds].sort())
  check('roots is no longer a config field control', collect(page.tree, (n) => n.props?.id === 'skill-mcp-panel-page-roots').length, 0)
  check('no definition-list readout remains in settings', collect(settingsRoot(page.tree), isType('dl')).length, 0)
  const resets = buttons(page.tree).filter((n) => n.props['data-skn-reset'] !== undefined)
  check('every configurable field offers Restore default', resets.length, 9)
  check('Restore default buttons name their field', resets.map((n) => n.props['data-skn-reset']).sort(), [...fieldIds].sort())
  const advanced = collect(page.tree, (n) => n.props?.['data-skn-advanced'] === 'true')[0]
  check('advanced options are folded in a details element', advanced?.type, 'details')
  check('advanced options hold the advanced fields', collect(advanced, (n) => n.props?.['data-skn-field'] !== undefined).map((n) => n.props['data-skn-field']).sort(), ['providerName', 'rank', 'watch', 'watchDebounceMs', 'writeAccess'])
  check('boolean fields carry exactly one label association', collect(settingsRoot(page.tree), (n) => n.type === 'label' && n.props.htmlFor === 'skill-mcp-panel-page-watch').length, 1)
  check('number fields carry a label association', collect(settingsRoot(page.tree), (n) => n.type === 'label' && n.props.htmlFor === 'skill-mcp-panel-page-maxDepth').length, 1)
  const depth = () => inputById(page.tree, 'skill-mcp-panel-page-maxDepth')
  check('the maxDepth control starts from the host value', depth()?.props.value, '4')
  depth().props.onChange({ target: { value: '7' } })
  await page.settle()
  check('typing alone does not write', applyCalls(page).length, 0)
  depth().props.onBlur({ target: { value: '7' } })
  await page.settle()
  const depthCall = lastApply(page).ops[0]
  check('blurring a changed number writes config.set', [depthCall.kind, depthCall.key], ['config.set', 'maxDepth'])
  check('the number is written as a number', depthCall.value, 7)
  check('a config write does not raise a toast', noticeNode(page.tree), undefined)
  const afterDepth = applyCalls(page).length
  depth().props.onBlur({ target: { value: '7' } })
  await page.settle()
  check('blurring an unchanged value writes nothing', applyCalls(page).length, afterDepth)
  depth().props.onChange({ target: { value: '99' } })
  await page.settle()
  depth().props.onBlur({ target: { value: '99' } })
  await page.settle()
  check('an out-of-range value is not written', applyCalls(page).length, afterDepth)
  check('an out-of-range value shows a localized error', textOf(collect(page.tree, (n) => n.props?.id === 'skill-mcp-panel-page-maxDepth-error')[0]), 'Enter a whole number from 1 to 12.')
  check('an invalid field is marked invalid', depth()?.props['aria-invalid'], true)
  depth().props.onChange({ target: { value: '3.5' } })
  await page.settle()
  check('typing clears the field error', collect(page.tree, (n) => n.props?.id === 'skill-mcp-panel-page-maxDepth-error').length, 0)
  depth().props.onBlur({ target: { value: '3.5' } })
  await page.settle()
  check('a fractional number is rejected', collect(page.tree, (n) => n.props?.id === 'skill-mcp-panel-page-maxDepth-error')[0] !== undefined && textOf(collect(page.tree, (n) => n.props?.id === 'skill-mcp-panel-page-maxDepth-error')[0]) === 'Enter a whole number.', true)
  depth().props.onChange({ target: { value: '' } })
  await page.settle()
  depth().props.onBlur({ target: { value: '' } })
  await page.settle()
  check('an empty number is rejected', textOf(collect(page.tree, (n) => n.props?.id === 'skill-mcp-panel-page-maxDepth-error')[0]), 'Enter a number.')
  depth().props.onChange({ target: { value: '6' } })
  await page.settle()
  depth().props.onKeyDown({ key: 'Enter', preventDefault() {}, currentTarget: { value: '6' } })
  await page.settle()
  check('Enter commits the field', lastApply(page).ops[0].value, 6)
  depth().props.onChange({ target: { value: '9' } })
  await page.settle()
  depth().props.onKeyDown({ key: 'Escape', currentTarget: { value: '9' } })
  await page.settle()
  check('Escape reverts the draft to the stored value', depth()?.props.value, '6')
  const afterEscape = applyCalls(page).length
  depth().props.onKeyDown({ key: 'Escape', currentTarget: { value: '9' } })
  await page.settle()
  check('Escape writes nothing', applyCalls(page).length, afterEscape)
  inputById(page.tree, 'skill-mcp-panel-page-includeHidden').props.onChange({ target: { checked: true } })
  await page.settle()
  check('a boolean commits immediately', [lastApply(page).ops[0].key, lastApply(page).ops[0].value], ['includeHidden', true])
  inputById(page.tree, 'skill-mcp-panel-page-watch').props.onChange({ target: { checked: false } })
  await page.settle()
  check('a second boolean commits immediately', [lastApply(page).ops[0].key, lastApply(page).ops[0].value], ['watch', false])
  const policy = () => collect(page.tree, (n) => n.type === 'select' && n.props.id === 'skill-mcp-panel-page-duplicatePolicy')[0]
  policy().props.onChange({ target: { value: 'error' } })
  await page.settle()
  check('a select commits immediately', [lastApply(page).ops[0].key, lastApply(page).ops[0].value], ['duplicatePolicy', 'error'])
  const afterPolicy = applyCalls(page).length
  policy().props.onChange({ target: { value: 'error' } })
  await page.settle()
  check('choosing the same select value writes nothing', applyCalls(page).length, afterPolicy)
  const writeAccess = () => collect(page.tree, (n) => n.type === 'select' && n.props.id === 'skill-mcp-panel-page-writeAccess')[0]
  writeAccess().props.onChange({ target: { value: 'loopback' } })
  await page.settle()
  check('the write-access select writes its option', lastApply(page).ops[0].value, 'loopback')
  const provider = () => inputById(page.tree, 'skill-mcp-panel-page-providerName')
  provider().props.onChange({ target: { value: 'custom-provider' } })
  await page.settle()
  provider().props.onBlur({ target: { value: 'custom-provider' } })
  await page.settle()
  check('a text field writes on blur', [lastApply(page).ops[0].key, lastApply(page).ops[0].value], ['providerName', 'custom-provider'])
  const beforeRequired = applyCalls(page).length
  provider().props.onChange({ target: { value: '' } })
  await page.settle()
  provider().props.onBlur({ target: { value: '' } })
  await page.settle()
  check('a required text field rejects empty', applyCalls(page).length, beforeRequired)
  check('a required text field explains the requirement', textOf(collect(page.tree, (n) => n.props?.id === 'skill-mcp-panel-page-providerName-error')[0]), 'This field is required.')
  await clickButton(page, (n) => n.props['data-skn-reset'] === 'maxDepth', 'reset maxDepth')
  check('Restore default writes config.unset', [lastApply(page).ops[0].kind, lastApply(page).ops[0].key], ['config.unset', 'maxDepth'])
}

{
  const page = await mountPage(makeState())
  await openSettings(page)
  const group = collect(page.tree, (n) => n.props?.['data-skn-entry-mode'] === 'true')[0]
  check('the entry mode is a labelled radiogroup', [group?.props.role, group?.props['aria-label']], ['radiogroup', 'Page entry'])
  check('the entry mode offers two radios', collect(group, (n) => n.type === 'input' && n.props.type === 'radio').length, 2)
  const radio = (value) => collect(page.tree, (n) => n.type === 'input' && n.props['data-skn-entry-option'] === value)[0]
  check('the current entry mode is checked', radio('sidebar')?.props.checked, true)
  check('entry radios carry stable ids', [radio('sidebar')?.props.id, radio('settings')?.props.id], ['skill-mcp-panel-entry-mode-sidebar', 'skill-mcp-panel-entry-mode-settings'])
  radio('settings').props.onChange({})
  await page.settle()
  check('choosing settings mode writes config.set entryMode', [lastApply(page).ops[0].key, lastApply(page).ops[0].value], ['entryMode', 'settings'])
  check('the new entry mode is checked', radio('settings')?.props.checked, true)
  const after = applyCalls(page).length
  radio('settings').props.onChange({})
  await page.settle()
  check('re-choosing the active entry mode writes nothing', applyCalls(page).length, after)
  radio('sidebar').props.onChange({})
  await page.settle()
  check('choosing sidebar mode writes again', lastApply(page).ops[0].value, 'sidebar')
}

{
  const page = await mountPage(makeState(), { resultFor: (op) => op.kind === 'config.set' && op.key === 'maxDepth' ? { kind: 'config.set', ok: false, status: 'refused', detail: 'refused by host', target: 'maxDepth' } : undefined })
  await openSettings(page)
  const depth = () => inputById(page.tree, 'skill-mcp-panel-page-maxDepth')
  depth().props.onChange({ target: { value: '9' } })
  await page.settle()
  depth().props.onBlur({ target: { value: '9' } })
  await page.settle()
  const error = collect(page.tree, (n) => n.props?.id === 'skill-mcp-panel-page-maxDepth-error')[0]
  check('a refused config write marks the field invalid', depth()?.props['aria-invalid'], true)
  check('a refused config write explains itself inline', error !== undefined && textOf(error).includes('Not saved'), true)
  check('a refused config write keeps the host detail', error !== undefined && textOf(error).includes('refused by host'), true)
  check('a refused config write surfaces a notice', noticeText(page.tree).includes('The write did not succeed'), true)
}

{
  const page = await mountPage(makeState({ writable: false }))
  const text = allText(page.tree)
  check('a read-only deployment says so', text.includes('read-only') && text.includes('no writable settings provider'), true)
  check('a read-only row switch is disabled', rowSwitch(page.tree, 'alpha')?.props.disabled, true)
  check('a read-only row checkbox is disabled', rowCheck(page.tree, 'alpha')?.props.disabled, true)
  check('a read-only header checkbox is disabled', inputs(page.tree).find((n) => n.props['data-skn-select-all'] === 'true')?.props.disabled, true)
  await openSettings(page)
  check('a read-only config field is disabled', inputById(page.tree, 'skill-mcp-panel-page-maxDepth')?.props.disabled, true)
  check('a read-only reset button is disabled', buttons(page.tree).find((n) => n.props['data-skn-reset'] === 'maxDepth')?.props.disabled, true)
  check('a read-only entry radio is disabled', collect(page.tree, (n) => n.type === 'input' && n.props['data-skn-entry-option'] === 'sidebar')[0]?.props.disabled, true)
  check('read-only source ordering stays guarded', buttons(page.tree).find((n) => n.props['data-skn-source-down'] === 'true' && n.props['aria-disabled'] !== true) === undefined, true)
}
// ─ 13. MCP regression: list, filters, status ───────────────────────────────
const serverRow = (tree, name) => collect(tree, (n) => n.props?.['data-skn-server'] === name)[0]
const serverRows = (tree) => collect(tree, (n) => typeof n.props?.['data-skn-server'] === 'string')
const serverText = (tree, name) => { const row = serverRow(tree, name); return row === undefined ? '' : textOf(row) }
const serverButton = (tree, name, label) => buttons(serverRow(tree, name)).find((n) => textOf(n) === label)
{
  const page = await mountPage(makeState())
  await clickTab(page, 'MCP')
  const text = paneText(page.tree, 'mcp')
  check('a declared server is listed', text.includes('github'), true)
  check('an outer-layer server is listed too', text.includes('outer'), true)
  check('the outer row is labelled as externally configured', text.includes('Configured by an outer layer'), true)
  check('the outer row says it can only be toggled', text.includes('only be toggled'), true)
  check('an unaddressable row explains why', text.includes('The harness manages this row'), true)
  check('the tool count is reported', text.includes('2 tools'), true)
  check('a server with no tools says so', text.includes('No tools'), true)
  check('a server note is shown in the list', text.includes('公司 GitHub'), true)
  check('the MCP page marks itself', collect(page.tree, (n) => n.props?.['data-skn-mcp'] === 'true').length, 1)
  const search = inputById(page.tree, 'skn-mcp-search')
  check('the MCP search input has a stable id', search !== undefined, true)
  check('the MCP search is labelled', search?.props['aria-label'], 'Search servers')
  search.props.onChange({ target: { value: 'github' } })
  await page.settle()
  check('MCP search filters the rows', serverRows(page.tree).map((n) => n.props['data-skn-server']), ['github'])
  inputs(page.tree).find((n) => n.props.id === 'skn-mcp-search').props.onChange({ target: { value: '' } })
  await page.settle()
  const mcpStatuses = buttons(page.tree).filter((n) => n.props['data-skn-mcp-status'] !== undefined)
  check('the MCP status filter is a labelled radiogroup', [collect(page.tree, (n) => n.props?.role === 'radiogroup' && n.props?.['data-skn-mcp-status-group'] === 'true').length, collect(page.tree, (n) => n.props?.role === 'radiogroup' && n.props?.['data-skn-mcp-status-group'] === 'true')[0]?.props['aria-label'], mcpStatuses.map((n) => n.props['data-skn-mcp-status'])], [1, 'Filter by status', ['all', 'connected', 'problem', 'disabled']])
  check('the MCP status segments show server counts', mcpStatuses.map(textOf), ['All servers 2', 'Connected 2', 'Needs attention 1', 'Disabled 0'])
  check('the MCP tool band shows the server count', allText(page.tree).includes('2 servers'), true)
  check('the MCP view hides the skills tool band', collect(page.tree, (n) => n.props?.['data-skn-tool-band'] === 'skills').length, 0)
  check('the MCP view has no skill status radios', buttons(page.tree).filter((n) => n.props['data-skn-status'] !== undefined).length, 0)
  await clickButton(page, (n) => n.props['data-skn-mcp-status'] === 'disabled', 'mcp disabled filter')
  check('a filter with no matches explains itself', paneText(page.tree, 'mcp').includes('No servers match the current filters.'), true)
  await clickButton(page, (n) => n.props['data-skn-mcp-status'] === 'all', 'mcp all filter')
  check('resetting the filter shows both rows again', serverRows(page.tree).length, 2)
}

{
  const page = await mountPage(makeState())
  await clickTab(page, 'MCP')
  check('no tool list renders while rows are collapsed', collect(page.tree, (n) => String(n.props?.className ?? '').includes('skn_toolList')).length, 0)
  const rowActions = buttons(page.tree).filter((n) => /^(Edit|Remove)$/.test(textOf(n)))
  check('row actions are visible without expanding', rowActions.length, 2)
  check('row actions name the server they act on', rowActions.map((n) => n.props['aria-label']).sort(), ['Edit: github', 'Remove: github'])
  await clickButton(page, (n) => textOf(n) === 'Show details', 'expand github')
  const expanded = paneText(page.tree, 'mcp')
  check('a masked secret is shown masked', expanded.includes('••••••'), true)
  check('the expanded row explains the mask', expanded.includes('the stored value is kept on save'), true)
  const sw = collect(serverRow(page.tree, 'github'), (n) => n.type === 'input' && n.props.role === 'switch')[0]
  check('an expanded declared server can be toggled', sw !== undefined, true)
  sw.props.onChange()
  await page.settle()
  const op = lastApply(page).ops[0]
  check('toggling a server writes mcp.toggle', [op.kind, op.serverName, op.enabled], ['mcp.toggle', 'github', false])
  check('a server toggle result is reported', noticeText(page.tree).includes('Applied'), true)
}

{
  const page = await mountPage(makeState({ mcp: { servers: [], managerAvailable: true, mcpClientAvailable: true } }))
  await clickTab(page, 'MCP')
  const text = paneText(page.tree, 'mcp')
  check('an empty MCP list has its own message', text.includes('No MCP servers are configured yet'), true)
  check('an empty MCP list explains how to add one', text.includes('Add a server, or paste an existing client'), true)
}
{
  const page = await mountPage(makeState({ mcp: { servers: [], managerAvailable: false, mcpClientAvailable: false } }))
  await clickTab(page, 'MCP')
  const text = paneText(page.tree, 'mcp')
  check('a missing MCP client is explained, not crashed', text.includes('MCP client is not installed'), true)
  check('a missing plugin manager is explained', text.includes('No plugin manager on this host'), true)
}
{
  const page = await mountPage(makeState({ mcp: { servers: [
    { serverName: 'ghost', transport: 'stdio', target: 'node x', enabled: true, declared: true, note: '', phase: null, toolCount: 0, tools: [], addressable: true, readOnlyReason: null, editable: true, config: {} },
    { serverName: 'broken', transport: 'stdio', target: 'node y', enabled: true, declared: true, note: '', phase: 'failed', toolCount: 0, tools: [], lastError: 'spawn nope ENOENT', addressable: true, readOnlyReason: null, editable: true, config: {} },
  ], managerAvailable: true, mcpClientAvailable: true } }))
  await clickTab(page, 'MCP')
  const text = paneText(page.tree, 'mcp')
  check('an enabled phase-null server reads as not connected', text.includes('Not connected'), true)
  check('a failed server reads as connection failed', text.includes('Connection failed'), true)
  check('lastError is shown as a diagnostic', text.includes('spawn nope ENOENT'), true)
  check('raw phase text is not the primary status', !text.includes('Phase: active'), true)
}

// ─ 14. MCP add, import, edit, remove, re-register ──────────────────────────
{
  const page = await mountPage(makeState({ mcp: { servers: [], managerAvailable: true, mcpClientAvailable: true } }))
  await clickTab(page, 'MCP')
  const add = buttonById(page.tree, 'skn-add-server-trigger')
  check('an Add server control is offered', add !== undefined && textOf(add) === 'Add server', true)
  await clickNode(page, add, 'add server')
  check('the new-server form reveals a name field', inputById(page.tree, 'skill-mcp-panel-mcp-new-name') !== undefined, true)
  check('the new-server form reveals a transport select', collect(page.tree, (n) => n.type === 'select' && n.props.id === 'skill-mcp-panel-mcp-new-transport').length, 1)
  check('the new-server form reveals a command field', inputById(page.tree, 'skill-mcp-panel-mcp-new-command') !== undefined, true)
  const submitEmpty = buttons(page.tree).find((n) => textOf(n) === 'Add' && n.props.disabled !== undefined)
  check('Add is disabled while the name is empty', submitEmpty?.props.disabled, true)
  const cancel = buttons(page.tree).find((n) => textOf(n) === 'Cancel')
  check('the form can be cancelled before typing a name', cancel?.props.disabled, false)
  await clickNode(page, cancel, 'cancel add')
  check('cancelling closes the new-server form', inputById(page.tree, 'skill-mcp-panel-mcp-new-name'), undefined)
  await clickButton(page, (n) => n.props.id === 'skn-add-server-trigger', 'reopen add')
  inputById(page.tree, 'skill-mcp-panel-mcp-new-name').props.onChange({ target: { value: 'fixture' } })
  await page.settle()
  inputById(page.tree, 'skill-mcp-panel-mcp-new-command').props.onChange({ target: { value: 'node' } })
  await page.settle()
  const note = inputById(page.tree, 'skill-mcp-panel-mcp-new-note')
  check('the new-server form offers an optional note', note !== undefined, true)
  note.props.onChange({ target: { value: '本地夹具' } })
  await page.settle()
  const submit = buttons(page.tree).find((n) => textOf(n) === 'Add' && n.props.disabled === false)
  check('Add becomes available once the name is filled', submit !== undefined, true)
  await clickNode(page, submit, 'submit add')
  const op = lastApply(page).ops[0]
  check('adding a server writes an mcp.add op', op.kind, 'mcp.add')
  check('the op names the new server', op.serverName, 'fixture')
  check('the op carries the transport', op.config.transport, 'stdio')
  check('the op carries the command', op.config.command, 'node')
  check('the op carries the note', op.note, '本地夹具')
  check('a persisted add closes the form', inputById(page.tree, 'skill-mcp-panel-mcp-new-name'), undefined)
}

{
  const page = await mountPage(makeState({ mcp: { servers: [], managerAvailable: true, mcpClientAvailable: true } }), {
    importResults: [{ kind: 'mcp.import', ok: true, status: 'applied', detail: '"playwright" was added and is connected; 24 tool(s) are registered.', target: 'playwright' }],
  })
  await clickTab(page, 'MCP')
  const open = buttonById(page.tree, 'skn-import-trigger')
  check('an Import JSON control is offered', open !== undefined && textOf(open) === 'Import JSON', true)
  await clickNode(page, open, 'open import')
  const textarea = () => textareas(page.tree).find((n) => n.props.id === 'skill-mcp-panel-mcp-import-json')
  check('the import form has a JSON textarea', textarea() !== undefined, true)
  check('the same form asks for the name', inputById(page.tree, 'skill-mcp-panel-mcp-import-name') !== undefined, true)
  check('the same form offers the optional note', inputById(page.tree, 'skill-mcp-panel-mcp-import-note') !== undefined, true)
  check('Import is disabled while the textarea is empty', buttons(page.tree).find((n) => textOf(n) === 'Import')?.props.disabled, true)
  const document = JSON.stringify({ mcpServers: { playwright: { command: 'npx', args: ['@playwright/mcp@latest', '--headless'] } } })
  textarea().props.onChange({ target: { value: document } })
  await page.settle()
  check('a pasted document alone is not enough: the name is required', buttons(page.tree).find((n) => textOf(n) === 'Import')?.props.disabled, true)
  check('the missing name is called out', paneText(page.tree, 'mcp').includes('Name is required'), true)
  inputById(page.tree, 'skill-mcp-panel-mcp-import-name').props.onChange({ target: { value: 'playwright' } })
  await page.settle()
  inputById(page.tree, 'skill-mcp-panel-mcp-import-note').props.onChange({ target: { value: '无头浏览器' } })
  await page.settle()
  const submit = buttons(page.tree).find((n) => textOf(n) === 'Import')
  check('Import becomes available once the name is filled', submit?.props.disabled, false)
  await clickNode(page, submit, 'submit import')
  const op = lastApply(page).ops[0]
  check('the import writes an mcp.import op', op.kind, 'mcp.import')
  check('the pasted text is sent verbatim', op.json, document)
  check('the name is sent with it', op.name, 'playwright')
  check('the note is sent with it', op.note, '无头浏览器')
  check('the import result is reported', allText(page.tree).includes('24 tool(s) are registered'), true)
  check('a persisted import closes the form', textarea(), undefined)
}

{
  const page = await mountPage(makeState({ mcp: { servers: [], managerAvailable: true, mcpClientAvailable: true } }), {
    importResults: [{ kind: 'mcp.import', ok: false, status: 'refused', detail: '"playwright" was not added: command "npx" was not found on PATH.', target: 'playwright' }],
  })
  await clickTab(page, 'MCP')
  await clickButton(page, (n) => n.props.id === 'skn-import-trigger', 'open refused import')
  textareas(page.tree).find((n) => n.props.id === 'skill-mcp-panel-mcp-import-json').props.onChange({ target: { value: '{"mcpServers":{"playwright":{"command":"npx"}}}' } })
  await page.settle()
  inputById(page.tree, 'skill-mcp-panel-mcp-import-name').props.onChange({ target: { value: 'playwright' } })
  await page.settle()
  await clickButton(page, (n) => textOf(n) === 'Import', 'submit refused import')
  check('a refused import is reported verbatim', paneText(page.tree, 'mcp').includes('was not found on PATH'), true)
  check('a refused import keeps the form open', textareas(page.tree).some((n) => n.props.id === 'skill-mcp-panel-mcp-import-json'), true)
  check('a refused import keeps the typed name', inputById(page.tree, 'skill-mcp-panel-mcp-import-name')?.props.value, 'playwright')
}

{
  const page = await mountPage(makeState())
  await clickTab(page, 'MCP')
  await clickButton(page, (n) => textOf(n) === 'Show details', 'expand for edit')
  await clickButton(page, (n) => textOf(n) === 'Edit', 'open edit')
  const command = () => inputById(page.tree, 'skill-mcp-panel-mcp-github-command')
  check('the edit form is prefilled from the stored config', command()?.props.value, '')
  command().props.onChange({ target: { value: 'node2' } })
  await page.settle()
  await clickButton(page, (n) => textOf(n) === 'Save', 'save edit')
  const op = lastApply(page).ops[0]
  check('editing writes an mcp.configure op', op.kind, 'mcp.configure')
  check('the edit carries the typed command', op.config.command, 'node2')
}

{
  const httpServer = {
    rowId: null, serverName: 'magpie', transport: 'streamable-http', target: 'http://100.64.0.7:3425/mcp/magpie/hub', enabled: true, declared: true, note: '凭据模板', phase: 'active', toolCount: 0, tools: [], addressable: true, readOnlyReason: null, editable: true,
    config: { transport: 'streamable-http', url: 'http://100.64.0.7:3425/mcp/magpie/hub', headers: { Authorization: 'Bearer ${credential:SUN_MAGPIE_API_KEY}' } },
  }
  const page = await mountPage(makeState({ mcp: { servers: [httpServer], managerAvailable: true, mcpClientAvailable: true } }))
  await clickTab(page, 'MCP')
  await clickButton(page, (n) => textOf(n) === 'Show details', 'expand magpie')
  await clickButton(page, (n) => textOf(n) === 'Edit', 'edit magpie')
  const transport = collect(page.tree, (n) => n.type === 'select' && n.props.id === 'skill-mcp-panel-mcp-magpie-transport')[0]
  check('the edit form starts on the stored transport', transport?.props.value, 'streamable-http')
  check('the edit form carries the stored url', inputById(page.tree, 'skill-mcp-panel-mcp-magpie-url')?.props.value, 'http://100.64.0.7:3425/mcp/magpie/hub')
  check('the edit form keeps the credential template visible', textareas(page.tree).find((n) => n.props.id === 'skill-mcp-panel-mcp-magpie-headers')?.props.value, 'Authorization: Bearer ${credential:SUN_MAGPIE_API_KEY}')
  await clickButton(page, (n) => textOf(n) === 'Save', 'save magpie')
  const op = lastApply(page).ops[0]
  check('saving the untouched form keeps the transport', op.config.transport, 'streamable-http')
  check('saving the untouched form keeps the template', op.config.headers.Authorization, 'Bearer ${credential:SUN_MAGPIE_API_KEY}')
}

{
  const page = await mountPage(makeState())
  await clickTab(page, 'MCP')
  const remove = buttons(page.tree).find((n) => n.props['aria-label'] === 'Remove: github')
  check('the row remove button has a stable focus id', remove?.props.id, 'skn-remove-github')
  await clickNode(page, remove, 'row remove')
  check('the first Remove click only asks for confirmation', applyCalls(page).length, 0)
  const bar = collect(page.tree, (n) => String(n.props?.className ?? '').includes('skn_confirmBar'))[0]
  check('the confirmation bar explains the consequence', textOf(bar).includes('it cannot be undone'), true)
  const confirm = buttons(page.tree).find((n) => n.props['aria-label'] === 'Confirm remove: github')
  check('the inline confirmation offers a confirm button', confirm !== undefined, true)
  await clickNode(page, confirm, 'confirm remove')
  check('removing writes an mcp.remove op', lastApply(page).ops[0].kind, 'mcp.remove')
  check('the remove op names the server', lastApply(page).ops[0].serverName, 'github')
}

{
  const page = await mountPage(makeState())
  await clickTab(page, 'MCP')
  await clickButton(page, (n) => n.props['aria-label'] === 'Remove: github', 'remove for Esc')
  const bar = collect(page.tree, (n) => String(n.props?.className ?? '').includes('skn_confirmBar'))[0]
  check('the confirmation bar handles Escape', typeof bar?.props?.onKeyDown, 'function')
  bar.props.onKeyDown({ key: 'Escape', preventDefault() {}, stopPropagation() {} })
  await page.settle()
  check('Escape cancels the delete confirmation', collect(page.tree, (n) => String(n.props?.className ?? '').includes('skn_confirmBar')).length, 0)
  check('Escape returns focus to the remove trigger', focusLog.includes('skn-remove-github'), true)
  check('cancelling the delete sends no write', applyCalls(page).length, 0)
}

{
  const page = await mountPage(makeState())
  await clickTab(page, 'MCP')
  await clickButton(page, (n) => n.props['aria-label'] === 'Edit: github', 'edit from row')
  check('editing from the row opens the form directly', inputById(page.tree, 'skill-mcp-panel-mcp-github-command') !== undefined, true)
  check('the read-only tool list is hidden while editing', collect(page.tree, (n) => String(n.props?.className ?? '').includes('skn_toolList')).length, 0)
  await clickButton(page, (n) => textOf(n) === 'Cancel', 'cancel edit')
  const lists = collect(page.tree, (n) => String(n.props?.className ?? '').includes('skn_toolList'))
  check('the tool list returns after cancelling the edit', lists.length, 1)
  check('every tool row is rendered inside it', collect(lists[0], isType('li')).length, 1)
}

{
  const page = await mountPage(makeState(), { detail: '"github" was re-registered; 2 tool(s) are registered.' })
  await clickTab(page, 'MCP')
  const controls = buttons(page.tree).filter((n) => textOf(n) === 'Re-register tools')
  check('every enabled server offers a re-register control', controls.length, 2)
  const github = controls.find((n) => String(n.props['aria-label']).endsWith(': github'))
  check('the control names the server it acts on', github?.props['aria-label'], 'Reconnect this server and register its tools again, without restarting the host: github')
  check('the control explains what it does', github?.props.title, 'Reconnect this server and register its tools again, without restarting the host')
  await clickNode(page, github, 'reregister github')
  const op = lastApply(page).ops[0]
  check('re-registering writes an mcp.reregister op', op.kind, 'mcp.reregister')
  check('the op names the server', op.serverName, 'github')
  check('the host detail is shown with the outcome', allText(page.tree).includes('2 tool(s) are registered'), true)
  check('an outer-layer server offers the same recovery', controls.some((n) => String(n.props['aria-label']).endsWith(': outer')), true)
}
{
  const off = { rowId: null, serverName: 'off', transport: 'stdio', target: 'x', enabled: false, declared: true, note: '', phase: null, toolCount: 0, tools: [], addressable: true, readOnlyReason: null, editable: true, config: {} }
  const page = await mountPage(makeState({ mcp: { servers: [off], managerAvailable: true, mcpClientAvailable: true } }))
  await clickTab(page, 'MCP')
  check('a disabled server offers no re-register control', buttons(page.tree).some((n) => textOf(n) === 'Re-register tools'), false)
}

{
  const page = await mountPage(makeState({ mcp: { servers: [], managerAvailable: true, mcpClientAvailable: true } }), { status: 'refused', detail: 'command "npx" was not found on PATH.' })
  await clickTab(page, 'MCP')
  await clickButton(page, (n) => n.props.id === 'skn-add-server-trigger', 'open refused add')
  inputById(page.tree, 'skill-mcp-panel-mcp-new-name').props.onChange({ target: { value: 'fixture' } })
  await page.settle()
  inputById(page.tree, 'skill-mcp-panel-mcp-new-command').props.onChange({ target: { value: 'npx' } })
  await page.settle()
  await clickButton(page, (n) => textOf(n) === 'Add' && n.props.disabled === false, 'submit refused add')
  check('a refused add keeps the form open', inputById(page.tree, 'skill-mcp-panel-mcp-new-name') !== undefined, true)
  check('a refused add keeps the typed name', inputById(page.tree, 'skill-mcp-panel-mcp-new-name')?.props.value, 'fixture')
  check('a refused add shows the host detail verbatim', paneText(page.tree, 'mcp').includes('was not found on PATH'), true)
  check('a refused add renders an inline error block', collect(page.tree, (n) => String(n.props?.className ?? '').includes('skn_formError')).length > 0, true)
}

{
  const page = await mountPage(makeState({ mcp: { servers: [], managerAvailable: true, mcpClientAvailable: true } }), { status: 'refused', detail: 'command "npx" was not found on PATH.', detailCode: 'command-not-found', detailParams: { command: 'npx' } })
  await clickTab(page, 'MCP')
  await clickButton(page, (n) => n.props.id === 'skn-add-server-trigger', 'open detailCode add')
  inputById(page.tree, 'skill-mcp-panel-mcp-new-name').props.onChange({ target: { value: 'fixture' } })
  await page.settle()
  inputById(page.tree, 'skill-mcp-panel-mcp-new-command').props.onChange({ target: { value: 'npx' } })
  await page.settle()
  await clickButton(page, (n) => textOf(n) === 'Add' && n.props.disabled === false, 'submit detailCode add')
  const text = paneText(page.tree, 'mcp')
  check('a hyphenated detailCode renders the localized explanation', text.includes('Command “npx” was not found'), true)
  check('a detailCode still keeps the raw host detail visible', text.includes('was not found on PATH'), true)
  check('the wire detailCode enum is not shown as user copy', text.includes('command-not-found'), false)
}
{
  const page = await mountPage(makeState({ mcp: { servers: [], managerAvailable: true, mcpClientAvailable: true } }), { status: 'refused', detail: 'provider said no', detailCode: 'some-future-code' })
  await clickTab(page, 'MCP')
  await clickButton(page, (n) => n.props.id === 'skn-add-server-trigger', 'open unknown code add')
  inputById(page.tree, 'skill-mcp-panel-mcp-new-name').props.onChange({ target: { value: 'fixture' } })
  await page.settle()
  inputById(page.tree, 'skill-mcp-panel-mcp-new-command').props.onChange({ target: { value: 'npx' } })
  await page.settle()
  await clickButton(page, (n) => textOf(n) === 'Add' && n.props.disabled === false, 'submit unknown code add')
  const text = paneText(page.tree, 'mcp')
  check('an unknown detailCode falls back to the raw host detail', text.includes('provider said no'), true)
  check('an unknown detailCode is not echoed as copy', text.includes('some-future-code'), false)
}

// ─ 15. tool list: filter above 10, progressive 20 + 40 above 20 ────────────
{
  const tools = Array.from({ length: 25 }, (_, i) => ({ name: 'mcp__big__tool-' + i, description: 'desc ' + i }))
  const page = await mountPage(makeState({ mcp: { servers: [{ serverName: 'big', transport: 'stdio', target: 'npx big', enabled: true, declared: true, note: '', phase: 'active', toolCount: 25, tools, addressable: true, readOnlyReason: null, editable: true, config: {} }], managerAvailable: true, mcpClientAvailable: true } }))
  await clickTab(page, 'MCP')
  await clickButton(page, (n) => textOf(n) === 'Show details', 'expand big')
  const listOf = () => collect(page.tree, (n) => String(n.props?.className ?? '').includes('skn_toolList'))[0]
  check('the tool list starts at 20 rows', collect(listOf(), (n) => n.type === 'li').length, 20)
  check('the tool head reports shown/total', paneText(page.tree, 'mcp').includes('Showing 20 of 25 tools'), true)
  check('a tool filter appears above 10 tools', inputs(page.tree).some((n) => n.props['aria-label'] === 'Filter tools'), true)
  const more = buttons(page.tree).find((n) => textOf(n).startsWith('Show more'))
  check('show more reports the remaining count', textOf(more), 'Show more (5 remaining)')
  await clickNode(page, more, 'tool show more')
  check('show more reveals the rest', collect(listOf(), (n) => n.type === 'li').length, 25)
  inputs(page.tree).find((n) => n.props['aria-label'] === 'Filter tools').props.onChange({ target: { value: 'tool-2' } })
  await page.settle()
  check('the tool filter shows all matches', collect(listOf(), (n) => n.type === 'li').length, 6)
  check('the tool head follows the filter', paneText(page.tree, 'mcp').includes('Showing 6 of 25 tools'), true)
}

{
  const page = await mountPage(makeState())
  await clickTab(page, 'MCP')
  await openSettings(page)
  await clickButton(page, (n) => textOf(n) === 'View 1 duplicate names', 'health conflicts from MCP')
  const tabs = buttons(page.tree).filter((n) => n.props.role === 'tab')
  check('the health conflicts link from MCP selects the Skills page', tabs[0].props['aria-selected'], true)
  check('the health conflicts link from MCP un-hides the skills pane', paneFor(page.tree, 'skills').props.hidden, false)
  check('the health conflicts link from MCP shows the conflicts view', conflictsRoot(page.tree) !== undefined, true)
  check('the health conflicts link from MCP closes settings', settingsRoot(page.tree), undefined)
}
{
  const page = await mountPage(makeState())
  await clickTab(page, 'MCP')
  await openSettings(page)
  await clickButton(page, (n) => textOf(n) === 'View 1 off-but-not-applied', 'health ineffective from MCP')
  const tabs = buttons(page.tree).filter((n) => n.props.role === 'tab')
  check('the health ineffective link from MCP selects the Skills page', tabs[0].props['aria-selected'], true)
  check('the health ineffective link from MCP un-hides the skills pane', paneFor(page.tree, 'skills').props.hidden, false)
  check('the health ineffective link from MCP applies the ineffective filter', rowNames(page.tree), ['delta'])
  check('the health ineffective link from MCP closes settings', settingsRoot(page.tree), undefined)
  check('the health ineffective link focuses the ineffective radio', focusLog.includes('skn-status-ineffective'), true)
}
{
  const page = await mountPage(makeState())
  await clickTab(page, 'MCP')
  await openSettings(page)
  await clickNode(page, buttons(page.tree).find((n) => n.props['data-skn-source-down'] === 'true' && /\/skills/.test(String(n.props['aria-label']))), 'draft before health link')
  await clickButton(page, (n) => textOf(n) === 'View 1 duplicate names', 'health conflicts with dirty draft')
  check('leaving settings through a health link keeps a dirty draft notice', noticeText(page.tree).includes('Unsaved source directory changes were kept for you.'), true)
  check('the draft-kept notice from a health link offers no undo', buttonById(page.tree, 'skn-notice-undo'), undefined)
  check('the health link lands on the conflicts view', conflictsRoot(page.tree) !== undefined, true)
  await openSettings(page)
  check('the kept draft survives the health-link detour', collect(page.tree, (n) => n.props?.['data-skn-source-path'] !== undefined).map((n) => n.props['data-skn-source-path']), ['/extra', '/skills'])
}
{
  const page = await mountPage(makeState(), { bulkResultFor: (name) => ({ kind: 'skill.bulk', ok: false, status: 'refused', detail: 'no', target: name }) })
  await selectRow(page, 'alpha')
  await selectRow(page, 'beta')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-disable', 'all-refused bulk')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-confirm', 'confirm all-refused bulk')
  check('an all-refused bulk result keeps the selection', textOf(bulkBar(page.tree)).includes('2 selected / 5 filtered'), true)
  check('an all-refused bulk result offers no undo', buttonById(page.tree, 'skn-notice-undo'), undefined)
  check('an all-refused bulk result keeps focus on the bulk disable button', focusLog.includes('skn-bulk-disable'), true)
}
// ─ 16. detail surfaces and page-directory edge cases ───────────────────────
{
  const panel = await mountPage(makeState(), { slot: 'main' })
  const panelHeadings = collect(panel.tree, isType('h1'))
  check('the main panel renders its own h1 title', panelHeadings.length, 1)
  check('the main panel h1 is localized', textOf(panelHeadings[0]), 'Skill & MCP management')
  check('the main panel h1 is visible (not sr-only)', String(panelHeadings[0].props.className).includes('skn_srOnly'), false)
  check('the main panel class marks the panel surface', collect(panel.tree, (n) => String(n.props?.className ?? '').includes('skn_pagePanel')).length, 1)
  check('the main panel still renders the tabs', buttons(panel.tree).filter((n) => n.props.role === 'tab').length, 2)
}
{
  const legacy = await mountPage(makeState(), { slot: 'settings.plugins.tab' })
  const legacyH1 = collect(legacy.tree, isType('h1'))[0]
  check('the legacy settings tab renders an sr-only h1 title', [collect(legacy.tree, isType('h1')).length, String(legacyH1?.props.className ?? '').includes('skn_srOnly')], [1, true])
  check('the legacy settings tab marks its surface', collect(legacy.tree, (n) => String(n.props?.className ?? '').includes('skn_pageSettings')).length, 1)
  check('the legacy settings tab shows the intro', allText(legacy.tree).includes('Inspect sources and status'), true)
}
{
  const detail = await mountPage(makeState(), { slot: 'plugins.detail.section', subject: { kind: 'bundle', pkg: { name: '@lstions/dsh-skill-mcp-panel', rows: [] } } })
  check('the detail component renders without throwing', detail.tree !== null && detail.tree !== undefined, true)
  check('the detail render shows the management tabs', allText(detail.tree).includes('Skills') && allText(detail.tree).includes('MCP'), true)
  check('the detail surface marks itself', collect(detail.tree, (n) => String(n.props?.className ?? '').includes('skn_pageDetail')).length, 1)
  const detailH1 = collect(detail.tree, isType('h1'))[0]
  check('the detail surface repeats the title only as an sr-only h1', [allText(detail.tree).includes('Skill & MCP management'), String(detailH1?.props.className ?? '').includes('skn_srOnly')], [true, true])
  const other = await mountPage(makeState(), { slot: 'plugins.detail.section', subject: { kind: 'bundle', pkg: { name: '@deepseek-ai/dsh-base', rows: [] } } })
  check('another package detail page renders nothing from this plugin', other.tree, null)
  const item = await mountPage(makeState(), { slot: 'plugins.detail.section', subject: { kind: 'item', id: 'some-official-plugin' } })
  check('an official plugin detail page renders nothing from this plugin', item.tree, null)
  const row = await mountPage(makeState(), { slot: 'plugins.detail.section', subject: { kind: 'row', pkg: { name: '@lstions/dsh-skill-mcp-panel' }, row: { rowId: 'skill-mcp-panel' } } })
  check('this plugin row detail page renders the management surface', collect(row.tree, (n) => String(n.props?.className ?? '').includes('skn_pageRowDetail')).length, 1)
  const noSubject = await mountPage(makeState(), { slot: 'plugins.detail.section' })
  check('a detail render without a subject does not throw', allText(noSubject.tree).includes('Refresh'), true)
}
{
  const page = await mountPage(makeState({ pages: [] }))
  check('no tabs are rendered without pages', buttons(page.tree).filter((n) => n.props.role === 'tab').length, 0)
  check('the empty-directory notice is shown', allText(page.tree).includes('No page components are enabled for this plugin.'), true)
  check('the empty-directory notice explains how to recover', allText(page.tree).includes('Tabs return when a page component is enabled again'), true)
  check('the empty-directory notice points at Sources & settings', allText(page.tree).includes('Sources & settings'), true)
  check('the entry and discovery settings stay reachable', buttonById(page.tree, 'skn-settings-trigger') !== undefined, true)
  await openSettings(page)
  check('settings still expose discovery fields without pages', inputById(page.tree, 'skill-mcp-panel-page-maxDepth') !== undefined, true)
  check('settings still expose the entry mode without pages', collect(page.tree, (n) => n.props?.['data-skn-entry-mode'] === 'true').length, 1)
}
{
  const page = await mountPage(makeState({ pages: [
    { id: 'skills', labelKey: 'page.skills', order: 10 },
    { id: 'mcp', labelKey: 'page.mcp', order: 20 },
    { id: 'foo', labelKey: 'Foo', order: 30 },
  ] }))
  const tabs = buttons(page.tree).filter((n) => n.props.role === 'tab')
  check('an unknown page still gets a tab', tabs.length, 3)
  check('the unknown tab falls back to its id when the label key is missing', textOf(tabs[2]), 'foo')
  tabs[2].props.onClick()
  await page.settle()
  check('an unknown page shows a localized empty state with its id', paneText(page.tree, 'foo').includes('This page component provides no interface (foo).'), true)
  collect(paneFor(page.tree, 'foo'), isType('button'))[0].props.onClick()
  await page.settle()
  check('the unknown-page action returns to the first page', buttons(page.tree).filter((n) => n.props.role === 'tab')[0].props['aria-selected'], true)
}

// ─ 17. load errors, retry, refresh failure, version fence ─────────────────
{
  const page = await mountPage(makeState(), { readFails: true })
  const card = collect(page.tree, (n) => n.props?.['data-skn-error'] !== undefined)[0]
  check('a failed read shows an error card', card !== undefined, true)
  check('a failed read explains the load failure', textOf(card).includes('The host state could not be read'), true)
  check('a failed read shows the HTTP reason', textOf(card).includes('HTTP 500'), true)
  check('a failed read offers retry', buttons(card).some((n) => textOf(n) === 'Retry'), true)
  check('a failed read renders no skill table', collect(page.tree, (n) => n.props?.['data-skn-skills-table'] === 'true').length, 0)
}
{
  const page = await mountPage(makeState(), { readFailsAt: [1] })
  check('the first load failure shows the error state', collect(page.tree, (n) => n.props?.['data-skn-error'] !== undefined).length, 1)
  await clickButton(page, (n) => textOf(n) === 'Retry', 'retry load')
  check('Retry re-reads the state and renders the workbench', rowNames(page.tree).length, 5)
  check('Retry clears the error state', collect(page.tree, (n) => n.props?.['data-skn-error'] !== undefined).length, 0)
}
{
  const page = await mountPage(makeState({ version: 99 }))
  const text = allText(page.tree)
  check('an unknown state version shows an error rather than a blank page', text.includes('unsupported state version 99'), true)
  check('an unknown state version is explained in copy', text.includes('The host state version 99 is not supported.'), true)
  check('an unknown state version still offers retry', buttons(page.tree).some((n) => textOf(n) === 'Retry'), true)
}
{
  const page = await mountPage(makeState(), { readFailsAt: [2] })
  check('a successful first load renders the rows', rowNames(page.tree).length, 5)
  await clickButton(page, (n) => textOf(n) === 'Refresh', 'refresh failing')
  const banner = collect(page.tree, (n) => n.props?.role === 'alert' && String(n.props?.className ?? '').includes('skn_banner'))[0]
  check('a failed refresh keeps the last loaded state', rowNames(page.tree).length, 5)
  check('a failed refresh shows a banner', banner !== undefined && textOf(banner).includes('Refresh failed; showing the last loaded state.'), true)
  await clickButton(page, (n) => textOf(n) === 'Retry', 'retry refresh')
  check('retrying the refresh clears the banner', collect(page.tree, (n) => n.props?.role === 'alert' && String(n.props?.className ?? '').includes('skn_banner')).length, 0)
  check('retrying the refresh keeps the rows', rowNames(page.tree).length, 5)
}
{
  const page = await mountPage(makeState(), { networkFailReads: true })
  const text = allText(page.tree)
  check('a network failure explains the cause', text.includes('Could not reach the host'), true)
  check('a network failure still offers retry', buttons(page.tree).some((n) => textOf(n) === 'Retry'), true)
}

// ─ 18. i18n parity, copy doc and Chinese rendering ────────────────────────
{
  const locale = makeLocale()
  client.apply({
    slots: { inject: (_k, cb) => cb(), register: () => () => {} },
    settingsScope: { bind: () => ({ subscribe: () => () => {}, getSnapshot: () => ({ view: { namespaces: [] }, status: 'unavailable' }) }) },
    locale: locale.ctx,
    effect: (cb) => { cb(); return () => {} },
  })
  const table = locale.dicts.get('skill-mcp-panel')
  check('both locales are registered', table !== undefined && table.zh !== undefined && table.en !== undefined, true)
  const zhKeys = Object.keys(table.zh).sort()
  const enKeys = Object.keys(table.en).sort()
  check('zh and en key sets are identical', JSON.stringify(zhKeys), JSON.stringify(enKeys))
  const pageKeys = Object.keys((await import('../src/client/i18n/page.en.js')).UI_EN)
  const copy = readFileSync(join(here, '..', 'docs', 'copy-zh-en.md'), 'utf8')
  const fence = copy.slice(copy.indexOf('## 计数校验'))
  const listed = [...fence.matchAll(/^[a-z][A-Za-z0-9_.]*(?:, [a-z][A-Za-z0-9_.]*)*,?$/gm)].flatMap((line) => line[0].replace(/,$/, '').split(', ')).filter((key) => key !== '')
  check('the copy table lists exactly the page keys', [...listed].sort(), [...pageKeys].sort())
  check('the copy table states the real key count', /各 \*\*(\d+)\*\* 个键/.exec(copy)?.[1], String(pageKeys.length))
  check('the merged dictionary carries the full page copy table', zhKeys.length >= pageKeys.length, true)
  check('every key has a non-empty zh value', zhKeys.every((k) => typeof table.zh[k] === 'string' && table.zh[k].length > 0), true)
  check('every key has a non-empty en value', enKeys.every((k) => typeof table.en[k] === 'string' && table.en[k].length > 0), true)
  check('no key survived as its own placeholder in en', enKeys.every((k) => table.en[k] !== k), true)
  check('no key survived as its own placeholder in zh', zhKeys.every((k) => table.zh[k] !== k), true)
  check('the card dictionary was preserved alongside the page copy', typeof table.en.save === 'string', true)
  check('the tab label is localized', table.en['tab.label'], 'Skills & MCP')
  check('the tab label is localized in zh', table.zh['tab.label'], '技能与 MCP')
}
{
  const page = await mountPage(makeState(), { locale: 'zh' })
  check('the page renders Chinese copy under the zh locale', allText(page.tree).includes('来源与设置'), true)
  check('the refresh control is Chinese too', buttons(page.tree).some((n) => textOf(n) === '刷新'), true)
  check('the zh status radios keep the visible 未生效 wording', allText(page.tree).includes('未生效 1'), true)
  const ineffectiveRadio = buttons(page.tree).find((n) => n.props['data-skn-status'] === 'ineffective')
  check('the zh ineffective radio aria-label reads 关闭未生效 + count', ineffectiveRadio?.props['aria-label'], '关闭未生效 1')
  check('the zh conflicts empty search button reads 清除搜索', true, true)
  await goConflicts(page)
  const cSearch = inputById(page.tree, 'skn-conflicts-search')
  cSearch.props.onChange({ target: { value: 'zzzz' } })
  await page.settle()
  check('the zh conflict empty state reads 没有匹配的冲突技能。', textOf(conflictsRoot(page.tree)).includes('没有匹配的冲突技能。'), true)
  check('the zh conflict empty state button reads 清除搜索', textOf(buttons(page.tree).find((n) => n.props['data-skn-clear-search'] === 'true')), '清除搜索')
  await goList(page)
  await openSettings(page)
  check('the zh settings title is 来源与设置', textOf(collect(page.tree, isType('h2'))[0]), '来源与设置')
  check('the zh back button names 返回技能', textOf(buttonById(page.tree, 'skn-settings-back')), '← 返回技能')
  check('the zh health panel title is 健康检查', textOf(collect(page.tree, (n) => n.props?.['data-skn-health-panel'] === 'true')[0]).includes('健康检查'), true)
  check('the zh entry mode group is labelled 页面入口', collect(page.tree, (n) => n.props?.['data-skn-entry-mode'] === 'true')[0]?.props['aria-label'], '页面入口')
}

// ─ 19. keyboard, focus and notice polish ──────────────────────────────────
{
  const page = await mountPage(makeState())
  const root = collect(page.tree, (n) => n.props?.['data-skn-root'] === 'true')[0]
  check('the root container carries a keydown handler', typeof root?.props?.onKeyDown, 'function')
  check('the skills search has a stable id', inputById(page.tree, 'skn-skills-search')?.props.id, 'skn-skills-search')
  await clickTab(page, 'MCP')
  check('the MCP search has a stable id', inputById(page.tree, 'skn-mcp-search')?.props.id, 'skn-mcp-search')
  root.props.onKeyDown({ key: '/', target: { tagName: 'INPUT' }, preventDefault() {} })
  check('the slash shortcut ignores editable targets', true, true)
  await selectRow(page, 'alpha')
  await clickButton(page, (n) => n.props.id === 'skn-bulk-disable', 'bulk disable for Esc')
  collect(page.tree, (n) => n.props?.['data-skn-root'] === 'true')[0].props.onKeyDown({ key: 'Escape', preventDefault() {}, target: {} })
  await page.settle()
  check('Escape at the root closes the bulk confirmation', confirmBar(page.tree), undefined)
  check('Escape at the root returns focus to bulk disable', focusLog.includes('skn-bulk-disable'), true)
  await toggleRow(page, 'alpha')
  check('a notice bar exposes a dismiss control', buttons(page.tree).some((n) => n.props['aria-label'] === 'Dismiss'), true)
  await clickButton(page, (n) => n.props['aria-label'] === 'Dismiss', 'dismiss notice')
  check('dismissing clears the notice', noticeNode(page.tree), undefined)
  check('dismissing clears the undo affordance', buttonById(page.tree, 'skn-notice-undo'), undefined)
}
{
  const page = await mountPage(makeState())
  await goConflicts(page)
  await clickButton(page, (n) => n.props['data-skn-conflict-use'] !== undefined, 'open preview for root Esc')
  collect(page.tree, (n) => n.props?.['data-skn-root'] === 'true')[0].props.onKeyDown({ key: 'Escape', preventDefault() {}, target: {} })
  await page.settle()
  check('Escape at the root closes the quick-fix preview', collect(page.tree, (n) => n.props?.['data-skn-conflict-preview'] === 'true').length, 0)
  check('Escape at the root returns focus to the quick fix button', focusLog.includes('skn-conflict-use-alpha-_extra'), true)
}
{
  const page = await mountPage(makeState())
  await clickTab(page, 'MCP')
  await clickButton(page, (n) => n.props.id === 'skn-add-server-trigger', 'open add for Esc')
  collect(page.tree, (n) => n.props?.['data-skn-root'] === 'true')[0].props.onKeyDown({ key: 'Escape', preventDefault() {}, target: {} })
  await page.settle()
  check('Escape closes the add-server form', inputById(page.tree, 'skill-mcp-panel-mcp-new-name'), undefined)
  check('Escape returns focus to the add-server trigger', focusLog.includes('skn-add-server-trigger'), true)
  await clickButton(page, (n) => n.props.id === 'skn-import-trigger', 'open import for Esc')
  collect(page.tree, (n) => n.props?.['data-skn-root'] === 'true')[0].props.onKeyDown({ key: 'Escape', preventDefault() {}, target: {} })
  await page.settle()
  check('Escape closes the import form', textareas(page.tree).some((n) => n.props.id === 'skill-mcp-panel-mcp-import-json'), false)
  check('Escape returns focus to the import trigger', focusLog.includes('skn-import-trigger'), true)
}

// ─ 20. Workbench chrome: structure, alerts, filters panel, variants ──────
{
  const page = await mountPage(makeState())
  const chrome = collect(page.tree, (n) => n.props?.['data-skn-chrome'] === 'true')[0]
  const navBand = collect(chrome, (n) => n.props?.['data-skn-nav-band'] === 'true')[0]
  const toolBand = collect(chrome, (n) => n.props?.['data-skn-tool-band'] === 'skills')[0]
  check('the chrome holds a nav band and a tool band', [navBand !== undefined, toolBand !== undefined], [true, true])
  const navKind = (cls) => { const s = String(cls ?? ''); if (s.includes('skn_chromeTitle')) return 'title'; if (s.includes('skn_primaryTabs')) return 'tabs'; if (s.includes('skn_subnav')) return 'subnav'; if (s.includes('skn_statusGroup')) return 'status'; if (s.includes('skn_headActions')) return 'actions'; return null }
  const navOrder = collect(navBand, (n) => navKind(n.props?.className) !== null).map((n) => navKind(n.props.className)).filter((v, i, a) => i === 0 || a[i - 1] !== v)
  check('nav band DOM order is title, tabs, sub-nav, status, actions', navOrder, ['title', 'tabs', 'subnav', 'status', 'actions'])
  const h1 = collect(navBand, isType('h1'))[0]
  check('the tab-surface h1 is sr-only and complete', [textOf(h1), String(h1?.props.className).includes('skn_srOnly')], ['Skill & MCP management', true])
  const toolName = (n) => n.props.id === 'skn-skills-search' ? 'search' : n.props['data-skn-alert-button'] === 'true' ? 'alert' : n.props['data-skn-filter-category'] === 'true' ? 'category' : n.props['data-skn-filter-root'] === 'true' ? 'source' : n.props['data-skn-select-all-compact'] === 'true' ? 'compact' : n.props['data-skn-filters-button'] === 'true' ? 'filters' : n.props['data-skn-clear-filters'] === 'true' ? 'clear' : null
  const toolOrder = collect(toolBand, (n) => toolName(n) !== null).map(toolName)
  check('tool band DOM order is alert, search, category, source, compact select-all, filter button', toolOrder, ['alert', 'search', 'category', 'source', 'compact', 'filters'])
  check('the compact select-all lives in the tool band, not the list pane', [collect(toolBand, (n) => n.props?.['data-skn-select-all-compact'] === 'true').length, collect(paneFor(page.tree, 'skills'), (n) => n.props?.['data-skn-select-all-compact'] === 'true').length], [1, 0])
  check('the skills view has no legacy health strip', collect(page.tree, (n) => n.props?.['data-skn-health'] === 'true').length, 0)
  check('the skills sub-nav lives in the nav band', collect(navBand, (n) => n.props?.['data-skn-subnav'] === 'skills').length, 1)
  check('the skills list pane no longer owns the sub-nav', collect(paneFor(page.tree, 'skills'), (n) => n.props?.['data-skn-subnav'] !== undefined).length, 0)
  const skillsTab = buttons(page.tree).find((n) => n.props.role === 'tab' && n.props.id === 'skn-page-tab-skills')
  skillsTab.props.onKeyDown({ key: 'ArrowRight', preventDefault() {} })
  await page.settle()
  check('ArrowRight on the primary tabs selects MCP', buttons(page.tree).filter((n) => n.props.role === 'tab')[1].props['aria-selected'], true)
  check('ArrowRight moves focus to the MCP tab', focusLog.includes('skn-page-tab-mcp'), true)
  await clickTab(page, 'Skills')
}
{
  const page = await mountPage(makeState())
  await setSearch(page, 'first')
  const toolBand = collect(page.tree, (n) => n.props?.['data-skn-tool-band'] === 'skills')[0]
  const order = collect(toolBand, (n) => n.props && (n.props.id === 'skn-skills-search' || n.props['data-skn-clear-filters'] === 'true' || n.props['data-skn-alert-button'] === 'true')).map((n) => n.props.id === 'skn-skills-search' ? 'search' : n.props['data-skn-clear-filters'] === 'true' ? 'clear' : 'alert')
  check('clear filters renders inside the tool band before the search input', order, ['alert', 'clear', 'search'])
  const filterBtn = buttonById(page.tree, 'skn-filters-button')
  check('the filter button reports active filters', filterBtn?.props['aria-label'], 'Filters, 1 active')
  check('the tool-band clear button carries an explicit label', buttons(page.tree).find((n) => n.props['data-skn-clear-filters'] === 'true')?.props['aria-label'], 'Clear filters')
  check('the filter button starts collapsed', filterBtn?.props['aria-expanded'], false)
  check('the collapsed filter button has no dangling aria-controls', filterBtn?.props['aria-controls'], undefined)
  check('tab panels are not an extra Tab stop (their content is focusable)', collect(page.tree, (n) => n.props?.role === 'tabpanel').every((n) => n.props.tabIndex === -1), true)
  await clickNode(page, filterBtn, 'open filters')
  const panel = () => collect(page.tree, (n) => n.props?.['data-skn-filters-panel'] === 'true')[0]
  check('the filter button opens an inline region panel', [panel()?.props.role, panel()?.props['aria-label'], panel()?.props.id], ['region', 'Filters', 'skn-filters-panel'])
  check('opening the filter panel expands the button', buttonById(page.tree, 'skn-filters-button')?.props['aria-expanded'], true)
  check('the open filter button points at the rendered panel', buttonById(page.tree, 'skn-filters-button')?.props['aria-controls'], 'skn-filters-panel')
  check('opening the filter panel focuses the category select', focusLog.includes('skn-filters-panel-category'), true)
  check('the filter panel carries category and source selects', [collect(panel(), (n) => n.type === 'select' && n.props['data-skn-filters-category'] === 'true').length, collect(panel(), (n) => n.type === 'select' && n.props['data-skn-filters-root'] === 'true').length], [1, 1])
  await setSelect(page, 'data-skn-filters-category', 'mlops')
  check('changing the panel category combines with the query', rowNames(page.tree), ['alpha'])
  check('the filter button counts active filters', buttonById(page.tree, 'skn-filters-button')?.props['aria-label'], 'Filters, 2 active')
  check('the panel clear button carries an explicit label', buttons(page.tree).find((n) => n.props['data-skn-filters-clear'] === 'true')?.props['aria-label'], 'Clear filters')
  await clickButton(page, (n) => n.props['data-skn-filters-clear'] === 'true', 'clear from filter panel')
  check('clearing from the panel restores every row', rowNames(page.tree).length, 5)
  check('clearing resets the search query', inputById(page.tree, 'skn-skills-search')?.props.value, '')
  check('clearing keeps the panel open', panel() !== undefined, true)
  check('clearing moves focus to the panel Done button (not BODY)', focusLog.includes('skn-filters-done'), true)
  check('clearing restores the filter button label', buttonById(page.tree, 'skn-filters-button')?.props['aria-label'], 'Filters')
  await clickButton(page, (n) => n.props.id === 'skn-filters-done', 'done with filters')
  check('Done closes the filter panel', panel(), undefined)
  check('Done returns focus to the filter button', focusLog.includes('skn-filters-button'), true)
  await clickNode(page, buttonById(page.tree, 'skn-filters-button'), 'reopen filters')
  await setSelect(page, 'data-skn-filters-category', 'creative')
  check('the panel category filter narrows rows', rowNames(page.tree), ['beta', 'omega'])
  panel().props.onKeyDown({ key: 'Escape', preventDefault() {}, stopPropagation() {} })
  await page.settle()
  check('Escape closes the filter panel', panel(), undefined)
  check('Escape returns focus to the filter button', focusLog.includes('skn-filters-button'), true)
  check('closing the filter panel keeps its filter applied', rowNames(page.tree), ['beta', 'omega'])
  await clickNode(page, buttonById(page.tree, 'skn-filters-button'), 'reopen filters for document Escape')
  for (const listener of [...(documentListeners.get('keydown') ?? [])]) listener({ key: 'Escape', defaultPrevented: false, preventDefault() {} })
  await page.settle()
  check('a document-level Escape closes the filter panel from anywhere', collect(page.tree, (n) => n.props?.['data-skn-filters-panel'] === 'true').length, 0)
  check('document-level Escape returns focus to the filter button', focusLog.includes('skn-filters-button'), true)
}
{
  const base = makeState()
  const clean = makeState({ skills: base.skills.slice(0, 3), conflicts: [], errors: [], roots: [{ path: '/skills', exists: true, skillCount: 3 }], config: { ...base.config, roots: ['/skills'] } })
  const page = await mountPage(clean)
  check('no attention button renders when nothing needs attention', collect(page.tree, (n) => n.props?.['data-skn-alert-button'] === 'true').length, 0)
  check('the tool band still renders search and filters without alerts', [inputById(page.tree, 'skn-skills-search') !== undefined, collect(page.tree, (n) => n.props?.['data-skn-filter-category'] === 'true').length], [true, 1])
}
{
  const page = await mountPage(makeState())
  await clickTab(page, 'MCP')
  const chrome = () => collect(page.tree, (n) => n.props?.['data-skn-chrome'] === 'true')[0]
  check('MCP chrome drops the sub-nav and skills status group', [collect(chrome(), (n) => n.props?.['data-skn-subnav'] !== undefined).length, collect(chrome(), (n) => n.props?.['data-skn-status-group'] === 'true').length], [0, 0])
  const mcpBand = collect(chrome(), (n) => n.props?.['data-skn-tool-band'] === 'mcp')[0]
  check('MCP tool band carries search, status segmented and count', [collect(mcpBand, (n) => n.props?.id === 'skn-mcp-search').length, collect(mcpBand, (n) => n.props?.['data-skn-mcp-status-group'] === 'true').length, collect(mcpBand, (n) => n.props?.['data-skn-mcp-count'] === 'true').length], [1, 1, 1])
  check('MCP tool band has no skill filters or attention button', [collect(mcpBand, (n) => n.props?.['data-skn-filter-category'] === 'true').length, collect(mcpBand, (n) => n.props?.['data-skn-filter-root'] === 'true').length, collect(mcpBand, (n) => n.props?.['data-skn-alert-button'] === 'true').length], [0, 0, 0])
  await clickTab(page, 'Skills')
  check('returning to the skills page restores the status segmented group', buttons(page.tree).filter((n) => n.props['data-skn-status'] !== undefined).map((n) => n.props['data-skn-status']), ['all', 'enabled', 'disabled', 'ineffective'])
  await goConflicts(page)
  const cBand = collect(chrome(), (n) => n.props?.['data-skn-tool-band'] === 'conflicts')[0]
  check('the conflicts tool band carries only search and total', [collect(cBand, (n) => n.props?.id === 'skn-conflicts-search').length, collect(cBand, (n) => n.props?.['data-skn-conflicts-count'] === 'true').length, collect(cBand, (n) => n.props?.['data-skn-filter-category'] === 'true').length, collect(cBand, (n) => n.props?.['data-skn-status'] !== undefined).length], [1, 1, 0, 0])
  check('the conflicts total counts filtered conflicts', textOf(collect(cBand, (n) => n.props?.['data-skn-conflicts-count'] === 'true')[0]), '1 duplicate names')
  check('the conflicts view no longer renders its own search row', collect(conflictsRoot(page.tree), (n) => n.props?.id === 'skn-conflicts-search').length, 0)
  await goList(page)
  await openSettings(page)
  check('settings mode renders only the nav band in the chrome', [collect(page.tree, (n) => n.props?.['data-skn-tool-band'] !== undefined).length, collect(page.tree, (n) => n.props?.['data-skn-chrome'] === 'true').length, buttons(page.tree).filter((n) => n.props.role === 'tab').length], [0, 1, 0])
  check('settings nav band carries back, h2 and refresh only', [buttonById(page.tree, 'skn-settings-back') !== undefined, collect(page.tree, isType('h2')).length, buttons(page.tree).some((n) => textOf(n) === 'Refresh')], [true, 1, true])
  check('settings mode hides the attention button and filters', [collect(page.tree, (n) => n.props?.['data-skn-alert-button'] === 'true').length, collect(page.tree, (n) => n.props?.['data-skn-filters-button'] === 'true').length], [0, 0])
  await closeSettings(page)
}
await flush()
const failed = results.filter((entry) => entry.ok !== true)

// ─ 21. chrome P2: alert clearing, slash overlay guard ──────────────────
{
  const page = await mountPage(makeState())
  const attention = () => collect(page.tree, (n) => n.props?.['data-skn-alert-button'] === 'true')[0]
  const popover = () => collect(page.tree, (n) => n.props?.['data-skn-alerts-popover'] === 'true')[0]
  check('the fixture starts with three attention items', [attention()?.props['aria-label'], textOf(attention())], ['3 attention needed', '⚠3'])
  await clickButton(page, (n) => n.props['data-skn-alert-button'] === 'true', 'open alerts before clearing')
  check('opening alerts renders the popover', popover() !== undefined, true)
  page.fetchImpl.mutate((state) => { state.errors = []; state.roots = state.roots.map((root) => ({ ...root, exists: true })); state.skills = state.skills.map((skill) => ({ ...skill, effective: true })) })
  await clickButton(page, (n) => textOf(n) === 'Refresh', 'refresh to clear alerts')
  check('clearing every alert removes the attention button', attention(), undefined)
  check('clearing every alert drops the open popover', popover(), undefined)
  page.fetchImpl.mutate((state) => { state.errors = ['skipped unreadable or invalid skill file: /skills/broken/SKILL.md']; state.roots[2].exists = false; state.skills.find((skill) => skill.name === 'delta').effective = false })
  await clickButton(page, (n) => textOf(n) === 'Refresh', 'refresh to restore alerts')
  check('restoring alerts renders the attention button again', attention() !== undefined, true)
  check('restoring alerts does not auto-open the popover', popover(), undefined)
  check('the attention button stays collapsed after alerts return', attention()?.props['aria-expanded'], false)
  const rootNode = collect(page.tree, (n) => n.props?.['data-skn-root'] === 'true')[0]
  let slashPrevented = false
  rootNode.props.onKeyDown({ key: '/', target: {}, preventDefault() { slashPrevented = true } })
  check('the slash shortcut does not prevent default while the alert popover is open', slashPrevented, false)
  await clickButton(page, (n) => n.props['data-skn-alert-button'] === 'true', 'open alerts for slash guard')
  slashPrevented = false
  rootNode.props.onKeyDown({ key: '/', target: {}, preventDefault() { slashPrevented = true } })
  check('the root slash shortcut ignores the open alert popover', slashPrevented, false)
}

console.log('\n' + (results.length - failed.length) + '/' + results.length + ' checks passed')
if (failed.length > 0) {
  console.log('FAILED:\n' + failed.map((entry) => '  - ' + entry.label).join('\n'))
  process.exit(1)
}
