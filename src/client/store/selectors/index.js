/** Shared + composed selectors. Kept at store/selectors.js for existing imports. */
import { STATE_VERSION } from '../../contract.js'
export * from './skills.js'
export * from './conflict.js'
export * from './settings.js'
export * from './health.js'

export const PACKAGE_NAME = '@lstions/dsh-skill-mcp-panel'
export const NS = 'skill-mcp-panel'

export function isOurs(subject) {
  const owner = subject?.pkg?.name
  return owner === undefined ? subject?.id === NS : owner === PACKAGE_NAME
}

export function statusOf(result) {
  switch (result?.status) {
    case 'applied': return { key: 'status.applied', tone: 'ok' }
    case 'restart-required': return { key: 'status.restartRequired', tone: 'warn' }
    case 'refused': return { key: 'status.refused', tone: 'bad' }
    case 'unchanged': return { key: 'status.unchanged', tone: 'muted' }
    default: return { key: 'status.refused', tone: 'bad' }
  }
}

export function isPersistedResult(result) {
  return result?.status === 'applied' || result?.status === 'restart-required' || result?.status === 'unchanged'
}

export const DETAIL_CODE_LOCALE_KEYS = Object.freeze({
  'command-not-found': 'mcp.error.commandNotFound',
  'credential-missing': 'mcp.error.credentialMissing',
  'name-duplicate': 'mcp.error.nameDuplicate',
  'import-multi': 'mcp.import.multiError',
  'import-unnamed': 'mcp.error.importUnnamed',
  'mcp-client-unavailable': 'mcp.error.mcpClientUnavailable',
  'provider-unwritable': 'mcp.error.providerUnwritable',
  'config-invalid': 'mcp.error.configInvalid',
  'template-invalid': 'mcp.error.templateInvalid',
  'generic': 'mcp.error.generic',
})

export function detailCodeKey(code) {
  if (typeof code !== 'string' || code === '') return undefined
  if (code.includes('.')) return code
  return DETAIL_CODE_LOCALE_KEYS[code]
}

export function localizedDetail(t, code, params) {
  const key = detailCodeKey(code)
  if (key === undefined) return undefined
  const text = t(key, params ?? {})
  return typeof text === 'string' && text !== key ? text : undefined
}

export function phaseKey(phase) {
  if (phase === null || phase === undefined || phase === '') return 'mcp.phase.none'
  if (phase === 'pending' || phase === 'loading' || phase === 'active' || phase === 'failed' || phase === 'unloading') return 'mcp.phase.' + phase
  return undefined
}

export function serverView(server) {
  const tools = Array.isArray(server?.tools) ? server.tools : []
  const enabled = server?.enabled !== false
  if (!enabled) return { disabled: true, tone: 'muted', badgeKey: 'skills.state.disabled' }
  const lastError = typeof server?.lastError === 'string' && server.lastError !== '' ? server.lastError : (typeof server?.lastError?.message === 'string' ? server.lastError.message : undefined)
  if (server?.phase === 'failed' || lastError !== undefined) {
    return { failed: true, tone: 'bad', badgeKey: 'mcp.status.failed', hintKey: 'mcp.statusHint.failed', lastError }
  }
  if (server?.phase === 'pending' || server?.phase === 'loading') {
    return { connecting: true, tone: 'info', badgeKey: 'mcp.status.connecting' }
  }
  if (server?.phase === 'active') {
    if (tools.length === 0) return { connected: true, noTools: true, tone: 'ok', badgeKey: 'mcp.status.connected', hintKey: 'mcp.statusHint.noTools' }
    return { connected: true, tone: 'ok', badgeKey: 'mcp.status.connected' }
  }
  return { disconnected: true, tone: 'warn', badgeKey: 'mcp.status.disconnected', hintKey: 'mcp.statusHint.disconnected' }
}

export function filterServers(servers, query, status = 'all') {
  const needle = String(query ?? '').trim().toLowerCase()
  return (Array.isArray(servers) ? servers : []).filter((server) => {
    const view = serverView(server)
    if (status === 'connected' && !view.connected) return false
    if (status === 'disabled' && !view.disabled) return false
    if (status === 'problem' && !(view.failed || view.disconnected || view.noTools || view.connecting)) return false
    if (needle === '') return true
    const tools = Array.isArray(server?.tools) ? server.tools : []
    const fields = [server?.serverName, server?.note, server?.target, ...tools.flatMap((tool) => [tool?.name, tool?.description])]
    return fields.some((field) => String(field ?? '').toLowerCase().includes(needle))
  })
}

export function filterConflicts(conflicts, query) {
  const needle = String(query ?? '').trim().toLowerCase()
  if (needle === '') return Array.isArray(conflicts) ? conflicts : []
  return (Array.isArray(conflicts) ? conflicts : []).filter((conflict) => {
    const fields = [conflict?.name, conflict?.winner?.path, conflict?.winner?.provider, ...(Array.isArray(conflict?.losers) ? conflict.losers.flatMap((loser) => [loser?.path, loser?.provider]) : [])]
    return fields.some((field) => String(field ?? '').toLowerCase().includes(needle))
  })
}

export function normalizeState(raw) {
  const state = raw && typeof raw === 'object' ? raw : {}
  const mcp = state.mcp && typeof state.mcp === 'object' ? state.mcp : {}
  const servers = Array.isArray(mcp.servers) ? mcp.servers.map((server) => ({
    ...server,
    tools: Array.isArray(server?.tools) ? server.tools : [],
    config: server?.config && typeof server.config === 'object' ? server.config : {},
    note: typeof server?.note === 'string' ? server.note : '',
    declared: server?.declared === true,
  })) : []
  return {
    ...state,
    version: state.version ?? STATE_VERSION,
    revision: typeof state.revision === 'number' ? state.revision : 0,
    writable: state.writable !== false,
    writeAccess: typeof state.writeAccess === 'string' ? state.writeAccess : 'same-origin',
    roots: Array.isArray(state.roots) ? state.roots : [],
    skills: Array.isArray(state.skills) ? state.skills : [],
    conflicts: Array.isArray(state.conflicts) ? state.conflicts : [],
    errors: Array.isArray(state.errors) ? state.errors : [],
    mcp: {
      servers,
      managerAvailable: mcp.managerAvailable !== false,
      mcpClientAvailable: mcp.mcpClientAvailable !== false,
    },
    pages: Array.isArray(state.pages) ? state.pages : undefined,
    config: state.config && typeof state.config === 'object' ? state.config : {},
  }
}

export function pageDirectory(doc) {
  if (Array.isArray(doc?.pages)) return doc.pages
  return [
    { id: 'skills', labelKey: 'page.skills', order: 10 },
    { id: 'mcp', labelKey: 'page.mcp', order: 20 },
  ]
}

export function hasSkillsPage(doc) {
  return pageDirectory(doc).some((page) => page?.id === 'skills')
}

export const TOOL_FILTER_THRESHOLD = 10
export const TOOL_INITIAL_LIMIT = 20
export const TOOL_STEP = 40
export function toolView(tools, query, requestedShown) {
  const all = Array.isArray(tools) ? tools : []
  const needle = String(query ?? '').trim().toLowerCase()
  const hasFilter = needle !== ''
  const filtered = hasFilter
    ? all.filter((tool) => String(tool?.name ?? '').toLowerCase().includes(needle) || String(tool?.description ?? '').toLowerCase().includes(needle))
    : all
  const total = all.length
  const matched = filtered.length
  const requested = Number.isFinite(requestedShown) && requestedShown > 0 ? Math.floor(requestedShown) : TOOL_INITIAL_LIMIT
  const limit = Math.min(matched, Math.max(TOOL_INITIAL_LIMIT, requested))
  const visible = filtered.slice(0, limit)
  const shown = visible.length
  const remaining = Math.max(0, matched - shown)
  return {
    all,
    filtered,
    total,
    matched,
    hasFilter,
    showFilter: all.length > TOOL_FILTER_THRESHOLD,
    limit,
    shown,
    items: visible,
    visible,
    hasMore: remaining > 0,
    remaining,
    step: TOOL_STEP,
    showShowing: shown < total,
    noMatch: hasFilter && matched === 0,
  }
}

export function dictToLines(dict, separator) {
  if (dict === null || typeof dict !== 'object' || Array.isArray(dict)) return ''
  return Object.entries(dict).map(([key, value]) => key + separator + (separator === ':' ? ' ' : '') + String(value)).join('\n')
}
export function linesToDict(text, separator) {
  const out = {}
  for (const raw of String(text ?? '').split('\n')) {
    const line = raw.trim()
    if (line === '' || line.startsWith('#')) continue
    const at = line.indexOf(separator)
    if (at <= 0) continue
    const key = line.slice(0, at).trim()
    const value = line.slice(at + 1).trim()
    if (key !== '') out[key] = value
  }
  return out
}

export function shouldRefreshOnFocus({ lastLoadedAt = 0, now = Date.now(), writing = false, openForms = 0, visible = true, minAgeMs = 10000 } = {}) {
  if (visible === false) return false
  if (writing === true) return false
  if (openForms > 0) return false
  return now - lastLoadedAt > minAgeMs
}

export function countOpenForms(ui) {
  return (ui?.addingServer ? 1 : 0) + (ui?.editingServer ? 1 : 0) + (ui?.importOpen ? 1 : 0) + (ui?.confirmRemove ? 1 : 0) + (ui?.bulkConfirm ? 1 : 0) + (ui?.conflictMovePreview ? 1 : 0)
}

export function nameProblem(name) {
  const value = String(name ?? '').trim()
  if (value === '') return 'mcp.import.nameRequired'
  if (/^[A-Za-z0-9_-]{1,32}$/.test(value) === false) return 'mcp.nameInvalid'
  return undefined
}

export function urlProblem(url) {
  const value = String(url ?? '').trim()
  if (value === '') return 'mcp.urlInvalid'
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? undefined : 'mcp.urlInvalid'
  } catch { return 'mcp.urlInvalid' }
}
