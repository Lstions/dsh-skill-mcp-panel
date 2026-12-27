import { h } from '../../dom.js'
import { SkillsListView } from './SkillsListView.js'
import { ConflictsView } from '../conflicts/ConflictsView.js'

export function SkillsView(props) {
  const { t, doc, ui, actions, pending } = props
  const subnav = ui.subnav === 'conflicts' ? 'conflicts' : 'skills'
  return h('div', { className: 'skn_skillsView', 'data-skn-skills-view': 'true' },
    subnav === 'conflicts'
      ? h(ConflictsView, { t, doc, ui, actions, pending })
      : h(SkillsListView, { t, doc, ui, actions, pending, view: props.view }),
  )
}
