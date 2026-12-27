import { h } from '../../dom.js'
import { deriveSkillsView } from '../../store/selectors.js'

/** Narrow-screen inline (non-modal) filter panel: category/source/clear/done. */
export function FiltersPanel(props) {
  const { t, doc, ui, actions } = props
  const view = props.view ?? deriveSkillsView(doc, ui, t)
  const onKeyDown = (event) => {
    if (event.key === 'Escape') { event.preventDefault?.(); event.stopPropagation?.(); actions.closeFilters() }
  }
  return h('div', {
    id: 'skn-filters-panel',
    className: 'skn_filtersPanel',
    role: 'region',
    'aria-label': t('filters.panel'),
    'data-skn-filters-panel': 'true',
    onKeyDown,
  },
    h('div', { className: 'skn_filtersField' },
      h('label', { className: 'skn_filtersLabel', htmlFor: 'skn-filters-panel-category' }, t('skills.filterCategory')),
      h('select', {
        id: 'skn-filters-panel-category',
        className: 'skn_input skn_select',
        'data-skn-filters-category': 'true',
        'aria-label': t('skills.filterCategory'),
        value: ui.categoryFilter ?? '',
        onChange: (event) => actions.setCategory(event.target.value),
      },
        h('option', { value: '' }, t('skills.filterCategoryAll')),
        ...view.categoryOptions.map((option) => h('option', { key: option.value === '' ? '__uncategorized__' : option.value, value: option.value === '' ? '__uncategorized__' : option.value }, t('skills.option.count', { label: option.label, count: option.count }))),
      ),
    ),
    h('div', { className: 'skn_filtersField' },
      h('label', { className: 'skn_filtersLabel', htmlFor: 'skn-filters-panel-root' }, t('skills.filterRoot')),
      h('select', {
        id: 'skn-filters-panel-root',
        className: 'skn_input skn_select',
        'data-skn-filters-root': 'true',
        'aria-label': t('skills.filterRoot'),
        value: ui.rootFilter ?? '',
        onChange: (event) => actions.setRoot(event.target.value),
      },
        h('option', { value: '' }, t('skills.filterRootAll')),
        ...view.sourceOptions.map((option) => h('option', { key: option.value, value: option.value, title: option.title }, t('skills.option.count', { label: option.label, count: option.count }))),
      ),
    ),
    h('div', { className: 'skn_filtersActions' },
      view.filtering ? h('button', { type: 'button', className: 'skn_button skn_buttonSmall skn_buttonGhost', 'data-skn-filters-clear': 'true', 'aria-label': t('skills.filters.clear'), onClick: () => { actions.resetFilters(); actions.requestFocus('skn-filters-done') } }, t('skills.filters.clear')) : null,
      h('button', { type: 'button', id: 'skn-filters-done', className: 'skn_button skn_buttonSmall skn_buttonPrimary', onClick: () => actions.closeFilters() }, t('filters.done')),
    ),
  )
}
