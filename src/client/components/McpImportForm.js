import react from 'react'
import { cx, h } from '../dom.js'
import { localizedDetail, nameProblem } from '../store/selectors.js'

export function McpImportForm(props) {
  const { t, ui, actions, busy, error } = props
  const errorRef = react.useRef(undefined)
  react.useEffect(() => { if (error && errorRef.current && typeof errorRef.current.focus === 'function') errorRef.current.focus() }, [error])
  const text = ui.importText
  const name = ui.importName
  const missingName = text.trim() !== '' && name.trim() === ''
  const problem = name.trim() === '' ? undefined : nameProblem(name)
  const ready = !busy && text.trim() !== '' && nameProblem(name) === undefined
  const errorText = () => {
    if (!error) return null
    const title = typeof error.key === 'string' ? t(error.key, error.params ?? {}) : t('mcp.error.generic')
    const localizedShown = localizedDetail(t, error.detailCode, error.detailParams)
    return h('div', { className: 'skn_formError', role: 'alert', tabIndex: -1, ref: errorRef },
      h('p', { className: 'skn_formErrorTitle' }, title),
      localizedShown === undefined ? null : h('p', { className: 'skn_invalid' }, localizedShown),
      typeof error.detail === 'string' && error.detail !== '' ? h('code', { className: 'skn_code skn_formErrorDetail' }, error.detail) : null,
    )
  }
  return h('div', { className: 'skn_mcpForm', 'data-skn-form': 'import' },
    errorText(),
    h('label', { className: 'skn_configLabel', htmlFor: 'skill-mcp-panel-mcp-import-json' }, t('mcp.import.title')),
    h('textarea', {
      id: 'skill-mcp-panel-mcp-import-json',
      className: 'skn_input skn_textarea',
      rows: 8,
      value: text,
      disabled: busy === true,
      spellCheck: false,
      placeholder: t('mcp.import.placeholder'),
      autoFocus: true,
      'aria-describedby': 'skill-mcp-panel-mcp-import-hint',
      onChange: (event) => actions.setUi({ importText: event.target.value }),
    }),
    h('div', { className: 'skn_importFields' },
      h('label', { className: 'skn_importField' },
        h('span', { className: 'skn_hint' }, t('mcp.field.serverName')),
        h('input', {
          id: 'skill-mcp-panel-mcp-import-name',
          className: cx('skn_input', (missingName || problem !== undefined) ? 'skn_inputInvalid' : undefined),
          type: 'text',
          value: name,
          disabled: busy === true,
          placeholder: t('mcp.field.serverName'),
          'aria-label': t('mcp.field.serverName'),
          'aria-invalid': missingName || problem !== undefined ? true : undefined,
          onChange: (event) => actions.setUi({ importName: event.target.value }),
        }),
        missingName ? h('p', { className: 'skn_invalid' }, t('mcp.import.nameRequired')) : null,
        problem !== undefined && !missingName ? h('p', { className: 'skn_invalid' }, t(problem)) : null,
      ),
      h('label', { className: 'skn_importField' },
        h('span', { className: 'skn_hint' }, t('mcp.field.note')),
        h('input', {
          id: 'skill-mcp-panel-mcp-import-note',
          className: 'skn_input',
          type: 'text',
          value: ui.importNote,
          disabled: busy === true,
          'aria-label': t('mcp.field.note'),
          onChange: (event) => actions.setUi({ importNote: event.target.value }),
        }),
      ),
    ),
    h('p', { className: 'skn_hint', id: 'skill-mcp-panel-mcp-import-hint' }, t('mcp.import.hint')),
    h('div', { className: 'skn_formActions' },
      h('button', { type: 'button', className: 'skn_button skn_buttonPrimary skn_buttonSmall', 'data-skn-submit': 'true', disabled: !ready, onClick: () => actions.submitImport() }, t('mcp.import.submit')),
      h('button', { type: 'button', className: 'skn_button skn_buttonSmall', disabled: busy === true, onClick: () => actions.closeImport() }, t('mcp.cancel')),
    ),
  )
}
