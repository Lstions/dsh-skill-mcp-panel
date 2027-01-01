/**
 * @lstions/dsh-skill-mcp-panel — a recursive, multi-root skill provider with a
 * live management channel (skill toggles, conflict reporting, MCP inventory).
 *
 * Entry module: wiring only. Configuration lives in config.js, discovery in
 * provider.js, watching in watcher.js, state assembly in state.js, apply
 * handlers in operations.js and MCP in mcp.js (mcp-*.js). The public exports,
 * composition schema and the provider's get() method (pinned by the existing
 * verification mutation harness) stay here for compatibility.
 *
 * @module @lstions/dsh-skill-mcp-panel
 */

import { Config, DUPLICATE_POLICIES, SETTINGS_NAMESPACE, createConfigStore, normaliseRoots, resolveConfig } from './config.js'
import { WRITE_ACCESS } from './contract.js'
import { createHttpRoutes } from './http.js'
import { createMcpManager } from './mcp.js'
import { createApplyOperations } from './operations.js'
import { createPageRegistry, PAGES_SERVICE } from './pages.js'
import { SkillProviderCore, parseSkill } from './provider.js'
import { createStateBuilder } from './state.js'
import { createRootWatcher } from './watcher.js'

export { Config, SETTINGS_NAMESPACE } from './config.js'

export const name = 'skill-mcp-panel'
export const inject = ['skills']

/** @typedef {{ name: string, description: string, body: string, invocation: { modelInvocable: boolean, userInvocable: boolean } }} ParsedSkill */

/** Public provider: core scan/projection plus the pinned get() loading path. */
class NestedSkillProvider extends SkillProviderCore {
  /**
   * Load a winning candidate's body from its locator.
   *
   * A suppressed candidate answers undefined, so the skill tool reports the
   * name as unknown rather than loading an empty or stale body.
   *
   * @param {object} candidate - candidate previously returned by list().
   * @returns {Promise<object | undefined>} the full definition, or undefined if it vanished.
   */
  async get(candidate) {
    if (candidate === undefined || candidate === null) return undefined
    if (this.suppressor.omits(candidate)) return undefined
    const fs = this.ctx.get('fs')
    if (fs === undefined) return undefined
    const locator = candidate.locator
    const text = await this.#readText(fs, locator?.path ?? candidate.path)
    if (text === undefined) return undefined
    const parsed = parseSkill(text)
    if (parsed === undefined) return undefined
    return {
      name: parsed.name,
      description: parsed.description,
      invocation: parsed.invocation,
      source: 'custom',
      provider: this.name,
      resourceBase: { kind: 'directory', path: locator?.directory },
      path: locator?.path ?? candidate.path,
      content: parsed.body,
    }
  }

  async #readText(fs, path) {
    try {
      const target = await fs.resolve(path)
      return await fs.readText(target)
    } catch {
      return undefined
    }
  }
}

/**
 * Register the recursive provider on ctx.skills, the settings namespace, the
 * management HTTP channel, and the MCP manager.
 *
 * The live pieces are returned only for tests and probes that drive the real
 * setup path. The Cordis plugin entry is `apply()` below: Cordis treats a
 * function plugin's return value as an effect, so it must stay empty.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {object} entryConfig - the row's config block, used as the settings base layer.
 * @returns {object} the live pieces (provider, state, applyOps, http, mcp, ...).
 */
export function createSkillMcpPanel(ctx, entryConfig = {}) {
  const base = resolveConfig(entryConfig)
  const normalisedBase = { ...base, roots: normaliseRoots(base.roots) }
  const configStore = createConfigStore({ base: normalisedBase, entryConfig })

  let settingsService
  /** The registry registration's control handle; invalidate is mandatory after toggles. */
  let control
  let state
  let mcpManager
  let disposed = false

  /** True only when a writable settings provider can persist a change. */
  const isWritable = () => settingsService !== undefined && settingsService.writable === true

  /** The effective write-access mode, defaulted when no settings provider exists. */
  function readWriteAccess() {
    const configured = configStore.discovery().writeAccess
    return configured === WRITE_ACCESS.LOOPBACK ? WRITE_ACCESS.LOOPBACK : WRITE_ACCESS.SAME_ORIGIN
  }

  /** The live disable table. */
  function readDisabled() {
    return configStore.disabled()
  }

  /**
   * Persist settings ops through the live provider and mark the config cache
   * dirty immediately so the next field read sees the committed values even
   * if the host's document-updated event arrives later.
   */
  async function writeSettings(ops) {
    await settingsService.mutate(SETTINGS_NAMESPACE, ops)
    configStore.invalidate()
  }

  /** Push the live disable table and provider name into the provider. */
  function syncSuppressor() {
    const cfg = configStore.discovery()
    provider.providerName = cfg.providerName
    provider.suppressor.providerName = cfg.providerName
    provider.suppressor.set(configStore.disabled())
  }

  /** Sync suppressor state AND force the registry to drop its collect cache. */
  function syncToggles() {
    syncSuppressor()
    control?.invalidate()
  }

  /** Re-derive the watch set (start/stop/reconcile) from the live config. */
  function syncWatcher() {
    if (disposed) return
    const cfg = configStore.discovery()
    watcher.sync(cfg.roots, { watch: cfg.watch, debounceMs: cfg.watchDebounceMs })
  }

  /** Apply only the side effects each config category actually needs. */
  function handleConfigChanges() {
    const changes = configStore.takeChanges()
    const any = changes.discovery || changes.toggles || changes.watch || changes.mcpServers || changes.presentation
    if (!any) return
    if (changes.structure) provider.invalidateScan?.('config')
    if (changes.discovery || changes.toggles) {
      syncSuppressor()
      control?.invalidate()
    }
    if (changes.discovery || changes.watch) syncWatcher()
    // mcpServers is read fresh by the manager via configStore.mcpServers();
    // presentation fields only affect the state document itself.
    state?.markChanged?.({ rescan: false })
  }

  /**
   * Single invalidation entry for filesystem-driven changes: drop the scan
   * snapshot, invalidate the registry collect cache, mark state changed.
   */
  function invalidateSkills(reason) {
    if (disposed) return
    provider.invalidateScan?.(reason)
    control?.invalidate()
    state?.markChanged?.({ rescan: false })
  }

  // ── the page directory ───────────────────────────────────────────────────
  const pages = createPageRegistry()
  if (typeof ctx.provide === 'function') {
    ctx.provide(PAGES_SERVICE, pages)
  } else {
    ctx.logger?.warn?.('skill-mcp-panel: ctx.provide is unavailable; page components cannot register')
  }

  // ── the skill provider ───────────────────────────────────────────────────
  const provider = new NestedSkillProvider({
    ctx,
    configStore,
    log: (message) => ctx.logger?.warn?.(message),
  })

  // ── watcher (always present; sync() handles runtime watch on/off) ────────
  const watcher = createRootWatcher({
    onChange: (reason) => invalidateSkills(reason),
    log: (message) => ctx.logger?.warn?.(message),
    debounceMs: configStore.discovery().watchDebounceMs,
  })

  // ── MCP inventory manager (owned by lib/mcp.js) ──────────────────────────
  // The factory is called through a fence so a failure there degrades the MCP
  // section instead of taking skill management down with it (N6).
  async function writeDeclared(next) {
    await writeSettings([{ op: 'set', path: ['mcpServers'], value: next }])
    handleConfigChanges()
  }
  try {
    mcpManager = createMcpManager({
      ctx,
      readDeclared: () => {
        const declared = configStore.mcpServers()
        return Array.isArray(declared) ? declared : []
      },
      writeDeclared,
      readConfig: () => configStore.discovery(),
      log: (message) => ctx.logger.info(message),
    })
  } catch (error) {
    ctx.logger.warn(`skill-mcp-panel: the MCP manager could not be created: ${String(error)}`)
  }
  const fallbackInventory = { servers: [], managerAvailable: false, mcpClientAvailable: false }
  async function readMcp() {
    if (mcpManager === undefined) return fallbackInventory
    try {
      return await mcpManager.describe()
    } catch (error) {
      ctx.logger.warn(`skill-mcp-panel: reading the MCP inventory failed: ${String(error)}`)
      return fallbackInventory
    }
  }

  // ── state + apply pipeline + HTTP channel ────────────────────────────────
  state = createStateBuilder({
    ctx,
    provider,
    readConfig: () => configStore.discovery(),
    readDisabled,
    readMcp,
    readPages: () => pages.list(),
    readWriteAccess,
    isWritable,
    log: (message) => ctx.logger.warn(message),
  })

  const operations = createApplyOperations({
    ctx,
    configStore,
    state,
    baseConfig: base,
    isWritable,
    writeSettings,
    settleConfigChanges: handleConfigChanges,
    getMcpManager: () => mcpManager,
  })
  const applyOps = operations.applyOps

  const http = createHttpRoutes({
    ctx,
    buildState: () => state.build(),
    applyOps,
    readWriteAccess,
    isWritable,
    readRevision: () => state.readRevision(),
    log: (message) => ctx.logger.info(message),
  })

  // ── provider registration ────────────────────────────────────────────────
  ctx.skills.registerProvider((registration) => {
    control = registration
    return provider
  })

  // ── cleanup ──────────────────────────────────────────────────────────────
  ctx.effect(() => () => {
    disposed = true
    watcher.dispose()
  }, 'skill-mcp-panel watchers')
  ctx.effect(() => () => {
    disposed = true
    try {
      mcpManager?.dispose()
    } catch {}
  }, 'skill-mcp-panel mcp manager')

  // ── settings integration ─────────────────────────────────────────────────
  function writeSettingsError(error) {
    return error
  }
  void writeSettingsError

  function watchSettingsDocument(settingsCtx) {
    settingsCtx.on?.('settings/document-updated', (id) => {
      // Any entry may change; only this plugin's own config affects discovery.
      if (id !== undefined && id !== ctx.fiber?.id && id !== 'skill-mcp-panel') return
      configStore.invalidate()
      handleConfigChanges()
    })
  }

  ctx.inject(['settings'], (settingsCtx) => {
    settingsService = settingsCtx.settings ?? settingsCtx.get?.('settings')
    if (typeof settingsService?.configure === 'function') {
      settingsCtx.effect(() => settingsService.configure({ auto: false }, ctx.fiber))
      watchSettingsDocument(settingsCtx)
      return
    }
    if (typeof settingsService?.installSection === 'function') {
      // 0.1.6 compatibility: the section API that layers a namespace over the row.
      settingsService.installSection(ctx, SETTINGS_NAMESPACE, Config, base, {
        validate: (value) => {
          if (!DUPLICATE_POLICIES.includes(value.duplicatePolicy)) {
            throw new Error(`skill-mcp-panel: duplicatePolicy must be one of ${DUPLICATE_POLICIES.join(', ')}`)
          }
          normaliseRoots(value.roots)
        },
        setSource: (nextSource) => {
          configStore.setSource(nextSource)
          configStore.invalidate()
          handleConfigChanges()
        },
        onChange: () => {
          configStore.invalidate()
          handleConfigChanges()
        },
      })
      return
    }
    ctx.logger?.warn?.(
      'skill-mcp-panel: this settings service has neither configure() nor installSection(); ' +
        'configuration stays read-only from the management page',
    )
  })

  // ── tool-driven writes invalidate immediately ────────────────────────────
  ctx.on?.('fs/observed', (target, _observation, actor) => {
    if (disposed) return
    const toolName = actor !== undefined && typeof actor === 'object' && 'name' in actor ? actor.name : undefined
    if (toolName !== 'write' && toolName !== 'edit') return
    const path = typeof target?.displayPath === 'string' ? target.displayPath : undefined
    if (path === undefined) return
    const roots = configStore.discovery().roots
    if (roots.some((root) => path === root || path.startsWith(`${root}/`))) watcher.refresh()
  })

  // Initial live state before the first request.
  syncSuppressor()
  syncWatcher()

  // ── restore declared MCP servers at startup ──────────────────────────────
  if (mcpManager !== undefined && typeof mcpManager.restoreDeclared === 'function') {
    mcpManager.restoreDeclared().then(
      (outcomes) => {
        for (const outcome of outcomes) {
          if (outcome.mounted) continue
          ctx.logger.warn(
            `skill-mcp-panel: declared MCP server "${outcome.serverName}" could not be mounted at startup` +
              ` (${outcome.error ?? 'unknown error'}); it stays declared and can be retried from the panel`,
          )
        }
      },
      (error) => ctx.logger.warn(`skill-mcp-panel: restoring declared MCP servers failed: ${String(error)}`),
    )
  }

  // ── start-up diagnostics ─────────────────────────────────────────────────
  const initial = configStore.discovery()
  if (initial.roots.length === 0) {
    ctx.logger.warn('skill-mcp-panel: no roots configured; the row is mounted but contributes nothing')
  } else {
    ctx.logger.info(
      `skill-mcp-panel: provider "${initial.providerName}" watching ${initial.roots.length} root(s) at depth ${initial.maxDepth}: ${initial.roots.join(', ')}`,
    )
  }

  return {
    provider,
    state,
    http,
    mcp: mcpManager,
    applyOps,
    readWriteAccess,
    isWritable,
    readMcp,
    currentConfig: () => configStore.full(),
  }
}

/**
 * Cordis plugin entry. It mounts the panel and returns nothing: DSH 0.4.1's
 * Cordis validates function plugin return values as effects, and a plain
 * object fails the plugin with "Invalid effect".
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {object} entryConfig - the row's config block, used as the settings base layer.
 */
export function apply(ctx, entryConfig = {}) {
  createSkillMcpPanel(ctx, entryConfig)
}
