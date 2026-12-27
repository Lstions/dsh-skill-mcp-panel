/**
 * Backend watcher lifecycle acceptance tests.
 * Run: node test/backend-watcher.mjs
 *
 * Covers: missing-root retry + watch after creation, watcher error rewatch,
 * bounded debounce (maxWait), runtime watch false->true and true->false in the
 * real plugin pipeline, and root creation while watching at plugin level.
 */
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { performance } from 'node:perf_hooks'
import { apply } from '../lib/index.js'
import { createRootWatcher } from '../lib/watcher.js'
import { makeCtx, makeFsService, skillFile } from './harness.mjs'

let failures = 0
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  console.log((ok ? 'PASS  ' : 'FAIL  ') + label + (ok ? '' : '\n      expected ' + JSON.stringify(expected) + '\n      actual   ' + JSON.stringify(actual)))
  if (!ok) failures += 1
}
function checkTrue(label, value) {
  check(label, value === true, true)
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// ── 1. RootWatcher direct: missing root retry, then real watch ────────────
{
  const base = await mkdtemp(join(tmpdir(), 'backend-watch-'))
  const root = join(base, 'created-later')
  const seen = []
  const watcher = createRootWatcher({
    onChange: (reason) => seen.push(reason),
    log: () => {},
    debounceMs: 20,
    retryInitialMs: 20,
    retryMaxMs: 60,
  })
  watcher.sync([root], { watch: true, debounceMs: 20 })
  await sleep(30)
  await mkdir(join(root, 'cat', 'later'), { recursive: true })
  await writeFile(join(root, 'cat', 'later', 'SKILL.md'), skillFile('later-skill'))
  await sleep(140)
  checkTrue('missing root retry starts watching and announces root-appeared', seen.includes('root-appeared'))
  const before = seen.filter((item) => item === 'watch').length
  await mkdir(join(root, 'cat', 'after'), { recursive: true })
  await writeFile(join(root, 'cat', 'after', 'SKILL.md'), skillFile('after-skill'))
  await sleep(160)
  checkTrue('watching becomes active after missing root appears', seen.filter((item) => item === 'watch').length > before)
  watcher.dispose()
  await rm(base, { recursive: true, force: true })
}

// ── 2. RootWatcher direct: watcher error triggers close + rewatch ─────────
{
  const created = []
  let listener
  const logs = []
  const fakeWatch = (root, opts, onChange) => {
    listener = onChange
    const handle = {
      onError: undefined,
      closed: false,
      on(event, callback) { if (event === 'error') this.onError = callback },
      close() { this.closed = true },
    }
    created.push(handle)
    return handle
  }
  const seen = []
  const watcher = createRootWatcher({
    onChange: (reason) => seen.push(reason),
    log: (message) => logs.push(message),
    watch: fakeWatch,
    debounceMs: 20,
    retryInitialMs: 15,
    retryMaxMs: 40,
  })
  watcher.sync(['/fake/root'], { watch: true, debounceMs: 20 })
  check('watch created once initially', created.length, 1)
  created[0].onError(new Error('boom'))
  checkTrue('error closes the failed watcher', created[0].closed === true)
  await sleep(80)
  checkTrue('watcher is recreated after an error', created.length >= 2)
  checkTrue('rewatch announces root-appeared', seen.includes('root-appeared'))
  checkTrue('error is logged', logs.some((line) => line.includes('watcher') && line.includes('boom')))
  watcher.dispose()
}

// ── 3. RootWatcher direct: continuous events still fire within maxWait ────
{
  let listener
  let onChangeCount = 0
  let firstFireAt = 0
  const start = performance.now()
  const watcher = createRootWatcher({
    onChange: () => { onChangeCount += 1; if (firstFireAt === 0) firstFireAt = performance.now() - start },
    log: () => {},
    watch: () => ({ on() {}, close() {} }),
    debounceMs: 500,
    maxWaitMs: 100,
  })
  // capture listener by wrapping watch via direct schedule: use a second watcher with exposed callback
  let captured
  const w2 = createRootWatcher({
    onChange: () => { onChangeCount += 1; if (firstFireAt === 0) firstFireAt = performance.now() - start },
    log: () => {},
    watch: (_root, _opts, cb) => { captured = cb; return { on() {}, close() {} } },
    debounceMs: 500,
    maxWaitMs: 100,
  })
  w2.sync(['/fake'], { watch: true, debounceMs: 500 })
  const interval = setInterval(() => captured(), 15)
  await sleep(170)
  clearInterval(interval)
  checkTrue('continuous events still invalidate within maxWait', onChangeCount >= 1)
  checkTrue('first invalidation happened near maxWait, not 500ms debounce', firstFireAt > 0 && firstFireAt <= 150)
  watcher.dispose()
  w2.dispose()
}

const baseConfig = (roots, extra = {}) => ({
  roots, maxDepth: 4, rank: 300, includeHidden: false, includeFlatRootFiles: true,
  watch: true, watchDebounceMs: 50, duplicatePolicy: 'first-wins',
  providerName: 'nested-filesystem', skills: {}, writeAccess: 'same-origin',
  mcpServers: [], entryMode: 'sidebar', ...extra,
})

function bootWithSettings(root, extra = {}) {
  let resolved = baseConfig([root], extra)
  let notify = () => {}
  const settingsService = {
    installSection(_owner, _ns, _schema, _entry, hooks) {
      hooks.setSource(() => resolved)
      hooks.onChange?.()
      notify = () => hooks.onChange?.()
    },
  }
  const harness = makeCtx(makeFsService(), { settings: { settings: settingsService } })
  apply(harness.ctx, { ...resolved })
  return {
    harness,
    provider: harness.captured.provider,
    control: harness.captured.control,
    setConfig(next) { resolved = { ...next }; notify() },
  }
}

// ── 4. Plugin pipeline: runtime watch false -> true starts watching ───────
{
  const root = await mkdtemp(join(tmpdir(), 'backend-watch-toggle-'))
  await mkdir(join(root, 'cat', 'first'), { recursive: true })
  await writeFile(join(root, 'cat', 'first', 'SKILL.md'), skillFile('first'))
  const booted = bootWithSettings(root, { watch: false })
  await booted.provider.list()
  const before = booted.control.invalidated
  booted.setConfig(baseConfig([root], { watch: true, watchDebounceMs: 50 }))
  await mkdir(join(root, 'cat', 'second'), { recursive: true })
  await writeFile(join(root, 'cat', 'second', 'SKILL.md'), skillFile('second'))
  await sleep(180)
  checkTrue('runtime watch false->true watches and invalidates', booted.control.invalidated > before)
  const names = (await booted.provider.list()).map((candidate) => candidate.name).sort()
  check('new skill discovered after enabling watch', names, ['first', 'second'])
  await rm(root, { recursive: true, force: true })
}

// ── 5. Plugin pipeline: runtime watch true -> false stops watching ────────
{
  const root = await mkdtemp(join(tmpdir(), 'backend-watch-off-'))
  await mkdir(join(root, 'cat', 'first'), { recursive: true })
  await writeFile(join(root, 'cat', 'first', 'SKILL.md'), skillFile('first'))
  const booted = bootWithSettings(root, { watch: true })
  await booted.provider.list()
  booted.setConfig(baseConfig([root], { watch: false, watchDebounceMs: 50 }))
  const before = booted.control.invalidated
  await mkdir(join(root, 'cat', 'second'), { recursive: true })
  await writeFile(join(root, 'cat', 'second', 'SKILL.md'), skillFile('second'))
  await sleep(180)
  check('runtime watch true->false stops invalidations', booted.control.invalidated - before, 0)
  await rm(root, { recursive: true, force: true })
}

// ── 6. Plugin pipeline: missing root created later is watched ─────────────
{
  const base = await mkdtemp(join(tmpdir(), 'backend-watch-missing-'))
  const root = join(base, 'later-root')
  const booted = bootWithSettings(root, { watch: true, watchDebounceMs: 50 })
  await booted.provider.list()
  const before = booted.control.invalidated
  await mkdir(join(root, 'cat', 'appeared'), { recursive: true })
  await writeFile(join(root, 'cat', 'appeared', 'SKILL.md'), skillFile('appeared'))
  await sleep(1350)
  checkTrue('missing root created later is picked up by retry', booted.control.invalidated > before)
  const names = (await booted.provider.list()).map((candidate) => candidate.name).sort()
  check('skill in late-created root is discovered', names, ['appeared'])
  await rm(base, { recursive: true, force: true })
}

console.log('\n' + (failures === 0 ? 'PASS backend-watcher (all checks passed)' : 'FAIL backend-watcher (' + failures + ' failed)'))
process.exit(failures === 0 ? 0 : 1)
