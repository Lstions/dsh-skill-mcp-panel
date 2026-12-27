#!/usr/bin/env node
/**
 * Browser E2E runner for dsh-skill-mcp-panel (task-8).
 *
 * Modes:
 *   sandbox  read-only cases against the shared sandbox (default, 3090)
 *   oneshot  starts a throwaway DSH_HOME copy on a free 331x port, runs write/restart
 *            cases, then stops it and cleans up (never touches the 3090 instance or 3080)
 *   fixture  reserved for local fixture-page cases (no host required)
 *
 * No new dependencies: Playwright is resolved from the host pnpm store and the
 * browser defaults to /usr/bin/chromium.
 */
import { mkdirSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  DEFAULT_BASE_URL, DEFAULT_COOKIE_JAR, DEFAULT_SIGNIN_FILE, DEFAULT_OUT_ROOT, defaultRunId,
} from './lib/paths.mjs'
import { launchBrowser, newSession, shot, writeJson, formatError } from './lib/harness.mjs'
import { createRecorder, printChecks } from './lib/suite.mjs'
import { prepareOneshot, startOneshot, stopOneshot, cleanupOneshot } from './lib/oneshot.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))

function usage() {
  console.log('Usage: node test/e2e/run.mjs [options]')
  console.log('')
  console.log('  --mode <sandbox|oneshot|fixture>   case group to run (default: sandbox)')
  console.log('  --base-url <url>                   default ' + DEFAULT_BASE_URL)
  console.log('  --cookie <file>                    Netscape cookie jar (default .sandbox/run/cookie.txt)')
  console.log('  --signin <file>                    file holding the one-time signin URL')
  console.log('  --auth <cookie|signin>             prefer cookie jar or force signin flow')
  console.log('  --out <dir>                        report directory (default .sandbox/reports/e2e/<run-id>)')
  console.log('  --locale <zh-CN|en-US>             browser locale (default zh-CN)')
  console.log('  --viewport <WxH>                   default viewport (default 1440x900)')
  console.log('  --case <id[,id]>                   only run named case ids')
  console.log('  --grep <regex>                     filter cases by id/title/area')
  console.log('  --list                             list cases and exit')
  console.log('  --headed                           run with a visible browser (needs a display)')
  console.log('  --keep-oneshot                     keep the throwaway DSH_HOME (debugging)')
  console.log('  --strict-gaps                      exit 1 when a known GAP is still present')
  console.log('  --verbose                          print passing checks too')
}

function parseArgs(argv) {
  const args = { _: [] }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (!arg.startsWith('--')) { args._.push(arg); continue }
    const body = arg.slice(2)
    const eq = body.indexOf('=')
    if (eq >= 0) { args[body.slice(0, eq)] = body.slice(eq + 1); continue }
    if (body.startsWith('no-')) { args[body.slice(3)] = false; continue }
    const next = argv[i + 1]
    if (next !== undefined && !next.startsWith('--')) { args[body] = next; i += 1 } else { args[body] = true }
  }
  return args
}

function parseViewport(value) {
  if (!value || value === true) return { width: 1440, height: 900 }
  const match = String(value).match(/^(\d+)x(\d+)$/)
  if (!match) throw new Error('bad --viewport value (expected WxH): ' + value)
  return { width: Number(match[1]), height: Number(match[2]) }
}

const args = parseArgs(process.argv.slice(2))
if (args.help) { usage(); process.exit(0) }
if (args.verbose) process.env.DSH_E2E_VERBOSE = '1'

const mode = typeof args.mode === 'string' ? args.mode : 'sandbox'
const baseUrl = String(typeof args['base-url'] === 'string' ? args['base-url'] : DEFAULT_BASE_URL).replace(/\/$/, '')
const cookieJar = typeof args.cookie === 'string' ? args.cookie : DEFAULT_COOKIE_JAR
const signinFile = typeof args.signin === 'string' ? args.signin : DEFAULT_SIGNIN_FILE
const locale = typeof args.locale === 'string' ? args.locale : 'zh-CN'
const viewport = parseViewport(args.viewport)
const outDir = resolve(typeof args.out === 'string' ? args.out : join(DEFAULT_OUT_ROOT, defaultRunId()))

const casesDir = join(HERE, 'cases')
const requestedIds = typeof args.case === 'string' ? args.case.split(',').map((s) => s.trim()).filter(Boolean) : []
let grep
if (typeof args.grep === 'string') {
  try { grep = new RegExp(args.grep, 'i') } catch (error) { console.error('bad --grep regex: ' + error.message); process.exit(2) }
}

const loaded = []
for (const file of readdirSync(casesDir).filter((name) => name.endsWith('.mjs')).sort()) {
  const mod = await import(pathToFileURL(join(casesDir, file)).href)
  if (typeof mod.run !== 'function') continue
  const meta = mod.meta || { id: file.replace(/\.mjs$/, ''), title: file }
  const modes = meta.modes || (meta.mode ? [meta.mode] : ['sandbox'])
  loaded.push({ mod, meta: { ...meta, modes } })
}

const selected = loaded.filter(({ meta }) => {
  if (!meta.modes.includes(mode)) return false
  if (requestedIds.length > 0 && !requestedIds.includes(meta.id)) return false
  if (grep && !grep.test(meta.id) && !grep.test(meta.title || '') && !grep.test(meta.area || '')) return false
  return true
})

if (args.list) {
  for (const { meta } of loaded) {
    console.log(meta.id + '\t' + (meta.area || '-') + '\t' + meta.modes.join(',') + '\t' + (meta.write ? 'write' : 'read') + '\t' + meta.title)
  }
  process.exit(0)
}

if (selected.length === 0) {
  console.error('No E2E cases selected (mode=' + mode + '). Available:')
  for (const { meta } of loaded) console.error('  ' + meta.id + ' [' + meta.modes.join(',') + ']')
  process.exit(2)
}

mkdirSync(outDir, { recursive: true })
const startedAt = new Date().toISOString()
const t0 = Date.now()

let instance
let effectiveBaseUrl = baseUrl
let effectiveCookieJar = cookieJar
let effectiveSigninFile = signinFile
let effectiveAuth = typeof args.auth === 'string' ? args.auth : undefined
if (mode === 'oneshot') {
  try {
    instance = await prepareOneshot()
    process.on('exit', () => {
      if (instance && instance.child) {
        try { process.kill(-instance.child.pid, 'SIGKILL') } catch {}
      }
    })
    await startOneshot(instance)
    effectiveBaseUrl = instance.baseUrl
    effectiveCookieJar = undefined
    effectiveSigninFile = instance.signinFile
    effectiveAuth = 'signin'
    console.log('oneshot instance started: ' + instance.baseUrl + ' (port ' + instance.port + ', isolated DSH_HOME ' + instance.home + ')')
  } catch (error) {
    console.error('oneshot startup failed: ' + error.message)
    if (instance) cleanupOneshot(instance, outDir, Boolean(args['keep-oneshot']))
    process.exit(2)
  }
}

let browser
let browserInfo
try {
  const launched = await launchBrowser({ headed: Boolean(args.headed) })
  browser = launched.browser
  browserInfo = launched.info
} catch (error) {
  console.error('E2E setup failed: ' + error.message)
  if (instance) { await stopOneshot(instance); cleanupOneshot(instance, outDir, Boolean(args['keep-oneshot'])) }
  process.exit(2)
}

const results = []
for (const { mod, meta } of selected) {
  const recorder = createRecorder(meta)
  const caseStart = Date.now()
  const runtime = { session: null }
  console.log('\n=== E2E ' + meta.id + ' — ' + meta.title + ' ===')
  try {
    runtime.session = await newSession(browser, {
      baseUrl: effectiveBaseUrl,
      cookieJar: effectiveCookieJar,
      signinFile: effectiveSigninFile,
      locale,
      viewport,
      auth: effectiveAuth,
    })
    const caseOut = join(outDir, meta.id)
    mkdirSync(caseOut, { recursive: true })
    const ctx = {
      get page() { return runtime.session.page },
      get session() { return runtime.session },
      get context() { return runtime.session.context },
      browser,
      baseUrl: effectiveBaseUrl,
      outDir: caseOut,
      runDir: outDir,
      mode,
      args,
      t: recorder,
      shot: (name, options) => shot(runtime.session.page, caseOut, name, options),
      oneshot: instance ? { fixtures: instance.fixtures, node: process.execPath, port: instance.port, baseUrl: instance.baseUrl } : undefined,
      restart: instance ? async () => {
        try { await runtime.session.context.close() } catch {}
        await stopOneshot(instance)
        await startOneshot(instance)
        runtime.session = await newSession(browser, {
          baseUrl: effectiveBaseUrl,
          cookieJar: undefined,
          signinFile: instance.signinFile,
          locale,
          viewport,
          auth: 'signin',
        })
        return runtime.session
      } : undefined,
    }
    await mod.run(ctx)
  } catch (error) {
    recorder.ok('case completed without throwing', false, formatError(error))
    if (runtime.session && runtime.session.page) {
      try { await shot(runtime.session.page, join(outDir, meta.id), 'error') } catch {}
    }
  } finally {
    if (runtime.session) await runtime.session.context.close().catch(() => {})
  }
  const summary = recorder.summary()
  const durationMs = Date.now() - caseStart
  results.push({
    id: meta.id,
    title: meta.title,
    area: meta.area,
    write: Boolean(meta.write),
    status: summary.status,
    durationMs,
    counts: summary.counts,
    auth: runtime.session && runtime.session.auth ? runtime.session.auth.source : null,
    modalActions: runtime.session && runtime.session.modalActions ? runtime.session.modalActions : [],
    checks: recorder.checks,
  })
  printChecks(recorder)
  console.log('  -> ' + summary.status + ' (' + summary.counts.pass + ' pass, ' + summary.counts.fail + ' fail, ' + summary.counts.gap + ' gap, ' + summary.counts.fixed + ' fixed, ' + summary.counts.skip + ' skip) ' + durationMs + 'ms')
}

if (instance) {
  await stopOneshot(instance)
  cleanupOneshot(instance, outDir, Boolean(args['keep-oneshot']))
}
await browser.close().catch(() => {})

const caseTotals = { cases: results.length, pass: 0, fail: 0, gap: 0, skip: 0 }
const checkTotals = { pass: 0, fail: 0, gap: 0, fixed: 0, skip: 0, note: 0 }
for (const result of results) {
  if (result.status === 'PASS') caseTotals.pass += 1
  else if (result.status === 'FAIL') caseTotals.fail += 1
  else if (result.status === 'GAP') caseTotals.gap += 1
  else caseTotals.skip += 1
  for (const key of Object.keys(checkTotals)) checkTotals[key] += result.counts[key] || 0
}
const durationMs = Date.now() - t0
const summary = {
  runId: outDir.split('/').pop(),
  mode,
  baseUrl: effectiveBaseUrl,
  locale,
  viewport,
  startedAt,
  durationMs,
  environment: {
    node: process.version,
    playwrightFile: browserInfo.playwrightFile,
    chromium: browserInfo.executablePath,
    chromiumVersion: browserInfo.browserVersion,
  },
  oneshot: instance ? { port: instance.port, kept: Boolean(args['keep-oneshot']) } : undefined,
  totals: { ...caseTotals, checks: checkTotals },
  cases: results,
}
writeJson(join(outDir, 'summary.json'), summary)

console.log('\n' + '='.repeat(72))
console.log('E2E ' + mode + ': cases=' + caseTotals.cases + ' pass=' + caseTotals.pass + ' fail=' + caseTotals.fail + ' gap=' + caseTotals.gap + ' skip=' + caseTotals.skip + ' | checks: ' + checkTotals.pass + ' pass, ' + checkTotals.fail + ' fail, ' + checkTotals.gap + ' gap, ' + checkTotals.fixed + ' fixed, ' + checkTotals.skip + ' skip | ' + durationMs + 'ms')
console.log('summary: ' + join(outDir, 'summary.json'))
process.exit(caseTotals.fail > 0 || (args['strict-gaps'] && checkTotals.gap > 0) ? 1 : 0)
