import react from 'react'
import { h, safeToken } from '../../dom.js'
import { Spinner, Badge, CopyButton } from '../atoms.js'
import {
  CONFIG_FIELDS, fieldsForGroup, validateConfigValue, rootsDraftState, rootsStatusMap,
  classifyDiscoveryErrors, buildHealthSummary, localizedDetail, validateSourcePath,
} from '../../store/selectors.js'

function healthErrorText(t, entry) {
  switch (entry.kind) {
    case 'skipped-skill': return t('health.unreadable', { path: entry.path ?? '' })
    case 'root-problem': return t('health.rootProblem', { path: entry.path ?? '' })
    case 'catalog': return t('health.catalog')
    case 'mcp-inventory': return t('health.mcp')
    case 'more': return t('health.more', { count: entry.count ?? 0 })
    default: return t('health.unknown')
  }
}

function HealthPanel(props) {
  const { t, doc, actions } = props
  const health = buildHealthSummary(doc)
  const errors = health.discoveryErrors
  const missing = health.missingRoots
  const clean = errors.length === 0 && missing.length === 0 && health.conflicts === 0 && health.ineffective === 0
  return h('section', { className: 'skn_settingsSection', id: 'skn-health-panel', 'data-skn-health-panel': 'true', tabIndex: -1 },
    h('h3', { className: 'skn_settingsTitle' }, t('settings.health')),
    clean ? h('p', { className: 'skn_hint' }, t('health.ok')) : null,
    missing.length > 0 ? h('ul', { className: 'skn_healthIssues' },
      ...missing.map((path) => h('li', { key: 'm:' + path, className: 'skn_healthIssue' },
        h('p', { className: 'skn_invalid' }, t('health.rootMissing', { path })),
        h('div', { className: 'skn_inlineActions' },
          h('button', { type: 'button', className: 'skn_linkButton', onClick: () => actions.requestFocus('skn-source-add-input') }, t('health.editSources')),
          h(CopyButton, { label: t('health.copyPath'), text: path, actions }),
        ),
      )),
    ) : null,
    errors.length > 0 ? h('ul', { className: 'skn_healthIssues' },
      ...errors.map((entry, index) => h('li', { key: 'e:' + index, className: 'skn_healthIssue', 'data-skn-health-error': entry.kind },
        h('p', { className: entry.kind === 'unknown' ? 'skn_invalid' : 'skn_muted' }, healthErrorText(t, entry)),
        entry.detail !== undefined && entry.detail !== '' ? h('p', { className: 'skn_hint' }, entry.detail) : null,
        h('div', { className: 'skn_inlineActions' },
          entry.path !== undefined && entry.path !== '' ? h(CopyButton, { label: t('health.copyPath'), text: entry.path, actions }) : null,
          h('details', { className: 'skn_noticeTech' },
            h('summary', null, t('health.raw')),
            h('code', { className: 'skn_code' }, entry.raw),
          ),
        ),
      )),
    ) : null,
    health.conflicts > 0 || health.ineffective > 0 ? h('div', { className: 'skn_inlineActions' },
      health.conflicts > 0 ? h('button', { type: 'button', className: 'skn_linkButton', onClick: () => actions.openConflicts(null) }, t('health.viewConflicts', { count: health.conflicts })) : null,
      health.ineffective > 0 ? h('button', { type: 'button', className: 'skn_linkButton', onClick: () => actions.openIneffective() }, t('health.viewIneffective', { count: health.ineffective })) : null,
    ) : null,
  )
}

function SourcesEditor(props) {
  const { t, doc, ui, pending, actions } = props
  const info = rootsDraftState(ui, doc)
  const statusMap = rootsStatusMap(doc)
  const [addValue, setAddValue] = react.useState('')
  const [addError, setAddError] = react.useState(undefined)
  const saving = pending['roots'] !== undefined
  const writable = doc.writable !== false
  const draft = ui.rootsDraft ?? null
  const errorByIndex = new Map()
  for (const error of info.errors) if (error.index >= 0) errorByIndex.set(error.index, error.key)
  const saveError = draft?.error ?? null
  const showSaveBar = info.dirty || saving || saveError !== null
  const saveErrorReason = () => {
    if (saveError === null) return ''
    const localized = localizedDetail(t, saveError.detailCode, saveError.detailParams)
    if (localized !== undefined) return localized
    if (saveError.errorKey !== undefined) return t(saveError.errorKey)
    if (typeof saveError.detail === 'string' && saveError.detail !== '') return saveError.detail
    return t('mcp.error.generic')
  }
  const onAdd = () => {
    if (!writable) return
    const result = actions.addRoot(addValue)
    if (result?.ok === false) { setAddError(result.errorKey ?? 'sources.error.absolute'); return }
    setAddError(undefined)
    setAddValue('')
  }
  return h('section', { className: 'skn_settingsSection', id: 'skn-sources', 'data-skn-sources': 'true', tabIndex: -1 },
    h('h3', { className: 'skn_settingsTitle' }, t('settings.sources')),
    h('p', { className: 'skn_hint' }, t('sources.hint')),
    h('ol', { className: 'skn_sourceList' },
      ...info.draftRoots.map((path, index) => {
        const health = statusMap.get(path)
        const rowError = errorByIndex.get(index)
        return h('li', { key: path + ':' + index, className: 'skn_sourceRow', 'data-skn-source-row': 'true', 'data-skn-source-path': path, id: 'skn-source-row-' + index, tabIndex: -1 },
          h('span', { className: 'skn_sourceIndex', 'aria-hidden': 'true' }, String(index + 1)),
          h('div', { className: 'skn_sourceMain' },
            h('code', { className: 'skn_code skn_sourcePath' }, path),
            h('span', { className: rowError !== undefined ? 'skn_invalid' : 'skn_muted' }, rowError !== undefined
              ? t(rowError)
              : health === undefined
                ? t('sources.pending')
                : health.exists
                  ? t('sources.status', { count: health.skillCount })
                  : t('sources.missing')),
          ),
          h('div', { className: 'skn_inlineActions skn_sourceActions' },
            h('button', {
              type: 'button',
              id: 'skn-source-up-' + index,
              className: 'skn_button skn_buttonSmall skn_buttonGhost',
              'data-skn-source-up': 'true',
              'aria-label': t('sources.moveUp', { path }),
              'aria-disabled': (index === 0 || saving || !writable) ? true : undefined,
              onClick: () => { if (index > 0 && !saving && writable) { actions.moveRoot(index, 'up'); actions.requestFocus('skn-source-up-' + (index - 1)) } },
            }, '↑'),
            h('button', {
              type: 'button',
              id: 'skn-source-down-' + index,
              className: 'skn_button skn_buttonSmall skn_buttonGhost',
              'data-skn-source-down': 'true',
              'aria-label': t('sources.moveDown', { path }),
              'aria-disabled': (index === info.draftRoots.length - 1 || saving || !writable) ? true : undefined,
              onClick: () => { if (index < info.draftRoots.length - 1 && !saving && writable) { actions.moveRoot(index, 'down'); actions.requestFocus('skn-source-down-' + (index + 1)) } },
            }, '↓'),
            h('button', {
              type: 'button',
              id: 'skn-source-remove-' + index,
              className: 'skn_button skn_buttonSmall skn_buttonDanger',
              'data-skn-source-remove': 'true',
              'aria-label': t('sources.remove', { path }),
              'aria-disabled': (info.draftRoots.length <= 1 || saving || !writable) ? true : undefined,
              onClick: () => {
                if (info.draftRoots.length <= 1 || saving || !writable) return
                const result = actions.removeRoot(index)
                if (result?.ok === false) return
                const remaining = info.draftRoots.length - 1
                const nextFocus = remaining > 0 ? 'skn-source-remove-' + Math.min(index, remaining - 1) : 'skn-source-add-input'
                actions.requestFocus(nextFocus)
              },
            }, t('sources.removeShort')),
          ),
        )
      }),
    ),
    h('div', { className: 'skn_sourceAdd' },
      h('input', {
        type: 'text',
        id: 'skn-source-add-input',
        className: addError !== undefined ? 'skn_input skn_inputInvalid' : 'skn_input',
        placeholder: t('sources.addPlaceholder'),
        'aria-label': t('sources.addLabel'),
        'aria-invalid': addError !== undefined ? true : undefined,
        disabled: writable === false,
        value: addValue,
        onChange: (event) => { setAddValue(event.target.value); if (addError !== undefined) setAddError(undefined) },
        onKeyDown: (event) => {
          if (event.key === 'Enter') {
            event.preventDefault?.()
            if (!saving && writable) onAdd()
          }
        },
      }),
      h('button', {
        type: 'button',
        id: 'skn-source-add-button',
        className: 'skn_button skn_buttonSmall',
        'data-skn-source-add': 'true',
        'aria-disabled': (saving || !writable) ? true : undefined,
        onClick: () => { if (!saving && writable) onAdd() },
      }, t('sources.add')),
    ),
    addError !== undefined ? h('p', { className: 'skn_invalid', role: 'alert', 'data-skn-source-add-error': 'true' }, t(addError)) : null,
    info.serverChanged ? h('div', { className: 'skn_banner skn_bannerWarn skn_serverChanged', 'data-skn-sources-server-changed': 'true' },
      h('span', null, t('sources.serverChanged')),
      h('div', { className: 'skn_inlineActions' },
        h('button', { type: 'button', className: 'skn_button skn_buttonSmall', 'data-skn-sources-reload': 'true', 'aria-disabled': saving ? true : undefined, onClick: () => { if (!saving) actions.reloadRootsDraft() } }, t('sources.reload')),
        h('button', { type: 'button', className: 'skn_button skn_buttonSmall', 'data-skn-sources-keep': 'true', 'aria-disabled': saving ? true : undefined, onClick: () => { if (!saving) actions.keepRootsDraft() } }, t('sources.keepMine')),
      ),
    ) : null,
    showSaveBar ? h('div', { className: 'skn_sourcesSaveBar' },
      saveError === null ? null : h('div', { className: 'skn_formError', id: 'skn-sources-error', role: 'alert', tabIndex: -1, 'data-skn-sources-error': 'true' },
        h('p', { className: 'skn_invalid' }, t('sources.saveFailed', { reason: saveErrorReason() })),
        typeof saveError.detail === 'string' && saveError.detail !== '' ? h('details', { className: 'skn_noticeTech' }, h('summary', null, t('skills.notice.tech')), h('code', { className: 'skn_code' }, saveError.detail)) : null,
      ),
      h('div', { className: 'skn_inlineActions skn_sourcesSaveRow' },
        h('span', { className: 'skn_muted' }, t('sources.unsaved')),
        h('button', {
          type: 'button',
          id: 'skn-sources-save',
          className: 'skn_button skn_buttonSmall skn_buttonPrimary',
          'data-skn-sources-save': 'true',
          'aria-busy': saving ? true : undefined,
          'aria-disabled': (!writable || !info.dirty || !info.valid || saving) ? true : undefined,
          onClick: () => { if (writable && info.dirty && info.valid && !saving) actions.saveRootsDraft() },
        }, saving ? t('sources.saving') : t('sources.save')),
        h('button', {
          type: 'button',
          id: 'skn-sources-cancel',
          className: 'skn_button skn_buttonSmall',
          'data-skn-sources-cancel': 'true',
          'aria-disabled': saving ? true : undefined,
          onClick: () => { if (!saving) actions.resetRootsDraft() },
        }, t('sources.cancel')),
      ),
    ) : null,
  )
}

function FieldRow(props) {
  const { t, spec, current, pending, fieldError, writable, actions } = props
  const base = 'skill-mcp-panel-page-' + spec.key
  const [draft, setDraft] = react.useState(undefined)
  const [localError, setLocalError] = react.useState(undefined)
  const isDraftKind = spec.kind === 'number' || spec.kind === 'text'
  const shown = isDraftKind ? (draft === undefined ? String(current ?? '') : draft) : String(current ?? '')
  const busy = pending !== undefined
  const error = localError !== undefined ? { local: true, key: localError.errorKey, params: localError.params } : (fieldError !== undefined ? fieldError : undefined)
  const errorText = error === undefined ? undefined : (error.local === true
    ? t(error.key, error.params ?? {})
    : t('config.fieldFailed') + ': ' + (localizedDetail(t, error.detailCode, error.detailParams) ?? (typeof error.detail === 'string' && error.detail !== '' ? error.detail : t(error.key ?? 'mcp.error.generic', error.params ?? {}))))
  const commit = async (raw) => {
    const result = validateConfigValue(spec, raw)
    if (result.ok !== true) {
      setLocalError({ errorKey: result.errorKey, params: result.params ?? {} })
      return
    }
    setLocalError(undefined)
    if (JSON.stringify(result.value) === JSON.stringify(current)) {
      setDraft(undefined)
      return
    }
    const outcome = await actions.setConfig(spec.key, result.value)
    if (outcome?.ok === true) setDraft(undefined)
  }
  let control
  if (spec.kind === 'boolean') {
    control = h('label', { className: 'skn_checkRow', htmlFor: base },
      h('input', {
        id: base,
        className: 'skn_checkbox',
        type: 'checkbox',
        checked: current === true,
        disabled: writable === false,
        'aria-disabled': busy ? true : undefined,
        'aria-busy': busy ? true : undefined,
        onChange: (event) => { if (!busy && writable !== false && event.target.checked !== (current === true)) actions.setConfig(spec.key, event.target.checked) },
      }),
      h('span', { className: 'skn_checkText' }, t(spec.labelKey)),
    )
  } else if (spec.kind === 'select') {
    control = h('select', {
      id: base,
      className: 'skn_input skn_select',
      value: String(current ?? ''),
      disabled: writable === false,
      'aria-disabled': busy ? true : undefined,
      'aria-busy': busy ? true : undefined,
      onChange: (event) => { if (!busy && writable !== false && event.target.value !== String(current ?? '')) actions.setConfig(spec.key, event.target.value) },
    }, ...(spec.options ?? []).map(([value, labelKey]) => h('option', { key: value, value }, t(labelKey))))
  } else if (spec.kind === 'number') {
    control = h('input', {
      id: base,
      className: error !== undefined ? 'skn_input skn_inputInvalid' : 'skn_input',
      type: 'number',
      value: shown,
      min: spec.min,
      max: spec.max,
      disabled: writable === false,
      'aria-invalid': error !== undefined ? true : undefined,
      'aria-busy': busy ? true : undefined,
      'aria-disabled': busy ? true : undefined,
      onChange: (event) => { setDraft(event.target.value); if (localError !== undefined) setLocalError(undefined) },
      onBlur: (event) => { if (!busy) commit(event.target.value) },
      onKeyDown: (event) => {
        if (event.key === 'Enter') { event.preventDefault?.(); if (!busy) commit(event.currentTarget.value) }
        if (event.key === 'Escape') { setDraft(undefined); setLocalError(undefined) }
      },
    })
  } else {
    control = h('input', {
      id: base,
      className: error !== undefined ? 'skn_input skn_inputInvalid' : 'skn_input',
      type: 'text',
      value: shown,
      disabled: writable === false,
      'aria-invalid': error !== undefined ? true : undefined,
      'aria-busy': busy ? true : undefined,
      'aria-disabled': busy ? true : undefined,
      onChange: (event) => { setDraft(event.target.value); if (localError !== undefined) setLocalError(undefined) },
      onBlur: (event) => { if (!busy) commit(event.target.value) },
      onKeyDown: (event) => {
        if (event.key === 'Enter') { event.preventDefault?.(); if (!busy) commit(event.currentTarget.value) }
        if (event.key === 'Escape') { setDraft(undefined); setLocalError(undefined) }
      },
    })
  }
  return h('div', { className: spec.kind === 'boolean' ? 'skn_configRow skn_configRowBoolean' : 'skn_configRow', 'data-skn-field': spec.key, 'data-skn-kind': spec.kind },
    h('div', { className: 'skn_configHead' },
      spec.kind === 'boolean' ? null : h('label', { className: 'skn_configLabel', htmlFor: base }, t(spec.labelKey)),
      busy ? h('span', { className: 'skn_muted skn_fieldStatus', role: 'status' }, h(Spinner), t('config.fieldSaving')) : null,
      spec.resettable ? h('button', {
        type: 'button',
        className: 'skn_reset',
        'data-skn-reset': spec.key,
        disabled: writable === false || busy,
        onClick: () => { if (busy || writable === false) return; setDraft(undefined); setLocalError(undefined); actions.resetConfig(spec.key) },
      }, t('config.reset')) : null,
    ),
    control,
    spec.kind === 'boolean' ? null : h('p', { className: 'skn_hint', id: base + '-hint' }, t(spec.hintKey)),
    errorText === undefined ? null : h('p', { className: 'skn_invalid', id: base + '-error', role: 'alert' }, errorText),
  )
}

function EntryModeField(props) {
  const { t, value, pending, error, writable, actions } = props
  const busy = pending !== undefined
  const current = value === 'settings' ? 'settings' : 'sidebar'
  const option = (optionValue, labelKey) => h('label', { className: 'skn_entryOption', htmlFor: 'skill-mcp-panel-entry-mode-' + optionValue },
    h('input', {
      type: 'radio',
      id: 'skill-mcp-panel-entry-mode-' + optionValue,
      name: 'skill-mcp-panel-entry-mode',
      value: optionValue,
      checked: current === optionValue,
      disabled: writable === false,
      'aria-disabled': busy ? true : undefined,
      'aria-busy': busy ? true : undefined,
      'data-skn-entry-option': optionValue,
      onChange: () => { if (!busy && writable !== false && current !== optionValue) actions.setEntryMode(optionValue) },
    }),
    h('span', null, t(labelKey)),
  )
  return h('div', { className: 'skn_settingsSection', id: 'skill-mcp-panel-entry-mode', role: 'radiogroup', 'aria-label': t('entryMode.label'), 'data-skn-entry-mode': 'true' },
    h('h3', { className: 'skn_settingsTitle' }, t('settings.entry')),
    h('div', { className: 'skn_entryOptions' }, option('sidebar', 'entryMode.sidebar'), option('settings', 'entryMode.settings')),
    h('p', { className: 'skn_hint' }, t('entryMode.hint')),
    busy ? h('p', { className: 'skn_muted', role: 'status' }, h(Spinner), t('config.fieldSaving')) : null,
    error === undefined ? null : h('p', { className: 'skn_invalid', role: 'alert' }, t('config.fieldFailed') + ': ' + (localizedDetail(t, error.detailCode, error.detailParams) ?? (typeof error.detail === 'string' ? error.detail : t(error.key ?? 'mcp.error.generic', error.params ?? {})))),
  )
}

export function SettingsView(props) {
  const { t, doc, ui, actions, pending } = props
  react.useEffect(() => {
    if (!ui.settingsFocus) return
    const map = { health: 'skn-health-panel', roots: 'skn-source-add-input', duplicatePolicy: 'skill-mcp-panel-page-duplicatePolicy', entry: 'skill-mcp-panel-entry-mode' }
    const id = map[ui.settingsFocus]
    if (!id) return
    try {
      if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return
      const node = document.getElementById(id)
      if (node && typeof node.scrollIntoView === 'function') node.scrollIntoView({ block: 'nearest' })
      if (node && typeof node.focus === 'function') node.focus()
    } catch {}
  }, [ui.settingsFocus])
  const config = doc.config ?? {}
  const writable = doc.writable !== false
  const configErrors = ui.configErrors ?? {}
  const renderField = (spec) => h(FieldRow, {
    key: spec.key, t, spec,
    current: config[spec.key],
    pending: pending['config:' + spec.key],
    fieldError: configErrors[spec.key],
    writable, actions,
  })
  return h('div', { className: 'skn_settingsView', 'data-skn-settings': 'true' },
    h(HealthPanel, { t, doc, actions }),
    h(SourcesEditor, { t, doc, ui, pending, actions }),
    h('section', { className: 'skn_settingsSection' },
      h('h3', { className: 'skn_settingsTitle' }, t('settings.discovery')),
      ...fieldsForGroup('rules').map(renderField),
    ),
    h('section', { className: 'skn_settingsSection' },
      h('h3', { className: 'skn_settingsTitle' }, t('settings.conflicts')),
      ...fieldsForGroup('conflicts').map(renderField),
      (doc.conflicts ?? []).length > 0 ? h('button', { type: 'button', className: 'skn_linkButton', onClick: () => actions.openConflicts(null) }, t('health.viewConflicts', { count: (doc.conflicts ?? []).length })) : null,
    ),
    h(EntryModeField, {
      t, value: config.entryMode, pending: pending['config:entryMode'], error: configErrors.entryMode,
      writable, actions,
    }),
    h('details', { className: 'skn_settingsSection skn_advancedSettings', 'data-skn-advanced': 'true' },
      h('summary', { className: 'skn_settingsTitle' }, t('settings.advanced')),
      h('p', { className: 'skn_hint' }, t('settings.advancedHint')),
      ...fieldsForGroup('advanced').map(renderField),
    ),
  )
}
