/** Health summary: full-data alert counts and discovery issues for the settings panel. */
import { countByStatus } from './skills.js'
import { classifyDiscoveryErrors, countClassified } from './settings.js'

export function buildHealthSummary(doc) {
  const conflicts = Array.isArray(doc?.conflicts) ? doc.conflicts : []
  const skills = Array.isArray(doc?.skills) ? doc.skills : []
  const roots = Array.isArray(doc?.roots) ? doc.roots : []
  const errors = classifyDiscoveryErrors(doc?.errors)
  const classified = countClassified(errors)
  const counts = countByStatus(skills)
  const missingRoots = []
  for (const entry of roots) {
    const path = typeof entry === 'string' ? entry : entry?.path
    if (typeof path === 'string' && path !== '' && entry?.exists === false) missingRoots.push(path)
  }
  return {
    counts,
    conflicts: conflicts.length,
    ineffective: counts.ineffective,
    missingRoots,
    unreadableFiles: classified.unreadable,
    otherDiscoveryErrors: classified.other,
    mcpErrors: classified.mcp,
    discoveryErrors: errors,
    rawErrors: Array.isArray(doc?.errors) ? doc.errors.slice() : [],
  }
}

/** Attention items for the chrome alert button: excludes conflicts and MCP inventory. */
export function skillAlertItems(doc) {
  const health = buildHealthSummary(doc)
  const items = []
  if (health.unreadableFiles > 0) items.push({ kind: 'skipped-skill', key: 'alerts.unreadable', params: { count: health.unreadableFiles }, count: health.unreadableFiles, target: 'health' })
  if (health.otherDiscoveryErrors > 0) items.push({ kind: 'other-discovery', key: 'alerts.otherDiscovery', params: { count: health.otherDiscoveryErrors }, count: health.otherDiscoveryErrors, target: 'health' })
  for (const path of health.missingRoots) items.push({ kind: 'missing-root', key: 'alerts.missingRoot', params: { path }, count: 1, target: 'roots' })
  if (health.ineffective > 0) items.push({ kind: 'ineffective', key: 'alerts.ineffective', params: { count: health.ineffective }, count: health.ineffective, target: 'ineffective' })
  return items
}
