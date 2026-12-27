/** Normalized client error: one shape for load failures and write failures. */
export class PanelError extends Error {
  constructor(message, { kind = 'http', status, body, phase, cause } = {}) {
    super(message)
    this.name = 'PanelError'
    this.kind = kind
    this.status = status
    this.body = body
    this.phase = phase
    if (cause !== undefined) this.cause = cause
  }
}

export function isAbort(error) {
  return error && (error.name === 'AbortError' || error.code === 'ABORT_ERR')
}

/** @returns {{message:string, kind:string, status?:number, body?:object, detail?:string, reason:string}} */
export function normalizeError(error, phase = 'load') {
  if (error instanceof PanelError) {
    const first = error.body?.results?.[0]
    const detail = typeof first?.detail === 'string' ? first.detail : undefined
    return {
      message: error.message,
      kind: error.kind,
      status: error.status,
      body: error.body,
      detail,
      detailCode: typeof first?.detailCode === 'string' ? first.detailCode : undefined,
      detailParams: first?.detailParams && typeof first.detailParams === 'object' ? first.detailParams : undefined,
      reason: detail ?? error.message,
      phase,
    }
  }
  const message = String(error?.message ?? error)
  const offline = /Failed to fetch|NetworkError|fetch failed|Load failed|network/i.test(message)
  return {
    message,
    kind: offline ? 'network' : 'invalid',
    reason: message,
    phase,
  }
}

/** Map a normalized error to a notice copy key/tone. */
export function errorNotice(error, phase = 'write') {
  const status = error?.status
  if (phase === 'load') {
    if (status === 404 || status === 405) return { key: 'error.unavailable', tone: 'bad', params: {} }
    if (error?.kind === 'network') return { key: 'error.network', tone: 'bad', params: {} }
    if (error?.kind === 'version') return { key: 'error.version', tone: 'bad', params: { version: error?.version ?? '' } }
    return { key: 'error.loadDetail', tone: 'bad', params: { reason: error?.reason ?? error?.message ?? '' } }
  }
  if (status === 409) return { key: 'error.stale', tone: 'warn', params: {} }
  if (error?.kind === 'conflict') return { key: 'error.stale', tone: 'warn', params: {} }
  if (error?.kind === 'network') return { key: 'error.writeUnknown', tone: 'bad', params: {} }
  return { key: 'error.write', tone: 'bad', params: { reason: error?.reason ?? error?.message ?? '' } }
}
