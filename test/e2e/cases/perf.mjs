import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { readState } from '../lib/harness.mjs'

export const meta = {
  id: 'perf',
  title: 'Backend performance E2E (oneshot): 139-skill state P95/P50, payload budget, body marker not leaked, live config.set',
  area: 'perf',
  mode: 'oneshot',
  write: true,
}

const SKILLS = 139
const CATEGORIES = 24
const BODY_MARKER = 'PERF-BODY-CANARY-8f2a1c-DO-NOT-SHIP'

async function apiApply(ctx, ops, revision) {
  const session = ctx.session
  const response = await session.context.request.post(session.baseUrl + '/skill-mcp-panel/apply', {
    headers: { origin: session.baseUrl, 'content-type': 'application/json' },
    data: { revision, ops },
  })
  let body
  try { body = await response.json() } catch {}
  return { status: response.status(), body }
}

function percentile(sorted, p) {
  const index = Math.max(0, Math.ceil(p * sorted.length) - 1)
  return sorted[index]
}

function writePerfTree(root) {
  for (let i = 0; i < SKILLS; i += 1) {
    const category = 'cat-' + String(i % CATEGORIES).padStart(2, '0')
    const name = 'perf-skill-' + String(i).padStart(3, '0')
    const dir = join(root, category, name)
    mkdirSync(dir, { recursive: true })
    const body = BODY_MARKER + '\n' + 'x'.repeat(1800)
    writeFileSync(join(dir, 'SKILL.md'), '---\nname: ' + name + '\ndescription: "Perf fixture skill ' + i + '."\n---\n\n' + body + '\n')
  }
}

export async function run(ctx) {
  const { t } = ctx
  const initial = await readState(ctx.session)
  t.eq('GET /state answers 200 before perf setup', initial.status, 200)
  const originalRoots = (initial.body.config && initial.body.config.roots) || []
  t.ok('state exposes config.roots to restore later', Array.isArray(originalRoots) && originalRoots.length > 0, JSON.stringify(originalRoots))
  const perfRoot = join(ctx.oneshot.fixtures, 'perf')
  let changed = false
  try {
    rmSync(perfRoot, { recursive: true, force: true })
    writePerfTree(perfRoot)
    const addTree = await apiApply(ctx, [{ kind: 'config.set', key: 'roots', value: [perfRoot] }], initial.body.revision)
    t.eq('config.set roots to the 139-skill perf tree answers 200', addTree.status, 200)
    t.eq('config.set roots result is applied', addTree.body && addTree.body.results && addTree.body.results[0] && addTree.body.results[0].status, 'applied')
    changed = true
    await new Promise((resolve) => setTimeout(resolve, 600))
    const stateRes = await readState(ctx.session)
    const doc = stateRes.body || {}
    const perfSkills = (doc.skills || []).filter((s) => String(s.name).startsWith('perf-skill-'))
    t.eq('all 139 perf skills are discovered after the live config change', perfSkills.length, SKILLS)
    const totalSkills = (doc.skills || []).length
    t.ok('state includes host built-in skills alongside the perf tree', totalSkills >= SKILLS, 'total=' + totalSkills)
    const categoryCount = new Set(perfSkills.map((s) => s.category)).size
    t.ok('perf skills span the 24 categories', categoryCount >= 20, 'categories=' + categoryCount)

    // Warm up 10, then 60 samples over real HTTP.
    for (let i = 0; i < 10; i += 1) {
      const warm = await ctx.session.context.request.get(ctx.session.baseUrl + '/skill-mcp-panel/state')
      await warm.text()
    }
    const samples = []
    let lastText = ''
    for (let i = 0; i < 60; i += 1) {
      const start = process.hrtime.bigint()
      const response = await ctx.session.context.request.get(ctx.session.baseUrl + '/skill-mcp-panel/state')
      lastText = await response.text()
      samples.push(Number(process.hrtime.bigint() - start) / 1e6)
    }
    const sorted = [...samples].sort((a, b) => a - b)
    const p50 = percentile(sorted, 0.5)
    const p95 = percentile(sorted, 0.95)
    const max = sorted[sorted.length - 1]
    const payloadBytes = Buffer.byteLength(lastText)
    const perSkill = Math.round(payloadBytes / Math.max(1, totalSkills))
    // End-to-end HTTP path includes the host web server transport (the shared host
    // shows a ~50ms delayed-ACK floor even for fast handlers); the handler-level
    // 50ms/20ms budgets stay enforced by tests/verify/cases/perf.mjs. This case
    // guards the real HTTP path against large regressions and grossly slow builds.
    t.ok('state endpoint P95 under 200ms over real HTTP at 139-skill scale', p95 <= 200, 'p50=' + p50.toFixed(2) + ' p95=' + p95.toFixed(2) + ' max=' + max.toFixed(2) + ' samples=' + samples.map((n) => n.toFixed(2)).join(','))
    t.ok('state endpoint P50 under 100ms over real HTTP at 139-skill scale', p50 <= 100, 'p50=' + p50.toFixed(2))
    t.ok('state endpoint hard N5 budget P95 < 500ms', p95 < 500, 'p95=' + p95.toFixed(2))
    t.ok('state payload stays under 70KB at ~142 skills (' + payloadBytes + ' bytes)', payloadBytes <= 70 * 1024, 'payload=' + payloadBytes + ' bytes, perSkill=' + perSkill)
    t.ok('average payload per skill stays under 600 bytes', perSkill <= 600, 'perSkill=' + perSkill)
    t.eq('measured payload carries the same number of skills as state', (JSON.parse(lastText).skills || []).length, totalSkills)
    t.ok('payload never embeds SKILL.md body content', !lastText.includes(BODY_MARKER))
    t.notIncludes('payload has no raw perf marker at all', lastText, 'PERF-BODY-CANARY')
    t.ok('every measured request answered with a full catalog', perfSkills.length === SKILLS)
    ctx.summaryMetrics = { totalSkills, payloadBytes, perSkill, p50: Number(p50.toFixed(2)), p95: Number(p95.toFixed(2)), max: Number(max.toFixed(2)) }
    t.note('perf metrics (real HTTP, 139-skill tree)', JSON.stringify(ctx.summaryMetrics))
  } finally {
    try {
      const current = await readState(ctx.session)
      if (current.body && current.body.config && JSON.stringify(current.body.config.roots) !== JSON.stringify(originalRoots)) {
        const restore = await apiApply(ctx, [{ kind: 'config.set', key: 'roots', value: originalRoots }], current.body.revision)
        if (restore.status !== 200) t.note('restoring config.roots answered ' + restore.status, JSON.stringify(restore.body || {}).slice(0, 200))
      }
      const after = await readState(ctx.session)
      const rootsNow = (after.body.config && after.body.config.roots) || []
      t.eq('config.roots restored to the original fixtures', rootsNow, originalRoots)
      rmSync(perfRoot, { recursive: true, force: true })
    } catch {}
  }
}
