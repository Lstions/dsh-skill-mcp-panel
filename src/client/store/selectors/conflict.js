/** Pure conflict selectors: quick-fix eligibility, simulated winners, previews. */

export function conflictNamesOf(doc) {
  const names = new Set()
  for (const conflict of Array.isArray(doc?.conflicts) ? doc.conflicts : []) {
    if (typeof conflict?.name === 'string' && conflict.name !== '') names.add(conflict.name)
  }
  return names
}

export function candidateList(conflict) {
  const out = []
  const winner = conflict?.winner
  if (winner !== undefined && winner !== null) out.push(winner)
  for (const loser of Array.isArray(conflict?.losers) ? conflict.losers : []) if (loser !== undefined && loser !== null) out.push(loser)
  return out
}

function rootOf(candidate) {
  const root = candidate?.root
  if (typeof root === 'string') return root
  if (root && typeof root === 'object' && typeof root.path === 'string') return root.path
  return ''
}

function policyOf(conflict, config) {
  return typeof conflict?.policy === 'string' ? conflict.policy : (typeof config?.duplicatePolicy === 'string' ? config.duplicatePolicy : 'first-wins')
}

function rootsOf(input) {
  if (Array.isArray(input?.config?.roots)) return input.config.roots.filter((root) => typeof root === 'string')
  if (Array.isArray(input?.roots)) return input.roots.map((entry) => (typeof entry === 'string' ? entry : entry?.path)).filter((root) => typeof root === 'string')
  return []
}

function classReason(conflict, config, roots) {
  if (conflict?.resolvable !== true) return 'conflicts.unresolvableHint'
  if (policyOf(conflict, config) !== 'first-wins') return 'conflicts.errorPolicyHint'
  const candidates = candidateList(conflict)
  if (candidates.length === 0) return 'conflicts.externalHint'
  const providerName = config?.providerName
  if (providerName !== undefined && candidates.some((candidate) => candidate?.provider !== providerName)) return 'conflicts.externalHint'
  const firstRank = candidates[0]?.rank
  if (candidates.some((candidate) => candidate?.rank !== firstRank)) return 'conflicts.externalHint'
  const winnerRoot = rootOf(candidates[0])
  if (winnerRoot === '' || !roots.includes(winnerRoot)) return 'conflicts.externalHint'
  for (const candidate of candidates.slice(1)) {
    const root = rootOf(candidate)
    if (root === '' || !roots.includes(root)) return 'conflicts.externalHint'
  }
  return undefined
}

export function simulateWinner(conflict, roots) {
  const candidates = candidateList(conflict)
  if (candidates.length === 0) return undefined
  const order = Array.isArray(roots) ? roots : []
  let best
  let bestIndex = Number.POSITIVE_INFINITY
  for (const candidate of candidates) {
    const index = order.indexOf(rootOf(candidate))
    if (index < 0) continue
    if (index < bestIndex) {
      best = candidate
      bestIndex = index
    }
  }
  if (best === undefined) return conflict?.winner?.path
  return best?.path
}

export function rootsAfterMove(roots, root) {
  const list = Array.isArray(roots) ? roots.filter((value) => typeof value === 'string') : []
  if (!list.includes(root)) return list.slice()
  return [root, ...list.filter((value) => value !== root)]
}

export function previewRootsMove(conflicts, config, root, { excludeName } = {}) {
  const roots = Array.isArray(config?.roots) ? config.roots : []
  const nextRoots = rootsAfterMove(roots, root)
  const affected = []
  for (const conflict of Array.isArray(conflicts) ? conflicts : []) {
    if (conflict?.name === excludeName) continue
    if (classReason(conflict, config, roots) !== undefined) continue
    const nextWinner = simulateWinner(conflict, nextRoots)
    const currentWinner = conflict?.winner?.path
    if (typeof nextWinner === 'string' && typeof currentWinner === 'string' && nextWinner !== currentWinner) {
      affected.push(conflict.name)
    }
  }
  affected.sort((a, b) => String(a).localeCompare(String(b)))
  return { nextRoots, affected }
}

export function conflictQuickFix(conflict, { config, conflicts, roots } = {}) {
  const configLike = { ...(config ?? {}), roots: Array.isArray(roots) ? roots : (Array.isArray(config?.roots) ? config.roots : []) }
  const rootsList = rootsOf({ config: configLike })
  const baseReason = classReason(conflict, configLike, rootsList)
  const winnerRoot = rootOf(conflict?.winner)
  const losers = []
  for (const loser of Array.isArray(conflict?.losers) ? conflict.losers : []) {
    const root = rootOf(loser)
    let reasonKey = baseReason
    if (reasonKey === undefined) {
      if (root === '' || root === winnerRoot || !rootsList.includes(root) || rootsList.indexOf(root) === 0) reasonKey = 'conflicts.externalHint'
    }
    if (reasonKey !== undefined) {
      losers.push({ path: loser?.path, root, eligible: false, reasonKey, affected: [] })
      continue
    }
    const index = rootsList.indexOf(root)
    const nextRoots = rootsAfterMove(rootsList, root)
    const preview = previewRootsMove(conflicts ?? [], { ...configLike, roots: rootsList }, root, { excludeName: conflict.name })
    losers.push({
      path: loser?.path,
      root,
      eligible: true,
      reasonKey: undefined,
      index,
      nextRoots,
      newWinnerPath: loser?.path,
      affected: preview.affected,
      previewRoots: preview.nextRoots,
    })
  }
  const firstEligible = losers.find((entry) => entry.eligible)
  const firstReason = losers.find((entry) => !entry.eligible)?.reasonKey
  return {
    eligible: firstEligible !== undefined,
    reasonKey: firstEligible !== undefined ? undefined : (firstReason ?? baseReason),
    root: firstEligible?.root,
    index: firstEligible?.index,
    nextRoots: firstEligible?.nextRoots,
    newWinnerPath: firstEligible?.newWinnerPath,
    affected: firstEligible?.affected ?? [],
    previewRoots: firstEligible?.previewRoots,
    losers,
  }
}

export function policyView(conflict, doc) {
  const policy = policyOf(conflict, doc?.config)
  const error = policy === 'error'
  return {
    policy,
    policyKey: error ? 'conflicts.policy.error' : 'conflicts.policy.firstWins',
    explainKey: error ? 'conflicts.explain.error' : 'conflicts.explain.firstWins',
    error,
  }
}
