import { cx, h, safeToken } from '../dom.js'
import { Badge, CopyButton, Switch } from './atoms.js'
import { McpServerForm } from './McpServerForm.js'
import { McpToolList } from './McpToolList.js'
import { serverView } from '../store/selectors.js'

const FIELD_LABELS = {
  transport: 'mcp.field.transport',
  command: 'mcp.field.command',
  args: 'mcp.field.args',
  env: 'mcp.field.env',
  cwd: 'mcp.field.cwd',
  url: 'mcp.field.url',
  headers: 'mcp.field.headers',
  toolCallTimeoutMs: 'mcp.field.timeout',
  failOnStartupError: 'mcp.field.failOnStartup',
  reconnect: 'mcp.field.reconnectPreserved',
}

function containsMask(value) {
  if (typeof value === 'string') return value === '••••••' || value.includes('••••••')
  if (Array.isArray(value)) return value.some(containsMask)
  if (value && typeof value === 'object') return Object.values(value).some(containsMask)
  return false
}

function displayValue(value) {
  if (Array.isArray(value)) return value.join('\n')
  if (value && typeof value === 'object') return Object.entries(value).map(([key, inner]) => key + '=' + String(inner)).join('\n')
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  return String(value)
}

export function McpServerRow(props) {
  const { t, server, ui, pending, writable, actions, mcpClientAvailable, formError } = props
  const name = server.serverName
  const config = server.config ?? {}
  const tools = Array.isArray(server.tools) ? server.tools : []
  const view = serverView(server)
  const open = ui.expandedServers[name] === true
  const editing = ui.editingServer === name
  const confirming = ui.confirmRemove === name
  const busy = pending['server:' + name] !== undefined || pending['form:edit'] !== undefined && editing
  const editable = writable !== false && server.declared === true
  const labelFor = (labelKey) => t(labelKey) + ': ' + name
  const token = safeToken(name)
  const bodyId = 'skn-server-body-' + token
  const editId = 'skn-edit-' + token
  const removeId = 'skn-remove-' + token
  const masked = containsMask(config)
  const isEmptyFact = (value) => {
    if (value === undefined || value === null || value === '') return true
    if (Array.isArray(value)) return value.length === 0
    if (typeof value === 'object') return Object.keys(value).length === 0
    return false
  }
  const facts = []
  for (const key of ['transport', 'command', 'args', 'env', 'cwd', 'url', 'headers', 'toolCallTimeoutMs', 'failOnStartupError', 'reconnect', 'expandTemplates']) {
    if (isEmptyFact(config[key])) continue
    facts.push([t(FIELD_LABELS[key] ?? key), displayValue(config[key])])
  }
  if (server.target) facts.push([t('mcp.target'), server.target])
  // Use the same derived status as the badge so a failed row never reads "Not running" while the badge says failed.
  facts.push([t('mcp.phase'), t(view.badgeKey)])
  if (server.note) facts.push([t('mcp.field.note'), server.note])

  const cancelConfirm = () => actions.cancelRemoveConfirm()
  const confirmBar = h('div', { className: 'skn_confirmBar', role: 'group', 'aria-label': t('mcp.confirmRemove', { name }),
    onKeyDown: (event) => {
      if (event.key === 'Escape') {
        event.preventDefault?.()
        event.stopPropagation?.()
        cancelConfirm()
      }
    } },
    h('p', { className: 'skn_confirmText' }, t('mcp.confirmRemove', { name })),
    h('p', { className: 'skn_hint skn_warnText' }, t('mcp.remove.warning')),
    h('div', { className: 'skn_inlineActions' },
      h('button', {
        type: 'button',
        className: 'skn_button skn_buttonSmall skn_buttonDanger',
        'aria-label': t('mcp.remove.confirmLabel', { name }),
        disabled: busy,
        onClick: () => actions.removeServer(server),
      }, t('mcp.remove')),
      h('button', {
        type: 'button',
        className: 'skn_button skn_buttonSmall',
        'aria-label': t('common.cancelFor', { name }),
        autoFocus: true,
        disabled: busy,
        onClick: cancelConfirm,
      }, t('mcp.cancel')),
    ),
  )

  const title = h('div', { className: 'skn_serverTitle' },
    h('strong', { className: 'skn_serverName' }, name),
    h('span', { className: 'skn_badges' },
      h(Badge, { tone: 'muted' }, t(server.declared ? 'mcp.declared.own' : 'mcp.declared.external')),
      h('span', { className: 'skn_muted skn_transport' }, server.transport),
      h(Badge, { tone: view.tone }, t(view.badgeKey)),
      server.addressable === false ? h(Badge, { tone: 'muted' }, t(server.readOnlyReason === 'management-required' ? 'mcp.readonly.managementRequired' : 'mcp.readonly.unaddressable')) : null,
    ),
  )

  const actionsBar = confirming ? confirmBar : h('div', { className: 'skn_serverActions' },
    server.enabled !== false && writable !== false ? h('button', {
      type: 'button',
      className: 'skn_button skn_buttonSmall skn_buttonGhost',
      disabled: busy || mcpClientAvailable === false,
      title: t('mcp.reregister.hint'),
      'aria-label': t('mcp.reregister.hint') + ': ' + name,
      onClick: () => actions.reregisterServer(server),
    }, t('mcp.reregister')) : null,
    editable ? h('button', {
      type: 'button',
      id: editId,
      className: 'skn_button skn_buttonSmall skn_buttonGhost',
      disabled: busy,
      'aria-label': labelFor('mcp.edit'),
      onClick: () => { actions.clearFormError(); actions.setUi({ editingServer: name, expandedServers: { ...ui.expandedServers, [name]: true } }) },
    }, t('mcp.edit')) : null,
    editable ? h('button', {
      type: 'button',
      id: removeId,
      className: 'skn_button skn_buttonSmall skn_buttonDanger',
      disabled: busy,
      'aria-label': labelFor('mcp.remove'),
      onClick: () => actions.setUi({ confirmRemove: name }),
    }, t('mcp.remove')) : null,
    h('button', {
      type: 'button',
      className: 'skn_button skn_buttonSmall skn_buttonGhost',
      'aria-expanded': open,
      'aria-controls': bodyId,
      'aria-label': t(open ? 'mcp.collapse' : 'mcp.expand') + ': ' + name,
      onClick: () => actions.setUi({ expandedServers: { ...ui.expandedServers, [name]: !open } }),
    }, t(open ? 'mcp.collapse' : 'mcp.expand')),
  )

  const switchNode = confirming ? null : h(Switch, {
    checked: server.enabled !== false,
    disabled: busy || writable === false || server.addressable === false,
    busy,
    label: t(server.enabled === false ? 'mcp.toggle.enable' : 'mcp.toggle.disable', { name }),
    title: writable === false ? t('readOnly') : (server.addressable === false ? t(server.readOnlyReason === 'management-required' ? 'mcp.readonly.managementRequired' : 'mcp.readonly.unaddressable') : undefined),
    onChange: () => { if (!busy && writable !== false && server.addressable !== false) actions.toggleServer(server) },
  })

  const toolCount = typeof server.toolCount === 'number' ? server.toolCount : tools.length
  const toolMeta = toolCount > 0 || tools.length > 0
    ? t('mcp.tools.count', { count: toolCount > 0 ? toolCount : tools.length })
    : (view.connected === true ? t('mcp.tools.none') : undefined)
  const meta = h('div', { className: 'skn_serverMeta' },
    toolMeta === undefined ? null : h('span', null, toolMeta),
  )

  return h('li', {
    className: 'skn_server',
    'data-skn-server': name,
    'data-skn-phase': server.phase === null || server.phase === undefined ? 'none' : String(server.phase),
    'data-skn-tool-count': tools.length,
    'data-skn-pending': busy ? 'true' : undefined,
    'data-skn-editing': editing ? 'true' : undefined,
    'data-skn-confirming': confirming ? 'true' : undefined,
  },
    h('div', { className: 'skn_serverHead' },
      title,
      actionsBar,
      switchNode,
    ),
    server.target ? h('div', { className: 'skn_serverTargetRow' },
      h('code', { className: 'skn_code skn_serverTarget' }, server.target),
      h(CopyButton, { label: t('mcp.copyTarget', { name }), text: server.target, actions }),
    ) : null,
    server.note ? h('p', { className: 'skn_note' }, server.note) : null,
    meta,
    view.hintKey !== undefined ? h('div', { className: cx('skn_statusHint', view.tone === 'bad' ? 'skn_statusHintBad' : 'skn_statusHintWarn') },
      h('p', { className: 'skn_hint' }, t(view.hintKey)),
      view.lastError !== undefined ? h('code', { className: 'skn_code skn_lastError' }, view.lastError) : null,
    ) : null,
    server.declared === false ? h('p', { className: 'skn_hint' }, t('mcp.external.immutable')) : null,
    open ? h('div', { className: 'skn_serverBody', id: bodyId },
      editing && editable
        ? h(McpServerForm, {
            t,
            initial: server,
            busy: pending['form:edit'] !== undefined,
            submitLabel: 'mcp.save',
            error: editing ? formError : undefined,
            onSubmit: (nextConfig, nextNote) => actions.configureServer(server, nextConfig, nextNote),
            onCancel: () => {
              actions.setUi({ editingServer: null, formError: undefined })
              actions.clearFormError()
              actions.requestFocus(editId)
            },
          })
        : h('div', { className: 'skn_serverRead' },
            facts.length > 0 ? h('dl', { className: 'skn_facts' },
              ...facts.flatMap(([label, value], index) => [
                h('dt', { key: 'dt-' + index }, label),
                h('dd', { key: 'dd-' + index }, h('span', { className: 'skn_preWrap' }, value)),
              ]),
            ) : null,
            masked ? h('p', { className: 'skn_hint' }, '🔒 ' + t('mcp.secretMasked')) : null,
            h(McpToolList, {
              t,
              tools,
              query: ui.toolsQuery[name] ?? '',
              shown: ui.toolsShown[name],
              ui,
              actions,
              serverName: name,
            }),
          ),
    ) : null,
  )
}
