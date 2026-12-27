import { h } from '../dom.js'
import { localizedDetail } from '../store/selectors.js'

export function NoticeBar(props) {
  const { t, notice, lastWrite, pending, actions } = props
  if (notice === undefined || notice === null) return null
  const tone = notice.tone ?? 'muted'
  const role = tone === 'bad' ? 'alert' : 'status'
  const undo = notice.undo && lastWrite && notice.undo.token === lastWrite.token ? notice.undo : undefined
  let params = notice.params && typeof notice.params === 'object' ? { ...notice.params } : {}
  if (params.provider === 'nearer-layer') params.provider = t('skills.provider.nearerLayer')
  const localized = localizedDetail(t, notice.detailCode, notice.detailParams)
  if (notice.key === 'skills.undoFailed' && (typeof params.reason !== 'string' || params.reason === '')) {
    params.reason = localized ?? (typeof notice.detail === 'string' && notice.detail !== '' ? notice.detail : '')
  }
  let text = t(notice.key, params)
  if (notice.name !== undefined && params.name === undefined) text = text + ' — ' + String(notice.name)
  const undoPending = pending !== undefined && pending['undo'] !== undefined
  const rawDetail = typeof notice.detail === 'string' && notice.detail !== '' ? notice.detail : undefined
  const isOk = tone === 'ok'
  const okDetailKey = notice.key === 'status.applied' || notice.key === 'status.restartRequired' || notice.key === 'status.unchanged'
  const inlineDetail = isOk && okDetailKey && rawDetail !== undefined
  const showRaw = rawDetail !== undefined && !isOk
  const showLocalized = localized !== undefined && localized !== text
  return h('div', {
    className: 'skn_notice skn_noticeBar skn_notice-' + tone,
    id: 'skn-notice',
    tabIndex: -1,
    role,
    'data-skn-notice': tone,
    'aria-live': role === 'alert' ? 'assertive' : 'polite',
  },
    h('span', { className: 'skn_noticeIcon', 'aria-hidden': 'true' }, tone === 'bad' ? '!' : tone === 'warn' ? '⚠' : tone === 'ok' ? '✓' : 'ℹ'),
    h('span', { className: 'skn_noticeBody' },
      h('span', { className: 'skn_noticeText' }, text),
      showLocalized ? h('span', { className: 'skn_muted' }, ' ' + localized) : null,
      inlineDetail ? h('span', { className: 'skn_muted skn_noticeDetail' }, ' ' + rawDetail) : null,
      notice.retried === true ? h('span', { className: 'skn_muted' }, ' ' + t('status.staleRetry')) : null,
      !showRaw ? null : h('details', { className: 'skn_noticeTech' },
        h('summary', null, t('skills.notice.tech')),
        h('code', { className: 'skn_code' }, rawDetail),
      ),
    ),
    undo === undefined ? null : h('button', {
      type: 'button',
      id: 'skn-notice-undo',
      className: 'skn_linkButton skn_noticeUndo',
      'aria-label': t('skills.undoAria'),
      'aria-disabled': undoPending ? true : undefined,
      onClick: () => { if (!undoPending) actions.undoLastAction() },
    }, t('skills.undo')),
    h('button', {
      type: 'button',
      className: 'skn_iconButton skn_noticeClose',
      'aria-label': t('common.dismiss'),
      title: t('common.dismiss'),
      onClick: () => actions.dismissNotice(),
    }, '×'),
  )
}
