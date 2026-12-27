#!/usr/bin/env node
import { readFileSync, writeFileSync, renameSync, existsSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const checkOnly = process.argv.includes('--check')
// Lock the bundler version: a different esbuild can change the committed artifact bytes.
const ESBUILD_VERSION = String(pkg.devDependencies?.esbuild ?? '0.28.2').replace(/^[^\d]*/, '')

function loadEsbuild() {
  const tryPaths = []
  const checkoutRoots = []
  if (process.env.DSH_CHECKOUT) checkoutRoots.push(process.env.DSH_CHECKOUT)
  checkoutRoots.push(resolve(root, '..', 'deepseek-harness'))
  checkoutRoots.push(resolve(root, '..', '..', 'deepseek-harness'))
  if (process.env.DSH_ESBUILD) tryPaths.push(process.env.DSH_ESBUILD)
  tryPaths.push(join(root, 'node_modules', 'esbuild'))
  const exactPnpmName = 'esbuild@' + ESBUILD_VERSION
  for (const checkout of checkoutRoots) {
    const pnpmDir = join(checkout, 'node_modules', '.pnpm')
    if (!existsSync(pnpmDir)) continue
    const exact = join(pnpmDir, exactPnpmName, 'node_modules', 'esbuild')
    if (existsSync(exact)) tryPaths.push(exact)
    const dirs = readdirSync(pnpmDir).filter((name) => /^esbuild@\d/.test(name) && name !== exactPnpmName).sort().reverse()
    for (const dir of dirs) tryPaths.push(join(pnpmDir, dir, 'node_modules', 'esbuild'))
  }
  const mismatched = []
  const require = createRequire(import.meta.url)
  const accept = (candidate) => {
    try {
      if (!existsSync(join(candidate, 'lib', 'main.js')) && !existsSync(join(candidate, 'package.json'))) return undefined
      const mod = require(candidate)
      if (!mod || typeof mod.build !== 'function') return undefined
      if (mod.version === ESBUILD_VERSION) return mod
      mismatched.push(candidate + ' (v' + String(mod.version ?? '?') + ')')
    } catch {}
    return undefined
  }
  for (const candidate of tryPaths) {
    const mod = accept(candidate)
    if (mod !== undefined) return mod
  }
  try {
    const mod = require('esbuild')
    if (mod && typeof mod.build === 'function') {
      if (mod.version === ESBUILD_VERSION) return mod
      mismatched.push('esbuild (v' + String(mod.version ?? '?') + ')')
    }
  } catch {}
  throw new Error(
    'esbuild ' + ESBUILD_VERSION + ' not found' + (mismatched.length > 0 ? '; found ' + mismatched.join(', ') : '') +
    '. Install with pnpm add -D esbuild@' + ESBUILD_VERSION + ', or set DSH_ESBUILD / DSH_CHECKOUT to a checkout that provides that version.',
  )
}

async function main() {
  const esbuild = loadEsbuild()
  const result = await esbuild.build({
    entryPoints: [join(root, 'src', 'client', 'index.js')],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    external: ['react'],
    loader: { '.css': 'text' },
    charset: 'utf8',
    minify: false,
    legalComments: 'none',
    sourcemap: false,
    logLevel: 'silent',
  })
  const bundled = result.outputFiles[0].text
  const id = pkg.name
  const output = [
    '/* Built from src/client by scripts/build-client.mjs — do not edit directly. */',
    'window.__ModuleLoader__.load({',
    '  id: ' + JSON.stringify(id) + ',',
    '  factory: (require) => {',
    '    var module = { exports: {} };',
    '    var exports = module.exports;',
    bundled,
    '    Object.defineProperty(module.exports, Symbol.toStringTag, { value: "Module" });',
    '    return module.exports;',
    '  },',
    '});',
    '',
  ].join('\n')
  if (!/^\s*import\s/m.test(output)) {
    // ok: no static imports in the CJS artifact
  } else {
    throw new Error('bundle contains a static import')
  }
  const requires = [...output.matchAll(/require\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1])
  const unexpected = [...new Set(requires.filter((spec) => spec !== 'react'))]
  if (unexpected.length > 0) throw new Error('unexpected runtime require(s): ' + unexpected.join(', '))
  const target = join(root, 'lib', 'client.js')
  if (checkOnly) {
    const current = existsSync(target) ? readFileSync(target, 'utf8') : ''
    if (current !== output) {
      console.error('lib/client.js is out of date; run node scripts/build-client.mjs')
      process.exit(1)
    }
    console.log('lib/client.js is up to date (' + Buffer.byteLength(output) + ' bytes)')
    return
  }
  const tmp = target + '.tmp'
  writeFileSync(tmp, output)
  renameSync(tmp, target)
  console.log('built lib/client.js (' + Buffer.byteLength(output) + ' bytes)')
}

main().catch((error) => { console.error(error?.message ?? error); process.exit(1) })
