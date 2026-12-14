/**
 * Resolve packages from the RUNNING DSH deployment, not from this repo's own
 * node_modules.

/**
 * 测试要证明的是「插件在运行中的那份 DSH 上能用」。仓库自己装的 @deepseek-ai/*
 * 是 peer 依赖解析出来的旧版本，拿它测等于测错对象。运行中的部署由 profile 决定：
 * profile 的 node_modules 把 @deepseek-ai/* 指向真实安装，dsh-app-boot 是解析锚点，
 * 从它 require 任意 @deepseek-ai/* 都落到同一份安装上。
 *
 * 解析顺序：
 *   1. profile 的 node_modules 里的锚点包（$DSH_PROFILE_DIR，默认 ~/.dsh/profiles/web）
 *   2. 每个锚点包的 require（dsh-app-boot 不是每个包的依赖，所以多锚点）
 *   3. $DSH_PNPM_STORE 或 ~/.local/share/pnpm/global/v11 里的 pnpm store
 *   4. 裸 import（本仓库 node_modules；只在没有部署可解析时兜底）
 */
import { createRequire } from 'node:module'
import { existsSync, readFileSync, readdirSync, readlinkSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const home = homedir()

/** Package entries that exist in an installation and can anchor a resolution. */
const ANCHORS = [
  '@deepseek-ai/dsh-app-boot',
  '@deepseek-ai/dsh-skill',
  '@deepseek-ai/dsh-tools',
  '@deepseek-ai/dsh-mcp-client',
  '@deepseek-ai/dsh-settings',
  '@deepseek-ai/cordis-plugin-loader',
]

/** Directories that may hold a profile's `node_modules`. */
export function profileDirs() {
  const dshHome = process.env.DSH_HOME ?? join(home, '.dsh')
  const dirs = [
    process.env.DSH_PROFILE_DIR,
    join(dshHome, 'profiles', 'web'),
    join(dshHome, 'profiles'),
  ]
  return dirs.filter((dir) => typeof dir === 'string' && dir !== '')
}

/** The installation path behind a profile's symlink farm. */
function realpathOf(entry) {
  try {
    return realpathSync(entry)
  } catch {
    return entry
  }
}

/** The first deployment package entry present in a profile's `node_modules`. */
export function findAnchor() {
  for (const dir of profileDirs()) {
    const modules = join(dir, 'node_modules')
    for (const pkg of ANCHORS) {
      const entry = join(modules, ...pkg.split('/'), 'lib', 'index.js')
      if (existsSync(entry)) return realpathOf(entry)
    }
  }
  return undefined
}

/** Every anchor entry this machine can offer, most specific first. */
function anchorEntries() {
  const anchors = []
  const primary = findAnchor()
  if (primary !== undefined) anchors.push(primary)
  for (const dir of profileDirs()) {
    for (const pkg of ANCHORS) {
      const packageDir = join(dir, 'node_modules', ...pkg.split('/'))
      const entry = join(packageDir, 'lib', 'index.js')
      if (!existsSync(entry)) continue
      // A farm entry is a link into the installation's own node_modules. Node
      // resolves from the LITERAL caller path, so the link target is the anchor
      // that reaches that installation's farm; the realpath reaches the
      // workspace copy and is kept as a second opinion.
      let target
      try {
        target = readlinkSync(packageDir)
      } catch {}
      if (target !== undefined) {
        const linked = target.startsWith('/') ? target : resolve(dirname(packageDir), target)
        const resolved = join(linked, 'lib', 'index.js')
        if (!anchors.includes(resolved)) anchors.push(resolved)
      }
      for (const candidate of [realpathOf(entry), entry]) {
        if (!anchors.includes(candidate)) anchors.push(candidate)
      }
    }
  }
  return anchors
}

/** pnpm store directories that may hold packages of a global installation. */
export function pnpmStores() {
  const root = process.env.DSH_PNPM_STORE ?? join(home, '.local/share/pnpm/global/v11')
  if (!existsSync(root)) return []
  return readdirSync(root)
    .sort()
    .map((name) => join(root, name, 'node_modules', '.pnpm'))
    .filter((path) => existsSync(path))
}

/**
 * The package directory a resolved entry belongs to.
 *
 * `${specifier}/package.json` is not always exported, so the fallback walks up
 * from the resolved entry until it finds the manifest whose name matches.
 */
function packageDirOf(req, specifier) {
  try {
    return dirname(req.resolve(`${specifier}/package.json`))
  } catch {}
  try {
    let dir = dirname(req.resolve(specifier))
    for (let depth = 0; depth < 8; depth += 1) {
      const manifest = join(dir, 'package.json')
      if (existsSync(manifest)) {
        try {
          if (JSON.parse(readFileSync(manifest, 'utf8')).name === specifier) return dir
        } catch {}
      }
      dir = dirname(dir)
    }
  } catch {}
  return undefined
}

/** Directory of one package as the deployment installs it, or undefined. */
export function deploymentPackageDir(specifier) {
  for (const anchor of anchorEntries()) {
    const dir = packageDirOf(createRequire(anchor), specifier)
    if (dir !== undefined) return dir
  }
  const name = specifier.replace('@deepseek-ai/', '')
  for (const pnpm of pnpmStores()) {
    for (const entry of readdirSync(pnpm)) {
      if (!entry.startsWith(`@deepseek-ai+${name}@`)) continue
      const dir = join(pnpm, entry, 'node_modules', '@deepseek-ai', name)
      if (existsSync(join(dir, 'package.json'))) return dir
    }
  }
  return undefined
}

/** Absolute path of one package entry (default `lib/index.js`) in the deployment. */
export function resolvePackage(specifier, entry = 'lib/index.js') {
  const dir = deploymentPackageDir(specifier)
  if (dir === undefined) return undefined
  const file = join(dir, entry)
  return existsSync(file) ? file : undefined
}

/** Import one deployment package, falling back to a bare specifier import. */
export async function importDeploymentPackage(specifier, entry = 'lib/index.js') {
  const file = resolvePackage(specifier, entry)
  return file === undefined ? import(specifier) : import(pathToFileURL(file).href)
}

/** The anchor a Loader-style `import(name)` may resolve a package from. */
export function findResolvingAnchor(specifier) {
  for (const anchor of anchorEntries()) {
    try {
      createRequire(anchor).resolve(specifier)
      return anchor
    } catch {}
  }
  for (const pnpm of pnpmStores()) {
    for (const entry of readdirSync(pnpm)) {
      if (!entry.startsWith('@deepseek-ai+cordis-plugin-loader@')) continue
      const lib = join(pnpm, entry, 'node_modules', '@deepseek-ai', 'cordis-plugin-loader', 'lib', 'index.js')
      if (!existsSync(lib)) continue
      try {
        createRequire(lib).resolve(specifier)
        return lib
      } catch {}
    }
  }
  return undefined
}
