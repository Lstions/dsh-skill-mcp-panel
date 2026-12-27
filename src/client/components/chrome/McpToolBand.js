import { h } from '../../dom.js'
import { serverView } from '../../store/selectors.js'
import { StatusSegmented } from './StatusSegmented.js'

export function McpToolBand(props) {
  const { t, doc, ui, actions } = props
  const servers = Array.isArray(doc?.mcp?.servers) ? doc.mcp.servers : []
  const counts = { all: servers.length, connected: 0, problem: 0, disabled: 0 }
  for (const server of servers) {
    const view = serverView(server)
    if (view.disabled) counts.disabled += 1
    if (view.connected) counts.connected += 1
    if (view.failed || view.disconnected || view.noTools || view.connecting) counts.problem += 1
  }
  const options = [
    ['all', 'mcp.filter.all'],
    ['connected', 'mcp.filter.connected'],
    ['problem', 'mcp.filter.problem'],
    ['disabled', 'mcp.filter.disabled'],
  ].map(([value, key]) => {
    const label = t(key)
    return { value, label, count: counts[value], ariaLabel: label + ' ' + counts[value] }
  })
  return h('div', { className: 'skn_bandItems', 'data-skn-band-items': 'true' },
    h('input', {
      type: 'search',
      id: 'skn-mcp-search',
      className: 'skn_input skn_searchInput skn_chromeSearch',
      placeholder: t('mcp.searchPlaceholder'),
      'aria-label': t('mcp.search'),
      value: ui.mcpQuery ?? '',
      onChange: (event) => actions.setUi({ mcpQuery: event.target.value }),
    }),
    h(StatusSegmented, {
      t,
      options,
      value: ui.mcpFilter ?? 'all',
      onChange: (value) => actions.setUi({ mcpFilter: value }),
      ariaLabelGroup: t('mcp.filter.status'),
      attr: 'data-skn-mcp-status',
      idPrefix: 'skn-mcp-status-',
      groupAttr: 'data-skn-mcp-status-group',
    }),
    h('span', { className: 'skn_muted skn_count skn_chromeCount', 'data-skn-mcp-count': 'true' }, t('mcp.count', { count: servers.length })),
  )
}
