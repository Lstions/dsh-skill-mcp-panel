import react from 'react'
import { h, safeToken } from '../dom.js'
import { createRuntime } from '../runtime.js'
import { ErrorBoundary } from './ErrorBoundary.js'
import { NoticeBar } from './NoticeBar.js'
import { WorkbenchChrome } from './chrome/WorkbenchChrome.js'
import { SkillsView } from './skills/SkillsView.js'
import { SettingsView } from './settings/SettingsView.js'
import { McpPage } from './McpPage.js'
import { EmptyState, Skeleton } from './atoms.js'
import { deriveSkillsView, isOurs, pageDirectory, rootsDraftState } from '../store/selectors.js'

function isEditableTarget(target) {
  if (target === undefined || target === null) return false
  try {
    const tag = String(target.tagName ?? '').toLowerCase()
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return true
    if (target.isContentEditable === true) return true
    if (typeof target.closest === 'function' && target.closest('[contenteditable="true"]')) return true
  } catch {}
  return false
}

function hasOverlay(ui) {
  if (ui === undefined || ui === null) return false
  if (ui.bulkConfirm !== null && ui.bulkConfirm !== undefined) return true
  if (ui.conflictMovePreview !== null && ui.conflictMovePreview !== undefined) return true
  if (ui.addingServer === true || ui.importOpen === true) return true
  if (ui.editingServer !== null && ui.editingServer !== undefined && ui.editingServer !== false && ui.editingServer !== '') return true
  if (ui.confirmRemove !== null && ui.confirmRemove !== undefined) return true
  if (ui.alertsOpen === true || ui.filtersOpen === true) return true
  return false
}

function focusVisibleSearch(rootNode) {
  if (!rootNode || typeof rootNode.querySelectorAll !== 'function') return false
  let inputs = []
  try { inputs = Array.from(rootNode.querySelectorAll('input[type="search"]')) } catch { inputs = [] }
  const visible = inputs.find((el) => {
    try {
      if (el.closest && el.closest('[hidden]')) return false
      if (el.offsetParent === null && typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
        const style = window.getComputedStyle(el)
        if (style && style.display === 'none') return false
      }
      return true
    } catch { return true }
  })
  if (visible && typeof visible.focus === 'function') { visible.focus(); return true }
  return false
}

function surfaceClass(surface, detailBundle) {
  if (surface === 'panel') return 'skn_page skn_pagePanel'
  if (surface === 'tab') return 'skn_page skn_pageTab'
  if (surface === 'detail') return detailBundle ? 'skn_page skn_pageDetail' : 'skn_page skn_pageRowDetail'
  return 'skn_page skn_pageSettings'
}

export function PanelPage(props) {
  const { t, surface, subject, fetchImpl, onState } = props
  const runtimeBox = react.useMemo(() => {
    const local = fetchImpl !== undefined || props.runtime === undefined
    const runtime = local ? createRuntime({ fetchImpl, onState }) : props.runtime
    return { runtime, local }
  }, [])
  const runtime = runtimeBox.runtime
  const actions = runtime.actions
  const state = react.useSyncExternalStore(runtime.store.subscribe, runtime.store.getState, runtime.store.getState)
  react.useEffect(() => {
    if (runtime.store.getState().doc === undefined && runtime.store.getState().loading === true) actions.load()
    return () => { if (runtimeBox.local) runtime.dispose?.() }
  }, [])
  react.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined
    const onFocus = () => { actions.quietRefresh() }
    const onVisibility = () => {
      try { if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return } catch {}
      actions.quietRefresh()
    }
    window.addEventListener('focus', onFocus)
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('focus', onFocus)
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])
  const rootRef = react.useRef(undefined)
  const errorRef = react.useRef(undefined)
  react.useEffect(() => {
    const req = state.ui?.focusRequest
    if (!req || typeof req.id !== 'string' || req.id === '') return
    try {
      if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return
      const node = document.getElementById(req.id)
      if (node && typeof node.focus === 'function') node.focus()
    } catch {}
  }, [state.ui?.focusRequest?.token])
  react.useEffect(() => {
    if (state.error === undefined) return
    if (errorRef.current && typeof errorRef.current.focus === 'function') errorRef.current.focus()
  }, [state.error])

  const detailBundle = surface === 'detail' && subject?.kind === 'bundle'
  const pageClass = surfaceClass(surface, detailBundle)
  const ui = state.ui
  const doc = state.doc
  const writable = doc === undefined ? true : doc.writable !== false
  const settingsDirty = doc !== undefined && rootsDraftState(ui, doc).dirty
  react.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined
    if (settingsDirty !== true) return undefined
    const onBeforeUnload = (event) => {
      try { event.preventDefault() } catch {}
      try { event.returnValue = '' } catch {}
      return ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => { try { window.removeEventListener('beforeunload', onBeforeUnload) } catch {} }
  }, [settingsDirty])

  react.useEffect(() => {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return undefined
    const onKey = (event) => {
      if (!event || event.defaultPrevented) return
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return
      if (isEditableTarget(event.target)) return
      if (ui.settingsOpen === true || hasOverlay(ui)) return
      const rootNode = rootRef.current
      if (!rootNode) return
      try {
        if (typeof rootNode.getClientRects === 'function' && rootNode.getClientRects().length === 0) return
        const target = event.target
        const inRoot = target === rootNode || (typeof rootNode.contains === 'function' && rootNode.contains(target))
        const onBody = target === document.body || target === document.documentElement
        if (!inRoot && !onBody) return
      } catch { return }
      if (focusVisibleSearch(rootNode)) event.preventDefault?.()
    }
    document.addEventListener('keydown', onKey)
    return () => { if (typeof document.removeEventListener === 'function') document.removeEventListener('keydown', onKey) }
  }, [ui.settingsOpen, ui.bulkConfirm, ui.conflictMovePreview, ui.addingServer, ui.editingServer, ui.importOpen, ui.confirmRemove, ui.alertsOpen, ui.filtersOpen, ui.activePage, ui.subnav])

  if (subject !== undefined && !isOurs(subject)) return null

  const rootAttrs = {
    ref: rootRef,
    className: pageClass,
    'data-skn-root': 'true',
    'data-skn-surface': surface,
    'data-skn-state': doc === undefined ? (state.error !== undefined ? 'error' : 'loading') : 'ready',
    'aria-describedby': 'skn-page-subtitle',
    ...(ui.settingsOpen === true ? { 'data-skn-settings-mode': 'true' } : {}),
    onKeyDown: (event) => {
      if (!event || event.defaultPrevented) return
      if (event.key === 'Escape') {
        if (ui.bulkConfirm !== null && ui.bulkConfirm !== undefined) { event.preventDefault?.(); actions.cancelBulkConfirm(); return }
        if (ui.conflictMovePreview !== null && ui.conflictMovePreview !== undefined) { event.preventDefault?.(); actions.cancelConflictMove(); return }
        if (ui.alertsOpen === true) { event.preventDefault?.(); actions.closeAlerts(); return }
        if (ui.filtersOpen === true) { event.preventDefault?.(); actions.closeFilters(); return }
        if (ui.addingServer === true) {
          event.preventDefault?.()
          actions.setUi({ addingServer: false, newServerName: '', advancedOpen: false, formError: undefined })
          actions.clearFormError()
          actions.requestFocus('skn-add-server-trigger')
          return
        }
        const editing = typeof ui.editingServer === 'string' && ui.editingServer !== '' ? ui.editingServer : undefined
        if (editing !== undefined) {
          event.preventDefault?.()
          actions.setUi({ editingServer: null, advancedOpen: false, formError: undefined })
          actions.clearFormError()
          actions.requestFocus('skn-edit-' + safeToken(editing))
          return
        }
        if (ui.importOpen === true) { event.preventDefault?.(); actions.closeImport(); return }
        if (ui.confirmRemove !== null && ui.confirmRemove !== undefined) { event.preventDefault?.(); actions.cancelRemoveConfirm(); return }
        return
      }
      if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (isEditableTarget(event.target) || ui.settingsOpen === true || hasOverlay(ui)) return
        const rootNode = rootRef.current
        if (!rootNode) return
        if (focusVisibleSearch(rootNode)) event.preventDefault?.()
      }
    },
    ...(doc === undefined ? {} : { 'data-skn-revision': String(doc.revision), 'data-skn-writable': writable ? 'true' : 'false' }),
  }

  const noticeNode = h(NoticeBar, { t, notice: state.notice, lastWrite: state.lastWrite, pending: state.pending, actions })

  const bootChrome = () => h('header', { className: 'skn_chrome skn_chrome-boot', 'data-skn-chrome': 'true' },
    h('div', { className: 'skn_navBand', 'data-skn-nav-band': 'true' },
      h('h1', { className: surface === 'panel' ? 'skn_pageTitle skn_chromeTitle' : 'skn_srOnly skn_chromeTitleSr' }, t('page.title')),
      h('p', { id: 'skn-page-subtitle', className: 'skn_srOnly' }, t('page.subtitle')),
      h('span', { className: 'skn_chromeSpacer', 'aria-hidden': 'true' }),
      h('div', { className: 'skn_headActions' },
        h('button', {
          type: 'button',
          className: 'skn_button skn_buttonSmall skn_refresh',
          'aria-label': t('page.refresh'),
          'aria-busy': state.refreshing === true ? true : undefined,
          onClick: () => actions.refresh(),
        }, state.refreshing === true ? h('span', { className: 'skn_spinner', 'aria-hidden': 'true' }) : null, h('span', { className: 'skn_btnLabel' }, t('page.refresh'))),
      ),
    ),
  )

  if (doc === undefined && state.error !== undefined) {
    const error = state.error
    const reason = error?.reason ?? error?.message ?? String(error)
    return h('div', rootAttrs,
      noticeNode,
      bootChrome(),
      h(ErrorBoundary, { t },
        h('div', { className: 'skn_errorCard', role: 'alert', tabIndex: -1, ref: errorRef, 'data-skn-error': error?.kind ?? 'load' },
          h('h3', { className: 'skn_sectionTitle' }, t('error.loadTitle')),
          h('p', { className: 'skn_error' }, t('error.loadDetail', { reason })),
          error?.kind === 'version' ? h('p', { className: 'skn_hint' }, t('error.version', { version: String(error?.body?.version ?? '?') })) : null,
          error?.kind === 'network' ? h('p', { className: 'skn_hint' }, t('error.network')) : null,
          h('p', { className: 'skn_hint' }, t('error.technical')),
          h('code', { className: 'skn_code' }, String(error?.message ?? reason)),
          h('button', { type: 'button', className: 'skn_button skn_buttonPrimary', onClick: () => actions.load() }, t('error.retry')),
        ),
      ),
    )
  }

  if (doc === undefined) {
    return h('div', rootAttrs,
      noticeNode,
      bootChrome(),
      h('span', { className: 'skn_srOnly', role: 'status' }, t('page.loading')),
      h('div', { 'aria-busy': true }, h(Skeleton, { rows: 4 })),
    )
  }

  const pages = pageDirectory(doc)
  const currentPage = pages.some((page) => page?.id === ui.activePage) ? ui.activePage : pages[0]?.id
  const subnav = ui.subnav === 'conflicts' ? 'conflicts' : 'skills'
  const backTarget = ui.settingsReturnPage ?? ui.activePage ?? 'skills'
  const backLabel = backTarget === 'mcp' ? t('settings.backToMcp') : t('settings.backToSkills')
  const skillsView = doc !== undefined && ui.settingsOpen !== true && currentPage === 'skills' && subnav === 'skills' ? deriveSkillsView(doc, ui, t) : undefined
  const chrome = h(WorkbenchChrome, {
    t, doc, ui, actions, pending: state.pending, surface, pages, currentPage, subnav, view: skillsView,
    settingsOpen: ui.settingsOpen === true,
    backLabel, settingsDirty, refreshing: state.refreshing === true,
  })

  let content
  if (ui.settingsOpen === true) {
    content = h(SettingsView, { t, doc, ui, actions, pending: state.pending })
  } else if (pages.length === 0) {
    content = h(EmptyState, { title: t('page.empty'), hint: t('page.emptyHint') })
  } else {
    const panes = pages.map((page) => {
      const hidden = currentPage !== page.id
      const common = {
        key: page.id,
        role: 'tabpanel',
        id: 'skn-page-panel-' + page.id,
        'aria-labelledby': 'skn-page-tab-' + page.id,
        hidden,
        tabIndex: -1,
        className: 'skn_pane',
        'data-skn-page': page.id,
      }
      if (page.id === 'skills') return h('div', common, h(SkillsView, { t, doc, ui, actions, pending: state.pending, view: skillsView }))
      if (page.id === 'mcp') return h('div', common, h(McpPage, { t, doc, ui, actions, pending: state.pending, formError: state.formError }))
      return h('div', common,
        h(EmptyState, { title: t('page.unknown', { id: String(page.id) }) },
          pages.length > 1 ? h('button', { type: 'button', className: 'skn_button skn_buttonSmall', onClick: () => actions.setUi({ activePage: pages[0].id }) }, t('page.skills')) : null,
        ),
      )
    })
    content = h('div', { className: 'skn_content skn_workbench' }, h('div', { className: 'skn_panes' }, panes))
  }

  const refreshError = state.refreshError
  const banners = []
  if (writable === false) banners.push(h('p', { key: 'readonly', className: 'skn_banner skn_bannerWarn', role: 'status' }, t('readOnly') + ' ' + t('readOnlyDetail')))
  if (refreshError !== undefined) banners.push(h('div', { key: 'refresh-error', className: 'skn_banner skn_bannerBad', role: 'alert' },
    h('span', null, t('error.refreshFailed') + ' ' + (refreshError.reason ?? refreshError.message ?? '')),
    h('button', { type: 'button', className: 'skn_button skn_buttonSmall', onClick: () => actions.refresh() }, t('error.retry')),
  ))
  if (state.stale === true && refreshError === undefined) banners.push(h('p', { key: 'stale', className: 'skn_banner skn_bannerWarn', role: 'status' }, t('error.refreshFailed')))

  return h('div', rootAttrs,
    noticeNode,
    chrome,
    ...banners,
    h(ErrorBoundary, { t }, content),
  )
}
