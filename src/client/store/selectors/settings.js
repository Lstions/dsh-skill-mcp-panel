/** Pure settings selectors: fields, validation, roots drafts, discovery error classification. */

export const CONFIG_FIELDS = Object.freeze([
  { key: 'maxDepth', kind: 'number', group: 'rules', min: 1, max: 12, labelKey: 'config.maxDepth', hintKey: 'maxDepthHint', resettable: true },
  { key: 'includeHidden', kind: 'boolean', group: 'rules', labelKey: 'config.includeHidden', hintKey: 'includeHiddenHint', resettable: true },
  { key: 'includeFlatRootFiles', kind: 'boolean', group: 'rules', labelKey: 'config.includeFlatRootFiles', hintKey: 'includeFlatRootFilesHint', resettable: true },
  { key: 'duplicatePolicy', kind: 'select', group: 'conflicts', labelKey: 'config.duplicatePolicy', hintKey: 'config.policyHint', options: [['first-wins', 'conflicts.policy.firstWins'], ['error', 'conflicts.policy.error']], resettable: true },
  { key: 'watch', kind: 'boolean', group: 'advanced', labelKey: 'config.watch', hintKey: 'watchHint', resettable: true },
  { key: 'watchDebounceMs', kind: 'number', group: 'advanced', min: 50, labelKey: 'config.watchDebounceMs', hintKey: 'watchDebounceMsHint', resettable: true },
  { key: 'providerName', kind: 'text', group: 'advanced', labelKey: 'config.providerName', hintKey: 'providerNameHint', required: true, resettable: true },
  { key: 'rank', kind: 'number', group: 'advanced', labelKey: 'config.rank', hintKey: 'rankHint', resettable: true },
  { key: 'writeAccess', kind: 'select', group: 'advanced', labelKey: 'config.writeAccess', hintKey: 'config.writeAccessHint', options: [['same-origin', 'writeAccessSameOrigin'], ['loopback', 'writeAccessLoopback']], resettable: true },
])

export const CONFIG_FIELD_BY_KEY = Object.fromEntries(CONFIG_FIELDS.map((field) => [field.key, field]))

export function fieldsForGroup(group) {
  return CONFIG_FIELDS.filter((field) => field.group === group)
}

export function validateConfigValue(spec, raw) {
  if (spec.kind === 'lines') {
    const lines = String(raw ?? '').split('\n').map((line) => line.trim()).filter((line) => line !== '')
    return { ok: true, value: lines.length === 0 ? undefined : lines }
  }
  if (spec.kind === 'number') {
    const text = String(raw ?? '').trim()
    if (text === '') return { ok: false, errorKey: 'config.error.number', params: {} }
    const value = Number(text)
    if (!Number.isFinite(value)) return { ok: false, errorKey: 'config.error.number', params: {} }
    if (!Number.isInteger(value)) return { ok: false, errorKey: 'config.error.integer', params: {} }
    if (spec.min !== undefined && spec.max !== undefined && (value < spec.min || value > spec.max)) return { ok: false, errorKey: 'config.error.range', params: { min: spec.min, max: spec.max } }
    if (spec.min !== undefined && value < spec.min) return { ok: false, errorKey: 'config.error.min', params: { min: spec.min } }
    return { ok: true, value }
  }
  if (spec.kind === 'text') {
    const value = String(raw ?? '').trim()
    if (spec.required !== false && value === '') return { ok: false, errorKey: 'config.error.required', params: {} }
    return { ok: true, value }
  }
  if (spec.kind === 'select') {
    const value = String(raw ?? '')
    if (Array.isArray(spec.options) && !spec.options.some(([option]) => option === value)) return { ok: false, errorKey: 'config.error.invalid', params: {} }
    return { ok: true, value }
  }
  if (spec.kind === 'boolean') return { ok: true, value: raw === true }
  return { ok: true, value: raw }
}

/** Normalize a path before duplicate comparison: trim and strip trailing slashes (keep root / and X:/). */
export function normalizeSourcePath(value) {
  let text = String(value ?? '').trim().replace(/\\/g, '/')
  if (text === '') return ''
  while (text.length > 1 && text.endsWith('/') && !/^[A-Za-z]:\/$/.test(text)) text = text.slice(0, -1)
  return text
}

export function isAbsoluteSourcePath(value) {
  const text = String(value ?? '').trim()
  return text.startsWith('/') || /^[A-Za-z]:\//.test(text.replace(/\\/g, '/'))
}

export function validateSourcePath(value, existing = []) {
  const text = String(value ?? '').trim()
  if (text === '') return 'sources.error.empty'
  if (!isAbsoluteSourcePath(text)) return 'sources.error.absolute'
  const normalized = normalizeSourcePath(text)
  const seen = new Set((Array.isArray(existing) ? existing : []).map((entry) => normalizeSourcePath(entry)))
  if (seen.has(normalized)) return 'sources.error.duplicate'
  return undefined
}

export function validateRootsDraft(roots) {
  const list = Array.isArray(roots) ? roots : []
  const errors = []
  if (list.length === 0) errors.push({ index: -1, key: 'sources.error.last' })
  const seen = new Map()
  list.forEach((raw, index) => {
    const text = String(raw ?? '').trim()
    if (text === '') {
      errors.push({ index, key: 'sources.error.empty' })
      return
    }
    if (!isAbsoluteSourcePath(text)) {
      errors.push({ index, key: 'sources.error.absolute' })
      return
    }
    const normalized = normalizeSourcePath(text)
    if (seen.has(normalized)) errors.push({ index, key: 'sources.error.duplicate' })
    else seen.set(normalized, index)
  })
  return { ok: errors.length === 0, roots: list.map((raw) => String(raw ?? '').trim()), errors }
}

export function sameStringArray(left, right) {
  const a = Array.isArray(left) ? left : []
  const b = Array.isArray(right) ? right : []
  if (a.length !== b.length) return false
  for (let index = 0; index < a.length; index += 1) if (a[index] !== b[index]) return false
  return true
}

export function rootsDraftState(ui, doc) {
  const currentRoots = Array.isArray(doc?.config?.roots) ? doc.config.roots : []
  const draft = ui?.rootsDraft ?? null
  const present = draft !== null && typeof draft === 'object'
  const baseline = present && Array.isArray(draft.baseline) ? draft.baseline : currentRoots
  const draftRoots = present && Array.isArray(draft.roots) ? draft.roots : currentRoots
  const validation = validateRootsDraft(draftRoots)
  return {
    present,
    dirty: present && !sameStringArray(draftRoots, currentRoots),
    serverChanged: present && !sameStringArray(baseline, currentRoots),
    valid: validation.ok,
    errors: validation.errors,
    currentRoots,
    draftRoots,
    baseline,
  }
}

export function moveRoot(roots, index, delta) {
  const list = Array.isArray(roots) ? [...roots] : []
  const next = index + delta
  if (index < 0 || index >= list.length || next < 0 || next >= list.length) return list
  const temp = list[index]
  list[index] = list[next]
  list[next] = temp
  return list
}

export function reorderRoot(roots, path, position) {
  const list = Array.isArray(roots) ? [...roots] : []
  const index = list.indexOf(path)
  if (index < 0) return list
  if (position === 'top') return [path, ...list.filter((entry) => entry !== path)]
  if (position === 'up') return moveRoot(list, index, -1)
  if (position === 'down') return moveRoot(list, index, 1)
  return list
}

export function rootsStatusMap(doc) {
  const map = new Map()
  for (const entry of Array.isArray(doc?.roots) ? doc.roots : []) {
    const path = typeof entry === 'string' ? entry : entry?.path
    if (typeof path === 'string' && path !== '') map.set(path, { exists: entry?.exists !== false, skillCount: Number(entry?.skillCount ?? 0) })
  }
  return map
}

export function classifyRoot(rootEntry) {
  if (typeof rootEntry === 'string') return { path: rootEntry, exists: false, skillCount: 0 }
  return { path: String(rootEntry?.path ?? ''), exists: rootEntry?.exists === true, skillCount: Number(rootEntry?.skillCount ?? 0) }
}

/** Classify raw host discovery error strings for localized wrappers (patterns per product spec). */
export function classifyDiscoveryErrors(errors) {
  const list = Array.isArray(errors) ? errors : []
  return list.map((raw) => {
    const text = String(raw ?? '')
    let match = /^skipped unreadable or invalid skill file:\s*(.+)$/.exec(text)
    if (match) return { kind: 'skipped-skill', path: match[1].trim(), raw }
    match = /^root\s+(.+?):\s*(.+)$/.exec(text)
    if (match) return { kind: 'root-problem', path: match[1].trim(), detail: match[2].trim(), raw }
    match = /^the skill catalog could not be read:?\s*(.*)$/.exec(text)
    if (match) return { kind: 'catalog', detail: match[1].trim(), raw }
    match = /^the MCP inventory could not be read:?\s*(.*)$/.exec(text)
    if (match) return { kind: 'mcp-inventory', detail: match[1].trim(), raw }
    match = /^…?\s*and\s+(\d+)\s+more unreadable or invalid skill file/i.exec(text)
    if (match) return { kind: 'more', count: Number(match[1]), raw }
    return { kind: 'unknown', raw }
  })
}

export function countClassified(errors) {
  let unreadable = 0
  let other = 0
  let mcp = 0
  for (const entry of errors) {
    if (entry.kind === 'skipped-skill') unreadable += 1
    else if (entry.kind === 'more') unreadable += entry.count ?? 0
    else if (entry.kind === 'mcp-inventory') mcp += 1
    else other += 1
  }
  return { unreadable, other, mcp }
}
