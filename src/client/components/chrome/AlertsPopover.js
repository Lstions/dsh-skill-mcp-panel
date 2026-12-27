import { h, focusElementById } from '../../dom.js'

/** Non-modal attention list anchored under the tool band (no focus trap). */
export function AlertsPopover(props) {
  const { t, items, actions } = props
  const count = items.length
  const select = (item) => {
    if (item.target === 'health') actions.openSettings('health')
    else if (item.target === 'roots') actions.openSettings('roots')
    else if (item.target === 'ineffective') actions.openIneffective()
    actions.setUi({ alertsOpen: false })
  }
  const currentIndex = () => {
    try {
      const active = typeof document !== 'undefined' ? document.activeElement : undefined
      if (active && typeof active.id === 'string' && active.id.indexOf('skn-alert-item-') === 0) {
        const at = Number(active.id.slice('skn-alert-item-'.length))
        if (Number.isFinite(at) && at >= 0 && at < count) return at
      }
    } catch {}
    return 0
  }
  const onKeyDown = (event) => {
    if (event.key === 'Escape') { event.preventDefault?.(); event.stopPropagation?.(); actions.closeAlerts(); return }
    if (event.key === 'ArrowDown') { event.preventDefault?.(); focusElementById('skn-alert-item-' + ((currentIndex() + 1) % count)); return }
    if (event.key === 'ArrowUp') { event.preventDefault?.(); focusElementById('skn-alert-item-' + ((currentIndex() - 1 + count) % count)); return }
    if (event.key === 'Home') { event.preventDefault?.(); focusElementById('skn-alert-item-0'); return }
    if (event.key === 'End') { event.preventDefault?.(); focusElementById('skn-alert-item-' + (count - 1)) }
  }
  return h('div', {
    id: 'skn-alerts-popover',
    className: 'skn_popover',
    role: 'menu',
    'aria-label': t('alerts.menu'),
    'data-skn-alerts-popover': 'true',
    onKeyDown,
  }, ...items.map((item, index) => h('button', {
    key: item.kind + ':' + index,
    type: 'button',
    role: 'menuitem',
    id: 'skn-alert-item-' + index,
    className: 'skn_popoverItem',
    'data-skn-alert-item': item.kind,
    onClick: () => select(item),
  }, h('span', { className: 'skn_alertIcon', 'aria-hidden': 'true' }, '⚠'), h('span', null, t(item.key, item.params)))))
}
