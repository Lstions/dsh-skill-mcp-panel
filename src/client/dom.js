import react from 'react'

export const h = react.createElement

/** Join truthy class names. */
export function cx(...parts) {
  return parts.filter(Boolean).join(' ')
}

/** Copy text to the clipboard with a legacy fallback; never throws. */
export async function copyText(text) {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(String(text ?? ''))
      return true
    }
  } catch {}
  try {
    if (typeof document !== 'undefined' && document.createElement) {
      const area = document.createElement('textarea')
      area.value = String(text ?? '')
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(area)
      return ok === true
    }
  } catch {}
  return false
}

/** Deterministic DOM id helper (safe for non-ASCII category names). */
export function domId(prefix, index, value) {
  const clean = typeof value === 'string' && /^[A-Za-z0-9_-]+$/.test(value) ? value : 'n' + index
  return prefix + '-' + clean
}

/** Make an arbitrary server/skill name safe for an element id. */
export function safeToken(value) {
  return String(value ?? '').replace(/[^A-Za-z0-9_-]/g, '_')
}

/** Focus an element by id when a real DOM exists (no-op under the test harness). */
export function focusElementById(id) {
  try {
    if (id === undefined || id === null || id === '') return false
    if (typeof document === 'undefined' || !document || typeof document.getElementById !== 'function') return false
    const el = document.getElementById(String(id))
    if (el && typeof el.focus === 'function') { el.focus(); return true }
  } catch {}
  return false
}
