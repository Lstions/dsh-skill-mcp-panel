import { h } from '../../dom.js'
import { filterConflicts } from '../../store/selectors.js'

export function ConflictsToolBand(props) {
  const { t, doc, ui, actions } = props
  const conflicts = Array.isArray(doc?.conflicts) ? doc.conflicts : []
  const filtered = filterConflicts(conflicts, ui.conflictsQuery ?? '')
  return h('div', { className: 'skn_bandItems', 'data-skn-band-items': 'true' },
    h('input', {
      type: 'search',
      id: 'skn-conflicts-search',
      className: 'skn_input skn_searchInput skn_chromeSearch',
      placeholder: t('conflicts.search'),
      'aria-label': t('conflicts.search'),
      value: ui.conflictsQuery ?? '',
      onChange: (event) => actions.setUi({ conflictsQuery: event.target.value }),
    }),
    h('span', { className: 'skn_muted skn_count skn_chromeCount', 'data-skn-conflicts-count': 'true' }, t('conflicts.total', { count: filtered.length })),
  )
}
