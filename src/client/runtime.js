import { PanelApi } from './api/panel-api.js'
import { createStore } from './store/panel-store.js'
import { createActions, createInitialState } from './store/actions.js'

/** One data layer shared by all slots of an apply() closure (or one component when fetchImpl is injected). */
export function createRuntime({ fetchImpl, onState } = {}) {
  const api = new PanelApi(fetchImpl)
  const store = createStore(createInitialState())
  const actions = createActions({ api, store, onState })
  return {
    api, store, actions,
    dispose() { actions.dispose() },
  }
}
