/**
 * Recursive multi-root skill discovery: frontmatter parsing, DiscoverySnapshot
 * scanning and registry candidate projection.
 *
 * THE TWO LAYERS
 * - scan(): walks every configured root and builds one immutable
 *   DiscoverySnapshot (parsed skill records, name groups, root rows, diagnostics).
 * - list(): projects the snapshot with the CURRENT config (rank, providerName,
 *   duplicatePolicy) and disable table (Suppressor) into registry candidates.
 *   A toggle or rank/policy change therefore needs ZERO filesystem scanning;
 *   only roots/depth/hidden/flat-layout changes or an explicit invalidateScan()
 *   evict the snapshot. Concurrent list() calls share one in-flight scan.
 *
 * The provider's get() lives in lib/index.js as a thin subclass because the
 * existing verification suite mutates/anchors that exact method in index.js.
 *
 * @module @lstions/dsh-skill-mcp-panel/provider
 */

import { Suppressor } from './toggle.js'
import { withTimeout } from './concurrency.js'

/** @typedef {{ name: string, description: string, body?: string, invocation: { modelInvocable: boolean, userInvocable: boolean } }} ParsedSkill */

const NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Read one top-level scalar out of a frontmatter block. */
function topLevelScalar(lines, key) {
  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i]
    if (raw === '') continue
    const first = raw.charAt(0)
    if (first === ' ' || first === '\t') continue
    const separator = raw.indexOf(':')
    if (separator <= 0) continue
    if (raw.slice(0, separator).trim() !== key) continue
    const rest = raw.slice(separator + 1).trim()
    if (rest === '|' || rest === '>' || rest === '|-' || rest === '>-' || rest === '|+' || rest === '>+') {
      const parts = []
      for (let j = i + 1; j < lines.length; j += 1) {
        const line = lines[j]
        const indent = line.charAt(0)
        if (line.trim() !== '' && indent !== ' ' && indent !== '\t') break
        parts.push(line.trim())
      }
      return parts.join(' ').trim()
    }
    return unquote(rest)
  }
  return undefined
}

/** Strip matching quotes; YAML single-quoted scalars escape a quote by doubling it. */
function unquote(value) {
  if (value.length >= 2) {
    const first = value.charAt(0)
    const last = value.charAt(value.length - 1)
    if (first === '"' && last === '"') return value.slice(1, -1)
    if (first === "'" && last === "'") return value.slice(1, -1).split("''").join("'")
  }
  return value
}

/** Locate the closing --- line of the opening frontmatter block. */
function findFrontmatterEnd(text, from) {
  let lineStart = from
  while (lineStart <= text.length) {
    const nextBreak = text.indexOf('\n', lineStart)
    const lineEnd = nextBreak < 0 ? text.length : nextBreak
    if (text.slice(lineStart, lineEnd).replace(/\r$/, '') === '---') {
      return { start: lineStart, bodyStart: nextBreak < 0 ? text.length : nextBreak + 1 }
    }
    if (nextBreak < 0) return undefined
    lineStart = nextBreak + 1
  }
  return undefined
}

/**
 * Parse a SKILL.md text into the fields the registry needs. Returns undefined
 * for anything that is not a usable skill, so one malformed file can never
 * break discovery of the rest. Passing includeBody=false skips slicing the
 * body string for scan/list (only get() needs the content).
 *
 * @param {string} text - full file contents.
 * @param {boolean} [includeBody]
 * @returns {ParsedSkill | undefined}
 */
export function parseSkill(text, includeBody = true) {
  const source = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
  if (!source.startsWith('---')) return undefined
  const firstBreak = source.indexOf('\n')
  if (firstBreak < 0) return undefined
  const closing = findFrontmatterEnd(source, firstBreak + 1)
  if (closing === undefined) return undefined

  const lines = source.slice(firstBreak + 1, closing.start).split(/\r?\n/)
  const skillName = topLevelScalar(lines, 'name')
  const description = topLevelScalar(lines, 'description')
  if (skillName === undefined || description === undefined) return undefined
  if (skillName === '' || description === '' || !NAME_PATTERN.test(skillName)) return undefined

  const parsed = {
    name: skillName,
    description,
    invocation: {
      modelInvocable: topLevelScalar(lines, 'disable-model-invocation') !== 'true',
      userInvocable: topLevelScalar(lines, 'user-invocable') !== 'false',
    },
  }
  if (includeBody) parsed.body = source.slice(closing.bodyStart).trim()
  return parsed
}

/** Read a directory entry list without throwing. */
async function listDirSafe(fs, target) {
  try {
    return await fs.listDir(target)
  } catch {
    return undefined
  }
}

/** Read one file via its listDir target, falling back to a path resolve. */
async function readTargetText(fs, target, path) {
  if (target !== undefined && target !== null) {
    try {
      return await fs.readText(target)
    } catch {
      // fall through to the legacy resolve() path once
    }
  }
  if (typeof path !== 'string') return undefined
  try {
    const resolved = await fs.resolve(path)
    return await fs.readText(resolved)
  } catch {
    return undefined
  }
}

/**
 * Core provider logic (shared by the public NestedSkillProvider subclass in
 * index.js which supplies the pinned get() method).
 */
export class SkillProviderCore {
  /**
   * @param {object} options
   * @param {object} options.ctx - Cordis context.
   * @param {object} options.configStore - ConfigStore.
   * @param {(message: string) => void} [options.log]
   */
  constructor({ ctx, configStore, log }) {
    this.ctx = ctx
    this.configStore = configStore
    this.log = typeof log === 'function' ? log : (message) => ctx?.logger?.warn?.(message)
    const initial = configStore.discovery()
    this.providerName = initial.providerName
    /** Diagnostics from the most recent list(), read by the state surface. */
    this.lastReport = { skills: 0, duplicates: [], skipped: [], roots: [], errors: [], duplicatePolicy: initial.duplicatePolicy }
    /** Structured result of the most recent projection, read by state.js. */
    this.lastIndex = { byName: new Map(), roots: [] }
    this.suppressor = new Suppressor({ providerName: initial.providerName })
    this.generation = 0
    this.snapshot = undefined
    this.pending = undefined
    this.nextEpoch = 1
  }

  get name() {
    return this.providerName
  }

  get config() {
    return this.configStore.discovery()
  }

  /** Refresh cached providerName without touching the filesystem. */
  refreshConfig() {
    const cfg = this.configStore.discovery()
    this.providerName = cfg.providerName
    this.suppressor.providerName = cfg.providerName
    return cfg
  }

  /** @returns {object|undefined} the current immutable discovery snapshot. */
  getSnapshot() {
    return this.snapshot
  }

  /** Drop the scan snapshot; the next list() walks the filesystem again. */
  invalidateScan(_reason) {
    this.generation += 1
    this.snapshot = undefined
  }

  scanKeyOf(cfg) {
    return JSON.stringify([cfg.roots, cfg.maxDepth, cfg.includeHidden, cfg.includeFlatRootFiles])
  }

  /**
   * Ensure a snapshot matching cfg exists. Concurrent callers share the same
   * in-flight scan; a scan whose generation became stale never overwrites a
   * newer snapshot (old result is still returned to its own caller).
   */
  async ensureSnapshot(cfg, signal) {
    const scanKey = this.scanKeyOf(cfg)
    if (this.snapshot !== undefined && this.snapshot.scanKey === scanKey) return this.snapshot
    const generation = this.generation
    if (
      this.pending !== undefined &&
      this.pending.scanKey === scanKey &&
      this.pending.generation === generation
    ) {
      return await withTimeout(this.pending.promise, { signal })
    }
    const epoch = this.nextEpoch
    this.nextEpoch += 1
    const promise = this.#runScan(cfg, scanKey, generation, epoch)
      .then((snap) => {
        if (this.generation === generation) this.snapshot = snap
        return snap
      })
      .finally(() => {
        if (this.pending !== undefined && this.pending.promise === promise) this.pending = undefined
      })
    this.pending = { scanKey, generation, promise }
    return await withTimeout(promise, { signal })
  }

  /** Public scan helper: returns the snapshot (reusing a valid cached one). */
  async scan(options = {}) {
    const cfg = this.refreshConfig()
    const fs = this.ctx.get('fs')
    if (fs === undefined) {
      return this.#emptySnapshot(cfg, this.scanKeyOf(cfg), this.nextEpoch++)
    }
    return await this.ensureSnapshot(cfg, options?.signal)
  }

  #emptySnapshot(cfg, scanKey, epoch) {
    return Object.freeze({
      epoch,
      scanKey,
      scannedAt: Date.now(),
      entries: Object.freeze([]),
      byName: new Map(),
      roots: Object.freeze([]),
      errors: Object.freeze([]),
      skipped: Object.freeze([]),
      duplicates: Object.freeze([]),
    })
  }

  async #runScan(cfg, scanKey, generation, epoch) {
    const fs = this.ctx.get('fs')
    if (fs === undefined) return this.#emptySnapshot(cfg, scanKey, epoch)
    const entries = []
    const byName = new Map()
    const roots = []
    const errors = []
    const skipped = []
    const seenFiles = new Map()

    const resolveDirectory = async (path) => {
      try {
        const target = await fs.resolve(path)
        const info = await fs.stat(target)
        if (info !== undefined && info.type === 'directory') return { target, key: target.targetKey }
        errors.push({ path, message: 'not a directory' })
        return undefined
      } catch (error) {
        errors.push({ path, message: String(error) })
        return undefined
      }
    }

    const collect = async (entry, directory, level, category, context) => {
      const path = entry.target?.displayPath ?? entry.target?.targetKey ?? String(entry.target)
      const canonical = entry.target?.targetKey ?? path
      if (seenFiles.has(canonical)) return
      seenFiles.set(canonical, path)

      const text = await readTargetText(fs, entry.target, path)
      if (text === undefined) {
        skipped.push(path)
        return
      }
      const parsed = parseSkill(text, false)
      if (parsed === undefined) {
        skipped.push(path)
        return
      }
      if (!parsed.invocation.modelInvocable) return

      const record = {
        name: parsed.name,
        description: parsed.description,
        invocation: parsed.invocation,
        path,
        canonical,
        root: context.root,
        rootIndex: context.rootIndex,
        category,
        depth: level,
        directory: directory?.displayPath,
      }
      entries.push(record)
      let group = byName.get(record.name)
      if (group === undefined) {
        group = { entries: [record], winner: record, conflict: false }
        byName.set(record.name, group)
      } else {
        group.entries.push(record)
        group.conflict = true
      }
      context.rootRow.skillCount += 1
    }

    const walk = async (directory, level, isRoot, trail, context) => {
      if (this.generation !== generation) return
      const list = await listDirSafe(fs, directory.target)
      if (list === undefined) return

      if (!isRoot) {
        const category = trail.slice(0, -1).join('/')
        for (const entry of list) {
          if (entry.name === 'SKILL.md' && entry.type === 'file') {
            await collect(entry, directory, level, category, context)
            return
          }
        }
      } else if (cfg.includeFlatRootFiles) {
        for (const entry of list) {
          if (entry.type !== 'file' || entry.name === 'DESCRIPTION.md') continue
          if (!entry.name.endsWith('.md')) continue
          await collect(entry, directory, level, undefined, context)
        }
      }

      if (level >= cfg.maxDepth) return
      for (const entry of list) {
        if (entry.type !== 'directory') continue
        if (!cfg.includeHidden && entry.name.startsWith('.')) continue
        const child = { target: entry.target, displayPath: entry.target?.displayPath }
        await walk(child, level + 1, false, [...trail, entry.name], context)
      }
    }

    for (let rootIndex = 0; rootIndex < cfg.roots.length; rootIndex += 1) {
      const root = cfg.roots[rootIndex]
      const target = await resolveDirectory(root)
      const rootRow = { path: root, exists: target !== undefined, skillCount: 0 }
      roots.push(rootRow)
      if (target === undefined) continue
      await walk(target, 0, true, [], { root, rootIndex, rootRow })
    }

    const duplicates = []
    for (const [name, group] of byName) {
      if (group.conflict) duplicates.push({ name, paths: group.entries.map((item) => item.path) })
    }

    return Object.freeze({
      epoch,
      scanKey,
      scannedAt: Date.now(),
      entries: Object.freeze(entries),
      byName,
      roots: Object.freeze(roots),
      errors: Object.freeze(errors),
      skipped: Object.freeze(skipped),
      duplicates: Object.freeze(duplicates),
    })
  }

  #candidateFor(entry, cfg) {
    return {
      name: entry.name,
      description: entry.description,
      invocation: { ...entry.invocation },
      source: 'custom',
      provider: cfg.providerName,
      rank: cfg.rank,
      locator: {
        path: entry.path,
        directory: entry.directory,
        rootIndex: entry.rootIndex,
        depth: entry.depth,
      },
      resourceBase: { kind: 'directory', path: entry.directory },
      path: entry.path,
    }
  }

  #knownFrom(index) {
    const known = new Map()
    for (const [name, entry] of index.byName) {
      if (entry.winner !== undefined) known.set(name, entry.winner)
    }
    return known
  }

  /**
   * Discover every skill below every configured root and project the snapshot
   * into registry candidates with the current rank/policy/disable table.
   * @param {{ signal?: AbortSignal }} [options]
   * @returns {Promise<object[]>} registry candidates.
   */
  async list(options = {}) {
    const cfg = this.refreshConfig()
    const disabled = this.configStore.disabled()
    const fs = this.ctx.get('fs')
    const report = {
      skills: 0,
      duplicates: [],
      skipped: [],
      roots: cfg.roots.slice(),
      errors: [],
      duplicatePolicy: cfg.duplicatePolicy,
    }
    const index = { byName: new Map(), roots: [] }

    if (fs === undefined || cfg.roots.length === 0) {
      this.lastReport = report
      this.lastIndex = index
      this.suppressor.set(disabled, new Map())
      return this.suppressor.size > 0 ? this.suppressor.candidates() : []
    }

    const snapshot = await this.ensureSnapshot(cfg, options?.signal)
    const policyError = cfg.duplicatePolicy === 'error'
    const visibleCandidates = []
    const emitted = new Set()

    for (const raw of snapshot.entries) {
      const group = snapshot.byName.get(raw.name)
      const withheld = policyError && group !== undefined && group.conflict
      let indexed = index.byName.get(raw.name)
      const record = {
        path: raw.path,
        canonical: raw.canonical,
        root: raw.root,
        rootIndex: raw.rootIndex,
        category: raw.category,
        rank: cfg.rank,
        description: raw.description,
      }
      if (indexed === undefined) {
        indexed = { entries: [record], winner: record, conflict: false, withheld: false }
        index.byName.set(raw.name, indexed)
      } else {
        indexed.entries.push(record)
        indexed.conflict = true
        if (policyError) indexed.withheld = true
      }
      if (withheld) continue
      if (emitted.has(raw.name)) continue
      emitted.add(raw.name)
      visibleCandidates.push(this.#candidateFor(raw, cfg))
    }

    index.roots = snapshot.roots.map((row) => ({ path: row.path, exists: row.exists, skillCount: row.skillCount }))
    report.duplicates = snapshot.duplicates.map((item) => ({ name: item.name, paths: item.paths.slice() }))
    report.skipped = snapshot.skipped.slice()
    report.errors = snapshot.errors.map((item) => ({ ...item }))
    report.roots = cfg.roots.slice()

    this.suppressor.set(disabled, this.#knownFrom(index))
    const suppressions = this.suppressor.candidates()
    const visible = visibleCandidates.filter((candidate) => !this.suppressor.omits(candidate))
    report.skills = visible.length
    report.suppressed = suppressions.length

    this.lastReport = report
    this.lastIndex = index

    if (report.duplicates.length > 0) {
      const detail = report.duplicates
        .slice(0, 5)
        .map((entry) => `${entry.name} (${entry.paths.length} files)`)
        .join(', ')
      const more = report.duplicates.length > 5 ? ` (+${report.duplicates.length - 5} more)` : ''
      this.log(
        `skill-mcp-panel: ${report.duplicates.length} duplicated skill name(s) [policy ${cfg.duplicatePolicy}]: ${detail}${more}`,
      )
    }
    if (report.skipped.length > 0) {
      this.log(`skill-mcp-panel: skipped ${report.skipped.length} unreadable or invalid skill file(s)`)
    }
    return [...visible, ...suppressions]
  }
}
