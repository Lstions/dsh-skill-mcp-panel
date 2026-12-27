import { cx, h } from '../dom.js'

export function Badge(props) {
  const tone = props.tone ?? 'muted'
  return h('span', { className: cx('skn_badge', tone === 'info' ? 'skn_badge-info' : 'skn_badge-' + tone), title: props.title }, props.children)
}

/** Native checkbox switch (keyboard/Space + form semantics preserved) with Host-style visual shell. */
export function Switch(props) {
  return h('span', {
    className: cx('skn_switch', props.busy ? 'skn_isBusy' : undefined),
    'aria-busy': props.busy === true ? true : undefined,
    title: props.title,
  },
    h('input', {
      type: 'checkbox',
      role: 'switch',
      className: 'skn_switchInput',
      checked: props.checked === true,
      disabled: props.disabled === true,
      'aria-label': props.label,
      'aria-checked': props.checked === true,
      'aria-busy': props.busy === true ? true : undefined,
      'aria-disabled': props.busy === true ? true : undefined,
      id: props.id,
      'data-skn-switch': props.switchName,
      onChange: props.onChange,
    }),
    h('span', { className: 'skn_switchTrack', 'aria-hidden': 'true' }, h('span', { className: 'skn_switchThumb' })),
  )
}

export function CopyButton(props) {
  return h('button', {
    type: 'button',
    className: cx('skn_iconButton', props.className),
    'aria-label': props.label,
    title: props.label,
    onClick: (event) => {
      try { event?.stopPropagation?.() } catch {}
      if (props.actions && typeof props.actions.copyValue === 'function') props.actions.copyValue(props.text, props.label)
    },
  }, h('span', { 'aria-hidden': 'true' }, '⧉'))
}

export function InlineError(props) {
  if (props.children === undefined || props.children === null || props.children === '') return null
  return h('p', { className: 'skn_invalid', id: props.id, role: props.role }, props.children)
}

export function EmptyState(props) {
  return h('div', { className: cx('skn_empty', props.className) },
    props.icon === undefined ? null : h('span', { className: 'skn_emptyIcon', 'aria-hidden': 'true' }, props.icon),
    h('p', { className: 'skn_emptyTitle' }, props.title),
    props.hint === undefined ? null : h('p', { className: 'skn_hint' }, props.hint),
    props.children === undefined ? null : h('div', { className: 'skn_emptyActions' }, props.children),
  )
}

export function Spinner() {
  return h('span', { className: 'skn_spinner', 'aria-hidden': 'true' })
}

export function Skeleton(props) {
  return h('div', { className: 'skn_skeleton', 'aria-hidden': 'true', 'data-skn-skeleton': props.rows ?? '4' },
    h('div', { className: 'skn_skeletonBar skn_skeletonWide' }),
    h('div', { className: 'skn_skeletonBar' }),
    h('div', { className: 'skn_skeletonBlock' }),
    h('div', { className: 'skn_skeletonBlock' }),
    h('div', { className: 'skn_skeletonBlock' }),
  )
}
