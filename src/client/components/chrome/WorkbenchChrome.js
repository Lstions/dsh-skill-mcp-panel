import react from 'react'
import { h } from '../../dom.js'
import { deriveSkillsView, skillAlertItems } from '../../store/selectors.js'
import { NavBand } from './NavBand.js'
import { ToolBand } from './ToolBand.js'
import { AlertsPopover } from './AlertsPopover.js'
import { FiltersPanel } from './FiltersPanel.js'

/** Two-row workbench chrome: Row1 nav band + Row2 tool band (context driven). */
export function WorkbenchChrome(props) {
  const { t, doc, ui, actions, pending, surface, pages, currentPage, subnav, settingsOpen, backLabel, settingsDirty, refreshing } = props
  const providedView = props.view
  const context = settingsOpen === true ? 'settings' : currentPage === 'mcp' ? 'mcp' : currentPage === 'skills' ? (subnav === 'conflicts' ? 'conflicts' : 'skills') : 'other'
  const alertItems = context === 'skills' ? skillAlertItems(doc) : []
  const alertTotal = alertItems.reduce((sum, item) => sum + (item.count ?? 1), 0)
  const alertsOpen = context === 'skills' && ui.alertsOpen === true && alertTotal > 0
  const filtersOpen = context === 'skills' && ui.filtersOpen === true
  react.useEffect(() => {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return undefined
    if (!alertsOpen && !filtersOpen) return undefined
    const onDown = (event) => {
      const target = event && event.target
      if (!target || typeof target.closest !== 'function') return
      if (alertsOpen && !target.closest('[data-skn-alerts-popover]') && !target.closest('[data-skn-alert-button]')) actions.closeAlerts(false)
      if (filtersOpen && !target.closest('[data-skn-filters-panel]') && !target.closest('[data-skn-filters-button]')) actions.closeFilters(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => { try { document.removeEventListener('mousedown', onDown) } catch {} }
  }, [alertsOpen, filtersOpen])
  react.useEffect(() => {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return undefined
    if (!filtersOpen) return undefined
    const onKey = (event) => {
      if (!event || event.key !== 'Escape' || event.defaultPrevented) return
      actions.closeFilters()
    }
    document.addEventListener('keydown', onKey)
    return () => { try { document.removeEventListener('keydown', onKey) } catch {} }
  }, [filtersOpen])
  const view = context === 'skills' ? (providedView ?? deriveSkillsView(doc, ui, t)) : undefined
  const statusCounts = view?.counts
  const conflictCount = Array.isArray(doc?.conflicts) ? doc.conflicts.length : 0
  return h('header', { className: 'skn_chrome skn_chrome-' + context, 'data-skn-chrome': 'true' },
    h(NavBand, { t, surface, pages, currentPage, subnav, settingsOpen, backLabel, settingsDirty, refreshing, actions, statusCounts, statusFilter: ui.statusFilter, conflictCount }),
    context !== 'settings' && context !== 'other' ? h(ToolBand, { t, doc, ui, actions, pending, context, alertItems, alertTotal, alertsOpen, filtersOpen, view }) : null,
    alertsOpen ? h(AlertsPopover, { t, items: alertItems, actions }) : null,
    context === 'skills' && filtersOpen ? h(FiltersPanel, { t, doc, ui, actions, view }) : null,
  )
}
