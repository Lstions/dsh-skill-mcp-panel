import { join } from 'node:path'
import { readState } from '../lib/harness.mjs'

export const meta = {
  id: 'api',
  title: 'Backend HTTP E2E (oneshot): MCP add/remove, failed add, credential/path checks, concurrent revision fence',
  area: 'api',
  mode: 'oneshot',
  write: true,
}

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

async function stateOf(ctx) {
  const res = await readState(ctx.session)
  return { status: res.status, body: res.body || {} }
}

export async function run(ctx) {
  const { t } = ctx
  const initial = await stateOf(ctx)
  t.eq('GET /state answers 200', initial.status, 200)
  let revision = initial.body.revision
  const created = []
  try {
    // ── 1. backpressure/invalid writes ───────────────────────────────────────
    const bad = await apiApply(ctx, [{ kind: 'nope.nope' }], revision)
    t.eq('unknown op is refused with 200/refused (contract)', bad.status, 200)
    t.eq('unknown op result status is refused', bad.body && bad.body.results && bad.body.results[0] && bad.body.results[0].status, 'refused')
    const missingCommand = await apiApply(ctx, [{
      kind: 'mcp.add', serverName: 'qa-dead', enabled: true,
      config: { transport: 'stdio', command: '/nonexistent/qa-e2e-command', args: [], env: {}, cwd: '' },
    }], revision)
    t.ok('missing command is refused before saving', JSON.stringify(missingCommand.body || {}).includes('does not exist') || JSON.stringify(missingCommand.body || {}).includes('not found') || (missingCommand.body && missingCommand.body.results && missingCommand.body.results[0] && missingCommand.body.results[0].status === 'refused'), JSON.stringify(missingCommand.body).slice(0, 300))
    const afterBad = await stateOf(ctx)
    t.eq('invalid writes did not add a server', afterBad.body.mcp.servers.some((s) => s.serverName === 'qa-dead'), false)
    t.eq('invalid writes did not change the revision', afterBad.body.revision, revision)

    // ── 2. real MCP add via the HTTP contract ────────────────────────────────
    const fixtureServer = join(ctx.oneshot.fixtures, 'mcp-fixture-server.mjs')
    const config = { transport: 'stdio', command: ctx.oneshot.node, args: [fixtureServer], env: {}, cwd: '' }
    const add = await apiApply(ctx, [{ kind: 'mcp.add', serverName: 'qa-echo', config, enabled: true, note: 'qa e2e live server' }], revision)
    t.eq('mcp.add answers 200', add.status, 200)
    t.eq('mcp.add result is applied', add.body && add.body.results && add.body.results[0] && add.body.results[0].status, 'applied')
    created.push('qa-echo')
    await new Promise((resolve) => setTimeout(resolve, 600))
    const afterAdd = await stateOf(ctx)
    revision = afterAdd.body.revision
    const added = afterAdd.body.mcp.servers.find((s) => s.serverName === 'qa-echo')
    t.ok('qa-echo is listed in state after add', !!added, JSON.stringify(afterAdd.body.mcp.servers.map((s) => s.serverName)))
    t.eq('qa-echo phase is active', added && added.phase, 'active')
    t.eq('qa-echo tool count comes from the registry', added && added.tools && added.tools.length, 1)
    t.ok('qa-echo tool name is exposed', added && added.tools && added.tools[0] && String(added.tools[0].name || added.tools[0]).includes('ping'), JSON.stringify(added && added.tools))

    // ── 3. duplicate name / toggle / reregister / remove ─────────────────────
    const dup = await apiApply(ctx, [{ kind: 'mcp.add', serverName: 'qa-echo', config, enabled: true }], revision)
    t.eq('duplicate server name is not applied again', dup.status, 200)
    t.ok('duplicate result is unchanged/refused', dup.body && dup.body.results && ['unchanged', 'refused'].includes(dup.body.results[0].status), JSON.stringify(dup.body && dup.body.results))
    const off = await apiApply(ctx, [{ kind: 'mcp.toggle', serverName: 'qa-echo', enabled: false }], revision)
    t.eq('mcp.toggle off answers 200', off.status, 200)
    await new Promise((resolve) => setTimeout(resolve, 500))
    const afterOff = await stateOf(ctx)
    revision = afterOff.body.revision
    const rowOff = afterOff.body.mcp.servers.find((s) => s.serverName === 'qa-echo')
    t.eq('qa-echo is disabled after toggle', rowOff && rowOff.enabled, false)
    t.eq('disabled qa-echo has zero tools', rowOff && rowOff.tools && rowOff.tools.length, 0)
    const rereg = await apiApply(ctx, [{ kind: 'mcp.reregister', serverName: 'qa-echo' }], revision)
    t.eq('mcp.reregister on a disabled server is refused/not applied', rereg.status, 200)
    t.eq('disabled reregister result status', rereg.body && rereg.body.results && rereg.body.results[0] && rereg.body.results[0].status, 'refused')
    const remove = await apiApply(ctx, [{ kind: 'mcp.remove', serverName: 'qa-echo' }], revision)
    t.eq('mcp.remove answers 200', remove.status, 200)
    t.eq('mcp.remove result is applied', remove.body && remove.body.results && remove.body.results[0] && remove.body.results[0].status, 'applied')
    created.pop()
    await new Promise((resolve) => setTimeout(resolve, 500))
    const afterRemove = await stateOf(ctx)
    revision = afterRemove.body.revision
    t.eq('qa-echo is gone after remove', afterRemove.body.mcp.servers.some((s) => s.serverName === 'qa-echo'), false)

    // ── 4. concurrent applies with the same revision: exactly one wins ───────
    const skillsNow = afterRemove.body.skills || []
    const a = skillsNow.find((s) => s.name === 'sandbox-only-b' && s.enabled)
    const b = skillsNow.find((s) => s.name === 'sandbox-conflict-demo' && s.enabled)
    t.ok('two enabled fixture skills are available for concurrency', !!a && !!b, JSON.stringify(skillsNow.map((s) => ({ n: s.name, e: s.enabled }))))
    if (a && b) {
      const results = await Promise.all([
        apiApply(ctx, [{ kind: 'skill.toggle', name: a.name, enabled: false }], revision),
        apiApply(ctx, [{ kind: 'skill.toggle', name: b.name, enabled: false }], revision),
      ])
      const statuses = results.map((r) => r.status).sort((x, y) => x - y)
      t.eq('concurrent writes with the same revision produce one 200 and one 409', statuses, [200, 409])
      const afterRace = await stateOf(ctx)
      const disabledNames = afterRace.body.skills.filter((s) => !s.enabled).map((s) => s.name)
      t.eq('exactly one of the two concurrent toggles took effect', disabledNames.filter((n) => n === a.name || n === b.name).length, 1)
      await shotlessRestore(ctx, t, afterRace.body.revision)
    }
  } finally {
    try {
      const current = await stateOf(ctx)
      const ops = []
      for (const name of created) if (current.body.mcp.servers.some((s) => s.serverName === name)) ops.push({ kind: 'mcp.remove', serverName: name })
      for (const skill of current.body.skills) {
        if (skill.name.startsWith('sandbox-') && skill.enabled === false && skill.name !== 'sandbox-only-a') ops.push({ kind: 'skill.toggle', name: skill.name, enabled: true })
      }
      if (ops.length > 0) await apiApply(ctx, ops, current.body.revision)
    } catch {}
  }
}

async function shotlessRestore(ctx, t, revision) {
  const current = await stateOf(ctx)
  const ops = current.body.skills
    .filter((skill) => skill.name.startsWith('sandbox-') && skill.enabled === false && skill.name !== 'sandbox-only-a')
    .map((skill) => ({ kind: 'skill.toggle', name: skill.name, enabled: true }))
  if (ops.length > 0) {
    const restored = await apiApply(ctx, ops, current.body.revision)
    t.eq('fixture skills restored after concurrency test', restored.status, 200)
  }
}
