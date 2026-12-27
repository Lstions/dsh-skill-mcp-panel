import { ROUTE_APPLY, ROUTE_STATE, STATE_VERSION } from '../contract.js'
import { PanelError } from './errors.js'

async function safeJson(response) {
  try { return await response.json() } catch { return undefined }
}

/**
 * Read/write the host management state.
 * Keeps the revision fence: a 409 re-reads the revision and retries exactly once.
 */
export class PanelApi {
  constructor(fetchImpl) {
    this.fetch = fetchImpl ?? ((input, init) => {
      if (typeof fetch !== 'function') return Promise.reject(new PanelError('fetch is unavailable', { kind: 'network' }))
      return fetch(input, init)
    })
    this.revision = undefined
  }

  async read({ signal } = {}) {
    let response
    try {
      response = await this.fetch(ROUTE_STATE, { headers: { accept: 'application/json' }, ...(signal === undefined ? {} : { signal }) })
    } catch (problem) {
      if (problem instanceof PanelError) throw problem
      throw new PanelError(String(problem?.message ?? problem), { kind: 'network', phase: 'load', cause: problem })
    }
    if (!response.ok) {
      const body = await safeJson(response)
      throw new PanelError('HTTP ' + response.status, { kind: 'http', status: response.status, body, phase: 'load' })
    }
    const state = await safeJson(response)
    if (state === undefined) throw new PanelError('invalid JSON from state endpoint', { kind: 'invalid', phase: 'load' })
    if (state?.version !== STATE_VERSION) {
      throw new PanelError('unsupported state version ' + String(state?.version), { kind: 'version', body: state, phase: 'load' })
    }
    this.revision = state.revision
    return state
  }

  async apply(ops, { signal } = {}) {
    if (this.revision === undefined) await this.read({ signal })
    let response = await this.#post(ops, this.revision, signal)
    let retried = false
    if (response.status === 409) {
      // Stale revision is a concurrency guard, not a user error.
      const stale = await safeJson(response)
      if (stale?.state !== undefined && stale.state?.version === STATE_VERSION) {
        this.revision = stale.state.revision
      } else {
        this.revision = (await this.read({ signal })).revision
      }
      response = await this.#post(ops, this.revision, signal)
      retried = true
    }
    if (!response.ok) {
      const body = await safeJson(response)
      if (body?.state !== undefined && body.state?.version === STATE_VERSION) this.revision = body.state.revision
      throw new PanelError('HTTP ' + response.status, {
        kind: response.status === 409 ? 'conflict' : 'http',
        status: response.status,
        body,
        phase: 'write',
      })
    }
    const body = await safeJson(response)
    if (body === undefined) throw new PanelError('invalid JSON from apply endpoint', { kind: 'invalid', phase: 'write' })
    this.revision = body?.state?.revision ?? this.revision
    return { results: body?.results ?? [], state: body?.state, retried }
  }

  #post(ops, revision, signal) {
    return this.fetch(ROUTE_APPLY, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ revision, ops }),
      ...(signal === undefined ? {} : { signal }),
    })
  }
}
