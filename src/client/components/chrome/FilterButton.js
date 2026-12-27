import { h } from '../../dom.js'

/** Narrow-screen filter entry; hidden on wide containers by CSS. */
export function FilterButton(props) {
  const { t, activeCount, open, onToggle } = props
  const label = activeCount > 0 ? t('filters.buttonActive', { count: activeCount }) : t('filters.button')
  return h('button', {
    type: 'button',
    id: 'skn-filters-button',
    className: 'skn_filterButton',
    'data-skn-filters-button': 'true',
    'aria-label': label,
    'aria-expanded': open === true,
    'aria-controls': open === true ? 'skn-filters-panel' : undefined,
    onClick: onToggle,
  },
    h('span', { className: 'skn_btnLabel' }, t('filters.button')),
    activeCount > 0 ? h('span', { className: 'skn_filterBadge', 'aria-hidden': 'true' }, String(activeCount)) : null,
  )
}
