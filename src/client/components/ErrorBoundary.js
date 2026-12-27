import react from 'react'
import { h } from '../dom.js'

const BaseComponent = react.Component ?? class {
  constructor(props) { this.props = props; this.state = {} }
  setState(next) {
    const patch = typeof next === 'function' ? next(this.state) : next
    this.state = { ...(this.state ?? {}), ...(patch ?? {}) }
  }
}

/** Class error boundary: keeps the slot from going blank and offers a retry. */
export class ErrorBoundary extends BaseComponent {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error) {
    try { console.error('[skill-mcp-panel] section render failed:', error) } catch {}
  }
  render() {
    if (this.state && this.state.failed) {
      const t = typeof this.props.t === 'function' ? this.props.t : (key) => key
      return h('div', { className: 'skn_errorCard', role: 'alert', 'data-skn-error-boundary': 'true' },
        h('h3', { className: 'skn_sectionTitle' }, t('page.crash')),
        h('p', { className: 'skn_hint' }, t('page.crashHint')),
        h('button', {
          type: 'button',
          className: 'skn_button skn_buttonPrimary',
          onClick: () => {
            if (typeof window !== 'undefined' && typeof window.location?.reload === 'function') window.location.reload()
            this.setState({ failed: false })
          },
        }, t('page.reload')),
      )
    }
    return this.props.children
  }
}
