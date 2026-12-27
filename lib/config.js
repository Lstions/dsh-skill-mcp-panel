/**
 * Configuration schema, volatile-holder unwrapping and the live ConfigStore.
 *
 * WHY ConfigStore EXISTS
 * The previous implementation resolved "current config" by JSON.stringify-ing
 * the whole resolved document on every access. The skill walk calls its config
 * getter per directory and the state builder used to call provider.name once
 * per skill, so one 139-skill state request could serialize the full config
 * (including every declared MCP server) >140 times. ConfigStore reads only the
 * field(s) a caller needs, caches by cheap field comparisons, and still samples
 * live values on every read so a missed settings notification cannot leave the
 * plugin stale. It also reports which category changed so listeners only pay
 * for the side effects that actually apply.
 *
 * @module @lstions/dsh-skill-mcp-panel/config
 */

import { homedir } from 'node:os'
import { resolve as resolvePath } from 'node:path'
import z from '@deepseek-ai/schemastery'
import { WRITE_ACCESS } from './contract.js'
import { readToggles, togglesSignature } from './toggle.js'

/** Durable settings namespace edited from Settings → Plugins. */
export const SETTINGS_NAMESPACE = 'skill-mcp-panel'

/** Accepted duplicate-name policies. */
export const DUPLICATE_POLICIES = ['first-wins', 'error']

const DEFAULT_RANK = 300
const DEFAULT_MAX_DEPTH = 4
const DEFAULT_DEBOUNCE_MS = 250

/**
 * Settings/config schema.
 *
 * EVERY FIELD IS .volatile(), AND THAT IS LOAD-BEARING: dsh-settings refuses
 * to write through a plugin whose schema declares no volatile field, and
 * .volatile() needs schemastery >= 3.18.3. Fields whose update requires a
 * rebuild (watcher/provider) stay volatile because this plugin rebuilds them
 * itself when the config changes.
 */
export const Config = z.object({
  providerName: z.string().min(1).default('nested-filesystem').volatile(),
  /** Skill roots to scan; a bare string is accepted for a single root. */
  roots: z.union([z.string(), z.array(z.string())]).default([]).volatile(),
  /** Category nesting levels to descend below each root. */
  maxDepth: z.number().min(1).max(12).default(DEFAULT_MAX_DEPTH).volatile(),
  /** Precedence within this layer; lower wins. */
  rank: z.number().default(DEFAULT_RANK).volatile(),
  /** Descend into dot-directories such as .archive / .system. */
  includeHidden: z.boolean().default(false).volatile(),
  /** Also read flat <root>/*.md skills, matching the built-in layout. */
  includeFlatRootFiles: z.boolean().default(true).volatile(),
  /** Refresh the catalog when the filesystem changes. */
  watch: z.boolean().default(true).volatile(),
  watchDebounceMs: z.number().min(50).default(DEFAULT_DEBOUNCE_MS).volatile(),
  /** How a skill name provided by several files is resolved. */
  duplicatePolicy: z.union([z.const('first-wins'), z.const('error')]).default('first-wins').volatile(),
  /** Persisted skill disable table: { '<name>': true } means "disabled". */
  skills: z.dict(z.boolean()).default({}).volatile(),
  /** Who may write through the plugin's own HTTP endpoint. */
  writeAccess: z.union([z.const('same-origin'), z.const('loopback')]).default(WRITE_ACCESS.SAME_ORIGIN).volatile(),
  /** MCP servers this plugin declares and owns (see lib/mcp.js). */
  mcpServers: z.array(z.any()).default([]).volatile(),
  /** Where the management page lives. */
  entryMode: z.union([z.const('sidebar'), z.const('settings')]).default('sidebar').volatile(),
})

/**
 * Unwrap schemastery's volatility holders into plain values.
 * @param {unknown} value - a resolved config value, possibly a volatile holder.
 * @returns {unknown} the same value with every holder replaced by its contents.
 */
export function unwrapVolatile(value) {
  if (value === null || typeof value !== 'object') return value
  if (typeof value.get === 'function') return unwrapVolatile(value.get())
  if (Array.isArray(value)) return value.map(unwrapVolatile)
  return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, unwrapVolatile(child)]))
}

/**
 * Strip a raw config to schema-valid, defaulted values or throw naming the
 * field. Unwrap twice: the host may hand us holder-of-holder values.
 * @param {unknown} raw - raw config or holder tree.
 * @returns {object} resolved config.
 */
export function resolveConfig(raw) {
  return unwrapVolatile(Config(unwrapVolatile(raw ?? {})))
}

/**
 * Normalise roots: expand ~, resolve to absolute paths, dedupe preserving
 * order. A bare string is accepted for a single root.
 * @param {unknown} value - configured roots.
 * @returns {string[]} normalised roots.
 */
export function normaliseRoots(value) {
  const list = Array.isArray(value) ? value : value === undefined || value === '' ? [] : [value]
  const out = []
  for (const item of list) {
    if (typeof item !== 'string' || item.trim() === '') continue
    const trimmed = item.trim()
    const expanded = trimmed === '~'
      ? homedir()
      : trimmed.startsWith('~/')
        ? resolvePath(homedir(), trimmed.slice(2))
        : resolvePath(trimmed)
    if (!out.includes(expanded)) out.push(expanded)
  }
  return out
}

function rootsEqual(left, right) {
  if (left === right) return true
  if (left === undefined || right === undefined) return false
  if (left.length !== right.length) return false
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) return false
  }
  return true
}

/**
 * Create the live config store over either the 0.1.7 entry config (volatile
 * holders) or a 0.1.6 source getter supplied through setSource().
 *
 * @param {object} deps
 * @param {object} deps.base - normalised base config (schema-resolved).
 * @param {object} [deps.entryConfig] - raw composition entry config (holders).
 * @param {() => unknown} [deps.source] - optional external live getter.
 * @returns {object} ConfigStore
 */
export function createConfigStore(deps = {}) {
  const base = deps.base ?? {}
  const entryConfig = deps.entryConfig ?? {}
  let getter = typeof deps.source === 'function' ? deps.source : undefined
  let initialized = false
  let forceMcp = false

  let view
  let disabledSet = new Set()
  let disabledSig = ''
  let togglesInitialized = false
  let mcpList = []
  let mcpRef
  let mcpSig = ''
  let mcpInitialized = false

  const pending = { discovery: false, structure: false, toggles: false, watch: false, mcpServers: false, presentation: false }
  const listeners = new Set()

  /** Sample the external getter once per accessor call; null means entryConfig mode. */
  function sampleRaw() {
    if (getter !== undefined) return getter() ?? {}
    return null
  }

  /** Read one field, unwrapping only that field's holder chain. */
  function readKey(raw, key) {
    if (raw !== null) return unwrapVolatile(raw[key])
    const literal = entryConfig?.[key]
    if (literal !== undefined) return unwrapVolatile(literal)
    return base[key]
  }

  function refreshDiscovery() {
    const raw = sampleRaw()
    const pick = (key) => {
      const value = readKey(raw, key)
      return value === undefined ? base[key] : value
    }
    const roots = normaliseRoots(pick('roots'))
    const next = {
      providerName: pick('providerName'),
      roots,
      maxDepth: pick('maxDepth'),
      rank: pick('rank'),
      includeHidden: pick('includeHidden'),
      includeFlatRootFiles: pick('includeFlatRootFiles'),
      duplicatePolicy: pick('duplicatePolicy'),
      watch: pick('watch'),
      watchDebounceMs: pick('watchDebounceMs'),
      writeAccess: pick('writeAccess'),
      entryMode: pick('entryMode'),
    }
    if (view === undefined) {
      view = Object.freeze({ ...next, roots: Object.freeze(roots.slice()) })
      return
    }
    const prev = view
    // Fields that require walking the filesystem again versus projection-only
    // fields (rank/providerName/duplicatePolicy reuse the scan snapshot).
    const structureChanged =
      !rootsEqual(prev.roots, next.roots) ||
      prev.maxDepth !== next.maxDepth ||
      prev.includeHidden !== next.includeHidden ||
      prev.includeFlatRootFiles !== next.includeFlatRootFiles
    const discoveryChanged =
      prev.providerName !== next.providerName ||
      structureChanged ||
      prev.rank !== next.rank ||
      prev.duplicatePolicy !== next.duplicatePolicy
    const watchChanged = prev.watch !== next.watch || prev.watchDebounceMs !== next.watchDebounceMs
    const presentationChanged = prev.writeAccess !== next.writeAccess || prev.entryMode !== next.entryMode
    if (!discoveryChanged && !watchChanged && !presentationChanged) return
    view = Object.freeze({ ...next, roots: Object.freeze(roots.slice()) })
    if (initialized) {
      if (discoveryChanged) pending.discovery = true
      if (structureChanged) pending.structure = true
      if (watchChanged) pending.watch = true
      if (presentationChanged) pending.presentation = true
    }
  }

  function refreshToggles() {
    const raw = sampleRaw()
    const table = readKey(raw, 'skills')
    const next = readToggles({ skills: table })
    const sig = togglesSignature(next)
    if (togglesInitialized && sig === disabledSig) return
    const changed = togglesInitialized && sig !== disabledSig
    disabledSet = next
    disabledSig = sig
    togglesInitialized = true
    if (initialized && changed) pending.toggles = true
  }

  function refreshMcp() {
    const raw = sampleRaw()
    const value = readKey(raw, 'mcpServers')
    const arr = Array.isArray(value) ? value : []
    const recompute = forceMcp || !mcpInitialized || arr !== mcpRef
    const sig = recompute ? JSON.stringify(arr) : mcpSig
    const changed = mcpInitialized && sig !== mcpSig
    mcpRef = arr
    mcpList = arr
    mcpSig = sig
    mcpInitialized = true
    forceMcp = false
    if (initialized && changed) pending.mcpServers = true
  }

  // Establish the initial baseline without marking pending changes.
  refreshDiscovery()
  refreshToggles()
  refreshMcp()
  initialized = true

  /** Sample all categories and return (then reset) the accumulated change flags. */
  function takeChanges() {
    refreshDiscovery()
    refreshToggles()
    refreshMcp()
    const changes = { ...pending }
    pending.discovery = false
    pending.structure = false
    pending.toggles = false
    pending.watch = false
    pending.mcpServers = false
    pending.presentation = false
    return Object.freeze(changes)
  }

  return {
    /** Inject the 0.1.6 live getter (installSection setSource). */
    setSource(nextSource) {
      getter = typeof nextSource === 'function' ? nextSource : undefined
    },
    /** Mark derived caches dirty; field accessors still sample live values. */
    invalidate() {
      forceMcp = true
    },
    discovery() {
      refreshDiscovery()
      return view
    },
    disabled() {
      refreshToggles()
      return disabledSet
    },
    mcpServers() {
      refreshMcp()
      return mcpList
    },
    writeAccess() {
      refreshDiscovery()
      return view.writeAccess
    },
    /** Full resolved config (rare: config.set validation, legacy handle). */
    full() {
      const raw = sampleRaw()
      const merged = raw === null ? { ...base, ...unwrapVolatile(entryConfig ?? {}) } : raw
      const resolved = resolveConfig(merged)
      return { ...resolved, roots: normaliseRoots(resolved.roots) }
    },
    takeChanges,
    subscribe(listener) {
      if (typeof listener === 'function') listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
