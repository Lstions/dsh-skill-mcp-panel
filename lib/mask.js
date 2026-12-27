/**
 * Shared deep secret masking for anything that leaves the process (HTTP state,
 * MCP inventory rows, error details). Pure data/functions: no Cordis/Node.
 *
 * The contract's `maskDict` only masks the TOP level of a dictionary, which is
 * right for a flat settings section but not for an MCP server config:
 * `{ env: { GITHUB_TOKEN } }` and `{ headers: { authorization } }` hide their
 * secrets one level down. This walker masks every depth using the contract's
 * own `maskSecret` so there is still one definition of what counts as secret.
 *
 * @module @lstions/dsh-skill-mcp-panel/mask
 */

import { maskSecret } from './contract.js'

/**
 * Mask secret-bearing keys at EVERY depth. Arrays and objects are walked up to
 * `depth` 8 (deeper values become an ellipsis so a cyclic or hostile structure
 * can never recurse without bound). Non-secret keys and values pass through.
 *
 * @param {unknown} value - any configuration value.
 * @param {number} [depth] - recursion guard.
 * @returns {unknown} the value, with every secret-bearing key masked.
 */
export function maskDeep(value, depth = 0) {
  if (depth > 8) return '…'
  if (Array.isArray(value)) return value.map((item) => maskDeep(item, depth + 1))
  if (value === null || typeof value !== 'object') return value
  const out = {}
  for (const [key, entry] of Object.entries(value)) {
    const masked = maskSecret(key, entry)
    out[key] = masked === entry ? maskDeep(entry, depth + 1) : masked
  }
  return out
}
