import { h } from '../dom.js'
import { CopyButton } from './atoms.js'
import { toolView } from '../store/selectors.js'

export function McpToolList(props) {
  const { t, tools, query, shown, actions, serverName, ui } = props
  const view = toolView(tools, query, shown)
  if (view.all.length === 0) return null
  return h('div', { className: 'skn_tools', 'data-skn-tools': serverName },
    h('div', { className: 'skn_toolsHead' },
      h('span', { className: 'skn_toolsTitle' }, t('mcp.tools.list')),
      h('span', { className: 'skn_muted' }, t('mcp.tools.count', { count: view.total })),
      view.showShowing ? h('span', { className: 'skn_muted' }, t('mcp.tools.showing', { shown: view.shown, total: view.total })) : null,
    ),
    view.showFilter ? h('input', {
      type: 'search',
      className: 'skn_input skn_searchInput skn_toolFilter',
      placeholder: t('mcp.tools.filterPlaceholder'),
      'aria-label': t('mcp.tools.filter'),
      value: ui.toolsQuery[serverName] ?? '',
      onChange: (event) => actions.setUi({ toolsQuery: { ...ui.toolsQuery, [serverName]: event.target.value } }),
    }) : null,
    view.noMatch
      ? h('p', { className: 'skn_muted' }, t('mcp.tools.noMatch'))
      : h('ul', { className: 'skn_rows skn_toolList', 'aria-label': t('mcp.tools.list'), tabIndex: 0 },
          ...view.visible.map((tool) => h('li', { key: tool.name, className: 'skn_toolRow', 'data-skn-tool': tool.name },
            h('code', { className: 'skn_code skn_toolName' }, tool.name),
            h(CopyButton, { label: t('mcp.tools.copyName', { name: tool.name }), text: tool.name, actions, className: 'skn_toolCopy' }),
            h('span', { className: 'skn_rowDesc' }, tool.description),
          )),
        ),
    view.remaining > 0 ? h('button', {
      type: 'button',
      className: 'skn_button skn_buttonSmall skn_buttonGhost skn_showMore',
      onClick: () => actions.setUi({ toolsShown: { ...ui.toolsShown, [serverName]: view.shown + 40 } }),
    }, t('mcp.tools.showMore', { count: view.remaining })) : null,
  )
}
