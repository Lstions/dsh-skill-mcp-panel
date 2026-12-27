/** Pure skill-list selectors: state, scope, search scoring, highlighting. */

export const SKILL_STATE_KEYS = Object.freeze({
  enabled: 'skills.state.enabled',
  disabled: 'skills.state.disabled',
  ineffective: 'skills.state.ineffective',
})

export function skillState(skill) {
  if (skill?.enabled === false) return skill?.effective === false ? 'ineffective' : 'disabled'
  return 'enabled'
}

export function stateOf(skill) {
  const view = skillView(skill)
  if (view.ineffective) return { key: 'skills.state.shadowed', tone: 'warn', params: view.params }
  return { key: view.badgeKey, tone: view.tone }
}

export function skillView(skill) {
  const state = skillState(skill)
  if (state === 'ineffective') {
    return {
      state,
      tone: 'warn',
      badgeKey: 'skills.state.ineffective',
      statusKey: 'skills.state.shadowed',
      params: { provider: skill?.shadowedBy ?? skill?.provider ?? '?' },
      ineffective: true,
    }
  }
  if (state === 'disabled') return { state, tone: 'off', badgeKey: 'skills.state.disabled', ineffective: false }
  return { state, tone: 'on', badgeKey: 'skills.state.enabled', ineffective: false }
}

export function stateLabelKey(skill) {
  return SKILL_STATE_KEYS[skillState(skill)]
}

export const skillStateLabelKey = stateLabelKey

export function toggleLabelKey(skill) {
  const state = skillState(skill)
  if (state === 'enabled') return 'skills.toggle.disable'
  if (state === 'ineffective') return 'skills.toggle.cancelDisable'
  return 'skills.toggle.enable'
}

export function countByStatus(skills) {
  const counts = { all: 0, enabled: 0, disabled: 0, ineffective: 0 }
  for (const skill of Array.isArray(skills) ? skills : []) {
    counts.all += 1
    counts[skillState(skill)] += 1
  }
  return counts
}

export function normalizeQuery(query) {
  return String(query ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean)
}

function fieldValues(skill) {
  return [
    skill?.name,
    skill?.description,
    skill?.category,
    skill?.provider,
    skill?.root,
    skill?.path,
  ].map((value) => String(value ?? '').toLowerCase())
}

export function skillMatches(skill, terms) {
  if (!Array.isArray(terms) || terms.length === 0) return true
  const fields = fieldValues(skill)
  return terms.every((term) => fields.some((field) => field.includes(term)))
}

export function scopeSkills(skills, { query = '', category = '', root = '' } = {}) {
  const terms = normalizeQuery(query)
  const list = Array.isArray(skills) ? skills : []
  return list.filter((skill) => {
    if (category !== undefined && category !== null && category !== '') {
      if (category === '__uncategorized__') {
        if (String(skill?.category ?? '') !== '') return false
      } else if (String(skill?.category ?? '') !== String(category)) return false
    }
    if (root !== undefined && root !== null && root !== '') {
      if (String(skill?.root ?? '') !== String(root)) return false
    }
    return skillMatches(skill, terms)
  })
}

export function scoreSkill(skill, terms) {
  if (!Array.isArray(terms) || terms.length === 0) return 0
  const name = String(skill?.name ?? '').toLowerCase()
  const category = String(skill?.category ?? '').toLowerCase()
  const provider = String(skill?.provider ?? '').toLowerCase()
  const root = String(skill?.root ?? '').toLowerCase()
  const path = String(skill?.path ?? '').toLowerCase()
  const description = String(skill?.description ?? '').toLowerCase()
  let total = 0
  for (const term of terms) {
    let candidate = 0
    if (name === term) candidate = 1000
    else if (name.startsWith(term)) candidate = 800
    else if (name.includes(term)) candidate = 600
    if (candidate === 0) {
      const shortRoot = String(shortRootLabel(skill?.root)).toLowerCase()
      const sourceHit = category.includes(term) || provider.includes(term) || root.includes(term) || path.includes(term) || (shortRoot !== '' && shortRoot.includes(term))
      if (sourceHit) candidate = 300
      else if (description.includes(term)) candidate = 200
    }
    total += candidate
  }
  return total
}

export function compareNames(left, right) {
  const a = String(left?.name ?? left ?? '')
  const b = String(right?.name ?? right ?? '')
  return a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true })
}

export function sortSkills(list, { query = '' } = {}) {
  const terms = normalizeQuery(query)
  const rows = Array.isArray(list) ? [...list] : []
  if (terms.length === 0) {
    return rows.sort((a, b) => {
      const byName = compareNames(a, b)
      if (byName !== 0) return byName
      return String(a?.root ?? '').localeCompare(String(b?.root ?? '')) || String(a?.path ?? '').localeCompare(String(b?.path ?? ''))
    })
  }
  const scored = rows.map((skill, index) => ({ skill, index, score: scoreSkill(skill, terms) }))
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    const byName = compareNames(a.skill, b.skill)
    if (byName !== 0) return byName
    return a.index - b.index
  })
  return scored.map((entry) => entry.skill)
}

export function filterByStatus(list, status = 'all') {
  const rows = Array.isArray(list) ? list : []
  if (status !== 'enabled' && status !== 'disabled' && status !== 'ineffective') return rows
  return rows.filter((skill) => skillState(skill) === status)
}

/** Last two path segments, e.g. '.hermes/skills' or 'fixtures/skills-a'. */
export function shortRootLabel(rootPath) {
  const text = String(rootPath ?? '').trim().replace(/\\/g, '/')
  if (text === '') return ''
  const parts = text.split('/').filter((part) => part !== '')
  if (parts.length === 0) return '/'
  return parts.slice(-2).join('/')
}

export function categoryLabel(category) {
  return String(category ?? '') === ''
}

/** Case-insensitive highlight segments for all terms; preserves original casing. */
export function highlightSegments(text, terms) {
  const source = String(text ?? '')
  if (source === '') return []
  const needles = (Array.isArray(terms) ? terms : []).map((term) => String(term ?? '').toLowerCase()).filter((term) => term !== '')
  if (needles.length === 0) return [{ text: source, mark: false }]
  const lower = source.toLowerCase()
  const ranges = []
  for (const needle of needles) {
    let from = 0
    while (from <= lower.length - needle.length) {
      const at = lower.indexOf(needle, from)
      if (at < 0) break
      ranges.push([at, at + needle.length])
      from = at + Math.max(1, needle.length)
    }
  }
  if (ranges.length === 0) return [{ text: source, mark: false }]
  ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const merged = []
  for (const range of ranges) {
    const last = merged[merged.length - 1]
    if (last !== undefined && range[0] <= last[1]) {
      if (range[1] > last[1]) last[1] = range[1]
    } else merged.push([range[0], range[1]])
  }
  const out = []
  let cursor = 0
  for (const [start, end] of merged) {
    if (start > cursor) out.push({ text: source.slice(cursor, start), mark: false })
    if (end > start) out.push({ text: source.slice(start, end), mark: true })
    cursor = Math.max(cursor, end)
  }
  if (cursor < source.length) out.push({ text: source.slice(cursor), mark: false })
  return out
}

export function categoryOptions(skills, t) {
  const counts = new Map()
  for (const skill of Array.isArray(skills) ? skills : []) {
    const key = String(skill?.category ?? '')
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count, label: value === '' ? t('skills.uncategorised') : value }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, undefined, { sensitivity: 'base', numeric: true }))
}

export function sourceOptions(doc, t) {
  const skills = Array.isArray(doc?.skills) ? doc.skills : []
  const roots = []
  for (const path of Array.isArray(doc?.config?.roots) ? doc.config.roots : []) if (!roots.includes(path)) roots.push(path)
  for (const entry of Array.isArray(doc?.roots) ? doc.roots : []) {
    const path = typeof entry === 'string' ? entry : entry?.path
    if (typeof path === 'string' && path !== '' && !roots.includes(path)) roots.push(path)
  }
  const counts = new Map()
  for (const skill of skills) {
    const key = String(skill?.root ?? '')
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return roots.map((path) => ({
    value: path,
    count: counts.get(path) ?? 0,
    label: shortRootLabel(path) || path,
    title: path,
  }))
}

export function sourceLabel(rootPath, t) {
  const short = shortRootLabel(rootPath)
  if (short !== '') return short
  return t('skills.source.builtin')
}

export function searchTokens(query) {
  return normalizeQuery(query)
}

export function deriveSkillsView(doc, ui, t) {
  const skills = Array.isArray(doc?.skills) ? doc.skills : []
  const query = ui?.query ?? ''
  const terms = normalizeQuery(query)
  const category = ui?.categoryFilter ?? ''
  const root = ui?.rootFilter ?? ''
  const status = ui?.statusFilter ?? 'all'
  const scope = scopeSkills(skills, { query, category, root })
  const counts = countByStatus(scope)
  const filtered = filterByStatus(scope, status)
  const sorted = sortSkills(filtered, { query })
  const limit = Number.isFinite(ui?.limit) && ui.limit > 0 ? Math.floor(ui.limit) : 50
  const items = sorted.slice(0, limit)
  const total = sorted.length
  const conflictNames = new Set((Array.isArray(doc?.conflicts) ? doc.conflicts : []).map((conflict) => conflict?.name).filter((name) => typeof name === 'string'))
  const filtering = String(query ?? '').trim() !== '' || category !== '' || root !== '' || status !== 'all'
  const broad = terms.length === 1 && String(query ?? '').trim().length <= 1 && total > 100
  const labels = typeof t === 'function' ? t : (key) => key
  return {
    allSkills: skills,
    scope,
    counts,
    filtered,
    sorted,
    items,
    total,
    shown: items.length,
    limit,
    hasMore: total > items.length,
    remaining: Math.max(0, total - items.length),
    tokens: terms,
    conflictNames,
    filtering,
    searchBroadHint: broad,
    categoryOptions: categoryOptions(skills, labels),
    sourceOptions: sourceOptions(doc, labels),
  }
}
