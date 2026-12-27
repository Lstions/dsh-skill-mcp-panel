import react from 'react'
import { h, safeToken } from '../../dom.js'
import { Badge, CopyButton, EmptyState, Switch } from '../atoms.js'
import { HighlightText } from './HighlightText.js'
import {
  deriveSkillsView, skillState, skillStateLabelKey, toggleLabelKey, sourceLabel,
} from '../../store/selectors.js'

function StatusBadge(props) {
  const { t, skill } = props
  const state = skillState(skill)
  const tone = state === 'enabled' ? 'ok' : state === 'ineffective' ? 'warn' : 'off'
  return h(Badge, { tone }, t(skillStateLabelKey(skill)))
}

function SkillRow(props) {
  const { t, skill, state, conflict, expanded, selected, pendingSkill, bulkPending, writable, actions, conflictNames, tokens } = props
  const name = skill.name
  const suffix = safeToken(name)
  const selectDisabled = !writable
  const toggleLabel = t(toggleLabelKey(skill), { name })
  const rowDisabled = bulkPending
  return h('tr', {
    className: selected ? 'skn_skillRow skn_skillRowSelected' : 'skn_skillRow',
    'data-skn-skill': name,
    'data-skn-skill-state': state,
    'data-skn-skill-selected': selected ? 'true' : undefined,
  },
    h('td', { className: 'skn_colCheck' },
      h('label', { className: 'skn_checkHit' },
        h('input', {
          type: 'checkbox',
          className: 'skn_rowCheck',
          checked: selected === true,
          disabled: selectDisabled,
          'aria-disabled': rowDisabled ? true : undefined,
          'aria-label': t('skills.selectRow', { name }),
          'data-skn-row-select': name,
          onChange: (event) => { if (!rowDisabled && writable) actions.selectSkill(name, event.target.checked) },
        }),
        h('span', { className: 'skn_checkBox', 'aria-hidden': 'true' }),
      ),
    ),
    h('th', { scope: 'row', className: 'skn_colSkill' },
      h('div', { className: 'skn_skillMain' },
        h('div', { className: 'skn_skillNameLine' },
          h('button', {
            type: 'button',
            id: 'skn-skill-toggle-' + suffix,
            className: 'skn_skillNameButton',
            'data-skn-skill-toggle': name,
            'aria-expanded': expanded === true,
            'aria-controls': expanded === true ? 'skn-skill-detail-' + suffix : undefined,
            onClick: () => actions.toggleExpand(name),
          }, h('span', { className: 'skn_skillName' }, h(HighlightText, { text: name, terms: tokens }))),
          conflictNames.has(name) ? h('span', { className: 'skn_badge skn_badge-warn skn_conflictChip' }, t('skills.state.conflict')) : null,
          h('span', { className: 'skn_rowInlineStatus' }, h(StatusBadge, { t, skill })),
        ),
        h('p', { className: 'skn_rowDesc' }, h(HighlightText, { text: skill.description ?? '', terms: tokens })),
        h('span', { className: 'skn_rowInlineSource skn_muted' }, sourceLabel(skill.root, t) + (skill.category ? ' · ' + skill.category : '')),
      ),
    ),
    h('td', { className: 'skn_colStatus' }, h(StatusBadge, { t, skill })),
    h('td', { className: 'skn_colSource' },
      h('span', { className: 'skn_sourceShort', title: skill.root || undefined }, sourceLabel(skill.root, t)),
      h('span', { className: 'skn_muted skn_categoryLabel' }, skill.category && skill.category !== '' ? skill.category : t('skills.uncategorised')),
    ),
    h('td', { className: 'skn_colToggle' },
      h(Switch, {
        id: 'skn-skill-switch-' + suffix,
        switchName: name,
        checked: skill.enabled !== false,
        disabled: !writable,
        busy: pendingSkill === true || rowDisabled,
        label: toggleLabel,
        title: toggleLabel,
        onChange: () => { if (writable && !pendingSkill && !rowDisabled) actions.toggleSkill(skill) },
      }),
    ),
  )
}

export function SkillsListView(props) {
  const { t, doc, ui, actions, pending } = props
  const view = props.view ?? deriveSkillsView(doc, ui, t)
  const writable = doc.writable !== false
  const selected = Array.isArray(ui.selected) ? ui.selected : []
  const selectedSet = new Set(selected)
  const byName = new Map((doc.skills ?? []).map((skill) => [skill.name, skill]))
  const selectedSkills = selected.map((name) => byName.get(name)).filter(Boolean)
  const conflictByName = new Map((doc.conflicts ?? []).map((conflict) => [conflict.name, conflict]))
  const bulkPending = pending['bulk:skills'] !== undefined
  const undoPending = pending['undo'] !== undefined
  const lock = bulkPending || undoPending
  const filteredNames = view.filtered.map((skill) => skill.name)
  const allSelected = filteredNames.length > 0 && filteredNames.every((name) => selectedSet.has(name))
  const someSelected = filteredNames.some((name) => selectedSet.has(name)) && !allSelected
  const selectAllRef = react.useRef(undefined)
  react.useEffect(() => {
    const el = selectAllRef.current
    if (el !== undefined && el !== null) {
      try { el.indeterminate = someSelected } catch {}
    }
  }, [someSelected, allSelected])
  const bulkConfirm = ui.bulkConfirm
  const confirmNames = bulkConfirm && Array.isArray(bulkConfirm.names) ? bulkConfirm.names : []
  const confirmCount = confirmNames.length
  const skippedCount = Math.max(0, selected.length - confirmCount)
  const enableCount = selectedSkills.filter((skill) => skill.enabled === false).length
  const disableCount = selectedSkills.filter((skill) => skill.enabled !== false).length

  const emptyTitle = view.total === 0
    ? (String(ui.query ?? '').trim() !== '' ? t('empty.search', { query: ui.query }) : (view.filtering ? t('empty.filter') : t('empty.skills')))
    : undefined
  const emptyHint = view.filtering ? t('empty.searchHint') : t('empty.skillsHint')

  const bulkBar = selected.length === 0 ? null : (bulkConfirm
    ? h('div', {
        className: 'skn_bulkBar skn_bulkConfirm',
        role: 'region',
        'aria-label': t('bulk.region'),
        'data-skn-bulk': 'true',
        'data-skn-confirm': 'true',
        'aria-busy': bulkPending ? true : undefined,
        onKeyDown: (event) => {
          if (event.key === 'Escape') {
            event.preventDefault?.()
            event.stopPropagation?.()
            if (!bulkPending) actions.cancelBulkConfirm()
          }
        },
      },
        h('p', { className: 'skn_bulkTitle' }, t('bulk.confirm.title', { count: confirmCount })),
        skippedCount > 0 ? h('p', { className: 'skn_hint' }, t('bulk.confirm.skip', { count: skippedCount })) : null,
        h('p', { className: 'skn_hint' }, t('bulk.confirm.note')),
        h('div', { className: 'skn_inlineActions' },
          h('button', {
            type: 'button',
            id: 'skn-bulk-confirm',
            className: 'skn_button skn_buttonSmall skn_buttonPrimary',
            'data-skn-bulk-confirm': 'true',
            'aria-disabled': bulkPending ? true : undefined,
            onClick: () => { if (!bulkPending) actions.confirmBulkDisable() },
          }, t('bulk.confirm.confirm', { count: confirmCount })),
          h('button', {
            type: 'button',
            id: 'skn-bulk-cancel',
            className: 'skn_button skn_buttonSmall',
            'data-skn-bulk-cancel': 'true',
            onClick: () => { if (!bulkPending) actions.cancelBulkConfirm() },
          }, t('bulk.cancel')),
        ),
      )
    : h('div', {
        className: 'skn_bulkBar',
        role: 'region',
        'aria-label': t('bulk.region'),
        'data-skn-bulk': 'true',
        'aria-busy': bulkPending ? true : undefined,
      },
        h('span', { className: 'skn_bulkCount', 'aria-live': 'polite' }, t('bulk.selectedScope', { selected: selected.length, total: view.total })),
        h('div', { className: 'skn_inlineActions' },
          h('button', {
            type: 'button',
            className: 'skn_button skn_buttonSmall',
            'data-skn-bulk-enable': 'true',
            'aria-disabled': (!writable || bulkPending || enableCount === 0) ? true : undefined,
            onClick: () => { if (writable && !bulkPending && enableCount > 0) actions.bulkEnableSelected() },
          }, t('bulk.enable', { count: enableCount })),
          h('button', {
            type: 'button',
            id: 'skn-bulk-disable',
            className: 'skn_button skn_buttonSmall skn_buttonDanger',
            'data-skn-bulk-disable': 'true',
            'aria-disabled': (!writable || bulkPending || disableCount === 0) ? true : undefined,
            onClick: () => { if (writable && !bulkPending && disableCount > 0) actions.requestBulkDisable() },
          }, t('bulk.disable', { count: disableCount })),
          h('button', {
            type: 'button',
            className: 'skn_button skn_buttonSmall skn_buttonGhost',
            'data-skn-bulk-clear': 'true',
            'aria-disabled': bulkPending ? true : undefined,
            onClick: () => { if (!bulkPending) actions.clearSelection() },
          }, t('bulk.clear')),
        ),
      ))

  const table = view.total === 0 ? null : h('table', { className: 'skn_skillTable', id: 'skn-skills-table', 'data-skn-skills-table': 'true' },
    h('caption', { className: 'skn_srOnly' }, t('skills.table.caption', { total: view.total, shown: view.shown })),
    h('thead', null,
      h('tr', null,
        h('th', { scope: 'col', className: 'skn_colCheck' },
          h('label', { className: 'skn_checkHit skn_checkHitHead' },
            h('input', {
              type: 'checkbox',
              className: 'skn_selectAll',
              ref: selectAllRef,
              checked: allSelected,
              'aria-checked': someSelected ? 'mixed' : allSelected === true,
              disabled: !writable || filteredNames.length === 0,
              'aria-disabled': lock ? true : undefined,
              'aria-label': t('skills.selectAll', { count: view.total }),
              'data-skn-select-all': 'true',
              onChange: () => { if (writable && !lock) actions.selectAllFiltered(filteredNames) },
            }),
            h('span', { className: 'skn_checkBox', 'aria-hidden': 'true' }),
          ),
        ),
        h('th', { scope: 'col', className: 'skn_colSkill' }, t('skills.table.skill')),
        h('th', { scope: 'col', className: 'skn_colStatus' }, t('skills.table.status')),
        h('th', { scope: 'col', className: 'skn_colSource' }, t('skills.table.source')),
        h('th', { scope: 'col', className: 'skn_colToggle' }, t('skills.table.toggle')),
      ),
    ),
    h('tbody', null,
      ...view.items.flatMap((skill) => {
        const state = skillState(skill)
        const expanded = ui.expanded?.[skill.name] === true
        const pendingSkill = pending['skill:' + skill.name] !== undefined
        const row = h(SkillRow, {
          key: skill.name,
          t, skill, state,
          conflict: conflictByName.get(skill.name),
          expanded,
          selected: selectedSet.has(skill.name),
          pendingSkill, bulkPending: lock,
          writable, actions,
          conflictNames: view.conflictNames,
          tokens: view.tokens,
        })
        if (!expanded) return [row]
        const detailNode = h('tr', { key: skill.name + '-detail', className: 'skn_detailRow', id: 'skn-skill-detail-' + safeToken(skill.name), 'data-skn-skill-detail': skill.name },
          h('td', { colSpan: 5 },
            h('div', { className: 'skn_detailGrid' },
              h('dl', { className: 'skn_detailFacts' },
                h('div', { className: 'skn_detailField skn_detailFieldWide' },
                  h('dt', null, t('skills.field.path')),
                  h('dd', { className: 'skn_detailPath' },
                    h('code', { className: 'skn_code' }, skill.path || '—'),
                    skill.path ? h(CopyButton, { label: t('skills.copyPath', { name: skill.name }), text: skill.path, actions }) : null,
                    h('button', { type: 'button', className: 'skn_linkButton', 'aria-label': t('skills.copyName', { name: skill.name }), onClick: () => actions.copyValue(skill.name, t('skills.copyName', { name: skill.name })) }, t('skills.copyNameAction')),
                  ),
                ),
                h('div', { className: 'skn_detailField' }, h('dt', null, t('skills.field.root')), h('dd', null, h('code', { className: 'skn_code' }, skill.root || t('skills.source.builtin')))),
                h('div', { className: 'skn_detailField' }, h('dt', null, t('skills.field.category')), h('dd', null, skill.category && skill.category !== '' ? skill.category : t('skills.uncategorised'))),
                h('div', { className: 'skn_detailField' }, h('dt', null, t('skills.detail.advanced')), h('dd', null, t('skills.field.provider') + ': ' + (skill.provider || '—') + ' · ' + t('skills.field.rank') + ': ' + String(skill.rank ?? '—'))),
                h('div', { className: 'skn_detailField' }, h('dt', null, t('skills.field.model')), h('dd', null, skill.modelInvocable === true ? t('common.yes') : t('common.no'))),
                h('div', { className: 'skn_detailField' }, h('dt', null, t('skills.field.user')), h('dd', null, skill.userInvocable === true ? t('common.yes') : t('common.no'))),
              ),
              state === 'ineffective' ? h('p', { className: 'skn_hint skn_detailExplain' }, t('skills.state.ineffectiveExplain', { provider: (skill.shadowedBy ?? skill.provider) === 'nearer-layer' ? t('skills.provider.nearerLayer') : (skill.shadowedBy ?? skill.provider ?? '?') })) : null,
              conflictByName.has(skill.name) ? h('div', { className: 'skn_detailConflict' },
                h('p', { className: 'skn_hint' }, t('skills.detail.conflict', { count: 1 + ((conflictByName.get(skill.name)?.losers ?? []).length) })),
                h('button', { type: 'button', className: 'skn_linkButton', onClick: () => actions.viewConflicts(skill.name) }, t('skills.viewConflicts')),
              ) : null,
            ),
          ),
        )
        return [row, detailNode]
      }),
    ),
  )

  const footer = view.total === 0 ? null : h('div', { className: 'skn_listFooter', 'data-skn-list-footer': 'true' },
    (view.total > 50 || String(ui.query ?? '').trim() !== '') ? h('span', { className: 'skn_muted' }, t('skills.footer.showing', { shown: view.shown, total: view.total })) : null,
    view.hasMore ? h('button', {
      type: 'button',
      className: 'skn_button skn_buttonSmall',
      'data-skn-show-more': 'true',
      'aria-controls': 'skn-skills-table',
      onClick: () => actions.showMore(),
    }, t('skills.showMore', { count: view.remaining })) : null,
  )

  const empty = view.total === 0 ? h(EmptyState, {
    title: emptyTitle,
    hint: emptyHint,
  }, view.filtering ? h('button', { type: 'button', className: 'skn_button skn_buttonSmall', 'data-skn-clear-filters': 'true', 'aria-label': t('skills.filters.clear'), onClick: () => actions.resetFilters() }, t('skills.filters.clear')) : null) : null

  return h('div', { className: 'skn_listView', 'data-skn-list-view': 'true' },
    view.searchBroadHint ? h('p', { className: 'skn_hint', 'data-skn-search-broad': 'true' }, t('skills.searchBroad', { count: view.total })) : null,
    bulkBar,
    empty,
    table,
    footer,
  )
}
