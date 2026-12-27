/**
 * @lstions/dsh-skill-mcp-panel — assembly of the StatePayload the management
 * page reads.
 *
 * THE ONE RULE THIS MODULE FOLLOWS
 * Everything a user could act on is READ BACK from the live registry, never
 * inferred from what this plugin intended to do. effective, shadowedBy and
 * every conflict winner come from ctx.skills.list() and the registry's layer
 * tables. The merged catalog is read FRESH on every build; only the layer
 * candidate enumeration is memoised, keyed by registry revision + discovery
 * config + disable-table signature (never by the write-fence revision), with a
 * by-name index so neither skill rows nor conflicts rescan every layer entry.
 *
 * @module @lstions/dsh-skill-mcp-panel/state
 */

import { STATE_VERSION, WRITE_ACCESS } from './contract.js'
import { maskDeep } from './mask.js'
import { judgeHidden, readCatalog, discoverScopes, togglesSignature, SHADOW_UNNAMED } from './toggle.js'

export { maskDeep } from './mask.js'

/** Basename every skill definition file uses. */
const SKILL_FILE = 'SKILL.md'

/** Rank reported when a winning candidate's own rank cannot be observed. */
export const UNKNOWN_RANK = -1

/**
 * Split a skill file path against its configured root.
 * @param {string} root - configured root path.
 * @param {string} filePath - absolute path of the SKILL.md.
 * @returns {{category: string, file: string, directory: string}}
 */
export function relativeTo(root, filePath) {
  if (typeof root !== 'string' || root === '' || typeof filePath !== 'string') {
    return { category: '', file: '', directory: '' }
  }
  const prefix = root.endsWith('/') ? root : `${root}/`
  if (!filePath.startsWith(prefix)) return { category: '', file: '', directory: '' }
  const parts = filePath.slice(prefix.length).split('/')
  const file = parts.pop() ?? ''
  const directory = parts.pop() ?? ''
  return { category: parts.join('/'), file, directory }
}

/**
 * The category of a discovered skill: the path between root and the skill's
 * own directory. '' means the skill sits directly under the root.
 * @param {string} root - configured root.
 * @param {string} filePath - absolute path of the SKILL.md.
 * @returns {string} category path, possibly empty.
 */
export function categoryOf(root, filePath) {
  const { category, file } = relativeTo(root, filePath)
  if (file !== SKILL_FILE) return ''
  return category
}

/**
 * Build the state document assembler.
 *
 * @param {object} deps
 * @param {object} deps.ctx - Cordis context.
 * @param {object} deps.provider - the nested skill provider.
 * @param {() => object} deps.readConfig - resolved config/discovery view.
 * @param {() => Set<string>} deps.readDisabled - live disable table.
 * @param {() => Promise<object>|object} deps.readMcp - MCP inventory.
 * @param {() => string} deps.readWriteAccess - effective WRITE_ACCESS.
 * @param {() => boolean} deps.isWritable - whether this host may write.
 * @param {() => object[]} [deps.readPages]
 * @param {(message: string) => void} [deps.log]
 * @returns {{build: Function, invalidate: Function, markChanged: Function, readRevision: Function, stats: Function}}
 */
export function createStateBuilder(deps) {
  const { ctx, provider, readConfig, readDisabled, readMcp, readWriteAccess, isWritable } = deps
  const readPages = typeof deps.readPages === 'function' ? deps.readPages : () => []
  const sink = typeof deps.log === 'function' ? deps.log : () => {}

  /** Monotonic host revision; echoed by the client and fenced on write. */
  let revision = 1
  /** Memoised layer enumeration: { key, value }. */
  let layerCache

  const bump = () => {
    revision += 1
  }

  /**
   * Drop caches and (by default) force a real rescan on the next build.
   * Kept as the explicit full invalidation used by tests and settings changes;
   * internal write paths use markChanged({ rescan: false }) so a toggle does
   * not re-read user files.
   * @param {{ rescan?: boolean, bumpRevision?: boolean }} [options]
   */
  function invalidate(options = {}) {
    const rescan = options.rescan !== false
    const bumpRevision = options.bumpRevision !== false
    if (rescan) provider?.invalidateScan?.()
    layerCache = undefined
    if (bumpRevision) bump()
  }

  /**
   * Record a change produced by a committed operation or a watcher event.
   * Defaults to keeping the provider scan snapshot (no filesystem rescan).
   * @param {{ rescan?: boolean, bumpRevision?: boolean }} [options]
   */
  function markChanged(options = {}) {
    invalidate({ rescan: options.rescan === true, bumpRevision: options.bumpRevision !== false })
  }

  function readRevision() {
    return revision
  }

  /** Signature of the discovery-relevant configuration (cache-key component). */
  function configSignature(config) {
    return JSON.stringify([
      config.providerName, config.roots, config.maxDepth, config.rank,
      config.includeHidden, config.includeFlatRootFiles, config.duplicatePolicy,
    ])
  }

  /** Enumerate one registry layer's candidates. */
  async function enumerateLayer(layer) {
    const registry = ctx.skills
    if (layer === undefined || typeof registry?.listLayerCandidates !== 'function') return undefined
    try {
      const collected = await registry.listLayerCandidates(layer, {})
      return collected?.entries ?? []
    } catch (error) {
      sink(`skill-mcp-panel: could not enumerate a registry layer: ${String(error)}`)
      return undefined
    }
  }

  /**
   * Turn one enumerated layer into the registry's own precedence order
   * (rank -> providerOrder -> localOrder), with provider names resolved once.
   * Replaces per-name rescans of the whole entry list (which also used to call
   * provider.name -> config getter once per skill).
   */
  function indexLayerEntries(entries) {
    const names = new Map()
    const byName = new Map()
    const nameOf = (entry) => {
      const providerValue = entry?.provider
      if (typeof providerValue === 'string') return providerValue
      if (providerValue !== null && typeof providerValue === 'object') {
        if (names.has(providerValue)) return names.get(providerValue)
        let name = ''
        try {
          name = typeof providerValue.name === 'string' ? providerValue.name : ''
        } catch {
          name = ''
        }
        if (name === '' && typeof entry?.candidate?.provider === 'string') name = entry.candidate.provider
        names.set(providerValue, name)
        return name
      }
      return typeof entry?.candidate?.provider === 'string' ? entry.candidate.provider : ''
    }
    for (const entry of entries ?? []) {
      const name = entry?.candidate?.name
      if (typeof name !== 'string') continue
      const candidate = {
        path: typeof entry.candidate.path === 'string' ? entry.candidate.path : '',
        provider: nameOf(entry),
        rank: Number.isFinite(entry.candidate.rank) ? entry.candidate.rank : UNKNOWN_RANK,
        providerOrder: Number.isFinite(entry.providerOrder) ? entry.providerOrder : 0,
        localOrder: Number.isFinite(entry.localOrder) ? entry.localOrder : 0,
      }
      let list = byName.get(name)
      if (list === undefined) {
        list = []
        byName.set(name, list)
      }
      list.push(candidate)
    }
    for (const list of byName.values()) {
      list.sort((left, right) =>
        left.rank - right.rank || left.providerOrder - right.providerOrder || left.localOrder - right.localOrder)
    }
    return byName
  }

  /**
   * Enumerate every layer this process can see, memoised.
   * @param {object} config - current config view.
   * @param {Set<string>} disabled - current disable table.
   * @returns {Promise<{global: object[]|undefined, scoped: Array<{key: object, entries: object[]|undefined}>, globalByName: Map, scopedByName: Array<{key: object, entries: object[]|undefined, byName: Map}>}>}
   */
  async function collectLayers(config, disabled) {
    const cacheKey = `${ctx.skills?.revision ?? 0}|${configSignature(config)}|${togglesSignature(disabled)}`
    if (layerCache !== undefined && layerCache.key === cacheKey) return layerCache.value

    const layers = ctx.skills?.layers
    const global = await enumerateLayer(layers?.global)
    const scoped = []
    for (const key of discoverScopes(ctx)) {
      const layer = typeof layers?.peek === 'function' ? layers.peek(key) : undefined
      if (layer === undefined) continue
      scoped.push({ key, entries: await enumerateLayer(layer) })
    }
    const value = {
      global,
      scoped,
      globalByName: indexLayerEntries(global),
      scopedByName: scoped.map((view) => ({ key: view.key, entries: view.entries, byName: indexLayerEntries(view.entries) })),
    }
    layerCache = { key: cacheKey, value }
    return value
  }

  /**
   * Build the complete state document.
   * @returns {Promise<object>} a StatePayload.
   */
  async function build() {
    const config = readConfig()
    const disabled = readDisabled()
    const errors = []

    // ── the merged catalog, read back fresh: the only source of truth ──────
    let catalog = new Map()
    try {
      catalog = await readCatalog(ctx, undefined)
    } catch (error) {
      errors.push(`the skill catalog could not be read: ${String(error)}`)
    }

    // Discovery diagnostics from the provider's most recent scan (F8.1).
    const report = provider?.lastReport ?? { roots: [], duplicates: [], skipped: [], errors: [] }
    for (const problem of report.errors ?? []) errors.push(`root ${problem.path}: ${problem.message}`)
    const skipped = report.skipped ?? []
    for (const path of skipped.slice(0, 20)) errors.push(`skipped unreadable or invalid skill file: ${path}`)
    if (skipped.length > 20) errors.push(`… and ${skipped.length - 20} more unreadable or invalid skill file(s)`)

    const index = provider?.lastIndex ?? { byName: new Map(), roots: [] }

    // ── layer enumeration: the winner's rank and cross-provider losers ─────
    const layers = await collectLayers(config, disabled)

    // ── scope-aware verdicts: read back, never assumed ────────────────────
    const scopeVerdicts = new Map()
    if (disabled.size > 0) {
      const views = []
      for (const key of discoverScopes(ctx)) {
        try {
          views.push({ key, catalog: await readCatalog(ctx, key) })
        } catch {
          // An unreadable view is not evidence of anything; skip it.
        }
      }
      for (const name of disabled) {
        const host = judgeHidden({ catalog, name, providerName: config.providerName })
        let verdict = { effective: host.hidden, shadowedBy: host.hidden ? null : host.shadowedBy, provider: host.provider, present: host.present }
        for (const view of views) {
          const judge = judgeHidden({ catalog: view.catalog, name, providerName: config.providerName })
          if (judge.hidden) continue
          verdict = { effective: false, shadowedBy: judge.shadowedBy ?? 'nearer-layer', provider: judge.provider ?? verdict.provider, present: true }
          break
        }
        scopeVerdicts.set(name, verdict)
      }
    }

    // ── skills: the live catalog, plus disabled names it no longer holds ──
    const skills = []
    const seen = new Set()
    for (const [name, summary] of catalog) {
      seen.add(name)
      const own = index.byName?.get(name)
      const isDisabled = disabled.has(name)
      const verdict = scopeVerdicts.get(name)
      const path = own?.winner?.path
        ?? (summary.provider === config.providerName ? '' : (typeof summary.path === 'string' ? summary.path : ''))
      const root = own?.winner?.root ?? ''
      skills.push({
        name,
        description: own?.winner?.description
          ?? (typeof summary.description === 'string' ? summary.description : ''),
        path,
        root,
        category: own?.winner?.category ?? (root === '' ? '' : categoryOf(root, path)),
        enabled: !isDisabled,
        effective: isDisabled ? verdict?.effective === true : true,
        shadowedBy: isDisabled && verdict?.effective !== true
          ? (verdict?.shadowedBy ?? summary.provider ?? SHADOW_UNNAMED)
          : null,
        modelInvocable: summary.invocation?.modelInvocable === true,
        userInvocable: summary.invocation?.userInvocable === true,
        provider: typeof summary.provider === 'string' ? summary.provider : '',
        rank: winnerRank({ name, path, summary, ranks: layers.globalByName }),
      })
    }
    for (const name of disabled) {
      if (seen.has(name)) continue
      const winner = index.byName?.get(name)?.winner
      const verdict = scopeVerdicts.get(name)
      skills.push({
        name,
        description: winner?.description ?? '',
        path: winner?.path ?? '',
        root: winner?.root ?? '',
        category: winner?.category ?? '',
        enabled: false,
        effective: verdict?.effective === true,
        shadowedBy: verdict?.effective === true ? null : (verdict?.shadowedBy ?? null),
        modelInvocable: false,
        userInvocable: false,
        provider: winner?.provider ?? config.providerName,
        rank: winner?.rank ?? UNKNOWN_RANK,
      })
    }
    skills.sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0))

    // ── conflicts: names claimed by more than one DISTINCT file ──────────
    const conflicts = buildConflicts({ index, catalog, layers, config })

    // ── roots ─────────────────────────────────────────────────────────────
    const roots = (index.roots ?? []).map((entry) => ({
      path: entry.path,
      exists: entry.exists === true,
      skillCount: entry.skillCount ?? 0,
    }))
    if (roots.length === 0) {
      for (const path of config.roots ?? []) roots.push({ path, exists: false, skillCount: 0 })
    }

    // ── mcp ───────────────────────────────────────────────────────────────
    let inventory = { servers: [], managerAvailable: false, mcpClientAvailable: false }
    try {
      inventory = await readMcp()
    } catch (error) {
      errors.push(`the MCP inventory could not be read: ${String(error)}`)
    }

    return {
      version: STATE_VERSION,
      revision,
      writable: isWritable() === true,
      writeAccess: readWriteAccess(),
      roots,
      skills,
      conflicts,
      errors,
      mcp: sanitiseMcp(inventory),
      pages: readPages(),
      config: publicConfig(config),
    }
  }

  /** Rank of the candidate that actually won a name, observed from the layer table. */
  function winnerRank({ name, path, summary, ranks }) {
    const observed = (ranks.get(name) ?? []).find((candidate) => candidate.path === path)
    if (observed !== undefined) return observed.rank
    const own = provider?.lastIndex?.byName?.get(name)?.entries?.find((candidate) => candidate.path === path)
    if (own !== undefined) return own.rank
    if (summary !== undefined && path === '') return UNKNOWN_RANK
    return UNKNOWN_RANK
  }

  /**
   * Build the conflict rows (same rules/order as before, now using the indexed
   * layer candidates instead of rescanning every layer entry per name).
   */
  function buildConflicts({ index, catalog, layers, config }) {
    const rows = []
    for (const [name, entry] of index.byName ?? []) {
      const distinct = []
      for (const candidate of entry.entries ?? []) {
        if (!distinct.some((seenOne) => seenOne.canonical === candidate.canonical)) distinct.push(candidate)
      }

      const summary = catalog.get(name)
      const winnerPath = typeof summary?.path === 'string' ? summary.path : undefined
      const winnerIsOurs = winnerPath !== undefined && distinct.some((candidate) => candidate.path === winnerPath)

      if (distinct.length < 2 && winnerIsOurs) continue
      if (distinct.length < 2 && summary === undefined) continue
      if (distinct.length < 2 && !winnerIsOurs) {
        if (winnerPath === undefined) continue
      }

      const winnerEntries = layers.globalByName.get(name) ?? []
      const observedWinner = winnerEntries.find((candidate) => candidate.path === winnerPath) ?? winnerEntries[0]
      const winner = {
        path: winnerPath ?? distinct[0]?.path ?? '',
        root: distinct.find((candidate) => candidate.path === winnerPath)?.root ?? '',
        provider: (typeof summary?.provider === 'string' && summary.provider !== '' ? summary.provider : undefined)
          ?? observedWinner?.provider
          ?? config.providerName,
        rank: observedWinner?.rank ?? distinct[0]?.rank ?? UNKNOWN_RANK,
      }

      const losers = []
      const addLoser = (candidate) => {
        if (candidate.path === '' || candidate.path === winner.path) return
        if (losers.some((loser) => loser.path === candidate.path)) return
        losers.push(candidate)
      }
      for (const candidate of distinct) {
        addLoser({ path: candidate.path, root: candidate.root, provider: config.providerName, rank: candidate.rank })
      }
      for (const candidate of winnerEntries) {
        if (candidate.provider === config.providerName) continue
        const known = distinct.find((own) => own.path === candidate.path)
        addLoser({ path: candidate.path, root: known?.root ?? '', provider: candidate.provider, rank: candidate.rank })
      }
      if (winner.path === '' && losers.length === 0) continue

      let nearerLayerOwns = false
      for (const view of layers.scopedByName) {
        for (const candidate of view.byName.get(name) ?? []) {
          if (candidate.provider === winner.provider) continue
          nearerLayerOwns = true
        }
      }
      const resolvable = !nearerLayerOwns && distinct.length >= 1

      rows.push({ name, winner, losers, policy: config.duplicatePolicy, resolvable })
    }
    rows.sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0))
    return rows
  }

  /** Mask every secret in the MCP inventory before it can reach a browser (N4). */
  function sanitiseMcp(inventory) {
    const servers = Array.isArray(inventory?.servers) ? inventory.servers : []
    return {
      servers: servers.map((server) => ({ ...server, config: maskDeep(server?.config) })),
      managerAvailable: inventory?.managerAvailable === true,
      mcpClientAvailable: inventory?.mcpClientAvailable === true,
    }
  }

  /** The subset of configuration the management page may display and rewrite. */
  function publicConfig(config) {
    return {
      providerName: config.providerName,
      roots: Array.isArray(config.roots) ? config.roots.slice() : [],
      maxDepth: config.maxDepth,
      rank: config.rank,
      includeHidden: config.includeHidden,
      includeFlatRootFiles: config.includeFlatRootFiles,
      watch: config.watch,
      watchDebounceMs: config.watchDebounceMs,
      duplicatePolicy: config.duplicatePolicy,
      writeAccess: config.writeAccess,
      entryMode: config.entryMode,
    }
  }

  return {
    build,
    invalidate,
    markChanged,
    readRevision,
    stats: () => ({ revision }),
  }
}

/**
 * Whether a configured write-access mode permits a request.
 * @param {string} mode - a WRITE_ACCESS value.
 * @param {import('node:http').IncomingMessage} req - the request.
 * @returns {boolean} whether the request may write.
 */
export function allowsWrite(mode, req) {
  if (mode !== WRITE_ACCESS.LOOPBACK) return true
  const address = req?.socket?.remoteAddress
  if (typeof address !== 'string') return false
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1' || address.startsWith('127.')
}
