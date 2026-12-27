import react from 'react'
import { h } from '../../dom.js'
import { deriveSkillsView } from '../../store/selectors.js'
import { AlertButton } from './AlertButton.js'
import { FilterButton } from './FilterButton.js'

export function SkillsToolBand(props) {
  const { t, doc, ui, actions, pending, alertTotal, alertsOpen, filtersOpen } = props
  const view = props.view ?? deriveSkillsView(doc, ui, t)
  const writable = doc.writable !== false
  const filteredNames = view.filtered.map((skill) => skill.name)
  const selected = Array.isArray(ui.selected) ? ui.selected : []
  const selectedSet = new Set(selected)
  const allSelected = filteredNames.length > 0 && filteredNames.every((name) => selectedSet.has(name))
  const someSelected = filteredNames.some((name) => selectedSet.has(name)) && !allSelected
  const bulkPending = pending !== undefined && pending['bulk:skills'] !== undefined
  const undoPending = pending !== undefined && pending['undo'] !== undefined
  const lock = bulkPending || undoPending
  const compactRef = react.useRef(undefined)
  react.useEffect(() => {
    const el = compactRef.current
    if (el !== undefined && el !== null) {
      try { el.indeterminate = someSelected } catch {}
    }
  }, [someSelected, allSelected])
  const activeCount = (String(ui.query ?? '').trim() !== '' ? 1 : 0) + ((ui.statusFilter ?? 'all') !== 'all' ? 1 : 0) + (ui.categoryFilter ? 1 : 0) + (ui.rootFilter ? 1 : 0)
  return h('div', { className: 'skn_bandItems', 'data-skn-band-items': 'true' },
    h(AlertButton, { key: 'alert', t, count: alertTotal, open: alertsOpen === true, onToggle: () => actions.toggleAlerts() }),
    view.filtering ? h('button', {
      key: 'clear',
      type: 'button',
      className: 'skn_button skn_buttonSmall skn_buttonGhost skn_clearFilters',
      'data-skn-clear-filters': 'true',
      'aria-label': t('skills.filters.clear'),
      onClick: () => actions.resetFilters(),
    }, t('skills.filters.clear')) : null,
    h('input', {
      key: 'search',
      type: 'search',
      id: 'skn-skills-search',
      className: 'skn_input skn_searchInput skn_chromeSearch',
      placeholder: t('skills.searchPlaceholder'),
      'aria-label': t('skills.search'),
      value: ui.query ?? '',
      onChange: (event) => actions.setQuery(event.target.value),
    }),
    h('select', {
      key: 'category',
      className: 'skn_input skn_select skn_chromeSelect',
      'data-skn-filter-category': 'true',
      'aria-label': t('skills.filterCategory'),
      value: ui.categoryFilter ?? '',
      onChange: (event) => actions.setCategory(event.target.value),
    },
      h('option', { value: '' }, t('skills.filterCategoryAll')),
      ...view.categoryOptions.map((option) => h('option', {
        key: option.value === '' ? '__uncategorized__' : option.value,
        value: option.value === '' ? '__uncategorized__' : option.value,
      }, t('skills.option.count', { label: option.label, count: option.count }))),
    ),
    h('select', {
      key: 'source',
      className: 'skn_input skn_select skn_chromeSelect',
      'data-skn-filter-root': 'true',
      'aria-label': t('skills.filterRoot'),
      value: ui.rootFilter ?? '',
      onChange: (event) => actions.setRoot(event.target.value),
    },
      h('option', { value: '' }, t('skills.filterRootAll')),
      ...view.sourceOptions.map((option) => h('option', { key: option.value, value: option.value, title: option.title }, t('skills.option.count', { label: option.label, count: option.count }))),
    ),
    view.total === 0 ? null : h('label', { key: 'compact', className: 'skn_compactSelectAll', 'data-skn-select-all-compact': 'true', title: t('skills.selectAll', { count: view.total }) },
      h('input', {
        type: 'checkbox',
        className: 'skn_selectAll',
        ref: compactRef,
        checked: allSelected,
        'aria-checked': someSelected ? 'mixed' : allSelected === true,
        disabled: !writable || filteredNames.length === 0,
        'aria-disabled': lock ? true : undefined,
        'aria-label': t('skills.selectAll', { count: view.total }),
        'data-skn-select-all-compact-input': 'true',
        onChange: () => { if (writable && !lock) actions.selectAllFiltered(filteredNames) },
      }),
      h('span', { className: 'skn_checkBox', 'aria-hidden': 'true' }),
      h('span', null, t('skills.selectAllLabel', { count: view.total })),
    ),
    h(FilterButton, { key: 'filters', t, activeCount, open: filtersOpen === true, onToggle: () => actions.toggleFilters() }),
  )
}
