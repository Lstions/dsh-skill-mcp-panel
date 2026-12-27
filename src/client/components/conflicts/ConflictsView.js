import { h, safeToken } from '../../dom.js'
import { CopyButton, EmptyState, Badge } from '../atoms.js'
import { filterConflicts, conflictQuickFix, policyView, localizedDetail } from '../../store/selectors.js'

function candidateRow(props) {
  const { t, conflict, candidate, role, actions, fix, preview, onUse, writable } = props
  const root = typeof candidate?.root === 'string' ? candidate.root : candidate?.root?.path ?? ''
  const label = role === 'winner' ? t('conflicts.winner') : t('conflicts.loser')
  const rootLabel = root === '' ? t('skills.source.builtin') : (root.split('/').filter(Boolean).slice(-2).join('/') || root)
  return h('div', { className: 'skn_conflictCandidate', 'data-skn-conflict-row': role },
    h('span', { className: role === 'winner' ? 'skn_badge skn_badge-ok' : 'skn_badge skn_badge-muted' }, label),
    h('span', { className: 'skn_muted skn_conflictRoot', title: root || undefined }, rootLabel),
    h('code', { className: 'skn_code skn_conflictPath' }, candidate?.path || '—'),
    h(CopyButton, { label: t('skills.copyPath', { name: conflict.name }), text: candidate?.path, actions }),
    role === 'loser' && writable !== false && fix !== undefined && fix.eligible === true
      ? h('button', {
          type: 'button',
          id: 'skn-conflict-use-' + safeToken(conflict.name) + '-' + safeToken(root),
          className: 'skn_button skn_buttonSmall',
          'data-skn-conflict-use': 'true',
          'data-skn-conflict-use-root': root,
          'aria-expanded': preview === true,
          onClick: onUse,
        }, t('conflicts.useThis'))
      : null,
  )
}

export function ConflictsView(props) {
  const { t, doc, ui, actions, pending } = props
  const conflicts = Array.isArray(doc?.conflicts) ? doc.conflicts : []
  const roots = Array.isArray(doc?.config?.roots) ? doc.config.roots : []
  const config = { ...(doc?.config ?? {}), roots, providerName: doc?.config?.providerName }
  const query = ui.conflictsQuery ?? ''
  const filtered = filterConflicts(conflicts, query)
  const preview = ui.conflictMovePreview ?? null
  const fixError = ui.conflictFixError ?? null
  const movePending = pending['roots'] !== undefined
  if (conflicts.length === 0) {
    return h('div', { className: 'skn_conflictsView', 'data-skn-conflicts-view': 'true' },
      h(EmptyState, { title: t('empty.conflicts'), hint: t('conflicts.emptyHint') }),
    )
  }
  const writable = doc?.writable !== false
  const cards = filtered.map((conflict) => {
    const policy = policyView(conflict, { config })
    const fix = conflictQuickFix(conflict, { config, conflicts, roots })
    const highlighted = ui.conflictHighlight === conflict.name
    const isPreview = preview !== null && preview.name === conflict.name
    const previewLoser = isPreview ? fix.losers.find((entry) => entry.root === preview.root) : undefined
    const previewRootLabel = isPreview ? (preview.root.split('/').filter(Boolean).slice(-2).join('/') || preview.root) : ''
    const error = fixError !== null && fixError.name === conflict.name ? fixError : null
    const errorReason = error === null ? undefined : (error.key === 'conflicts.error'
      ? t('conflicts.error', { reason: localizedDetail(t, error.detailCode, error.detailParams) ?? (typeof error.detail === 'string' && error.detail !== '' ? error.detail : t('mcp.error.generic')) })
      : t(error.key ?? 'conflicts.externalHint', error.params ?? {}))
    const reasonKey = fix.eligible === true ? undefined : (fix.reasonKey ?? (conflict.resolvable === false ? 'conflicts.unresolvableHint' : policy.error ? 'conflicts.errorPolicyHint' : 'conflicts.externalHint'))
    const showPolicyError = policy.error
    const badge = fix.eligible === true
      ? { tone: 'ok', key: 'conflicts.resolvable' }
      : fix.reasonKey === 'conflicts.errorPolicyHint'
        ? { tone: 'muted', key: 'conflicts.needsPolicy' }
        : { tone: 'muted', key: 'conflicts.unresolvable' }
    return h('li', {
      key: conflict.name,
      className: highlighted ? 'skn_conflictCard skn_conflictHighlight' : 'skn_conflictCard',
      'data-skn-conflict': conflict.name,
      'data-skn-conflict-highlight': highlighted ? 'true' : undefined,
    },
      h('div', { className: 'skn_conflictHead' },
        h('strong', { className: 'skn_conflictName' }, conflict.name),
        h(Badge, { tone: badge.tone }, t(badge.key)),
        h('button', { type: 'button', className: 'skn_linkButton skn_conflictSettingsLink', onClick: () => actions.openSettings('duplicatePolicy') }, t('conflicts.openSettings')),
      ),
      h('p', { className: 'skn_muted' }, t('conflicts.policy', { policy: t(policy.policyKey) })),
      showPolicyError ? h('p', { className: 'skn_hint skn_warnText' }, t('conflicts.errorPolicyHint')) : null,
      showPolicyError ? h('button', { type: 'button', className: 'skn_linkButton', onClick: () => actions.openSettings('duplicatePolicy') }, t('conflicts.action.policy')) : null,
      h('div', { className: 'skn_conflictCandidates' },
        candidateRow({ t, conflict, candidate: conflict.winner, role: 'winner', actions, writable }),
        ...(Array.isArray(conflict.losers) ? conflict.losers : []).map((loser, index) => {
          const loserRoot = typeof loser?.root === 'string' ? loser.root : loser?.root?.path ?? ''
          const fixEntry = fix.losers.find((entry) => entry.root === loserRoot)
          return h('div', { key: 'l' + index, className: 'skn_conflictCandidateWrap' },
            candidateRow({
              t, conflict, candidate: loser, role: 'loser', actions, writable,
              fix: fixEntry,
              preview: isPreview && preview.root === loserRoot,
              onUse: () => {
                if (movePending) return
                actions.viewConflictMove(loserRoot, conflict.name)
              },
            }),
          )
        }),
      ),
      h('p', { className: 'skn_hint' }, t(policy.explainKey)),
      writable === false ? h('p', { className: 'skn_hint skn_warnText' }, t('readOnlyDetail')) : null,
      reasonKey !== undefined && !showPolicyError ? h('p', { className: 'skn_hint' }, t(reasonKey)) : null,
      isPreview ? h('div', { className: 'skn_conflictPreview', 'data-skn-conflict-preview': 'true', onKeyDown: (event) => {
        if (event.key === 'Escape') {
          event.preventDefault?.()
          event.stopPropagation?.()
          if (!movePending) actions.cancelConflictMove()
        }
      } },
        h('h4', { className: 'skn_sectionTitle' }, t('conflicts.preview.title', { root: previewRootLabel })),
        h('p', { className: 'skn_hint' }, t('conflicts.preview.move', { root: previewRootLabel, index: roots.indexOf(preview.root) + 1 })),
        h('p', { className: 'skn_hint' }, t('conflicts.preview.winner', { path: preview.newWinnerPath })),
        (Array.isArray(preview.affected) && preview.affected.length > 0)
          ? h('p', { className: 'skn_hint' }, t('conflicts.preview.others', { count: preview.affected.length, names: preview.affected.join('、') }))
          : h('p', { className: 'skn_hint' }, t('conflicts.preview.noOthers')),
        h('p', { className: 'skn_hint' }, t('conflicts.preview.note')),
        error === null ? null : h('div', { className: 'skn_formError', id: 'skn-conflict-error', role: 'alert', tabIndex: -1, 'data-skn-conflict-error': 'true' },
          h('p', { className: 'skn_invalid' }, errorReason),
          typeof error.detail === 'string' && error.detail !== '' ? h('details', { className: 'skn_noticeTech' }, h('summary', null, t('skills.notice.tech')), h('code', { className: 'skn_code' }, error.detail)) : null,
        ),
        h('div', { className: 'skn_inlineActions' },
          h('button', {
            type: 'button',
            id: 'skn-conflict-confirm',
            className: 'skn_button skn_buttonSmall skn_buttonPrimary',
            'data-skn-conflict-confirm': 'true',
            'aria-disabled': (movePending || writable === false) ? true : undefined,
            'aria-busy': movePending ? true : undefined,
            onClick: () => { if (!movePending && writable !== false && previewLoser !== undefined) actions.confirmConflictMove() },
          }, t('conflicts.confirmMove')),
          h('button', {
            type: 'button',
            id: 'skn-conflict-cancel',
            className: 'skn_button skn_buttonSmall',
            'data-skn-conflict-cancel': 'true',
            onClick: () => { if (!movePending) actions.cancelConflictMove() },
          }, t('conflicts.cancel')),
        ),
      ) : null,
    )
  })
  return h('div', { className: 'skn_conflictsView', 'data-skn-conflicts-view': 'true' },
    filtered.length === 0
      ? h(EmptyState, { title: t('conflicts.emptySearch'), hint: t('empty.searchHint') },
          h('button', { type: 'button', className: 'skn_button skn_buttonSmall', 'data-skn-clear-search': 'true', onClick: () => actions.setUi({ conflictsQuery: '' }) }, t('conflicts.clearSearch')))
      : h('ul', { className: 'skn_conflictList', 'data-skn-conflicts-list': 'true' }, ...cards),
  )
}
