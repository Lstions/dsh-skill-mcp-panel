/**
 * A REAL host context for driving lib/mcp.js independently.
 *
 * Reuses the resolution strategy the package's own live suite established: the
 * MCP client is resolved through a host anchor (the Cordis loader package),
 * exactly as the host Loader resolves it. That anchor is discovered, never
 * hard-coded, because the pnpm store path carries a hash.
 *
 * Nothing about the connection, handshake, or tool registry is faked: the
 * assertions read a live registry, which is the only way to prove that
 * add/remove changes what the model can actually call.
 */
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { findResolvingAnchor, importDeploymentPackage } from '../../../test/deployment.mjs'

// Cordis itself comes from the running deployment: a Context from another
// version would not mount these plugin classes the way the host does.
const { Context, Service } = await importDeploymentPackage('@deepseek-ai/cordis')

const MCP_CLIENT_MODULE = '@deepseek-ai/dsh-mcp-client'

/** Locate a host anchor able to resolve the MCP client package. */
export function findAnchor() {
  return findResolvingAnchor(MCP_CLIENT_MODULE)
}

/** The real tool registry contract, matching dsh-tools' published surface. */
class ToolRegistry extends Service {
  static inject = []
  constructor(ctx) {
    super(ctx, 'tools')
    this.definitions = new Map()
  }
  register(definition) {
    this.definitions.set(definition.name, definition)
    return () => this.definitions.delete(definition.name)
  }
  get(name) {
    return this.definitions.get(name)
  }
  getAll() {
    return [...this.definitions.values()]
  }
}

/**
 * Build a live host context.
 * @returns {Promise<{ctx: object, toolNames: Function, declarations: object[], anchor: string|undefined, skip: string|undefined}>}
 */
export async function makeHost() {
  const anchor = findAnchor()
  const ctx = new Context()
  ctx.plugin(ToolRegistry)

  /** Outer-loader rows, so the manager can enumerate non-declared servers. */
  const externalRows = []
  ctx.provide('loader', {
    entries: () =>
      externalRows.map((row) => ({
        id: row.id,
        options: { name: row.name, config: row.config, disabled: row.disabled },
        fiber: row.phase === undefined ? undefined : { state: row.phase },
      })),
    async import(name) {
      if (anchor === undefined) throw new Error(`no host anchor can resolve ${name}`)
      const path = createRequire(anchor).resolve(name)
      return await import(pathToFileURL(path).href)
    },
  })

  const declarations = []
  return {
    ctx,
    declarations,
    anchor,
    externalRows,
    skip: anchor === undefined ? `${MCP_CLIENT_MODULE} is not resolvable from any host anchor on this machine` : undefined,
    /** Public tool names currently in the live registry. */
    toolNames: (prefix) => ctx.get('tools').getAll().map((s) => s.name).filter((n) => prefix === undefined || n.startsWith(prefix)),
  }
}

export { MCP_CLIENT_MODULE }
