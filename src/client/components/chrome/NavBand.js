import { h, focusElementById } from '../../dom.js'
import { StatusSegmented, skillStatusOptions } from './StatusSegmented.js'

function tabLabel(t, page) {
  const label = t(page.labelKey)
  return typeof label === 'string' && label !== '' && label !== page.labelKey ? label : String(page.id)
}

/** Row 1: page title (panel only; sr-only elsewhere), primary tabs, sub-nav, status segmented, actions. */
export function NavBand(props) {
  const { t, surface, pages, currentPage, subnav, settingsOpen, backLabel, settingsDirty, refreshing, actions, statusCounts, statusFilter, conflictCount } = props
  const refreshButton = h('button', {
    type: 'button',
    className: 'skn_button skn_buttonSmall skn_refresh',
    'aria-label': t('page.refresh'),
    'aria-busy': refreshing === true ? true : undefined,
    onClick: () => actions.refresh(),
  }, refreshing === true ? h('span', { className: 'skn_spinner', 'aria-hidden': 'true' }) : null, h('span', { className: 'skn_btnLabel' }, t('page.refresh')))
  const subtitle = h('p', { id: 'skn-page-subtitle', className: 'skn_srOnly' }, t('page.subtitle'))
  if (settingsOpen === true) {
    return h('div', { className: 'skn_navBand skn_navBandSettings', 'data-skn-nav-band': 'true' },
      h('button', {
        type: 'button',
        id: 'skn-settings-back',
        className: 'skn_button skn_buttonSmall skn_backButton',
        'data-skn-settings-back': 'true',
        onClick: () => actions.closeSettings(),
      }, '← ' + backLabel),
      h('h2', { className: 'skn_pageTitle skn_chromeTitle' }, t('settings.title')),
      subtitle,
      h('span', { className: 'skn_chromeSpacer', 'aria-hidden': 'true' }),
      h('div', { className: 'skn_headActions' }, refreshButton),
    )
  }
  const title = h('h1', { className: surface === 'panel' ? 'skn_pageTitle skn_chromeTitle' : 'skn_srOnly skn_chromeTitleSr' }, t('page.title'))
  const activateTab = (id) => {
    actions.setUi({ activePage: id })
    focusElementById('skn-page-tab-' + id)
  }
  const onTabKeyDown = (event, index) => {
    if (pages.length === 0) return
    let nextIndex = index
    if (event.key === 'ArrowRight') nextIndex = index + 1 < pages.length ? index + 1 : index
    else if (event.key === 'ArrowLeft') nextIndex = index - 1 >= 0 ? index - 1 : index
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = pages.length - 1
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault?.(); activateTab(pages[index]?.id); return }
    else return
    event.preventDefault?.()
    activateTab(pages[nextIndex]?.id)
  }
  const tabs = pages.length > 0 ? h('div', { className: 'skn_primaryTabs', role: 'tablist', 'aria-label': t('page.directory'), 'data-skn-primary-tabs': 'true' },
    ...pages.map((page, index) => h('button', {
      key: page.id,
      type: 'button',
      role: 'tab',
      id: 'skn-page-tab-' + page.id,
      'aria-selected': currentPage === page.id,
      'aria-controls': 'skn-page-panel-' + page.id,
      tabIndex: currentPage === page.id ? 0 : -1,
      className: currentPage === page.id ? 'skn_primaryTab skn_primaryTabActive' : 'skn_primaryTab',
      onClick: () => activateTab(page.id),
      onKeyDown: (event) => onTabKeyDown(event, index),
    }, tabLabel(t, page))),
  ) : null
  const subnavNode = currentPage === 'skills' ? h('nav', { className: 'skn_subnav skn_chromeSubnav', 'aria-label': t('skills.subnav.label'), 'data-skn-subnav': subnav === 'conflicts' ? 'conflicts' : 'skills' },
    h('button', {
      type: 'button',
      className: subnav !== 'conflicts' ? 'skn_subnavButton skn_subnavActive' : 'skn_subnavButton',
      'aria-current': subnav !== 'conflicts' ? 'true' : undefined,
      'data-skn-subnav-item': 'skills',
      onClick: () => actions.setUi({ subnav: 'skills', conflictMovePreview: null, conflictFixError: null }),
    }, t('skills.subnav.list')),
    h('button', {
      type: 'button',
      className: subnav === 'conflicts' ? 'skn_subnavButton skn_subnavActive' : 'skn_subnavButton',
      'aria-current': subnav === 'conflicts' ? 'true' : undefined,
      'data-skn-subnav-item': 'conflicts',
      onClick: () => actions.setUi({ subnav: 'conflicts', conflictMovePreview: null, conflictFixError: null }),
    }, t('skills.subnav.conflicts'), conflictCount > 0 ? h('span', { className: 'skn_subnavCount', 'aria-label': t('conflicts.count', { count: conflictCount }) }, String(conflictCount)) : null),
  ) : null
  const statusNode = currentPage === 'skills' && subnav !== 'conflicts' && statusCounts !== undefined ? h(StatusSegmented, {
    options: skillStatusOptions(t, statusCounts),
    value: statusFilter ?? 'all',
    onChange: actions.setStatus,
    ariaLabelGroup: t('skills.filterStatus'),
    attr: 'data-skn-status',
    idPrefix: 'skn-status-',
    groupAttr: 'data-skn-status-group',
  }) : null
  const settingsLabel = settingsDirty ? t('settings.triggerUnsaved') : t('settings.trigger')
  const settingsButton = h('button', {
    type: 'button',
    id: 'skn-settings-trigger',
    className: 'skn_button skn_buttonSmall skn_settingsTrigger',
    'aria-label': settingsLabel,
    'data-skn-settings-trigger': 'true',
    onClick: () => actions.openSettings(),
  }, h('span', { className: 'skn_btnLabel' }, t('settings.trigger')), settingsDirty ? h('span', { className: 'skn_unsavedDot', 'aria-hidden': 'true' }, '•') : null)
  const divider = (key) => h('span', { key, className: 'skn_chromeDivider', 'aria-hidden': 'true' })
  const children = [title, subtitle]
  if (tabs !== null) {
    if (surface === 'panel') children.push(divider('d1'))
    children.push(tabs)
  }
  if (subnavNode !== null) {
    children.push(divider('d2'))
    children.push(subnavNode)
  }
  if (statusNode !== null) children.push(statusNode)
  children.push(h('span', { key: 'spacer', className: 'skn_chromeSpacer', 'aria-hidden': 'true' }))
  children.push(h('div', { key: 'actions', className: 'skn_headActions' }, settingsButton, refreshButton))
  return h('div', { className: 'skn_navBand', 'data-skn-nav-band': 'true' }, ...children)
}
