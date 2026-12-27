/** Minimal external store: no React, no dependencies. */
export function createStore(initial) {
  let state = initial
  const listeners = new Set()
  return {
    getState() { return state },
    setState(updater) {
      const patch = typeof updater === 'function' ? updater(state) : updater
      if (patch === undefined || patch === null) return
      const next = patch && patch.__replace === true ? patch.value : { ...state, ...patch }
      if (next === state) return
      state = next
      for (const listener of [...listeners]) {
        try { listener() } catch {}
      }
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
