import { h } from '../../dom.js'
import { highlightSegments } from '../../store/selectors.js'

export function HighlightText(props) {
  const terms = (Array.isArray(props.terms) ? props.terms : []).filter((term) => String(term).length >= 2)
  const segments = highlightSegments(props.text, terms)
  if (segments.length === 0) return null
  if (segments.length === 1 && segments[0].mark !== true) return segments[0].text
  return segments.map((segment, index) => (
    segment.mark === true
      ? h('mark', { key: 'm' + index, className: 'skn_mark' }, segment.text)
      : segment.text
  ))
}
