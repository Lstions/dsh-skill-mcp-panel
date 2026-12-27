/**
 * Small, dependency-free concurrency/time helpers shared by the host modules.
 * Kept in one place so every write path, mount path and timeout uses the same
 * well-tested primitives instead of hand-rolling promise chains.
 *
 * @module @lstions/dsh-skill-mcp-panel/concurrency
 */

/** Error raised when a bounded operation exceeds its budget. */
export class TimeoutError extends Error {
  /**
   * @param {string} [message]
   * @param {{ timeoutMs?: number, label?: string }} [options]
   */
  constructor(message, options = {}) {
    super(message ?? `operation timed out${options.label ? ': ' + options.label : ''} after ${options.timeoutMs ?? '?'}ms`)
    this.name = 'TimeoutError'
    this.code = 'ETIMEDOUT'
    this.timeoutMs = options.timeoutMs
    this.label = options.label
  }
}

/** Build a standard AbortError (DOMException-like shape without requiring DOM). */
export function createAbortError(message = 'The operation was aborted') {
  const error = new Error(message)
  error.name = 'AbortError'
  error.code = 'ABORT_ERR'
  return error
}

/** Monotonic revision counter, decoupled from cache/data versions. */
export class RevisionClock {
  /** @param {number} [initial] */
  constructor(initial = 1) {
    this._value = Number.isFinite(initial) ? initial : 1
  }

  /** @returns {number} */
  get value() {
    return this._value
  }

  /** @returns {number} the previous value */
  snapshot() {
    return this._value
  }

  /** @returns {number} the new value */
  bump() {
    this._value += 1
    return this._value
  }
}

/**
 * FIFO serial queue. Tasks run one at a time; a failed task never blocks the
 * queue. A caller that already aborted does not enqueue anything.
 */
export class SerialQueue {
  /** @param {{ maxPending?: number }} [options] */
  constructor(options = {}) {
    this.maxPending = Number.isFinite(options.maxPending) ? options.maxPending : Infinity
    this._tail = Promise.resolve()
    this._pending = 0
  }

  /** Number of queued or running tasks. */
  get pending() {
    return this._pending
  }

  /**
   * @template T
   * @param {() => Promise<T> | T} task
   * @param {{ signal?: AbortSignal }} [options]
   * @returns {Promise<T>}
   */
  run(task, options = {}) {
    const signal = options.signal
    if (signal?.aborted === true) return Promise.reject(createAbortError())
    if (this._pending >= this.maxPending) {
      return Promise.reject(new Error(`write queue is full (maxPending=${this.maxPending})`))
    }
    this._pending += 1
    const run = this._tail.then(async () => {
      if (signal?.aborted === true) throw createAbortError()
      return await task()
    })
    // The chain must continue even when a task rejects.
    this._tail = run.then(
      () => undefined,
      () => undefined,
    )
    return run.finally(() => {
      this._pending -= 1
    })
  }
}

/** Per-key serial mutex; idle entries are removed so it never leaks keys. */
export class KeyedMutex {
  constructor() {
    /** @type {Map<string, Promise<unknown>>} */
    this._tails = new Map()
  }

  get size() {
    return this._tails.size
  }

  /**
   * @template T
   * @param {string} key
   * @param {() => Promise<T> | T} task
   * @param {{ signal?: AbortSignal }} [options]
   * @returns {Promise<T>}
   */
  run(key, task, options = {}) {
    const signal = options.signal
    if (signal?.aborted === true) return Promise.reject(createAbortError())
    const previous = this._tails.get(key) ?? Promise.resolve()
    const run = previous.then(async () => {
      if (signal?.aborted === true) throw createAbortError()
      return await task()
    })
    const tail = run.then(
      () => undefined,
      () => undefined,
    )
    this._tails.set(key, tail)
    tail.finally(() => {
      if (this._tails.get(key) === tail) this._tails.delete(key)
    })
    return run
  }
}

/** Sleep that rejects promptly when the signal aborts. */
export function sleep(ms, signal) {
  if (signal?.aborted === true) return Promise.reject(createAbortError())
  if (!(ms > 0)) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener?.('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      reject(createAbortError())
    }
    signal?.addEventListener?.('abort', onAbort, { once: true })
  })
}

/**
 * Race a promise/value against a deadline and/or an AbortSignal. The timer and
 * listener are always cleaned up. The underlying promise is not cancelled by
 * this helper (callers own disposal of fibers they started).
 *
 * @template T
 * @param {Promise<T>|T} promise
 * @param {{ ms?: number, signal?: AbortSignal, label?: string }} [options]
 * @returns {Promise<T>}
 */
export function withTimeout(promise, options = {}) {
  const { ms, signal, label } = options
  const source = Promise.resolve(promise)
  if ((ms === undefined || !Number.isFinite(ms) || ms <= 0) && signal === undefined) return source
  return new Promise((resolve, reject) => {
    let settled = false
    let timer
    const cleanup = () => {
      if (timer !== undefined) clearTimeout(timer)
      signal?.removeEventListener?.('abort', onAbort)
    }
    const finish = (fn, value) => {
      if (settled) return
      settled = true
      cleanup()
      fn(value)
    }
    const onAbort = () => finish(reject, createAbortError())
    if (signal?.aborted === true) {
      finish(reject, createAbortError())
      return
    }
    signal?.addEventListener?.('abort', onAbort, { once: true })
    if (ms !== undefined && Number.isFinite(ms) && ms > 0) {
      timer = setTimeout(() => finish(reject, new TimeoutError(undefined, { timeoutMs: ms, label })), ms)
    }
    source.then(
      (value) => finish(resolve, value),
      (error) => finish(reject, error),
    )
  })
}
