import { h } from '../dom.js'
import { Badge, EmptyState } from './atoms.js'
import { McpImportForm } from './McpImportForm.js'
import { McpServerForm } from './McpServerForm.js'
import { McpServerRow } from './McpServerRow.js'
import { filterServers, localizedDetail, nameProblem } from '../store/selectors.js'


export function McpPage(props) {
  const { t, doc, ui, actions, pending } = props
  const formError = props.formError
  const writable = doc.writable !== false
  const mcp = doc.mcp
  const servers = mcp.servers
  const filtered = filterServers(servers, ui.mcpQuery, ui.mcpFilter)
  const clientAvailable = mcp.mcpClientAvailable !== false
  const managerAvailable = mcp.managerAvailable !== false
  const filtering = String(ui.mcpQuery ?? '').trim() !== '' || ui.mcpFilter !== 'all'
  const addBusy = pending['form:add'] !== undefined
  const importBusy = pending['form:import'] !== undefined
  const filteredEmpty = filtering && filtered.length === 0
  const report = Array.isArray(ui.importReport) ? ui.importReport : []

  const clearMCPFilters = () => actions.setUi({ mcpQuery: '', mcpFilter: 'all' })
  const openAdd = () => { actions.closeImport({ restoreFocus: false }); actions.clearFormError(); actions.setUi({ addingServer: true, newServerName: '', advancedOpen: false, confirmRemove: null }) }
  const toggleImport = () => {
    if (ui.importOpen) { actions.closeImport(); return }
    actions.setUi({ addingServer: false, importOpen: true, importReport: [], confirmRemove: null })
    actions.clearFormError()
  }

  return h('div', { className: 'skn_mcpPage', 'data-skn-mcp': 'true' },
    !clientAvailable ? h('p', { className: 'skn_banner skn_bannerInfo', role: 'status' }, t('mcp.unavailable')) : null,
    !managerAvailable ? h('p', { className: 'skn_banner skn_bannerInfo', role: 'status' }, t('mcp.managerUnavailable')) : null,
    h('div', { className: 'skn_mcpActions', 'data-skn-mcp-actions': 'true' },
      h('button', {
        type: 'button',
        id: 'skn-add-server-trigger',
        className: 'skn_button skn_buttonPrimary skn_buttonSmall',
        disabled: !writable || !clientAvailable || addBusy,
        title: !writable ? t('readOnly') : (!clientAvailable ? t('mcp.unavailable') : undefined),
        onClick: openAdd,
      }, t('mcp.add')),
      h('button', {
        type: 'button',
        id: 'skn-import-trigger',
        className: 'skn_button skn_buttonSmall',
        disabled: !writable || !clientAvailable || importBusy,
        onClick: toggleImport,
      }, t(ui.importOpen ? 'mcp.cancel' : 'mcp.import.button')),
    ),
    servers.length === 0
      ? h(EmptyState, { icon: '▣', title: t('empty.mcp'), hint: t('empty.mcpHint') })
      : filteredEmpty
        ? h(EmptyState, { icon: '⌕', title: t('mcp.emptyFilter'), hint: t('empty.searchHint') },
            h('button', { type: 'button', className: 'skn_button skn_buttonSmall', onClick: clearMCPFilters }, t('skills.filters.clear')))
        : h('ul', { className: 'skn_servers', id: 'skn-mcp-list', tabIndex: -1 },
            ...filtered.map((server) => h(McpServerRow, {
              key: server.serverName,
              t,
              server,
              ui,
              pending,
              writable,
              actions,
              mcpClientAvailable: clientAvailable,
              formError: ui.editingServer === server.serverName ? formError : undefined,
            })),
          ),
    ui.addingServer ? h('div', { className: 'skn_mcpFormCard', 'data-skn-form': 'add' },
      h('p', { className: 'skn_formTitle' }, t('mcp.add')),
      h('label', { className: 'skn_configLabel', htmlFor: 'skill-mcp-panel-mcp-new-name' }, t('mcp.field.serverName')),
      h('input', {
        id: 'skill-mcp-panel-mcp-new-name',
        className: 'skn_input',
        type: 'text',
        value: ui.newServerName,
        autoFocus: true,
        disabled: addBusy,
        placeholder: t('mcp.field.serverName'),
        'aria-label': t('mcp.field.serverName'),
        onChange: (event) => actions.setUi({ newServerName: event.target.value }),
      }),
      h('p', { className: 'skn_hint' }, t('mcp.form.nameHint')),
      nameProblem(ui.newServerName) !== undefined && ui.newServerName.trim() !== '' ? h('p', { className: 'skn_invalid' }, t(nameProblem(ui.newServerName))) : null,
      h(McpServerForm, {
        t,
        initial: undefined,
        busy: addBusy,
        canSubmit: ui.newServerName.trim() !== '' && nameProblem(ui.newServerName) === undefined,
        submitLabel: 'mcp.create',
        error: formError,
        onSubmit: (config, note) => actions.addServer(ui.newServerName.trim(), config, note),
        onCancel: () => {
          actions.setUi({ addingServer: false, newServerName: '', advancedOpen: false, formError: undefined })
          actions.clearFormError()
          actions.requestFocus('skn-add-server-trigger')
        },
      }),
    ) : null,
    ui.importOpen ? h(McpImportForm, { t, ui, actions, busy: importBusy, error: formError }) : null,
    report.length > 0 ? h('ul', { className: 'skn_importReport', 'aria-live': 'polite' },
      ...report.map((entry, index) => {
        const shown = statusOfEntry(entry)
        const localizedShown = localizedDetail(t, entry?.detailCode, entry?.detailParams)
        return h('li', { key: 'import-' + index, className: 'skn_conflictRow' },
          h(Badge, { tone: shown.tone }, t(shown.key)),
          h('strong', null, entry.target ?? t('mcp.import.unnamed')),
          localizedShown === undefined ? null : h('span', { className: 'skn_muted' }, localizedShown),
          h('span', { className: 'skn_muted' }, entry.detail),
        )
      }),
    ) : null,
  )
}

function statusOfEntry(entry) {
  switch (entry?.status) {
    case 'applied': return { key: 'status.applied', tone: 'ok' }
    case 'restart-required': return { key: 'status.restartRequired', tone: 'warn' }
    case 'refused': return { key: 'status.refused', tone: 'bad' }
    case 'unchanged': return { key: 'status.unchanged', tone: 'muted' }
    default: return { key: 'status.refused', tone: 'bad' }
  }
}
