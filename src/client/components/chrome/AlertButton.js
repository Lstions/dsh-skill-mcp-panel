import { h } from '../../dom.js'

/** Single attention badge; hidden when nothing needs attention (count 0). */
export function AlertButton(props) {
  const { t, count, open, onToggle } = props
  if (!(count > 0)) return null
  return h('button', {
    type: 'button',
    id: 'skn-alert-button',
    className: 'skn_alertButton',
    'data-skn-alert-button': 'true',
    'aria-haspopup': 'menu',
    'aria-expanded': open === true,
    'aria-controls': open === true ? 'skn-alerts-popover' : undefined,
    'aria-label': t('alerts.button', { count }),
    onClick: onToggle,
  },
    h('span', { className: 'skn_alertIcon', 'aria-hidden': 'true' }, '⚠'),
    h('span', { className: 'skn_alertNum' }, String(count)),
  )
}
