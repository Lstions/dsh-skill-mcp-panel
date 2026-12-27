import { OP } from '../contract.js'
import { copyText as copyToClipboard, safeToken } from '../dom.js'
import { PanelError, errorNotice, isAbort, normalizeError } from '../api/errors.js'
import {
  conflictQuickFix, isPersistedResult, normalizeState, rootsDraftState, rootsAfterMove,
  shortRootLabel, skillAlertItems, statusOf, validateSourcePath, moveRoot as moveRootList,
} from './selectors.js'
import { loadPrefs, savePrefs } from './ui-prefs.js'

function scopeKeyOf(ui) {
  return JSON.stringify([String(ui?.query ?? '').trim(), ui?.statusFilter ?? 'all', ui?.categoryFilter ?? '', ui?.rootFilter ?? ''])
}

function defaultUi() {
  const prefs = loadPrefs()
  return {
    query: prefs.skills?.query ?? '',
    statusFilter: prefs.skills?.status ?? 'all',
    categoryFilter: prefs.skills?.category ?? '',
    rootFilter: prefs.skills?.root ?? '',
    limit: 50,
    subnav: prefs.activeSubnav ?? 'skills',
    conflictsQuery: prefs.conflicts?.query ?? '',
    conflictHighlight: null,
    activePage: prefs.activePage,
    alertsOpen: false,
    filtersOpen: false,
    settingsOpen: false,
    settingsReturnPage: null,
    settingsFocus: null,
    expanded: {},
    selected: [],
    scopeKey: '',
    bulkConfirm: null,
    rootsDraft: null,
    conflictMovePreview: null,
    conflictFixError: null,
    configErrors: {},
    mcpQuery: '',
    mcpFilter: 'all',
    expandedServers: {},
    editingServer: null,
    addingServer: false,
    newServerName: '',
    importOpen: false,
    importText: '',
    importName: '',
    importNote: '',
    importReport: [],
    confirmRemove: null,
    toolsShown: {},
    toolsQuery: {},
    focusField: null,
    focusToken: 0,
    focusRequest: null,
    advancedOpen: false,
    openFormCount: 0,
  }
}

function initialUi() {
  const ui = defaultUi()
  ui.scopeKey = scopeKeyOf(ui)
  return ui
}

export function createInitialState() {
  return {
    doc: undefined,
    loading: true,
    error: undefined,
    refreshing: false,
    refreshError: undefined,
    stale: false,
    pending: {},
    notice: undefined,
    formError: undefined,
    lastWrite: null,
    ui: initialUi(),
    lastLoadedAt: 0,
  }
}

function recomputeOpenForms(ui) {
  ui.openFormCount = (ui.addingServer ? 1 : 0) + (ui.editingServer ? 1 : 0) + (ui.importOpen ? 1 : 0) + (ui.confirmRemove ? 1 : 0) + (ui.bulkConfirm ? 1 : 0) + (ui.conflictMovePreview ? 1 : 0) + (ui.alertsOpen === true ? 1 : 0) + (ui.filtersOpen === true ? 1 : 0)
  return ui
}

function noticeFromResult(result, targetName, retried) {
  const shown = statusOf(result)
  return {
    key: shown.key,
    tone: shown.tone,
    name: targetName,
    detail: typeof result?.detail === 'string' ? result.detail : undefined,
    detailCode: typeof result?.detailCode === 'string' ? result.detailCode : undefined,
    detailParams: result?.detailParams && typeof result.detailParams === 'object' ? result.detailParams : undefined,
    retried: retried === true,
  }
}

function noticeFromError(error, phase) {
  const spec = errorNotice(error, phase)
  return {
    key: spec.key,
    tone: spec.tone,
    params: spec.params,
    detail: error?.detail,
    detailCode: error?.detailCode ?? error?.body?.results?.[0]?.detailCode,
    detailParams: error?.detailParams ?? error?.body?.results?.[0]?.detailParams,
  }
}

function isUnknownOutcome(error) {
  return error?.kind === 'network' || error?.kind === 'invalid' || error?.kind === 'timeout'
}

export function createActions({ api, store, onState }) {
  let disposed = false
  let readSeq = 0
  let focusSeq = 0
  let writeSeq = 0
  let loadInFlight
  let queue = Promise.resolve()
  const controller = typeof AbortController === 'function' ? new AbortController() : undefined

  function nextWriteToken() {
    writeSeq += 1
    return writeSeq
  }

  function publishState(state) {
    const normalized = normalizeState(state)
    store.setState((prev) => {
      const nextUi = { ...prev.ui }
      if (Array.isArray(prev.ui.selected) && prev.ui.selected.length > 0) {
        const names = new Set(normalized.skills.map((skill) => skill?.name))
        nextUi.selected = prev.ui.selected.filter((name) => names.has(name))
        if (nextUi.selected.length === 0) nextUi.bulkConfirm = null
      }
      const alertTotal = skillAlertItems(normalized).reduce((sum, item) => sum + (item.count ?? 1), 0)
      if (nextUi.alertsOpen === true && alertTotal === 0) nextUi.alertsOpen = false
      recomputeOpenForms(nextUi)
      return {
        doc: normalized,
        loading: false,
        error: undefined,
        refreshError: undefined,
        refreshing: false,
        stale: false,
        lastLoadedAt: Date.now(),
        ui: nextUi,
      }
    })
    if (typeof onState === 'function') {
      try { onState(normalized) } catch {}
    }
    return normalized
  }

  function setNotice(notice) {
    store.setState({ notice })
  }

  function dismissNotice() {
    store.setState({ notice: undefined, lastWrite: null })
  }

  function nextFocus(id) {
    focusSeq += 1
    return { id, token: focusSeq }
  }

  function requestFocus(id) {
    patchUi({ focusRequest: nextFocus(id) })
  }

  function serverRemoveId(name) { return 'skn-remove-' + safeToken(name) }
  function serverEditId(name) { return 'skn-edit-' + safeToken(name) }

  function cancelRemoveConfirm() {
    const name = store.getState().ui.confirmRemove
    if (name === null || name === undefined) return
    patchUi({ confirmRemove: null, focusRequest: nextFocus(serverRemoveId(name)) })
  }

  function patchUi(patch) {
    store.setState((prev) => {
      const nextUi = { ...prev.ui, ...patch }
      const prevScope = prev.ui.scopeKey ?? scopeKeyOf(prev.ui)
      const nextScope = scopeKeyOf(nextUi)
      const scopeChanged = nextScope !== prevScope || ('scopeKey' in patch && patch.scopeKey !== prevScope)
      if (scopeChanged) {
        nextUi.selected = []
        nextUi.bulkConfirm = null
        nextUi.limit = 50
        nextUi.conflictMovePreview = null
      }
      nextUi.scopeKey = nextScope
      if ('subnav' in patch && nextUi.subnav !== 'skills') {
        nextUi.selected = []
        nextUi.bulkConfirm = null
        nextUi.conflictMovePreview = null
      }
      if ('settingsOpen' in patch && nextUi.settingsOpen === true) {
        nextUi.selected = []
        nextUi.bulkConfirm = null
        nextUi.conflictMovePreview = null
      }
      const extra = {}
      if (('activePage' in patch && nextUi.activePage !== prev.ui.activePage) || ('subnav' in patch && nextUi.subnav !== prev.ui.subnav) || ('settingsOpen' in patch && nextUi.settingsOpen !== prev.ui.settingsOpen)) {
        nextUi.alertsOpen = false
        nextUi.filtersOpen = false
      }
      if ('activePage' in patch && nextUi.activePage !== prev.ui.activePage) {
        nextUi.selected = []
        nextUi.bulkConfirm = null
        nextUi.conflictMovePreview = null
        extra.lastWrite = null
        extra.notice = undefined
      }
      recomputeOpenForms(nextUi)
      savePrefs(nextUi)
      return { ui: nextUi, ...extra }
    })
  }

  function markPending(targets, value) {
    store.setState((prev) => {
      const pending = { ...prev.pending }
      for (const target of targets) {
        if (value === undefined) delete pending[target]
        else pending[target] = value
      }
      return { pending }
    })
  }

  function hasPending() {
    return Object.keys(store.getState().pending).length > 0
  }

  function enqueue(task) {
    const run = async () => {
      if (disposed) return { ok: false, error: new PanelError('disposed', { kind: 'aborted', phase: 'write' }) }
      return task()
    }
    const next = queue.then(run, run)
    queue = next.catch(() => undefined)
    return next
  }

  async function load() {
    if (loadInFlight !== undefined) return loadInFlight
    loadInFlight = loadOnce()
    try { return await loadInFlight } finally { loadInFlight = undefined }
  }

  async function loadOnce() {
    const seq = ++readSeq
    store.setState((prev) => ({ loading: prev.doc === undefined, error: undefined }))
    try {
      const state = await api.read(controller === undefined ? {} : { signal: controller.signal })
      if (disposed || seq !== readSeq) return undefined
      return publishState(state)
    } catch (problem) {
      if (isAbort(problem)) return undefined
      const error = normalizeError(problem, 'load')
      if (disposed || seq !== readSeq) return undefined
      const doc = store.getState().doc
      if (doc !== undefined) {
        store.setState({ refreshing: false, refreshError: error, stale: true, loading: false })
      } else {
        store.setState({ error, loading: false })
      }
      return undefined
    }
  }

  async function refresh() {
    const seq = ++readSeq
    store.setState({ refreshing: true, refreshError: undefined })
    try {
      const state = await api.read(controller === undefined ? {} : { signal: controller.signal })
      if (disposed || seq !== readSeq) return undefined
      return publishState(state)
    } catch (problem) {
      if (isAbort(problem)) return undefined
      const error = normalizeError(problem, 'load')
      if (disposed || seq !== readSeq) return undefined
      if (store.getState().doc !== undefined) {
        store.setState({ refreshing: false, refreshError: error, stale: true })
      } else {
        store.setState({ refreshing: false, error, loading: false })
      }
      return undefined
    }
  }

  async function applyOps(ops, options = {}) {
    const { targets = [], noticeTarget, uiBefore, uiSuccess, onResult, keepLastWrite = false, keepNotice = false, suppressNotice = false, kind } = options
    if (!keepNotice) setNotice(undefined)
    if (!keepLastWrite) store.setState({ lastWrite: null })
    if (uiBefore) patchUi(uiBefore)
    const pendingValue = { startedAt: Date.now(), ops, kind }
    markPending(targets, pendingValue)
    return enqueue(async () => {
      try {
        const outcome = await api.apply(ops)
        if (outcome.state !== undefined) publishState(outcome.state)
        markPending(targets, undefined)
        const results = Array.isArray(outcome.results) ? outcome.results : []
        if (uiSuccess) patchUi(uiSuccess)
        if (onResult) onResult(outcome, results)
        if (!suppressNotice) {
          const first = results[0]
          if (first !== undefined) store.setState({ notice: noticeFromResult(first, noticeTarget, outcome.retried) })
        }
        return { ok: true, outcome, results, retried: outcome.retried === true }
      } catch (problem) {
        markPending(targets, undefined)
        if (isAbort(problem)) return { ok: false, error: normalizeError(problem, 'write') }
        const error = normalizeError(problem, 'write')
        if (error.body?.state !== undefined && error.body.state?.version === 1) {
          try { publishState(error.body.state) } catch {}
        }
        if (onResult) onResult(undefined, [], error)
        if (!suppressNotice) store.setState({ notice: noticeFromError(error, 'write') })
        return { ok: false, error }
      }
    })
  }

  async function resyncAfterUnknown() {
    try { await refresh() } catch {}
  }

  function writeErrorNotice(error) {
    return errorNotice(error, 'write')
  }

  // ── skills: filters, selection, single toggle, bulk, undo ───────────────
  function openAlerts() {
    if (store.getState().ui.alertsOpen === true) return
    patchUi({ alertsOpen: true, focusRequest: nextFocus('skn-alert-item-0') })
  }
  function closeAlerts(restoreFocus = true) {
    if (store.getState().ui.alertsOpen !== true) return
    const patch = { alertsOpen: false }
    if (restoreFocus !== false) patch.focusRequest = nextFocus('skn-alert-button')
    patchUi(patch)
  }
  function toggleAlerts() {
    if (store.getState().ui.alertsOpen === true) closeAlerts()
    else openAlerts()
  }
  function openFilters() {
    if (store.getState().ui.filtersOpen === true) return
    patchUi({ filtersOpen: true, focusRequest: nextFocus('skn-filters-panel-category') })
  }
  function closeFilters(restoreFocus = true) {
    if (store.getState().ui.filtersOpen !== true) return
    const patch = { filtersOpen: false }
    if (restoreFocus !== false) patch.focusRequest = nextFocus('skn-filters-button')
    patchUi(patch)
  }
  function toggleFilters() {
    if (store.getState().ui.filtersOpen === true) closeFilters()
    else openFilters()
  }
  function setSkillsScope(patch) { patchUi(patch) }
  function setQuery(query) { patchUi({ query }) }
  function setStatus(statusFilter) { patchUi({ statusFilter }) }
  function setCategory(categoryFilter) { patchUi({ categoryFilter }) }
  function setRoot(rootFilter) { patchUi({ rootFilter }) }
  function resetFilters() { patchUi({ query: '', statusFilter: 'all', categoryFilter: '', rootFilter: '', limit: 50, conflictHighlight: null }) }
  function setLimit(n) { patchUi({ limit: Math.max(50, Math.floor(Number(n) || 50)) }) }
  function showMore() { patchUi({ limit: (store.getState().ui.limit ?? 50) + 50 }) }
  function toggleExpand(name) {
    const current = store.getState().ui.expanded ?? {}
    patchUi({ expanded: { ...current, [name]: current[name] !== true } })
  }
  function selectSkill(name, checked) {
    const ui = store.getState().ui
    const selected = Array.isArray(ui.selected) ? ui.selected : []
    if (pendingLocked()) return
    let next
    if (checked === false) next = selected.filter((entry) => entry !== name)
    else if (selected.includes(name)) next = selected
    else next = [...selected, name]
    if (next !== selected) patchUi({ selected: next, bulkConfirm: null })
  }
  function selectAllFiltered(names) {
    if (pendingLocked()) return
    const ui = store.getState().ui
    const selected = Array.isArray(ui.selected) ? ui.selected : []
    const list = Array.isArray(names) ? names : []
    const allSelected = list.length > 0 && list.every((name) => selected.includes(name))
    patchUi({ selected: allSelected ? [] : [...list], bulkConfirm: null })
  }
  function clearSelection() {
    patchUi({ selected: [], bulkConfirm: null })
  }
  function pendingLocked() {
    const p = store.getState().pending
    return p['bulk:skills'] !== undefined || p['undo'] !== undefined
  }
  function requestBulkDisable() {
    const state = store.getState()
    if (pendingLocked()) return
    const selected = Array.isArray(state.ui.selected) ? state.ui.selected : []
    const skills = Array.isArray(state.doc?.skills) ? state.doc.skills : []
    const byName = new Map(skills.map((skill) => [skill.name, skill]))
    const names = selected.filter((name) => byName.get(name)?.enabled !== false)
    if (names.length === 0) return
    patchUi({ bulkConfirm: { names }, focusRequest: nextFocus('skn-bulk-cancel') })
  }
  function cancelBulkConfirm() {
    patchUi({ bulkConfirm: null, focusRequest: nextFocus('skn-bulk-disable') })
  }
  function buildBulkNotice(resultsByTarget, targets, enabled) {
    const applied = []
    const failed = []
    for (const target of targets) {
      const result = resultsByTarget.get(target)
      if (result?.status === 'applied') applied.push({ name: target, result })
      else if (result?.status === 'refused') failed.push({ name: target, result })
    }
    const ok = applied.length
    const ineffective = applied.filter((entry) => entry.result?.ok === false).length
    const failedCount = failed.length
    const firstFailed = failed[0]?.result
    let key
    let params
    let tone
    if (enabled === false) {
      if (failedCount > 0 && ineffective > 0) { key = 'skills.bulk.resultPartialIneffective'; params = { ok, failed: failedCount, ineffective }; tone = 'warn' }
      else if (failedCount > 0) { key = 'skills.bulk.resultPartial'; params = { ok, failed: failedCount }; tone = 'warn' }
      else if (ineffective > 0) { key = 'skills.bulk.resultIneffective'; params = { ok, ineffective }; tone = 'warn' }
      else { key = 'skills.bulk.resultOk'; params = { count: ok }; tone = 'ok' }
    } else {
      if (failedCount > 0) { key = 'skills.bulk.resultPartialEnabled'; params = { ok, failed: failedCount }; tone = 'warn' }
      else { key = 'skills.bulk.resultEnabled'; params = { count: ok }; tone = 'ok' }
    }
    const genericCode = firstFailed?.detailCode === 'generic'
    return {
      key, tone, params,
      detail: typeof firstFailed?.detail === 'string' ? firstFailed.detail : undefined,
      detailCode: !genericCode && typeof firstFailed?.detailCode === 'string' ? firstFailed.detailCode : undefined,
      detailParams: !genericCode && firstFailed?.detailParams && typeof firstFailed.detailParams === 'object' ? firstFailed.detailParams : undefined,
    }
  }
  async function runBulk(targets, enabled) {
    const list = Array.isArray(targets) ? targets : []
    if (list.length === 0) return { ok: false }
    const uiBefore = store.getState().ui
    const selectedBefore = Array.isArray(uiBefore.selected) ? uiBefore.selected.slice() : []
    const outcome = await applyOps([{ kind: OP.SKILL_BULK, names: list, enabled }], { targets: ['bulk:skills'], suppressNotice: true, kind: 'skill.bulk' })
    if (!outcome.ok) {
      patchUi({ bulkConfirm: null })
      const error = outcome.error
      if (isUnknownOutcome(error)) {
        await resyncAfterUnknown()
        store.setState({ notice: { key: 'error.writeUnknown', tone: 'bad', detail: error?.message, retried: false } })
      } else {
        const spec = writeErrorNotice(error)
        store.setState({ notice: { key: spec.key, tone: spec.tone, params: spec.params, detail: error?.detail, detailCode: error?.detailCode, detailParams: error?.detailParams } })
      }
      return outcome
    }
    const results = Array.isArray(outcome.results) ? outcome.results : []
    const byTarget = new Map()
    results.forEach((result, index) => {
      const name = typeof result?.target === 'string' && result.target !== '' ? result.target : list[index]
      if (name !== undefined) byTarget.set(name, result)
    })
    const processed = new Set()
    for (const target of list) {
      const result = byTarget.get(target)
      if (result !== undefined && (result.status === 'applied' || result.status === 'unchanged')) processed.add(target)
    }
    const appliedEntries = []
    for (const target of list) {
      const result = byTarget.get(target)
      if (result?.status === 'applied') appliedEntries.push({ name: target, enabled: !enabled })
    }
    const notice = buildBulkNotice(byTarget, list, enabled)
    const nextSelected = selectedBefore.filter((name) => !processed.has(name))
    patchUi({ selected: nextSelected, bulkConfirm: null, focusRequest: nextFocus(nextSelected.length === 0 ? (appliedEntries.length > 0 ? 'skn-notice-undo' : 'skn-notice') : 'skn-bulk-disable') })
    if (appliedEntries.length > 0) {
      const token = nextWriteToken()
      store.setState({
        lastWrite: { token, kind: 'skill.bulk', entries: appliedEntries, at: Date.now() },
        notice: { ...notice, undo: { token, labelKey: 'skills.undo' } },
      })
    } else {
      store.setState({ notice })
    }
    return { ok: true, outcome, results }
  }
  async function confirmBulkDisable() {
    const state = store.getState()
    const confirm = state.ui.bulkConfirm
    if (!confirm || !Array.isArray(confirm.names) || confirm.names.length === 0 || pendingLocked()) return { ok: false }
    return runBulk(confirm.names, false)
  }
  async function bulkEnableSelected() {
    const state = store.getState()
    if (pendingLocked()) return { ok: false }
    const selected = Array.isArray(state.ui.selected) ? state.ui.selected : []
    const skills = Array.isArray(state.doc?.skills) ? state.doc.skills : []
    const byName = new Map(skills.map((skill) => [skill.name, skill]))
    const names = selected.filter((name) => byName.get(name)?.enabled === false)
    if (names.length === 0) return { ok: false }
    return runBulk(names, true)
  }
  async function toggleSkill(skill) {
    const name = skill?.name
    if (typeof name !== 'string' || name === '') return { ok: false }
    const state = store.getState()
    if (pendingLocked() || state.pending['skill:' + name] !== undefined) return { ok: false }
    const before = skill.enabled !== false
    const want = !before
    const target = 'skill:' + name
    const outcome = await applyOps([{ kind: OP.SKILL_TOGGLE, name, enabled: want }], { targets: [target], suppressNotice: true, kind: 'skill.toggle' })
    if (!outcome.ok) {
      const error = outcome.error
      if (isUnknownOutcome(error)) {
        await resyncAfterUnknown()
        store.setState({ notice: { key: 'error.writeUnknown', tone: 'bad', detail: error?.message, retried: false } })
      } else {
        const spec = writeErrorNotice(error)
        store.setState({ notice: { key: spec.key, tone: spec.tone, params: spec.params, detail: error?.detail, detailCode: error?.detailCode, detailParams: error?.detailParams } })
      }
      return outcome
    }
    const result = (outcome.results ?? [])[0]
    if (result === undefined) {
      store.setState({ notice: { key: 'error.writeUnknown', tone: 'bad', retried: false } })
      return outcome
    }
    const detail = typeof result.detail === 'string' ? result.detail : undefined
    const detailCode = typeof result.detailCode === 'string' ? result.detailCode : undefined
    const detailParams = result.detailParams && typeof result.detailParams === 'object' ? result.detailParams : undefined
    if (result.status === 'applied') {
      const doc = store.getState().doc
      const row = (doc?.skills ?? []).find((entry) => entry?.name === name)
      if (want === false && result.ok === false) {
        const provider = row?.shadowedBy ?? row?.provider ?? '?'
        store.setState({ notice: { key: 'skills.uneffectiveNotice', tone: 'warn', params: { name, provider }, detail, detailCode, detailParams, retried: outcome.retried === true } })
      } else {
        store.setState({ notice: { key: want ? 'skills.toggledOn' : 'skills.toggledOff', tone: 'ok', params: { name }, detail, detailCode, detailParams, retried: outcome.retried === true } })
      }
      const token = nextWriteToken()
      store.setState({
        lastWrite: { token, kind: 'skill.toggle', entries: [{ name, enabled: before }], at: Date.now() },
      })
      store.setState((prev) => ({ notice: prev.notice ? { ...prev.notice, undo: { token, labelKey: 'skills.undo' } } : prev.notice }))
    } else if (result.status === 'unchanged') {
      store.setState({ notice: { key: want ? 'skills.toggledOn' : 'skills.toggledOff', tone: 'ok', params: { name }, detail, detailCode, detailParams, retried: outcome.retried === true } })
    } else {
      store.setState({ notice: { key: 'status.refused', tone: 'bad', name, detail, detailCode, detailParams } })
    }
    return outcome
  }
  async function undoLastAction() {
    const state = store.getState()
    const last = state.lastWrite
    if (!last) return { ok: false }
    if (state.pending['undo'] !== undefined) return { ok: false }
    let ops = []
    if (last.kind === 'skill.toggle') {
      ops = (last.entries ?? []).map((entry) => ({ kind: OP.SKILL_TOGGLE, name: entry.name, enabled: entry.enabled === true }))
    } else if (last.kind === 'skill.bulk') {
      const entries = Array.isArray(last.entries) ? last.entries : []
      const on = entries.filter((entry) => entry.enabled === true).map((entry) => entry.name)
      const off = entries.filter((entry) => entry.enabled === false).map((entry) => entry.name)
      if (on.length > 0) ops.push({ kind: OP.SKILL_BULK, names: on, enabled: true })
      if (off.length > 0) ops.push({ kind: OP.SKILL_BULK, names: off, enabled: false })
    } else if (last.kind === 'roots') {
      ops = [{ kind: OP.CONFIG_SET, key: 'roots', value: Array.isArray(last.roots) ? last.roots.slice() : [] }]
    }
    if (ops.length === 0) return { ok: false }
    const outcome = await applyOps(ops, { targets: ['undo'], keepLastWrite: true, keepNotice: true, suppressNotice: true, kind: 'undo' })
    const results = Array.isArray(outcome.results) ? outcome.results : []
    const refused = results.find((result) => result?.status === 'refused')
    if (outcome.ok && refused === undefined) {
      patchUi({ focusRequest: nextFocus('skn-notice') })
      store.setState({ lastWrite: null, notice: { key: 'skills.undone', tone: 'ok' } })
      return outcome
    }
    const error = outcome.error
    if (outcome.ok === false && isUnknownOutcome(error)) await resyncAfterUnknown()
    const detail = refused?.detail ?? error?.detail ?? error?.message
    const detailCode = refused?.detailCode ?? error?.detailCode ?? error?.body?.results?.[0]?.detailCode
    const detailParams = refused?.detailParams ?? error?.detailParams ?? error?.body?.results?.[0]?.detailParams
    store.setState({
      notice: {
        key: 'skills.undoFailed',
        tone: 'bad',
        params: { reason: '' },
        detail,
        detailCode,
        detailParams,
        undo: { token: last.token, labelKey: 'skills.undo' },
        retried: outcome.retried === true,
      },
    })
    return outcome.ok ? { ...outcome, ok: false, refused } : outcome
  }

  // ── config fields / entryMode / roots draft ─────────────────────────────
  async function setConfig(key, value) {
    const doc = store.getState().doc
    if (value !== undefined && doc?.config && JSON.stringify(doc.config[key]) === JSON.stringify(value)) {
      return { ok: true, unchanged: true, results: [] }
    }
    const target = 'config:' + key
    const ops = value === undefined ? [{ kind: OP.CONFIG_UNSET, key }] : [{ kind: OP.CONFIG_SET, key, value }]
    const outcome = await applyOps(ops, { targets: [target], suppressNotice: true, kind: 'config' })
    if (!outcome.ok) {
      const error = outcome.error
      const spec = writeErrorNotice(error)
      const fieldError = { key: spec.key, params: spec.params, detail: error?.detail, detailCode: error?.detailCode, detailParams: error?.detailParams }
      patchUi({ configErrors: { ...store.getState().ui.configErrors, [key]: fieldError } })
      if (isUnknownOutcome(error)) {
        await resyncAfterUnknown()
        store.setState({ notice: { key: 'error.writeUnknown', tone: 'bad', detail: error?.message, retried: false } })
      } else {
        store.setState({ notice: noticeFromError(error, 'write') })
      }
      return outcome
    }
    const first = (outcome.results ?? [])[0]
    if (first !== undefined && first.status === 'refused') {
      const fieldError = { key: 'status.refused', params: {}, detail: first.detail, detailCode: first.detailCode, detailParams: first.detailParams }
      patchUi({ configErrors: { ...store.getState().ui.configErrors, [key]: fieldError } })
      store.setState({ notice: { key: 'error.write', tone: 'bad', params: { reason: typeof first.detail === 'string' ? first.detail : '' }, detail: first.detail, detailCode: first.detailCode, detailParams: first.detailParams } })
      return { ok: false, outcome, results: outcome.results }
    }
    const nextErrors = { ...store.getState().ui.configErrors }
    delete nextErrors[key]
    patchUi({ configErrors: nextErrors })
    return outcome
  }
  async function resetConfig(key) {
    if (key === 'roots') return { ok: false }
    return setConfig(key, undefined)
  }
  async function setEntryMode(value) { return setConfig('entryMode', value) }

  function beginRootsDraft() {
    const ui = store.getState().ui
    if (ui.rootsDraft !== null && typeof ui.rootsDraft === 'object') return ui.rootsDraft
    const current = Array.isArray(store.getState().doc?.config?.roots) ? store.getState().doc.config.roots.slice() : []
    const draft = { baseline: current.slice(), roots: current.slice(), error: null }
    patchUi({ rootsDraft: draft })
    return draft
  }
  function setRootsDraft(roots) {
    const ui = store.getState().ui
    const currentRoots = Array.isArray(store.getState().doc?.config?.roots) ? store.getState().doc.config.roots.slice() : []
    const base = ui.rootsDraft ?? { baseline: currentRoots.slice(), roots: currentRoots.slice(), error: null }
    const next = { ...base, roots: Array.isArray(roots) ? roots.slice() : [], error: null }
    if (!Array.isArray(base.baseline)) next.baseline = currentRoots.slice()
    patchUi({ rootsDraft: next })
    return next
  }
  function rootsDraftNow() {
    const st = store.getState()
    const info = rootsDraftState(st.ui, st.doc)
    return { info, draft: st.ui.rootsDraft }
  }
  function addRoot(path) {
    const { info } = rootsDraftNow()
    const errorKey = validateSourcePath(path, info.draftRoots)
    if (errorKey !== undefined) return { ok: false, errorKey }
    setRootsDraft([...info.draftRoots, String(path ?? '').trim()])
    return { ok: true }
  }
  function removeRoot(target) {
    const { info } = rootsDraftNow()
    const index = typeof target === 'number' ? target : info.draftRoots.indexOf(target)
    if (info.draftRoots.length <= 1) return { ok: false, errorKey: 'sources.error.last' }
    if (index < 0 || index >= info.draftRoots.length) return { ok: false }
    setRootsDraft(info.draftRoots.filter((_, at) => at !== index))
    return { ok: true }
  }
  function moveRoot(target, direction) {
    const { info } = rootsDraftNow()
    const index = typeof target === 'number' ? target : info.draftRoots.indexOf(target)
    const delta = direction === 'up' ? -1 : direction === 'down' ? 1 : 0
    if (delta === 0 || index < 0) return { ok: false }
    const next = moveRootList(info.draftRoots, index, delta)
    if (next === info.draftRoots) return { ok: false }
    setRootsDraft(next)
    return { ok: true }
  }
  function resetRootsDraft() { patchUi({ rootsDraft: null }) }
  function reloadRootsDraft() { patchUi({ rootsDraft: null, focusRequest: nextFocus('skn-source-add-input') }) }
  function keepRootsDraft() {
    const { info, draft } = rootsDraftNow()
    if (!draft) return
    patchUi({ rootsDraft: { ...draft, baseline: info.currentRoots.slice(), error: draft.error ?? null } })
  }
  async function saveRootsDraft() {
    const st = store.getState()
    const info = rootsDraftState(st.ui, st.doc)
    if (!info.present || !info.dirty || !info.valid) return { ok: false, reason: 'invalid' }
    if (st.pending['roots'] !== undefined) return { ok: false }
    const previousRoots = info.currentRoots.slice()
    const nextRoots = info.draftRoots.slice()
    const outcome = await applyOps([{ kind: OP.CONFIG_SET, key: 'roots', value: nextRoots }], { targets: ['roots'], suppressNotice: true, kind: 'roots' })
    const currentDraft = store.getState().ui.rootsDraft
    const draftBase = currentDraft ?? { baseline: previousRoots.slice(), roots: nextRoots.slice(), error: null }
    if (!outcome.ok) {
      const error = outcome.error
      const failure = { key: 'sources.saveFailed', params: { reason: '' }, detail: error?.detail ?? error?.message, detailCode: error?.detailCode, detailParams: error?.detailParams, errorKey: error?.kind === 'network' ? 'error.writeUnknown' : undefined }
      patchUi({ rootsDraft: { ...draftBase, error: failure }, focusRequest: nextFocus('skn-sources-error') })
      if (isUnknownOutcome(error)) await resyncAfterUnknown()
      return outcome
    }
    const first = (outcome.results ?? [])[0]
    if (first !== undefined && first.status === 'refused') {
      const failure = { key: 'sources.saveFailed', params: { reason: '' }, detail: first.detail, detailCode: first.detailCode, detailParams: first.detailParams }
      patchUi({ rootsDraft: { ...draftBase, error: failure }, focusRequest: nextFocus('skn-sources-error') })
      return { ok: false, outcome, results: outcome.results }
    }
    const token = nextWriteToken()
    patchUi({ rootsDraft: null, configErrors: {}, focusRequest: nextFocus('skn-sources') })
    store.setState({
      lastWrite: { token, kind: 'roots', roots: previousRoots, entries: [], at: Date.now() },
      notice: { key: 'sources.saved', tone: 'ok', undo: { token, labelKey: 'skills.undo' } },
    })
    return outcome
  }

  // ── settings mode / conflict view / quick fix ───────────────────────────
  function openSettings(focus) {
    const ui = store.getState().ui
    const returnPage = ui.settingsOpen === true && ui.settingsReturnPage !== null ? ui.settingsReturnPage : (ui.activePage ?? 'skills')
    const patch = {
      settingsOpen: true,
      settingsReturnPage: returnPage,
      settingsFocus: focus ?? null,
      selected: [],
      bulkConfirm: null,
      conflictMovePreview: null,
      conflictFixError: null,
    }
    if (focus === undefined || focus === null) patch.focusRequest = nextFocus('skn-settings-back')
    patchUi(patch)
  }
  function closeSettings() {
    const st = store.getState()
    const info = rootsDraftState(st.ui, st.doc)
    const patch = { settingsOpen: false, settingsFocus: null, focusRequest: nextFocus('skn-settings-trigger') }
    patchUi(patch)
    if (info.present && info.dirty) {
      // Leaving settings with a dirty draft is not an undoable write; never
      // attach the previous write token here or Undo would roll back that write.
      store.setState({ notice: { key: 'sources.draftKept', tone: 'warn' }, lastWrite: null })
    }
  }
  function leavingDirtyDraft(st) {
    if (st.ui.settingsOpen !== true) return false
    const info = rootsDraftState(st.ui, st.doc)
    return info.present && info.dirty
  }
  function openConflicts(name) {
    const st = store.getState()
    const draftKept = leavingDirtyDraft(st)
    patchUi({
      settingsOpen: false,
      settingsFocus: null,
      activePage: 'skills',
      subnav: 'conflicts',
      conflictHighlight: typeof name === 'string' && name !== '' ? name : null,
      conflictMovePreview: null,
      conflictFixError: null,
    })
    if (draftKept) store.setState({ notice: { key: 'sources.draftKept', tone: 'warn' }, lastWrite: null })
  }
  function openIneffective() {
    const st = store.getState()
    const draftKept = leavingDirtyDraft(st)
    patchUi({
      settingsOpen: false,
      settingsFocus: null,
      activePage: 'skills',
      subnav: 'skills',
      statusFilter: 'ineffective',
      conflictMovePreview: null,
      conflictFixError: null,
      focusRequest: nextFocus('skn-status-ineffective'),
    })
    if (draftKept) store.setState({ notice: { key: 'sources.draftKept', tone: 'warn' }, lastWrite: null })
  }
  function viewConflicts(skillName) {
    patchUi({ activePage: 'skills', subnav: 'conflicts', conflictHighlight: skillName ?? null, conflictMovePreview: null, conflictFixError: null })
  }
  function adjustRoots() { openSettings('roots') }
  function adjustPolicy() { openSettings('duplicatePolicy') }
  function viewConflictMove(root, name) {
    const state = store.getState()
    const doc = state.doc
    if (doc?.writable === false) return { ok: false, reasonKey: 'readOnlyDetail' }
    const conflict = (doc?.conflicts ?? []).find((entry) => entry?.name === name)
    if (!conflict) return { ok: false }
    const config = { ...(doc?.config ?? {}), roots: Array.isArray(doc?.config?.roots) ? doc.config.roots : [] }
    const snapshot = conflictQuickFix(conflict, { config, conflicts: doc?.conflicts ?? [], roots: config.roots })
    const loser = snapshot.losers.find((entry) => entry.root === root)
    if (!loser || loser.eligible !== true) return { ok: false, reasonKey: loser?.reasonKey ?? snapshot.reasonKey }
    const preview = {
      name,
      root,
      nextRoots: loser.nextRoots,
      newWinnerPath: loser.newWinnerPath,
      affected: loser.affected,
      openedFromId: 'skn-conflict-use-' + safeToken(name) + '-' + safeToken(root),
    }
    patchUi({ conflictMovePreview: preview, conflictFixError: null, focusRequest: nextFocus('skn-conflict-cancel') })
    return { ok: true, preview }
  }
  function cancelConflictMove() {
    const preview = store.getState().ui.conflictMovePreview
    const id = preview?.openedFromId
    patchUi({ conflictMovePreview: null, conflictFixError: null, ...(id ? { focusRequest: nextFocus(id) } : {}) })
  }
  async function confirmConflictMove() {
    const st = store.getState()
    const preview = st.ui.conflictMovePreview
    if (!preview || pendingLocked() || st.pending['roots'] !== undefined) return { ok: false }
    const doc = st.doc
    if (doc?.writable === false) return { ok: false, reasonKey: 'readOnlyDetail' }
    const conflict = (doc?.conflicts ?? []).find((entry) => entry?.name === preview.name)
    const config = { ...(doc?.config ?? {}), roots: Array.isArray(doc?.config?.roots) ? doc.config.roots : [] }
    const snapshot = conflict ? conflictQuickFix(conflict, { config, conflicts: doc?.conflicts ?? [], roots: config.roots }) : undefined
    const loser = snapshot?.losers.find((entry) => entry.root === preview.root)
    if (!conflict || !loser || loser.eligible !== true) {
      patchUi({ conflictFixError: { name: preview.name, key: 'conflicts.externalHint', params: {} }, focusRequest: nextFocus('skn-conflict-error') })
      return { ok: false }
    }
    const previousRoots = config.roots.slice()
    const nextRoots = loser.nextRoots
    const outcome = await applyOps([{ kind: OP.CONFIG_SET, key: 'roots', value: nextRoots }], { targets: ['roots'], suppressNotice: true, kind: 'roots' })
    if (!outcome.ok) {
      const error = outcome.error
      const failure = { name: preview.name, key: 'conflicts.error', params: { reason: '' }, detail: error?.detail ?? error?.message, detailCode: error?.detailCode, detailParams: error?.detailParams }
      patchUi({ conflictFixError: failure, focusRequest: nextFocus('skn-conflict-error') })
      if (isUnknownOutcome(error)) await resyncAfterUnknown()
      return outcome
    }
    const first = (outcome.results ?? [])[0]
    if (first !== undefined && first.status === 'refused') {
      const failure = { name: preview.name, key: 'conflicts.error', params: { reason: '' }, detail: first.detail, detailCode: first.detailCode, detailParams: first.detailParams }
      patchUi({ conflictFixError: failure, focusRequest: nextFocus('skn-conflict-error') })
      return { ok: false, outcome, results: outcome.results }
    }
    const token = nextWriteToken()
    const rootLabel = shortRootLabel(preview.root)
    patchUi({ conflictMovePreview: null, conflictFixError: null, focusRequest: nextFocus('skn-notice-undo') })
    store.setState({
      lastWrite: { token, kind: 'roots', roots: previousRoots, entries: [], at: Date.now() },
      notice: { key: 'conflicts.applied', tone: 'ok', params: { root: rootLabel }, undo: { token, labelKey: 'skills.undo' } },
    })
    return outcome
  }

  // ── existing MCP actions (behaviour kept; footer entry card moved) ────────
  async function toggleServer(server) {
    const target = 'server:' + server.serverName
    return applyOps([{ kind: OP.MCP_TOGGLE, serverName: server.serverName, enabled: server.enabled === false }], {
      targets: [target], noticeTarget: server.serverName,
    })
  }
  async function reregisterServer(server) {
    const target = 'server:' + server.serverName
    return applyOps([{ kind: OP.MCP_REREGISTER, serverName: server.serverName }], { targets: [target], noticeTarget: server.serverName })
  }
  async function removeServer(server) {
    const target = 'server:' + server.serverName
    const outcome = await applyOps([{ kind: OP.MCP_REMOVE, serverName: server.serverName }], {
      targets: [target], noticeTarget: server.serverName, uiBefore: { confirmRemove: null },
    })
    if (outcome.ok) {
      const servers = store.getState().doc?.mcp?.servers ?? []
      patchUi({ focusRequest: nextFocus(servers.length > 0 ? 'skn-mcp-list' : 'skn-add-server-trigger') })
    } else {
      patchUi({ focusRequest: nextFocus(serverRemoveId(server.serverName)) })
    }
    return outcome
  }
  function formErrorFromResult(result) {
    if (result === undefined) return { key: 'mcp.error.generic', detail: undefined, detailCode: undefined, detailParams: undefined }
    return {
      key: 'status.refused',
      detail: typeof result.detail === 'string' ? result.detail : undefined,
      detailCode: typeof result.detailCode === 'string' ? result.detailCode : undefined,
      detailParams: result.detailParams && typeof result.detailParams === 'object' ? result.detailParams : undefined,
      target: result.target,
    }
  }
  async function addServer(serverName, config, note) {
    const target = 'form:add'
    store.setState({ formError: undefined })
    const outcome = await applyOps([{ kind: OP.MCP_ADD, serverName, config, note, enabled: true }], {
      targets: [target], noticeTarget: serverName,
      onResult: (resultOutcome, results) => {
        if (resultOutcome === undefined) return
        const first = results[0]
        if (first !== undefined && !isPersistedResult(first)) {
          store.setState({ formError: formErrorFromResult(first) })
        } else if (first !== undefined) {
          patchUi({ addingServer: false, newServerName: '', advancedOpen: false, formError: undefined, focusRequest: nextFocus('skn-add-server-trigger') })
          store.setState({ formError: undefined })
        }
      },
    })
    if (!outcome.ok) {
      store.setState((prev) => ({
        formError: {
          key: errorNotice(outcome.error, 'write').key,
          params: errorNotice(outcome.error, 'write').params,
          detail: outcome.error?.detail, detailCode: outcome.error?.detailCode, detailParams: outcome.error?.detailParams,
        },
      }))
    }
    return outcome
  }
  async function configureServer(server, config, note) {
    const target = 'form:edit'
    store.setState({ formError: undefined })
    const outcome = await applyOps([{ kind: OP.MCP_CONFIGURE, serverName: server.serverName, config, note }], {
      targets: [target], noticeTarget: server.serverName,
      onResult: (resultOutcome, results) => {
        if (resultOutcome === undefined) return
        const first = results[0]
        if (first !== undefined && !isPersistedResult(first)) {
          store.setState({ formError: formErrorFromResult(first) })
        } else if (first !== undefined) {
          patchUi({ editingServer: null, advancedOpen: false, focusRequest: nextFocus(serverEditId(server.serverName)) })
          store.setState({ formError: undefined })
        }
      },
    })
    if (!outcome.ok) {
      const spec = errorNotice(outcome.error, 'write')
      store.setState({ formError: { key: spec.key, params: spec.params, detail: outcome.error?.detail, detailCode: outcome.error?.detailCode, detailParams: outcome.error?.detailParams } })
    }
    return outcome
  }
  async function submitImport() {
    const ui = store.getState().ui
    const target = 'form:import'
    store.setState({ formError: undefined })
    const outcome = await applyOps([{ kind: OP.MCP_IMPORT, json: ui.importText, name: ui.importName.trim(), note: ui.importNote }], {
      targets: [target], noticeTarget: ui.importName.trim(),
      onResult: (resultOutcome, results) => {
        if (resultOutcome === undefined) return
        patchUi({ importReport: results })
        const persisted = results.some((item) => isPersistedResult(item))
        if (persisted) {
          patchUi({ importOpen: false, importText: '', importName: '', importNote: '', advancedOpen: false, importReport: results, focusRequest: nextFocus('skn-import-trigger') })
          store.setState({ formError: undefined })
        } else {
          const first = results[0]
          store.setState({ formError: formErrorFromResult(first) })
        }
      },
    })
    if (!outcome.ok) {
      const spec = errorNotice(outcome.error, 'write')
      store.setState({ formError: { key: spec.key, params: spec.params, detail: outcome.error?.detail, detailCode: outcome.error?.detailCode, detailParams: outcome.error?.detailParams } })
    }
    return outcome
  }
  function closeImport({ restoreFocus = true } = {}) {
    patchUi({ importOpen: false, importText: '', importName: '', importNote: '', importReport: [], advancedOpen: false, ...(restoreFocus ? { focusRequest: nextFocus('skn-import-trigger') } : {}) })
    store.setState({ formError: undefined })
  }

  async function copyValue(text, kind) {
    const ok = await copyToClipboard(text)
    store.setState({ notice: { key: ok ? 'common.copied' : 'common.copyFailed', tone: ok ? 'ok' : 'bad', ...(kind === undefined ? {} : { name: String(kind) }) } })
    return ok
  }

  function shouldQuietRefresh() {
    const state = store.getState()
    if (state.doc === undefined) return false
    if (state.refreshing) return false
    if (Object.keys(state.pending).length > 0) return false
    const ui = state.ui
    const openForms = (ui.addingServer ? 1 : 0) + (ui.editingServer ? 1 : 0) + (ui.importOpen ? 1 : 0) + (ui.confirmRemove ? 1 : 0) + (ui.bulkConfirm ? 1 : 0) + (ui.conflictMovePreview ? 1 : 0) + (ui.alertsOpen === true ? 1 : 0) + (ui.filtersOpen === true ? 1 : 0)
    let visible = true
    try { if (typeof document !== 'undefined' && document.visibilityState === 'hidden') visible = false } catch {}
    if (!visible) return false
    if (openForms > 0) return false
    return Date.now() - state.lastLoadedAt > 10000
  }
  function quietRefresh() {
    if (!shouldQuietRefresh()) return Promise.resolve(undefined)
    return refresh().then((state) => {
      if (state === undefined && !disposed) store.setState({ stale: true })
      return state
    })
  }
  function dispose() {
    disposed = true
    try { controller?.abort() } catch {}
  }

  return {
    load, refresh, quietRefresh, shouldQuietRefresh, dispose,
    applyOps, toggleSkill, setConfig, resetConfig, setEntryMode, toggleServer, reregisterServer, removeServer,
    addServer, configureServer, submitImport, closeImport,
    setSkillsScope, setQuery, setStatus, setCategory, setRoot, resetFilters, setLimit, showMore, toggleExpand,
    openAlerts, closeAlerts, toggleAlerts, openFilters, closeFilters, toggleFilters,
    selectSkill, selectAllFiltered, clearSelection, requestBulkDisable, cancelBulkConfirm, confirmBulkDisable, bulkEnableSelected,
    undoLastAction, dismissNotice,
    openSettings, closeSettings, openConflicts, openIneffective, viewConflicts, adjustRoots, adjustPolicy,
    beginRootsDraft, setRootsDraft, addRoot, removeRoot, moveRoot, resetRootsDraft, saveRootsDraft, reloadRootsDraft, keepRootsDraft,
    viewConflictMove, cancelConflictMove, confirmConflictMove,
    copyValue, requestFocus, cancelRemoveConfirm, serverRemoveId, serverEditId,
    setUi: patchUi, setNotice, clearFormError: () => store.setState({ formError: undefined }),
    hasPending,
  }
}
