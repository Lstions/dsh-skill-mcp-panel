import react from 'react'
import cssText from './styles/client.css'
import { h } from './dom.js'
import { ErrorBoundary } from './components/ErrorBoundary.js'
import { PanelPage } from './components/PanelPage.js'
import { PACKAGE_NAME, NS, isOurs } from './store/selectors.js'
import { createRuntime } from './runtime.js'
import { en, zh } from './i18n/index.js'

const CSS_TAG_ID = '@lstions/dsh-skill-mcp-panel/client.css'
if (typeof document !== 'undefined') {
  let tag
  try { tag = document.querySelector('style[data-plugin-css="' + CSS_TAG_ID + '"]') } catch { tag = null }
  if (tag === null || tag === undefined) {
    tag = document.createElement('style')
    tag.dataset.plugin = PACKAGE_NAME
    tag.dataset.pluginCss = CSS_TAG_ID
    tag.textContent = cssText
    document.head.appendChild(tag)
  } else if (tag.textContent !== cssText) {
    tag.textContent = cssText
  }
}

/** Client services this bundle needs before it can activate. */
const inject = ['slots', 'locale']

function createEntryStore() {
  let mode
  const listeners = new Set()
  return {
    get() { return mode },
    set(next) {
      if (next !== 'sidebar' && next !== 'settings') return
      if (next === mode) return
      mode = next
      for (const listener of [...listeners]) listener()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

function SidebarEntryIcon(props) {
  const size = typeof props?.size === 'number' ? props.size : 16
  return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
    h('path', { d: 'M2.5 4.5h11M2.5 8h7M2.5 11.5h9', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
  )
}

export function apply(ctx) {
  const t = ctx.locale.bind(NS)
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'skill-mcp-panel: dictionaries')
  const pageT = (key, params) => ctx.locale.bind(NS)(key, params)
  const entryStore = createEntryStore()
  const onState = (payload) => entryStore.set(payload?.config?.entryMode)
  let sharedRuntime
  const runtime = () => {
    if (sharedRuntime === undefined) {
      sharedRuntime = createRuntime({ onState })
      if (typeof window !== 'undefined' && typeof window.fetch === 'function') sharedRuntime.actions.load()
    }
    return sharedRuntime
  }
  if (typeof window !== 'undefined' && typeof window.fetch === 'function') runtime()

  const detailWrapper = (props) => {
    if (props?.subject !== undefined && !isOurs(props.subject)) return null
    const tt = props?.t ?? pageT
    return h(ErrorBoundary, { t: tt }, h(PanelPage, { t: tt, fetchImpl: props?.fetchImpl, subject: props?.subject, surface: 'detail', onState, runtime: runtime() }))
  }
  const wrapperFor = (surface) => (props) => {
    const tt = props?.t ?? pageT
    return h(ErrorBoundary, { t: tt }, h(PanelPage, { t: tt, fetchImpl: props?.fetchImpl, subject: props?.subject, surface, onState, runtime: runtime() }))
  }

  ctx.slots.inject('plugins.detail.section', () =>
    ctx.slots.register(
      { name: 'plugins.detail.section', id: NS + '.detail', order: 20, locale: NS, label: () => pageT('tab.label') },
      detailWrapper,
    ),
  )
  ctx.slots.inject('settings.plugins.tab', () =>
    ctx.slots.register(
      { name: 'settings.plugins.tab', id: NS, order: 20, locale: NS, label: () => pageT('tab.label') },
      wrapperFor('settings'),
    ),
  )
  ctx.slots.inject('plugins.tab', () =>
    ctx.slots.register(
      { name: 'plugins.tab', id: NS, order: 20, locale: NS, label: () => pageT('tab.label') },
      wrapperFor('tab'),
    ),
  )
  ctx.effect(() => {
    const stopMain = ctx.slots.inject('main', () => {
      const stopPage = ctx.slots.register(
        { name: 'main', key: NS, locale: NS },
        wrapperFor('panel'),
      )
      let stopIcon
      const reconcile = () => {
        const wanted = entryStore.get() !== 'settings'
        if (wanted && stopIcon === undefined) {
          stopIcon = ctx.slots.inject('sidebar.panellist', () =>
            ctx.slots.register(
              { name: 'sidebar.panellist', id: NS, order: 40, locale: NS, label: () => pageT('sidebar.label') },
              SidebarEntryIcon,
            ),
          )
        } else if (!wanted && stopIcon !== undefined) {
          stopIcon()
          stopIcon = undefined
        }
      }
      const unsubscribe = entryStore.subscribe(reconcile)
      reconcile()
      return () => {
        unsubscribe()
        if (stopIcon !== undefined) stopIcon()
        stopPage()
      }
    })
    return () => { if (typeof stopMain === 'function') stopMain() }
  }, 'skill-mcp-panel: sidebar entry')
  ctx.effect(() => () => { if (sharedRuntime !== undefined) sharedRuntime.dispose() }, 'skill-mcp-panel: runtime')
}

export { inject }
