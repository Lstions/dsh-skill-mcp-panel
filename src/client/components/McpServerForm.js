import react from 'react'
import { cx, h } from '../dom.js'
import { dictToLines, linesToDict, localizedDetail, urlProblem } from '../store/selectors.js'

const TRANSPORTS = ['stdio', 'streamable-http']

export function McpServerForm(props) {
  const { t, initial, busy, submitLabel, onSubmit, onCancel, canSubmit, error } = props
  const initialConfig = initial?.config ?? {}
  const [transport, setTransport] = react.useState(String(initialConfig.transport ?? 'stdio'))
  const [command, setCommand] = react.useState(String(initialConfig.command ?? ''))
  const [args, setArgs] = react.useState(Array.isArray(initialConfig.args) ? initialConfig.args.join('\n') : String(initialConfig.args ?? ''))
  const [url, setUrl] = react.useState(String(initialConfig.url ?? ''))
  const [cwd, setCwd] = react.useState(String(initialConfig.cwd ?? ''))
  const [envText, setEnvText] = react.useState(dictToLines(initialConfig.env, '='))
  const [headerText, setHeaderText] = react.useState(dictToLines(initialConfig.headers, ':'))
  const [note, setNote] = react.useState(String(initial?.note ?? ''))
  const [timeoutText, setTimeoutText] = react.useState(initialConfig.toolCallTimeoutMs === undefined ? '' : String(initialConfig.toolCallTimeoutMs))
  const [failOnStartup, setFailOnStartup] = react.useState(initialConfig.failOnStartupError === true)
  const [advanced, setAdvanced] = react.useState(false)
  const [touched, setTouched] = react.useState({})
  const [submitted, setSubmitted] = react.useState(false)
  const errorRef = react.useRef(undefined)
  react.useEffect(() => {
    if (error && errorRef.current && typeof errorRef.current.focus === 'function') errorRef.current.focus()
  }, [error])

  const idBase = 'skill-mcp-panel-mcp-' + (initial?.serverName ?? 'new')
  const isStdio = transport === 'stdio'
  const timeoutProblem = timeoutText.trim() === '' ? undefined : (/^[0-9]+$/.test(timeoutText.trim()) && Number(timeoutText) > 0 ? undefined : 'mcp.timeoutInvalid')
  const urlIssue = isStdio ? undefined : urlProblem(url)
  const commandIssue = isStdio && command.trim() === '' ? 'config.error.required' : undefined
  const localInvalid = timeoutProblem !== undefined || urlIssue !== undefined || commandIssue !== undefined
  const disabled = busy === true || canSubmit === false || localInvalid
  // Pristine forms stay quiet: required/invalid text appears after blur or a submit attempt.
  const showCommandIssue = commandIssue !== undefined && (submitted === true || touched.command === true)
  const showUrlIssue = urlIssue !== undefined && (submitted === true || touched.url === true)
  const showTimeoutIssue = timeoutProblem !== undefined && (submitted === true || touched.timeout === true)
  const markTouched = (field) => setTouched((previous) => ({ ...previous, [field]: true }))

  const submit = () => {
    setSubmitted(true)
    if (disabled) return
    const config = { transport }
    if (isStdio) {
      config.command = command.trim()
      config.args = args.split('\n').map((line) => line.trim()).filter((line) => line !== '')
      config.env = linesToDict(envText, '=')
      if (cwd.trim() !== '') config.cwd = cwd.trim()
    } else {
      config.url = url.trim()
      config.headers = linesToDict(headerText, ':')
    }
    if (timeoutText.trim() !== '') config.toolCallTimeoutMs = Number(timeoutText.trim())
    if (initialConfig.failOnStartupError !== undefined || failOnStartup === true) config.failOnStartupError = failOnStartup === true
    if (initialConfig.reconnect !== undefined) config.reconnect = initialConfig.reconnect
    if (initialConfig.expandTemplates !== undefined) config.expandTemplates = initialConfig.expandTemplates
    onSubmit(config, note.trim())
  }

  const field = (id, labelKey, control, extra) => h('div', { className: 'skn_configRow' },
    h('label', { className: 'skn_configLabel', htmlFor: id }, t(labelKey)),
    control,
    extra === undefined ? null : extra,
  )

  const errorText = () => {
    if (!error) return null
    const title = typeof error.key === 'string' && error.key !== '' ? t(error.key, error.params ?? {}) : t('mcp.error.generic')
    const localizedShown = localizedDetail(t, error.detailCode, error.detailParams)
    return h('div', { className: 'skn_formError', role: 'alert', tabIndex: -1, ref: errorRef },
      h('p', { className: 'skn_formErrorTitle' }, title),
      localizedShown === undefined ? null : h('p', { className: 'skn_invalid' }, localizedShown),
      typeof error.detail === 'string' && error.detail !== '' ? h('code', { className: 'skn_code skn_formErrorDetail' }, error.detail) : null,
    )
  }

  return h('div', { className: 'skn_mcpForm', 'data-skn-form': 'server' },
    errorText(),
    initial?.serverName !== undefined ? h('p', { className: 'skn_formTitle' }, t('mcp.form.editTitle', { name: initial.serverName })) : null,
    field(idBase + '-transport', 'mcp.field.transport', h('select', {
      id: idBase + '-transport', className: 'skn_input skn_select', value: transport, disabled: busy === true,
      onChange: (event) => setTransport(event.target.value),
    }, ...TRANSPORTS.map((value) => h('option', { key: value, value }, value)))),
    isStdio
      ? field(idBase + '-command', 'mcp.field.command', h('input', {
          id: idBase + '-command', className: cx('skn_input', showCommandIssue ? 'skn_inputInvalid' : undefined), type: 'text', value: command, disabled: busy === true, placeholder: 'npx', autoFocus: initial?.serverName !== undefined,
          'aria-invalid': showCommandIssue ? true : undefined,
          onChange: (event) => setCommand(event.target.value),
          onBlur: () => markTouched('command'),
        }), showCommandIssue ? h('p', { className: 'skn_invalid' }, t(commandIssue)) : null)
      : field(idBase + '-url', 'mcp.field.url', h('input', {
          id: idBase + '-url', className: cx('skn_input', showUrlIssue ? 'skn_inputInvalid' : undefined), type: 'text', value: url, disabled: busy === true, placeholder: 'https://example.test/mcp',
          'aria-invalid': showUrlIssue ? true : undefined,
          onChange: (event) => setUrl(event.target.value),
          onBlur: () => markTouched('url'),
        }), showUrlIssue ? h('p', { className: 'skn_invalid' }, t(urlIssue)) : null),
    isStdio
      ? field(idBase + '-args', 'mcp.field.args', h('textarea', {
          id: idBase + '-args', className: 'skn_input skn_textarea', rows: 3, value: args, disabled: busy === true, spellCheck: false,
          onChange: (event) => setArgs(event.target.value),
        }))
      : field(idBase + '-headers', 'mcp.field.headers', h('textarea', {
          id: idBase + '-headers', className: 'skn_input skn_textarea', rows: 3, value: headerText, disabled: busy === true, spellCheck: false,
          onChange: (event) => setHeaderText(event.target.value),
        }), h('p', { className: 'skn_hint' }, t('mcp.hint.credentials'))),
    isStdio
      ? field(idBase + '-env', 'mcp.field.env', h('textarea', {
          id: idBase + '-env', className: 'skn_input skn_textarea', rows: 3, value: envText, disabled: busy === true, spellCheck: false,
          onChange: (event) => setEnvText(event.target.value),
        }), h('p', { className: 'skn_hint' }, t('mcp.hint.credentials')))
      : null,
    isStdio
      ? field(idBase + '-cwd', 'mcp.field.cwd', h('input', {
          id: idBase + '-cwd', className: 'skn_input', type: 'text', value: cwd, disabled: busy === true,
          onChange: (event) => setCwd(event.target.value),
        }))
      : null,
    field(idBase + '-note', 'mcp.field.note', h('input', {
      id: idBase + '-note', className: 'skn_input', type: 'text', value: note, disabled: busy === true,
      onChange: (event) => setNote(event.target.value),
    })),
    h('div', { className: 'skn_advanced' },
      h('button', { type: 'button', className: 'skn_linkButton', 'aria-expanded': advanced, 'aria-controls': idBase + '-advanced', onClick: () => setAdvanced(!advanced) }, t('mcp.form.advanced')),
      advanced ? h('div', { id: idBase + '-advanced', className: 'skn_advancedBody' },
        h('p', { className: 'skn_hint' }, t('mcp.form.advancedHint')),
        field(idBase + '-timeout', 'mcp.field.timeout', h('input', {
          id: idBase + '-timeout', className: cx('skn_input', showTimeoutIssue ? 'skn_inputInvalid' : undefined), type: 'number', min: 1, value: timeoutText, disabled: busy === true,
          'aria-invalid': showTimeoutIssue ? true : undefined,
          onChange: (event) => setTimeoutText(event.target.value),
          onBlur: () => markTouched('timeout'),
        }), showTimeoutIssue ? h('p', { className: 'skn_invalid' }, t(timeoutProblem)) : h('p', { className: 'skn_hint' }, t('mcp.field.timeoutHint'))),
        h('label', { className: 'skn_checkRow', htmlFor: idBase + '-failOnStartup' },
          h('input', { id: idBase + '-failOnStartup', type: 'checkbox', className: 'skn_checkbox', checked: failOnStartup, disabled: busy === true, onChange: (event) => setFailOnStartup(event.target.checked) }),
          h('span', { className: 'skn_configLabel' }, t('mcp.field.failOnStartup')),
        ),
        h('p', { className: 'skn_hint' }, t('mcp.field.failOnStartupHint')),
        initialConfig.reconnect !== undefined ? h('p', { className: 'skn_hint' }, t('mcp.field.reconnectPreserved')) : null,
      ) : null,
    ),
    h('p', { className: 'skn_hint' }, t(isStdio ? 'mcp.hint.stdio' : 'mcp.hint.http')),
    h('div', { className: 'skn_formActions' },
      h('button', {
        type: 'button',
        className: 'skn_button skn_buttonPrimary skn_buttonSmall',
        'data-skn-submit': 'true',
        disabled: disabled || busy === true,
        onClick: submit,
      }, busy === true ? h('span', { className: 'skn_spinner', 'aria-hidden': 'true' }) : null, t(submitLabel)),
      onCancel === undefined ? null : h('button', { type: 'button', className: 'skn_button skn_buttonSmall', disabled: busy === true, onClick: onCancel }, t('mcp.cancel')),
    ),
  )
}
