import { h, focusElementById } from '../../dom.js'

/** Status options for the skills list, shared by the chrome radiogroup. */
export function skillStatusOptions(t, counts) {
  const options = [
    { value: 'all', label: t('skills.filterStatus.all'), count: counts.all },
    { value: 'enabled', label: t('skills.filterStatus.enabled'), count: counts.enabled },
    { value: 'disabled', label: t('skills.filterStatus.disabled'), count: counts.disabled },
    { value: 'ineffective', label: t('skills.filterStatus.ineffective'), count: counts.ineffective, ariaLabel: t('skills.filterStatus.ineffectiveAria') + ' ' + counts.ineffective },
  ]
  return options.map((option) => ({ ...option, ariaLabel: option.ariaLabel !== undefined ? option.ariaLabel : option.label + ' ' + option.count }))
}

/** Compact segmented radiogroup: roving tab index, arrow/Home/End keys, single Tab stop. */
export function StatusSegmented(props) {
  const { options, value, onChange, ariaLabelGroup, attr, idPrefix, groupAttr } = props
  let current = 0
  for (let index = 0; index < options.length; index += 1) {
    if (options[index].value === value) { current = index; break }
  }
  const onKeyDown = (event, at) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']
    if (keys.indexOf(event.key) === -1) return
    event.preventDefault?.()
    let next = at
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (at + 1) % options.length
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (at - 1 + options.length) % options.length
    else if (event.key === 'Home') next = 0
    else next = options.length - 1
    const option = options[next]
    onChange(option.value)
    focusElementById(idPrefix + option.value)
  }
  const groupAttrs = { className: 'skn_statusGroup', role: 'radiogroup', 'aria-label': ariaLabelGroup }
  if (groupAttr !== undefined) groupAttrs[groupAttr] = 'true'
  return h('div', groupAttrs, ...options.map((option, at) => {
    const attrs = {
      key: option.value,
      type: 'button',
      role: 'radio',
      id: idPrefix + option.value,
      className: at === current ? 'skn_statusChip skn_statusChipActive' : 'skn_statusChip',
      'aria-checked': at === current,
      'aria-label': option.ariaLabel,
      tabIndex: at === current ? 0 : -1,
      onClick: () => onChange(option.value),
      onKeyDown: (event) => onKeyDown(event, at),
    }
    if (attr !== undefined) attrs[attr] = option.value
    return h('button', attrs, option.label + ' ' + option.count)
  }))
}
