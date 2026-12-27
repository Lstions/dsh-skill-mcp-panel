import { h } from '../../dom.js'
import { SkillsToolBand } from './SkillsToolBand.js'
import { ConflictsToolBand } from './ConflictsToolBand.js'
import { McpToolBand } from './McpToolBand.js'

export function ToolBand(props) {
  const { context } = props
  if (context === 'skills') return h('div', { className: 'skn_toolBand skn_toolBandSkills', 'data-skn-tool-band': 'skills' }, h(SkillsToolBand, props))
  if (context === 'conflicts') return h('div', { className: 'skn_toolBand skn_toolBandConflicts', 'data-skn-tool-band': 'conflicts' }, h(ConflictsToolBand, props))
  if (context === 'mcp') return h('div', { className: 'skn_toolBand skn_toolBandMcp', 'data-skn-tool-band': 'mcp' }, h(McpToolBand, props))
  return null
}
