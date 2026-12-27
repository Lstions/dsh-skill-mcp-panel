/**
 * Recursive root watcher with a complete lifecycle: start/stop on runtime
 * config changes, bounded debounce (trailing + maxWait), missing-root retry
 * and re-watch after an error. Filesystem events only signal "something under
 * a configured root changed"; the provider snapshot / state cache decide how
 * much work that actually costs.
 *
 * @module @lstions/dsh-skill-mcp-panel/watcher
 */

import { watch as fsWatch } from 'node:fs'

/**
 * @param {object} options
 * @param {(reason: string) => void} options.onChange
 * @param {(message: string) => void} [options.log]
 * @param {number} [options.debounceMs]
 * @param {number} [options.maxWaitMs]
 * @param {number} [options.retryInitialMs]
 * @param {number} [options.retryMaxMs]
 * @param {typeof fsWatch} [options.watch]
 * @param {() => number} [options.now]
 * @param {(fn: () => void, ms: number) => unknown} [options.setTimer]
 * @param {(handle: unknown) => void} [options.clearTimer]
 */
export function createRootWatcher(options = {}) {
  const onChange = typeof options.onChange === 'function' ? options.onChange : () => {}
  const log = typeof options.log === 'function' ? options.log : () => {}
  const watchImpl = typeof options.watch === 'function' ? options.watch : fsWatch
  const now = typeof options.now === 'function' ? options.now : Date.now
  const setTimer = typeof options.setTimer === 'function'
    ? options.setTimer
    : (fn, ms) => {
        const handle = setTimeout(fn, ms)
        handle.unref?.()
        return handle
      }
  const clearTimer = typeof options.clearTimer === 'function' ? options.clearTimer : (handle) => clearTimeout(handle)
  const retryInitialMs = Number.isFinite(options.retryInitialMs) ? options.retryInitialMs : 1000
  const retryMaxMs = Number.isFinite(options.retryMaxMs) ? options.retryMaxMs : 30000
  const fixedMaxWait = Number.isFinite(options.maxWaitMs) ? options.maxWaitMs : undefined

  let closed = false
  let enabled = false
  let debounceMs = Number.isFinite(options.debounceMs) ? options.debounceMs : 250
  let desiredRoots = []
  /** @type {Map<string, object>} */
  const active = new Map()
  /** @type {Map<string, { attempt: number, timer: unknown }>} */
  const missing = new Map()
  let timer
  let firstEventAt

  function maxWaitMs() {
    return fixedMaxWait ?? Math.max(1000, debounceMs * 4)
  }

  function fire(reason) {
    try {
      onChange(reason)
    } catch (error) {
      log(`skill-mcp-panel: watcher callback failed: ${String(error)}`)
    }
  }

  function closeWatcher(watcher) {
    try {
      watcher?.close?.()
    } catch {}
  }

  function scheduleRetry(root) {
    if (closed || !enabled || !desiredRoots.includes(root)) return
    const entry = missing.get(root) ?? { attempt: 0, timer: undefined }
    missing.set(root, entry)
    if (entry.timer !== undefined) return
    const delay = Math.min(retryMaxMs, retryInitialMs * 2 ** entry.attempt)
    entry.attempt += 1
    entry.timer = setTimer(() => {
      entry.timer = undefined
      if (closed || !enabled || !desiredRoots.includes(root)) return
      watchRoot(root, true)
    }, delay)
  }

  function onWatcherError(root, watcher, error) {
    log(`skill-mcp-panel: watcher for ${root} failed: ${String(error)}`)
    closeWatcher(watcher)
    if (active.get(root) === watcher) active.delete(root)
    if (closed || !enabled || !desiredRoots.includes(root)) return
    if (!missing.has(root)) missing.set(root, { attempt: 0, timer: undefined })
    scheduleRetry(root)
  }

  function watchRoot(root, isRetry) {
    if (closed || !enabled || !desiredRoots.includes(root)) return
    if (active.has(root)) return
    let watcher
    try {
      watcher = watchImpl(root, { recursive: true, persistent: false }, () => schedule())
    } catch (error) {
      const entry = missing.get(root)
      if (entry === undefined) {
        log(`skill-mcp-panel: cannot watch ${root}: ${String(error)}`)
        missing.set(root, { attempt: 0, timer: undefined })
      }
      scheduleRetry(root)
      return
    }
    const wasMissing = missing.has(root)
    const previous = missing.get(root)
    if (previous?.timer !== undefined) clearTimer(previous.timer)
    missing.delete(root)
    active.set(root, watcher)
    watcher?.on?.('error', (error) => onWatcherError(root, watcher, error))
    if (isRetry || wasMissing) fire('root-appeared')
  }

  function closeActive() {
    for (const watcher of active.values()) closeWatcher(watcher)
    active.clear()
  }

  function clearDebounce() {
    if (timer !== undefined) {
      clearTimer(timer)
      timer = undefined
    }
    firstEventAt = undefined
  }

  function clearMissing() {
    for (const entry of missing.values()) {
      if (entry.timer !== undefined) clearTimer(entry.timer)
    }
    missing.clear()
  }

  function schedule() {
    if (closed || !enabled) return
    if (timer !== undefined) {
      clearTimer(timer)
      timer = undefined
    }
    if (firstEventAt === undefined) firstEventAt = now()
    const elapsed = Math.max(0, now() - firstEventAt)
    const wait = Math.max(0, Math.min(debounceMs, maxWaitMs() - elapsed))
    timer = setTimer(() => {
      timer = undefined
      firstEventAt = undefined
      if (closed || !enabled) return
      fire('watch')
    }, wait)
  }

  function sync(roots, syncOptions = {}) {
    if (closed) return
    if (Number.isFinite(syncOptions.debounceMs) && syncOptions.debounceMs > 0) {
      debounceMs = syncOptions.debounceMs
    }
    const wantWatch = syncOptions.watch !== undefined ? Boolean(syncOptions.watch) : enabled
    if (!wantWatch) {
      enabled = false
      desiredRoots = []
      clearDebounce()
      closeActive()
      clearMissing()
      return
    }
    enabled = true
    const nextRoots = Array.isArray(roots)
      ? roots.filter((root, index, all) => typeof root === 'string' && all.indexOf(root) === index)
      : []
    desiredRoots = nextRoots
    const wanted = new Set(nextRoots)
    for (const [root, watcher] of [...active]) {
      if (wanted.has(root)) continue
      closeWatcher(watcher)
      active.delete(root)
    }
    for (const [root, entry] of [...missing]) {
      if (wanted.has(root)) continue
      if (entry.timer !== undefined) clearTimer(entry.timer)
      missing.delete(root)
    }
    for (const root of nextRoots) {
      if (active.has(root)) continue
      const entry = missing.get(root)
      if (entry === undefined) {
        watchRoot(root, false)
      } else if (entry.timer === undefined) {
        scheduleRetry(root)
      }
    }
  }

  return {
    /** Start/reconcile watching the given roots (used by index syncWatcher). */
    sync,
    /** Compatibility alias: reconcile roots while preserving the enabled flag. */
    reconcile(roots, nextDebounceMs) {
      sync(roots, { watch: enabled, debounceMs: nextDebounceMs })
    },
    start(roots, nextDebounceMs) {
      sync(roots, { watch: true, debounceMs: nextDebounceMs })
    },
    stop() {
      sync([], { watch: false })
    },
    /** Cancel a pending debounce and invalidate immediately. */
    refresh() {
      if (closed) return
      clearDebounce()
      fire('refresh')
    },
    dispose() {
      closed = true
      enabled = false
      desiredRoots = []
      clearDebounce()
      closeActive()
      clearMissing()
    },
    get disposed() {
      return closed
    },
  }
}
