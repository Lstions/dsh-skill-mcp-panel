import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { homedir } from 'node:os'

function compareVersions(a, b) {
  const parse = (v) => v.replace(/^playwright@/, '').split('-')[0].split('.').map((n) => Number(n) || 0)
  const pa = parse(a)
  const pb = parse(b)
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const d = (pb[i] || 0) - (pa[i] || 0)
    if (d !== 0) return d
  }
  return 0
}

function isPrerelease(dir) {
  return /-(alpha|beta|rc|next|canary)/i.test(dir)
}

export function candidatePlaywrightPaths() {
  const out = []
  if (process.env.DSH_PLAYWRIGHT_PATH) out.push(process.env.DSH_PLAYWRIGHT_PATH)
  const stores = [
    process.env.DSH_CHECKOUT ? join(process.env.DSH_CHECKOUT, 'node_modules', '.pnpm') : undefined,
    '/home/bcat/workspace/deepseek-harness/node_modules/.pnpm',
    join(homedir(), 'workspace', 'deepseek-harness', 'node_modules', '.pnpm'),
  ].filter(Boolean)
  for (const store of stores) {
    if (!existsSync(store)) continue
    let entries = []
    try { entries = readdirSync(store) } catch { continue }
    const dirs = entries.filter((d) => d.startsWith('playwright@'))
      .sort((a, b) => {
        const pr = Number(isPrerelease(a)) - Number(isPrerelease(b))
        return pr !== 0 ? pr : compareVersions(a, b)
      })
    for (const d of dirs) out.push(join(store, d, 'node_modules', 'playwright'))
  }
  return out
}

export async function loadPlaywright() {
  const tried = []
  for (const dir of candidatePlaywrightPaths()) {
    for (const entry of ['index.mjs', 'index.js']) {
      const file = join(dir, entry)
      if (!existsSync(file)) continue
      try {
        const mod = await import(pathToFileURL(file).href)
        const chromium = mod.chromium || (mod.default && mod.default.chromium)
        if (chromium && typeof chromium.launch === 'function') return { chromium, dir, file, module: mod }
        tried.push(file + ': no chromium export')
      } catch (error) {
        tried.push(file + ': ' + error.message)
      }
    }
  }
  throw new Error('Cannot resolve playwright (set DSH_PLAYWRIGHT_PATH). tried: ' + tried.join(' ; '))
}

export function resolveChromium() {
  const exe = process.env.DSH_CHROMIUM_PATH || '/usr/bin/chromium'
  if (!existsSync(exe)) throw new Error('chromium not found at ' + exe + ' (set DSH_CHROMIUM_PATH)')
  return exe
}
