import { existsSync, readFileSync } from 'node:fs'

export function redactUrl(url) {
  return String(url).replace(/([?&]token=)[^&]+/g, '$1<redacted>').replace(/\/\/[^/@]+@/g, '//<credentials>@')
}

export function parseCookieJar(file) {
  if (!file || !existsSync(file)) return []
  const lines = readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean)
  const cookies = []
  for (const line of lines) {
    const httpOnly = line.startsWith('#HttpOnly_')
    if (line.startsWith('#') && !httpOnly) continue
    const raw = httpOnly ? line.slice('#HttpOnly_'.length) : line
    const parts = raw.split('\t')
    if (parts.length < 7) continue
    const [domain, _flag, path, secure, expiry, name, value] = parts
    if (!domain || !name) continue
    cookies.push({
      name,
      value,
      domain: domain.replace(/^\./, ''),
      path: path || '/',
      expires: Number(expiry) || -1,
      httpOnly,
      secure: secure === 'TRUE',
    })
  }
  return cookies
}

export function readSigninUrl(file) {
  if (!file || !existsSync(file)) return undefined
  const raw = readFileSync(file, 'utf8').trim()
  if (!raw) return undefined
  const match = raw.match(/https?:\/\/[^\s"']+/)
  return match ? match[0] : undefined
}
