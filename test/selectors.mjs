/** Pure selector tests for the skill manager workbench. */
import { makeChecker } from './harness.mjs'
import {
  PACKAGE_NAME, NS, isOurs, statusOf, isPersistedResult, detailCodeKey, localizedDetail,
  normalizeState, pageDirectory, hasSkillsPage, phaseKey, serverView, filterServers, filterConflicts,
  toolView, dictToLines, linesToDict, shouldRefreshOnFocus, countOpenForms, nameProblem, urlProblem,
} from '../src/client/store/selectors.js'
import {
  skillState, skillView, stateLabelKey, toggleLabelKey, countByStatus, normalizeQuery, scopeSkills,
  scoreSkill, sortSkills, filterByStatus, shortRootLabel, highlightSegments, deriveSkillsView,
  sourceLabel, categoryOptions, sourceOptions,
} from '../src/client/store/selectors.js'
import {
  conflictNamesOf, candidateList, conflictQuickFix, previewRootsMove, simulateWinner, rootsAfterMove,
  policyView, conflictNamesOf as namesOf,
} from '../src/client/store/selectors.js'
import {
  CONFIG_FIELDS, CONFIG_FIELD_BY_KEY, fieldsForGroup, validateConfigValue, normalizeSourcePath,
  isAbsoluteSourcePath, validateSourcePath, validateRootsDraft, sameStringArray, rootsDraftState,
  moveRoot, reorderRoot, rootsStatusMap, classifyRoot, classifyDiscoveryErrors, countClassified,
} from '../src/client/store/selectors.js'
import { buildHealthSummary, skillAlertItems } from '../src/client/store/selectors.js'
import { en } from '../src/client/i18n/index.js'

const { results, check } = makeChecker()
const t = (key, params = {}) => {
  let value = en[key] ?? key
  for (const [name, replacement] of Object.entries(params)) value = value.replaceAll('{' + name + '}', String(replacement))
  return value
}

function skill(overrides = {}) {
  return { name: 'alpha', description: 'first skill', path: '/roots/a/alpha/SKILL.md', root: '/roots/a', category: 'xag', enabled: true, effective: true, shadowedBy: null, modelInvocable: true, userInvocable: true, provider: 'p', rank: 300, ...overrides }
}
function baseDoc(overrides = {}) {
  return {
    version: 1, revision: 3, writable: true, config: { providerName: 'p', roots: ['/roots/a', '/roots/b'], duplicatePolicy: 'first-wins', entryMode: 'sidebar', maxDepth: 4 },
    roots: [{ path: '/roots/a', exists: true, skillCount: 2 }, { path: '/roots/b', exists: false, skillCount: 0 }],
    skills: [
      skill({ name: 'tita-weekly' }),
      skill({ name: 'xag-tita', description: 'another tita tool', root: '/roots/b', path: '/roots/b/xag-tita/SKILL.md', category: 'xag' }),
      skill({ name: 'alpha', description: 'first skill', category: 'mlops', enabled: false, effective: true }),
      skill({ name: 'shadow', description: 'cannot disable', category: '', enabled: false, effective: false, shadowedBy: 'skill-filesystem' }),
    ],
    conflicts: [
      { name: 'dup', policy: 'first-wins', resolvable: true, winner: { path: '/roots/a/dup/SKILL.md', root: '/roots/a', provider: 'p', rank: 300 }, losers: [{ path: '/roots/b/dup/SKILL.md', root: '/roots/b', provider: 'p', rank: 300 }] },
    ],
    errors: ['skipped unreadable or invalid skill file: /roots/a/bad/SKILL.md', 'root /roots/b: not a directory', 'the MCP inventory could not be read: nope'],
    pages: [{ id: 'skills', labelKey: 'page.skills', order: 10 }, { id: 'mcp', labelKey: 'page.mcp', order: 20 }],
    ...overrides,
  }
}

// ── shared selectors ──────────────────────────────────────────────────────
check('PACKAGE_NAME and NS stay stable', [PACKAGE_NAME, NS], ['@lstions/dsh-skill-mcp-panel', 'skill-mcp-panel'])
check('isOurs accepts bundle owner', isOurs({ kind: 'bundle', pkg: { name: PACKAGE_NAME } }), true)
check('isOurs accepts row owner', isOurs({ kind: 'row', pkg: { name: PACKAGE_NAME } }), true)
check('isOurs rejects another bundle', isOurs({ kind: 'bundle', pkg: { name: 'other' } }), false)
check('isOurs rejects another item', isOurs({ kind: 'item', id: 'x' }), false)
check('isOurs without owner requires namespace id', isOurs({ id: NS }), true)
check('statusOf applied', statusOf({ status: 'applied' }).key, 'status.applied')
check('statusOf restart-required', statusOf({ status: 'restart-required' }).key, 'status.restartRequired')
check('statusOf refused', statusOf({ status: 'refused' }).key, 'status.refused')
check('statusOf unchanged', statusOf({ status: 'unchanged' }).key, 'status.unchanged')
check('statusOf unknown defaults refused', statusOf({ status: 'weird' }).key, 'status.refused')
check('isPersistedResult true for applied', isPersistedResult({ status: 'applied' }), true)
check('isPersistedResult true for unchanged', isPersistedResult({ status: 'unchanged' }), true)
check('isPersistedResult false for refused', isPersistedResult({ status: 'refused' }), false)
check('detailCodeKey command-not-found', detailCodeKey('command-not-found'), 'mcp.error.commandNotFound')
check('detailCodeKey credential-missing', detailCodeKey('credential-missing'), 'mcp.error.credentialMissing')
check('detailCodeKey name-duplicate', detailCodeKey('name-duplicate'), 'mcp.error.nameDuplicate')
check('detailCodeKey provider-unwritable', detailCodeKey('provider-unwritable'), 'mcp.error.providerUnwritable')
check('detailCodeKey generic', detailCodeKey('generic'), 'mcp.error.generic')
check('detailCodeKey dotted key passes through', detailCodeKey('skills.state.enabled'), 'skills.state.enabled')
check('detailCodeKey unknown returns undefined', detailCodeKey('some-future-code'), undefined)
check('localizedDetail interpolates detailParams', localizedDetail(t, 'name-duplicate', { name: 'x' }), 'The name “x” is already in use; choose another.')
check('localizedDetail unknown returns undefined', localizedDetail(t, 'some-future-code', {}), undefined)
check('phaseKey none', phaseKey(null), 'mcp.phase.none')
check('phaseKey active', phaseKey('active'), 'mcp.phase.active')
check('phaseKey unknown', phaseKey('bogus'), undefined)
check('serverView disabled', serverView({ enabled: false }).badgeKey, 'skills.state.disabled')
check('serverView failed from phase', serverView({ enabled: true, phase: 'failed' }).badgeKey, 'mcp.status.failed')
check('serverView failed from lastError', serverView({ enabled: true, phase: null, lastError: 'e' }).lastError, 'e')
check('serverView connected no tools', [serverView({ enabled: true, phase: 'active', tools: [] }).badgeKey, serverView({ enabled: true, phase: 'active', tools: [] }).hintKey], ['mcp.status.connected', 'mcp.statusHint.noTools'])
check('serverView connected with tools', serverView({ enabled: true, phase: 'active', tools: [{ name: 'a' }] }).badgeKey, 'mcp.status.connected')
check('serverView connecting', serverView({ enabled: true, phase: 'pending' }).badgeKey, 'mcp.status.connecting')
check('serverView disconnected', serverView({ enabled: true, phase: null }).badgeKey, 'mcp.status.disconnected')
check('filterServers query matches tool names', filterServers([{ serverName: 's', enabled: true, phase: 'active', tools: [{ name: 'needle' }] }, { serverName: 't', enabled: true, phase: 'active', tools: [] }], 'needle').map(x => x.serverName), ['s'])
check('filterServers status connected', filterServers([{ serverName: 's', enabled: true, phase: 'active', tools: [] }, { serverName: 't', enabled: false }], '', 'connected').map(x => x.serverName), ['s'])
check('filterServers status disabled', filterServers([{ serverName: 's', enabled: true, phase: 'active', tools: [] }, { serverName: 't', enabled: false }], '', 'disabled').map(x => x.serverName), ['t'])
check('filterServers status problem', filterServers([{ serverName: 's', enabled: true, phase: 'failed' }, { serverName: 't', enabled: true, phase: 'active', tools: [{ name: 'x' }] }], '', 'problem').map(x => x.serverName), ['s'])
check('filterConflicts matches name', filterConflicts([{ name: 'dup', winner: {} }, { name: 'other', winner: {} }], 'du').map(c => c.name), ['dup'])
check('filterConflicts matches loser path', filterConflicts([{ name: 'dup', winner: {}, losers: [{ path: '/x/dup' }] }], 'dup').length, 1)
check('toolView below threshold', [toolView([{ name: 'a' }, { name: 'b' }]).showFilter, toolView([{ name: 'a' }, { name: 'b' }]).total], [false, 2])
const manyTools = Array.from({ length: 25 }, (_, i) => ({ name: 'tool-' + i, description: 'desc' }))
check('toolView above threshold shows filter', toolView(manyTools, '').showFilter, true)
check('toolView initial limit for >20 is 20', toolView(manyTools, '').limit, 20)
check('toolView show more steps by 40', toolView(manyTools, '', 60).limit, 25)
check('toolView filters by query', [toolView(manyTools, 'tool-1').matched, toolView(manyTools, 'tool-1').total, toolView(manyTools, 'tool-1').shown], [11, 25, 11])
check('toolView no match', [toolView(manyTools, 'zzz').matched, toolView(manyTools, 'zzz').hasMore, toolView(manyTools, 'zzz').noMatch], [0, false, true])
check('dictToLines formats env', dictToLines({ A: '1', B: '2' }, '='), ['A=1', 'B=2'].join(String.fromCharCode(10)))
check('dictToLines formats headers', dictToLines({ H: 'v' }, ':'), 'H: v')
check('linesToDict keeps first separator', linesToDict(['A=b=c', '# x', 'B=2'].join(String.fromCharCode(10)), '='), { A: 'b=c', B: '2' })
check('linesToDict headers', linesToDict(['X: a:b', 'Y: c'].join(String.fromCharCode(10)), ':'), { X: 'a:b', Y: 'c' })
check('shouldRefreshOnFocus false while writing', shouldRefreshOnFocus({ lastLoadedAt: 0, now: 99999, writing: true }), false)
check('shouldRefreshOnFocus false while open forms', shouldRefreshOnFocus({ lastLoadedAt: 0, now: 99999, openForms: 1 }), false)
check('shouldRefreshOnFocus false when hidden', shouldRefreshOnFocus({ lastLoadedAt: 0, now: 99999, visible: false }), false)
check('shouldRefreshOnFocus true after age', shouldRefreshOnFocus({ lastLoadedAt: 0, now: 99999 }), true)
check('shouldRefreshOnFocus false before age', shouldRefreshOnFocus({ lastLoadedAt: 90000, now: 95000 }), false)
check('countOpenForms counts bulk confirm', countOpenForms({ bulkConfirm: { names: ['a'] }, conflictMovePreview: null }), 1)
check('countOpenForms counts conflict preview', countOpenForms({ bulkConfirm: null, conflictMoveMovePreview: undefined, conflictMovePreview: { name: 'x' } }), 1)
check('nameProblem empty', nameProblem(' '), 'mcp.import.nameRequired')
check('nameProblem invalid', nameProblem('bad name!'), 'mcp.nameInvalid')
check('nameProblem valid', nameProblem('ok_name-1'), undefined)
check('urlProblem empty', urlProblem(''), 'mcp.urlInvalid')
check('urlProblem ftp', urlProblem('ftp://x'), 'mcp.urlInvalid')
check('urlProblem https', urlProblem('https://x.test/mcp'), undefined)
check('normalizeState defaults', normalizeState({}).version, 1)
check('normalizeState normalizes mcp', normalizeState({ mcp: { servers: [{ serverName: 's' }] } }).mcp.servers[0].tools, [])
check('normalizeState keeps writable false', normalizeState({ writable: false }).writable, false)
check('pageDirectory defaults', pageDirectory({}).map(p => p.id), ['skills', 'mcp'])
check('pageDirectory uses host pages', pageDirectory({ pages: [{ id: 'only' }] }).map(p => p.id), ['only'])
check('hasSkillsPage true', hasSkillsPage({ pages: [{ id: 'skills' }] }), true)
check('hasSkillsPage false', hasSkillsPage({ pages: [{ id: 'mcp' }] }), false)

// ── skills selectors ──────────────────────────────────────────────────────
check('skillState enabled', skillState(skill()), 'enabled')
check('skillState disabled', skillState(skill({ enabled: false })), 'disabled')
check('skillState ineffective', skillState(skill({ enabled: false, effective: false })), 'ineffective')
check('stateLabelKey maps three states', [stateLabelKey(skill()), stateLabelKey(skill({ enabled: false })), stateLabelKey(skill({ enabled: false, effective: false }))], ['skills.state.enabled', 'skills.state.disabled', 'skills.state.ineffective'])
check('toggleLabelKey for enabled', toggleLabelKey(skill()), 'skills.toggle.disable')
check('toggleLabelKey for disabled', toggleLabelKey(skill({ enabled: false })), 'skills.toggle.enable')
check('toggleLabelKey for ineffective', toggleLabelKey(skill({ enabled: false, effective: false })), 'skills.toggle.cancelDisable')
const counts = countByStatus([skill(), skill({ enabled: false }), skill({ enabled: false, effective: false })])
check('countByStatus adds up', counts, { all: 3, enabled: 1, disabled: 1, ineffective: 1 })
check('normalizeQuery splits whitespace', normalizeQuery('  XAG   TITA '), ['xag', 'tita'])
check('normalizeQuery empty', normalizeQuery('   '), [])
const scopeSkillsList = baseDoc().skills
check('scopeSkills no filter keeps all', scopeSkills(scopeSkillsList, {}).length, 4)
check('scopeSkills query matches description', scopeSkills(scopeSkillsList, { query: 'another' }).map(s => s.name), ['xag-tita'])
check('scopeSkills multi-word is AND', scopeSkills(scopeSkillsList, { query: 'tita weekly' }).map(s => s.name), ['tita-weekly'])
check('scopeSkills category filter', scopeSkills(scopeSkillsList, { category: 'mlops' }).map(s => s.name), ['alpha'])
check('scopeSkills uncategorized sentinel', scopeSkills(scopeSkillsList, { category: '__uncategorized__' }).map(s => s.name), ['shadow'])
check('scopeSkills root filter', scopeSkills(scopeSkillsList, { root: '/roots/b' }).map(s => s.name), ['xag-tita'])
check('scopeSkills combines filters', scopeSkills(scopeSkillsList, { query: 'tita', root: '/roots/a' }).map(s => s.name), ['tita-weekly'])
check('scoreSkill exact name 1000', scoreSkill(skill({ name: 'tita' }), ['tita']), 1000)
check('scoreSkill name prefix 800', scoreSkill(skill({ name: 'tita-weekly' }), ['tita']), 800)
check('scoreSkill name substring 600', scoreSkill(skill({ name: 'xag-tita' }), ['tita']), 600)
check('scoreSkill category 300', scoreSkill(skill({ name: 'other', category: 'tita' }), ['tita']), 300)
check('scoreSkill description 200', scoreSkill(skill({ name: 'other', description: 'tita', category: '', path: '/root/other', root: '/root' }), ['tita']), 200)
check('scoreSkill sums terms', scoreSkill(skill({ name: 'other', description: 'tita', category: 'xag', path: '/root/other', root: '/root', provider: '' }), ['xag', 'tita']), 300 + 200)
check('scoreSkill no match 0', scoreSkill(skill({ name: 'zzz', description: '', category: '', path: '', root: '', provider: '' }), ['tita']), 0)
check('sortSkills default name order', sortSkills(scopeSkillsList, {}).map(s => s.name), ['alpha', 'shadow', 'tita-weekly', 'xag-tita'])
check('sortSkills search relevance puts name prefix first', sortSkills([skill({ name: 'xag-tita', category: '' }), skill({ name: 'tita-weekly' }), skill({ name: 'tita' })], { query: 'tita' }).map(s => s.name), ['tita', 'tita-weekly', 'xag-tita'])
check('sortSkills tie-break name asc', sortSkills([skill({ name: 'b-tita' }), skill({ name: 'a-tita' })], { query: 'tita' }).map(s => s.name), ['a-tita', 'b-tita'])
check('filterByStatus enabled', filterByStatus(scopeSkillsList, 'enabled').map(s => s.name), ['tita-weekly', 'xag-tita'])
check('filterByStatus disabled', filterByStatus(scopeSkillsList, 'disabled').map(s => s.name), ['alpha'])
check('filterByStatus ineffective', filterByStatus(scopeSkillsList, 'ineffective').map(s => s.name), ['shadow'])
check('filterByStatus all', filterByStatus(scopeSkillsList, 'all').length, 4)
check('shortRootLabel last two segments', shortRootLabel('/home/u/.hermes/skills'), '.hermes/skills')
check('shortRootLabel two segments', shortRootLabel('/a/fixtures/skills-a'), 'fixtures/skills-a')
check('shortRootLabel empty', shortRootLabel(''), '')
check('shortRootLabel trailing slashes', shortRootLabel('/a/b/c/'), 'b/c')
check('sourceLabel built-in', sourceLabel('', t), t('skills.source.builtin'))
check('sourceLabel root', sourceLabel('/a/fixtures/skills-a', t), 'fixtures/skills-a')
check('highlightSegments no terms', highlightSegments('hello', []), [{ text: 'hello', mark: false }])
check('highlightSegments one match', highlightSegments('Hello World', ['world']), [{ text: 'Hello ', mark: false }, { text: 'World', mark: true }])
check('highlightSegments multiple terms', highlightSegments('xag-tita weekly tita', ['tita', 'xag']), [{ text: 'xag', mark: true }, { text: '-', mark: false }, { text: 'tita', mark: true }, { text: ' weekly ', mark: false }, { text: 'tita', mark: true }])
check('highlightSegments overlapping terms merge', highlightSegments('foobar', ['foo', 'oob']), [{ text: 'foob', mark: true }, { text: 'ar', mark: false }])
check('highlightSegments preserves case', highlightSegments('TiTa', ['tita']), [{ text: 'TiTa', mark: true }])
check('categoryOptions counts and label', categoryOptions(scopeSkillsList, t).find(o => o.value === '').label, t('skills.uncategorised'))
check('sourceOptions keeps config root order', sourceOptions(baseDoc(), t).map(o => o.value), ['/roots/a', '/roots/b'])
check('sourceOptions count', sourceOptions(baseDoc(), t).find(o => o.value === '/roots/a').count, 3)
const derived = deriveSkillsView(baseDoc(), { query: 'tita', statusFilter: 'all', categoryFilter: '', rootFilter: '', limit: 50 }, t)
check('deriveSkillsView total', derived.total, 2)
check('deriveSkillsView rows', derived.items.map(s => s.name), ['tita-weekly', 'xag-tita'])
check('deriveSkillsView counts scoped by query only', derived.counts, { all: 2, enabled: 2, disabled: 0, ineffective: 0 })
check('deriveSkillsView conflictNames', [...derived.conflictNames], ['dup'])
check('deriveSkillsView filtering flag', derived.filtering, true)
check('deriveSkillsView limit 50 default', deriveSkillsView(baseDoc(), {}, t).limit, 50)
const manySkills = Array.from({ length: 120 }, (_, i) => skill({ name: 's-' + String(i).padStart(3, '0'), description: 'x', path: '/r/' + i, root: '/r' }))
const broad = deriveSkillsView({ skills: manySkills, conflicts: [], config: { roots: ['/r'] }, roots: [] }, { query: 's', limit: 50 }, t)
check('deriveSkillsView searchBroadHint for 1-char >100', broad.searchBroadHint, true)
check('deriveSkillsView broad total', broad.total, 120)
check('deriveSkillsView slices to limit', broad.shown, 50)
check('deriveSkillsView hasMore', [broad.hasMore, broad.remaining], [true, 70])

// ── conflict selectors ────────────────────────────────────────────────────
const docC = baseDoc()
const dup = docC.conflicts[0]
check('conflictNamesOf', [...conflictNamesOf(docC)], ['dup'])
check('candidateList includes winner then losers', candidateList(dup).length, 2)
check('policyView first-wins', [policyView(dup, docC).policy, policyView(dup, docC).explainKey], ['first-wins', 'conflicts.explain.firstWins'])
const errConflict = { ...dup, policy: 'error' }
check('policyView error', policyView(errConflict, docC).error, true)
const quick = conflictQuickFix(dup, { config: docC.config, conflicts: docC.conflicts, roots: docC.config.roots })
check('quick fix eligible for same provider/rank', quick.eligible, true)
check('quick fix root', quick.root, '/roots/b')
check('quick fix next roots moves loser first', quick.nextRoots, ['/roots/b', '/roots/a'])
check('quick fix new winner path', quick.newWinnerPath, '/roots/b/dup/SKILL.md')
check('quick fix affected excludes target', quick.affected, [])
check('quick fix loser entry eligible', quick.losers[0].eligible, true)
check('quick fix index is zero-based', quick.index, 1)
const unres = conflictQuickFix({ ...dup, resolvable: false }, { config: docC.config, conflicts: [dup], roots: docC.config.roots })
check('quick fix refuses unresolvable', [unres.eligible, unres.reasonKey], [false, 'conflicts.unresolvableHint'])
const errQuick = conflictQuickFix({ ...dup, policy: 'error' }, { config: docC.config, conflicts: [dup], roots: docC.config.roots })
check('quick fix refuses error policy', [errQuick.eligible, errQuick.reasonKey], [false, 'conflicts.errorPolicyHint'])
const extQuick = conflictQuickFix({ ...dup, losers: [{ ...dup.losers[0], provider: 'other' }] }, { config: docC.config, conflicts: [dup], roots: docC.config.roots })
check('quick fix refuses external provider', [extQuick.eligible, extQuick.reasonKey], [false, 'conflicts.externalHint'])
const rankQuick = conflictQuickFix({ ...dup, losers: [{ ...dup.losers[0], rank: 500 }] }, { config: docC.config, conflicts: [dup], roots: docC.config.roots })
check('quick fix refuses different rank', [rankQuick.eligible, rankQuick.reasonKey], [false, 'conflicts.externalHint'])
const rootQuick = conflictQuickFix({ ...dup, losers: [{ ...dup.losers[0], root: '/elsewhere' }] }, { config: docC.config, conflicts: [dup], roots: docC.config.roots })
check('quick fix refuses loser root outside config roots', [rootQuick.eligible, rootQuick.reasonKey], [false, 'conflicts.externalHint'])
const extraConflict = { name: 'other', policy: 'first-wins', resolvable: true, winner: { path: '/roots/a/other/SKILL.md', root: '/roots/a', provider: 'p', rank: 300 }, losers: [{ path: '/roots/b/other/SKILL.md', root: '/roots/b', provider: 'p', rank: 300 }] }
const multi = conflictQuickFix(dup, { config: docC.config, conflicts: [dup, extraConflict], roots: docC.config.roots })
check('quick fix lists affected other conflicts', multi.affected, ['other'])
const preview = previewRootsMove([dup, extraConflict], docC.config, '/roots/b', { excludeName: 'dup' })
check('previewRootsMove nextRoots', preview.nextRoots, ['/roots/b', '/roots/a'])
check('previewRootsMove affected', preview.affected, ['other'])
check('previewRootsMove excludes target', previewRootsMove([dup], docC.config, '/roots/b', { excludeName: 'dup' }).affected, [])
check('simulateWinner picks first root', simulateWinner(extraConflict, ['/roots/b', '/roots/a']), '/roots/b/other/SKILL.md')
check('rootsAfterMove no-op at top', rootsAfterMove(['/roots/b', '/roots/a'], '/roots/b'), ['/roots/b', '/roots/a'])
check('rootsAfterMove missing root', rootsAfterMove(['/roots/a'], '/roots/x'), ['/roots/a'])

// ── settings selectors ────────────────────────────────────────────────────
check('CONFIG_FIELDS has 9 resettable fields', CONFIG_FIELDS.length, 9)
check('CONFIG_FIELDS all resettable', CONFIG_FIELDS.every(f => f.resettable === true), true)
check('CONFIG_FIELDS excludes roots', CONFIG_FIELD_BY_KEY.roots, undefined)
check('CONFIG_FIELDS keys', CONFIG_FIELDS.map(f => f.key), ['maxDepth', 'includeHidden', 'includeFlatRootFiles', 'duplicatePolicy', 'watch', 'watchDebounceMs', 'providerName', 'rank', 'writeAccess'])
check('fieldsForGroup rules', fieldsForGroup('rules').map(f => f.key), ['maxDepth', 'includeHidden', 'includeFlatRootFiles'])
check('fieldsForGroup conflicts', fieldsForGroup('conflicts').map(f => f.key), ['duplicatePolicy'])
check('fieldsForGroup advanced', fieldsForGroup('advanced').map(f => f.key), ['watch', 'watchDebounceMs', 'providerName', 'rank', 'writeAccess'])
check('validateConfigValue number ok', validateConfigValue(CONFIG_FIELD_BY_KEY.maxDepth, '6'), { ok: true, value: 6 })
check('validateConfigValue number integer error', validateConfigValue(CONFIG_FIELD_BY_KEY.maxDepth, '1.5').errorKey, 'config.error.integer')
check('validateConfigValue number range error', validateConfigValue(CONFIG_FIELD_BY_KEY.maxDepth, '99').errorKey, 'config.error.range')
check('validateConfigValue number min', validateConfigValue(CONFIG_FIELD_BY_KEY.watchDebounceMs, '10').errorKey, 'config.error.min')
check('validateConfigValue text required', validateConfigValue(CONFIG_FIELD_BY_KEY.providerName, '  ').errorKey, 'config.error.required')
check('validateConfigValue text trims', validateConfigValue(CONFIG_FIELD_BY_KEY.providerName, ' p '), { ok: true, value: 'p' })
check('validateConfigValue select valid', validateConfigValue(CONFIG_FIELD_BY_KEY.writeAccess, 'loopback'), { ok: true, value: 'loopback' })
check('validateConfigValue select invalid', validateConfigValue(CONFIG_FIELD_BY_KEY.writeAccess, 'bogus').errorKey, 'config.error.invalid')
check('validateConfigValue boolean', validateConfigValue(CONFIG_FIELD_BY_KEY.watch, true), { ok: true, value: true })
const j1 = validateConfigValue({ kind: 'lines' }, [' /a ', '', '/b '].join(String.fromCharCode(10)))
check('validateConfigValue lines splits', j1.value, ['/a', '/b'])
check('normalizeSourcePath trims trailing slash', normalizeSourcePath(' /a/b/ '), '/a/b')
check('normalizeSourcePath keeps root slash', normalizeSourcePath('/'), '/')
check('normalizeSourcePath keeps drive root', normalizeSourcePath('C:/'), 'C:/')
check('isAbsoluteSourcePath slash', isAbsoluteSourcePath('/a'), true)
check('isAbsoluteSourcePath drive', isAbsoluteSourcePath('C:/a'), true)
check('isAbsoluteSourcePath rejects relative', isAbsoluteSourcePath('a/b'), false)
check('isAbsoluteSourcePath rejects tilde', isAbsoluteSourcePath('~/a'), false)
check('validateSourcePath empty', validateSourcePath('', []), 'sources.error.empty')
check('validateSourcePath relative error', validateSourcePath('a/b', []), 'sources.error.absolute')
check('validateSourcePath tilde error', validateSourcePath('~/x', []), 'sources.error.absolute')
check('validateSourcePath duplicate', validateSourcePath('/a/b/', ['/a/b']), 'sources.error.duplicate')
check('validateSourcePath valid', validateSourcePath('/a/b', ['/a']), undefined)
const rootsValidation = validateRootsDraft(['/a', '', 'c', '/a/'])
check('validateRootsDraft invalid list', rootsValidation.ok, false)
check('validateRootsDraft errors indexes', rootsValidation.errors.map(e => e.index), [1, 2, 3])
check('validateRootsDraft error keys', rootsValidation.errors.map(e => e.key), ['sources.error.empty', 'sources.error.absolute', 'sources.error.duplicate'])
check('validateRootsDraft empty list error', validateRootsDraft([]).errors[0].key, 'sources.error.last')
check('validateRootsDraft valid', validateRootsDraft(['/a', '/b']).ok, true)
check('sameStringArray true', sameStringArray(['a'], ['a']), true)
check('sameStringArray false order', sameStringArray(['a', 'b'], ['b', 'a']), false)
const draftUi = { rootsDraft: { baseline: ['/a', '/b'], roots: ['/b', '/a'], error: null } }
const draftState = rootsDraftState(draftUi, { config: { roots: ['/a', '/b'] } })
check('rootsDraftState dirty', draftState.dirty, true)
check('rootsDraftState no serverChanged', draftState.serverChanged, false)
check('rootsDraftState valid', draftState.valid, true)
const driftState = rootsDraftState(draftUi, { config: { roots: ['/c'] } })
check('rootsDraftState serverChanged', driftState.serverChanged, true)
check('rootsDraftState dirty vs server', driftState.dirty, true)
check('rootsDraftState absent', rootsDraftState({}, { config: { roots: ['/a'] } }).present, false)
check('moveRoot swaps up', moveRoot(['/a', '/b', '/c'], 1, -1), ['/b', '/a', '/c'])
check('moveRoot swaps down', moveRoot(['/a', '/b', '/c'], 1, 1), ['/a', '/c', '/b'])
check('moveRoot out of bounds no-op', moveRoot(['/a', '/b'], 0, -1), ['/a', '/b'])
check('reorderRoot top', reorderRoot(['/a', '/b', '/c'], '/c', 'top'), ['/c', '/a', '/b'])
check('reorderRoot up', reorderRoot(['/a', '/b'], '/b', 'up'), ['/b', '/a'])
check('reorderRoot down', reorderRoot(['/a', '/b'], '/a', 'down'), ['/b', '/a'])
check('rootsStatusMap existing', rootsStatusMap(baseDoc()).get('/roots/a'), { exists: true, skillCount: 2 })
check('rootsStatusMap missing', rootsStatusMap(baseDoc()).get('/roots/b'), { exists: false, skillCount: 0 })
check('classifyRoot from entry', classifyRoot({ path: '/a', exists: true, skillCount: 3 }), { path: '/a', exists: true, skillCount: 3 })
check('classifyRoot from string defaults missing', classifyRoot('/a'), { path: '/a', exists: false, skillCount: 0 })
const classified = classifyDiscoveryErrors(baseDoc().errors)
check('classifyDiscoveryErrors kinds', classified.map(e => e.kind), ['skipped-skill', 'root-problem', 'mcp-inventory'])
check('classifyDiscoveryErrors unreadable path', classified[0].path, '/roots/a/bad/SKILL.md')
check('classifyDiscoveryErrors root path/detail', [classified[1].path, classified[1].detail], ['/roots/b', 'not a directory'])
check('classifyDiscoveryErrors more entry', classifyDiscoveryErrors(['… and 4 more unreadable or invalid skill file'])[0], { kind: 'more', count: 4, raw: '… and 4 more unreadable or invalid skill file' })
check('classifyDiscoveryErrors catalog', classifyDiscoveryErrors(['the skill catalog could not be read: boom'])[0].kind, 'catalog')
check('classifyDiscoveryErrors unknown', classifyDiscoveryErrors(['weird'])[0].kind, 'unknown')
check('countClassified splits unreadable/other/mcp', countClassified(classified), { unreadable: 1, other: 1, mcp: 1 })
check('countClassified more adds count', countClassified([{ kind: 'skipped-skill' }, { kind: 'more', count: 3 }]).unreadable, 4)

// ── health ─────────────────────────────────────────────────────────────────
const health = buildHealthSummary(baseDoc())
check('health conflicts', health.conflicts, 1)
check('health ineffective count', health.ineffective, 1)
check('health missing roots', health.missingRoots, ['/roots/b'])
check('health unreadable files', health.unreadableFiles, 1)
check('health other discovery errors', health.otherDiscoveryErrors, 1)
check('health mcp errors excluded from chips', health.mcpErrors, 1)
check('health counts', health.counts, { all: 4, enabled: 2, disabled: 1, ineffective: 1 })


// ── chrome attention items ───────────────────────────────────────────────
const alertItems = skillAlertItems(baseDoc())
check('skillAlertItems kinds exclude conflicts and MCP inventory', alertItems.map((item) => item.kind), ['skipped-skill', 'other-discovery', 'missing-root', 'ineffective'])
check('skillAlertItems carries the unreadable count', alertItems[0].count, 1)
check('skillAlertItems carries the other discovery count', alertItems[1].count, 1)
check('skillAlertItems names the missing root path', alertItems[2].params, { path: '/roots/b' })
check('skillAlertItems carries the ineffective count', alertItems[3].count, 1)
check('skillAlertItems total sums the attention counts', alertItems.reduce((sum, item) => sum + item.count, 0), 4)
check('skillAlertItems ignores a conflict-only document', skillAlertItems({ conflicts: [{ name: 'x' }], skills: [], errors: [], roots: [] }), [])
check('skillAlertItems folds multiple unreadable errors', skillAlertItems({ skills: [], conflicts: [], roots: [], errors: ['skipped unreadable or invalid skill file: a', 'skipped unreadable or invalid skill file: b', 'the MCP inventory could not be read: x'] }), [{ kind: 'skipped-skill', key: 'alerts.unreadable', params: { count: 2 }, count: 2, target: 'health' }])
check('skillAlertItems aggregates more counts into unreadable', skillAlertItems({ skills: [], conflicts: [], roots: [], errors: ['… and 3 more unreadable or invalid skill files'] })[0].count, 3)
check('skillAlertItems lists every missing root', skillAlertItems({ skills: [], conflicts: [], errors: [], roots: [{ path: '/a', exists: false }, { path: '/b', exists: true }, { path: '/c', exists: false }] }).map((item) => item.params.path), ['/a', '/c'])

const failed = results.filter((entry) => entry.ok !== true)
console.log('\\n' + (results.length - failed.length) + '/' + results.length + ' checks passed')
if (failed.length > 0) {
  console.log('FAILED:\\n' + failed.map((entry) => '  - ' + entry.label).join('\\n'))
  process.exit(1)
}
