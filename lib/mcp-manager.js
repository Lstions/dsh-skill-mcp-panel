/**
 * MCP inventory manager: owned-declaration lifecycle, live mounts, tool
 * snapshotting, and the per-operation apply handlers. See mcp.js for the
 * public facade.
 *
 * @module @lstions/dsh-skill-mcp-panel/mcp/manager
 */

import {
  credentialRefs,
  OP,
  SECRET_KEY_PATTERN,
  SECRET_MASK,
  STATUS,
} from './contract.js'
import {
  FIBER_PHASE,
  MCP_CLIENT_MODULE,
  NOTE_MAX_LENGTH,
  SERVER_NAME_PATTERN,
  TRANSPORTS,
  configTemplateStrings,
  describeFailure,
  describeTarget,
  normalizeConfig,
  normalizeNote,
  redactUrl,
  resolveCommand,
  result,
  text,
} from './mcp-format.js'
import { parseMcpServers } from './mcp-import.js'
import { maskDeep } from './mask.js'
import { SerialQueue, withTimeout } from './concurrency.js'
/**
 * A minimal in-memory settings-like store used only when `deps` omits the
 * read/write callbacks. It keeps the module usable in isolation (and in tests)
 * without a settings provider, which is a required degradation case.
 */
function memoryDeclarations() {
	/** @type {object[]} */
	let declared = []
	return {
		read: () => declared,
		write: (next) => {
			declared = Array.isArray(next) ? next : []
		}
	}
}

/**
 * Build the MCP manager.
 *
 * Every dependency is optional at runtime: a missing settings provider, a
 * missing plugin manager, or a missing MCP client package degrades to a
 * reported capability flag rather than a thrown exception, because this object
 * is constructed while a settings card is being served and a throw there would
 * take down the whole state endpoint.
 *
 * @param {object} deps
 * @param {import('@deepseek-ai/cordis').Context} deps.ctx - the plugin's own context.
 * @param {() => object[]} [deps.readDeclared] - servers declared by this plugin.
 * @param {(next: object[]) => void|Promise<void>} [deps.writeDeclared] - persist declarations.
 * @param {() => object} [deps.readConfig] - the resolved plugin config. Accepted
 *   for interface compatibility with the host module's call site; the MCP
 *   surface currently derives everything it needs from the declarations and the
 *   live Loader rows, so it is deliberately not read here. Rejected rather than
 *   silently ignored would be worse: a caller passing it must not break.
 * @param {(message: string) => void} [deps.log] - optional diagnostics sink.
 * @returns {{describe: Function, apply: Function, applyBatch: Function, refresh: Function, dispose: Function}}
 */
export function createMcpManager(deps = {}) {
	const ctx = deps.ctx
	const fallback = memoryDeclarations()
	const readDeclared = typeof deps.readDeclared === 'function' ? deps.readDeclared : fallback.read
	const writeDeclared = typeof deps.writeDeclared === 'function' ? deps.writeDeclared : fallback.write
	const log = typeof deps.log === 'function' ? deps.log : (message) => ctx?.logger?.info?.(message)
	// Injectable so tests can run on a host whose PATH does not carry the
	// commands a fixture uses; production resolves against the real PATH.
	const resolveExecutable = typeof deps.resolveCommand === 'function' ? deps.resolveCommand : resolveCommand

	/**
	 * Live MCP fibers this plugin created, keyed by serverName. A Map (not the
	 * declarations array) is the source of truth for what is mounted NOW, since
	 * a declaration can exist without a successful mount.
	 */
	const mounts = new Map()
	/** Cached module namespace from `ctx.loader.import`; `false` marks a failed lookup. */
	let clientModule
	/** Last inventory, used only for the `refresh()` contract and diagnostics. */
	let lastInventory = null
	let disposed = false
	/** Serialize declaration/mount operations so read-modify-write cannot lose updates. */
	const opQueue = new SerialQueue()
	const abortController = new AbortController()
	const mountTimeoutMs = Number.isFinite(deps.mountTimeoutMs) ? deps.mountTimeoutMs : 30000
	/** Last failure reason per serverName, surfaced optionally as row.lastError. */
	const lastErrors = new Map()

	function collectSecretValues(value, out, seen, depth) {
		if (depth > 8 || value === null || typeof value !== 'object') return
		if (seen.has(value)) return
		seen.add(value)
		for (const [key, child] of Object.entries(value)) {
			if (typeof child === 'string') {
				if (child.length >= 3 && SECRET_KEY_PATTERN.test(key) && child !== SECRET_MASK) out.add(child)
				continue
			}
			if (child !== null && typeof child === 'object') collectSecretValues(child, out, seen, depth + 1)
		}
	}

	/**
	 * Mask secret-bearing configuration values, URL userinfo/secret query
	 * parameters and Bearer tokens in a free-form error text. Ordinary text
	 * (no secret detected) is returned verbatim so existing detail wording is
	 * unchanged. Used for both row.lastError and ApplyResult.detail.
	 */
	function sanitizeError(message, config) {
		let out = String(message ?? '')
		const secrets = new Set()
		collectSecretValues(config, secrets, new WeakSet(), 0)
		for (const secret of [...secrets].sort((a, b) => b.length - a.length)) {
			out = out.split(secret).join(SECRET_MASK)
		}
		out = out.replace(/https?:\/\/[^\s"'<>]+/g, (url) => {
			try {
				const parsed = new URL(url)
				let needsRedaction = parsed.username !== '' || parsed.password !== ''
				if (!needsRedaction) {
					for (const key of parsed.searchParams.keys()) {
						if (SECRET_KEY_PATTERN.test(key)) { needsRedaction = true; break }
					}
				}
				return needsRedaction ? redactUrl(url) : url
			} catch {
				return url
			}
		})
		out = out.replace(/(Bearer\s+)[^\s"',;]+/gi, '$1' + SECRET_MASK)
		return out
	}

	function recordLastError(serverName, error, config) {
		const message = sanitizeError(error, config)
		if (message !== '') lastErrors.set(serverName, message)
	}

	function clearLastError(serverName) {
		lastErrors.delete(serverName)
	}

	function withCode(resultObj, detailCode, detailParams) {
		if (resultObj === null || typeof resultObj !== 'object') return resultObj
		if (detailCode !== undefined) resultObj.detailCode = detailCode
		if (detailParams !== undefined && Object.keys(detailParams).length > 0) resultObj.detailParams = detailParams
		return resultObj
	}

	function configErrorCode(message) {
		return /not a credential template/.test(String(message ?? '')) ? 'template-invalid' : 'config-invalid'
	}
	function credentialParam(message) {
		const textValue = String(message ?? '')
		if (!/credential/i.test(textValue)) return undefined
		const match = /credential\s+"([^"]+)"/.exec(textValue) ?? /"([A-Za-z_][A-Za-z0-9_]*)"/.exec(textValue)
		return match?.[1]
	}
	/** detailParams for mount/preflight failures (UI interpolation keys). */
	function failureParams(serverName, config, code, error) {
		const params = { serverName, name: serverName }
		if (code === 'command-not-found' && typeof config?.command === 'string' && config.command !== '') {
			params.command = sanitizeError(config.command, config)
		}
		if (code === 'credential-missing') {
			const ref = credentialParam(error)
			if (ref !== undefined) {
				params.credential = ref
				params.name = ref
			}
		}
		return params
	}
	function classifyMountError(error) {
		const textValue = String(error ?? '')
		if (textValue.includes(`${MCP_CLIENT_MODULE} is not available`)) return 'mcp-client-unavailable'
		if (/credential|credentials provider/i.test(textValue)) return 'credential-missing'
		if (/was not found on PATH|does not exist or is not executable|command is empty/.test(textValue)) return 'command-not-found'
		if (/not a credential template/.test(textValue)) return 'template-invalid'
		return 'generic'
	}

	/** The tool registry, or undefined when the host does not publish one. */
	function toolsRegistry() {
		try {
			return ctx?.get?.('tools')
		} catch {
			return undefined
		}
	}

	/** The plugin manager Remote, or undefined when management is unavailable. */
	function pluginManager() {
		try {
			return ctx?.get?.('pluginManager')
		} catch {
			return undefined
		}
	}

	/** The Loader service, or undefined outside a Loader-hosted tree. */
	function loader() {
		try {
			return ctx?.get?.('loader') ?? ctx?.loader
		} catch {
			return undefined
		}
	}

	/**
	 * Enumerate the tools a host tool registry exposes, across the DSH APIs.
	 *
	 * `dsh-tools` 0.2.2 and older publish `schemas()`, the model-facing
	 * projection. 0.2.3 introduced root tool registries with the public read API
	 * `get(name)` / `getAll(scope)`; the same generation also exposed
	 * `visible()` / `names()` / `registered()`, which 0.3.0 turned into
	 * internal methods. The public API therefore comes first and the older
	 * family stays as a fallback: reading only `schemas()` made every MCP row
	 * report zero tools on a 0.2.3 host even though the servers were connected
	 * and the tools were registered.
	 *
	 * @param {object} registry - the live `tools` service
	 * @returns {Array<{name: string, description?: unknown}>}
	 */
	function registryTools(registry) {
		const collected = []
		if (typeof registry.schemas === 'function') {
			for (const schema of registry.schemas() ?? []) {
				if (typeof schema?.name === 'string') collected.push(schema)
			}
			return collected
		}
		if (typeof registry.getAll === 'function') {
			try {
				for (const definition of registry.getAll() ?? []) {
					if (typeof definition?.name === 'string') collected.push(definition)
				}
				return collected
			} catch (error) {
				// No selected root throws TOOL_REGISTRY_UNAVAILABLE. Falling back
				// beats reporting every MCP row as exposing zero tools.
				log(`skill-mcp-panel: registry.getAll() failed: ${String(error)}`)
				collected.length = 0
			}
		}
		if (typeof registry.visible === 'function') {
			for (const [name, candidate] of registry.visible() ?? []) {
				if (typeof name !== 'string') continue
				const definition = candidate?.definition ?? candidate
				collected.push({ name, description: definition?.description })
			}
			return collected
		}
		if (typeof registry.names === 'function' && typeof registry.registered === 'function') {
			for (const name of registry.names()?.known ?? []) {
				if (typeof name !== 'string') continue
				const definition = registry.registered(name)
				collected.push({ name, description: definition?.description })
			}
			return collected
		}
		return collected
	}

	/**
	 * Read the tool registry ONCE into a per-server prefix index. This is the
	 * public read API of the registry: a server that failed to connect or whose
	 * generation swap was rolled back must report zero tools even though its row
	 * exists. Calling the registry once per describe() keeps a 16-server
	 * inventory at ONE full enumeration instead of 16.
	 *
	 * @returns {{tools: object[], byServer: Map<string, object[]>, source: string}}
	 */
	function readToolCatalog() {
		const registry = toolsRegistry()
		if (registry === undefined) return { tools: [], byServer: new Map(), source: 'none' }
		let collected = []
		try {
			collected = registryTools(registry)
		} catch (error) {
			log(`skill-mcp-panel: could not enumerate ctx.tools: ${String(error)}`)
		}
		const rows = []
		const byServer = new Map()
		for (const schema of collected) {
			if (typeof schema?.name !== 'string') continue
			// Older hosts project schemas and resolve the definition through
			// `get`; newer hosts hand the definition over directly.
			let description = text(schema.description)
			if (description === '' && typeof registry.get === 'function') {
				try {
					description = text(registry.get(schema.name)?.description)
				} catch {
					// A root registry can be absent while a step is being assembled;
					// the name is still registered, so keep the entry without text.
				}
			}
			const row = { name: schema.name, description }
			rows.push(row)
			const match = /^mcp__([A-Za-z0-9_-]{1,32})__/.exec(schema.name)
			if (match === null) continue
			let bucket = byServer.get(match[1])
			if (bucket === undefined) {
				bucket = []
				byServer.set(match[1], bucket)
			}
			bucket.push(row)
		}
		rows.sort((a, b) => a.name.localeCompare(b.name))
		for (const bucket of byServer.values()) bucket.sort((a, b) => a.name.localeCompare(b.name))
		return { tools: rows, byServer, source: 'live' }
	}

	function toolsFromCatalog(serverName, catalog) {
		const prefix = `mcp__${serverName}__`
		const tools = (catalog?.byServer?.get(serverName) ?? []).filter((tool) => tool.name.startsWith(prefix))
		return { tools, schemas: new Map(tools.map((tool) => [tool.name, tool])) }
	}

	/** Enumerate every live tool belonging to one MCP server (single read). */
	function toolsFor(serverName) {
		return toolsFromCatalog(serverName, readToolCatalog())
	}

	/**
	 * Wait until a cordis service exists, or give up.
	 *
	 * Services become available asynchronously: the credentials store loads its
	 * file in `Service.init`, so a credential-templated server restored at boot
	 * can race it. Without this wait the pre-flight saw no provider, refused the
	 * mount, and the server stayed disconnected until someone toggled it — the
	 * declaration was right, the boot order was not.
	 *
	 * @param {string} serviceName - service key looked up with `ctx.get`.
	 * @param {number} [timeoutMs] - how long to wait before giving up.
	 * @returns {Promise<boolean>} whether the service exists now.
	 */
	async function waitForService(serviceName, timeoutMs = 5000, signal) {
		if (ctx?.get?.(serviceName) !== undefined) return true
		const deadline = Date.now() + timeoutMs
		while (Date.now() < deadline && !disposed && signal?.aborted !== true) {
			await new Promise((resolve) => setTimeout(resolve, 50))
			if (ctx?.get?.(serviceName) !== undefined) return true
		}
		return ctx?.get?.(serviceName) !== undefined
	}

	/**
	 * Resolve every credential template in a config BEFORE anything is written.
	 *
	 * The host's MCP client expands credential templates from its `credentials`
	 * service at mount time. A missing provider or an unconfigured reference would
	 * therefore become a server that is saved but can never connect — exactly the
	 * dead row this panel keeps learning to avoid. Checking here names the missing
	 * reference while the user is still looking at the form.
	 *
	 * @param {object} config - a normalised transport config.
	 * @returns {Promise<string|null>} the problem, or null when every reference resolves.
	 */
	async function credentialProblem(config) {
		if (config?.expandTemplates !== true) return null
		const references = [...new Set(configTemplateStrings(config).flatMap((entry) => credentialRefs(entry.value)))]
		if (references.length === 0) return null
		const provider = ctx?.get?.('credentials')
		if (provider === undefined || typeof provider.resolve !== 'function') {
			return 'this host has no credentials provider, so ' + references.map((ref) => '"' + ref + '"').join(', ') + ' cannot be resolved'
		}
		const missing = []
		for (const ref of references) {
			let resolved
			try {
				resolved = await provider.resolve(ref)
			} catch (error) {
				return 'credential "' + ref + '" could not be read: ' + String(error?.message ?? error)
			}
			if (resolved === undefined || resolved === null || typeof resolved.value !== 'string' || resolved.value === '') {
				missing.push(ref)
			}
		}
		if (missing.length > 0) {
			return 'credential ' + missing.map((ref) => '"' + ref + '"').join(', ') + ' is not configured — store it in the harness credentials and retry'
		}
		return null
	}

	/**
	 * Load the MCP client module through the Loader, caching the outcome.
	 *
	 * The Loader resolves from the host anchor, which is the only place the
	 * package is reachable (see the module header). A failure is cached as
	 * `false` so a broken install is not re-imported on every keystroke of a
	 * settings form.
	 *
	 * @returns {Promise<object|false>} the module namespace, or `false` when unavailable.
	 */
	async function loadClientModule() {
		if (clientModule !== undefined) return clientModule
		const service = loader()
		if (service === undefined || typeof service.import !== 'function') {
			clientModule = false
			return clientModule
		}
		try {
			const module = await service.import(MCP_CLIENT_MODULE)
			clientModule = module ?? false
		} catch (error) {
			log(`skill-mcp-panel: ${MCP_CLIENT_MODULE} is not available: ${String(error)}`)
			clientModule = false
		}
		return clientModule
	}

	/** Whether the MCP client package can be reached at all (cached probe). */
	async function clientAvailable() {
		return (await loadClientModule()) !== false
	}

	/**
	 * Read non-group Loader entries whose module is the MCP client.
	 *
	 * These are the rows an OUTER layer inserted — the profile patch, a bundle,
	 * or the host composition — and they are exactly the servers this plugin
	 * does not own but must still show. `row.options.config` carries the row's
	 * own config; `pluginManager.listPlugins()` supplies the addressable
	 * `entryId`, effective `enabled`, and any `readOnlyReason`.
	 *
	 * @returns {Promise<{rows: object[], entries: Map<string, object>, managerAvailable: boolean}>}
	 */
	async function readLoaderRows() {
		const out = { rows: [], entries: new Map(), managerAvailable: false }
		const manager = pluginManager()
		let plugins = []
		if (manager !== undefined && typeof manager.listPlugins === 'function') {
			out.managerAvailable = true
			try {
				plugins = (await manager.listPlugins()) ?? []
			} catch (error) {
				log(`skill-mcp-panel: pluginManager.listPlugins() failed: ${String(error)}`)
			}
		}
		for (const plugin of plugins) {
			if (plugin === null || typeof plugin !== 'object') continue
			out.entries.set(String(plugin.entryId), plugin)
		}

		const service = loader()
		if (service === undefined || typeof service.entries !== 'function') return out
		let iterable
		try {
			iterable = service.entries()
		} catch (error) {
			log(`skill-mcp-panel: could not enumerate loader entries: ${String(error)}`)
			return out
		}
		for (const entry of iterable ?? []) {
			const options = entry?.options
			if (options === undefined || options === null) continue
			if (options.group) continue
			if (options.name !== MCP_CLIENT_MODULE) continue
			let entryId = null
			try {
				entryId = entry.id ?? null
			} catch {
				entryId = null
			}
			const info = entryId === null ? undefined : out.entries.get(String(entryId))
			// `enabled` from the inventory is the EFFECTIVE state (it accounts for
			// a disabled ancestor group); the row's raw `disabled` flag is the
			// fallback when no manager is published.
			const enabled = info !== undefined ? info.enabled !== false : !options.disabled
			out.rows.push({
				entryId,
				moduleName: options.name,
				config: options.config ?? {},
				enabled,
				fiberPhase: entry.fiber === undefined ? null : (FIBER_PHASE[entry.fiber.state] ?? null),
				readOnlyReason: text(info?.readOnlyReason) || null,
				addressable: info !== undefined && info.readOnlyReason === undefined && Boolean(info.patchId)
			})
		}
		return out
	}

	/**
	 * The Loader entry whose MCP client config names one server.
	 *
	 * `entry.fiber` is the plugin fiber the Loader created for that row — the
	 * handle an in-memory re-registration restarts. A row the host has not
	 * instantiated carries no fiber, and a row from a non-Loader composition
	 * has no entry here at all.
	 *
	 * @param {string} serverName
	 * @returns {object|undefined} the Loader entry, when one is addressable.
	 */
	async function loaderEntryFor(serverName) {
		const service = loader()
		if (service === undefined || typeof service.entries !== 'function') return undefined
		let iterable
		try {
			iterable = service.entries()
		} catch (error) {
			log(`skill-mcp-panel: could not enumerate loader entries: ${String(error)}`)
			return undefined
		}
		for (const entry of iterable ?? []) {
			const options = entry?.options
			if (options === undefined || options === null) continue
			if (options.group) continue
			if (options.name !== MCP_CLIENT_MODULE) continue
			if (text(options.config?.serverName) === serverName) return entry
		}
		return undefined
	}

	/**
	 * Coerce a stored transport onto the contract's enum.
	 *
	 * A declaration or a loader row is read from a composition file a human can
	 * edit, so an unexpected or missing transport is projected rather than leaked
	 * into the payload as an unknown string. `stdio` is the fallback because its
	 * display derives from fields that are harmless when absent.
	 *
	 * @param {unknown} value - the raw transport.
	 * @returns {'stdio'|'streamable-http'}
	 */
	function transportOf(value) {
		const candidate = text(value)
		return TRANSPORTS.includes(candidate) ? candidate : 'stdio'
	}

	/**
	 * The full transport config with secret-bearing values masked.
	 *
	 * The contract's `McpServerRow.config` is a transport configuration, not just
	 * the env/headers dictionary: the edit form reads `config.transport`,
	 * `config.url` and `config.command` from it, so projecting only the secret
	 * dict left an edit form that defaulted to stdio and dropped the URL.
	 *
	 * @param {object} config - a stored or loader-row transport config.
	 * @returns {object} the same shape, with env/header values masked.
	 */
	function maskedConfigOf(config) {
		if (config === null || typeof config !== 'object') return config
		// Deep-mask the whole transport config (env/headers at ANY depth), then
		// redact a URL's userinfo/secret-looking query parameters. Template
		// references stay visible via maskSecret; literal secrets become dots.
		const masked = maskDeep(config)
		if (config.url !== undefined) masked.url = redactUrl(text(config.url))
		return masked
	}

	/**
	 * One `McpServerRow` for an outer-loader server, with the live tool count.
	 * @param {object} row - a record from {@link readLoaderRows}.
	 * @returns {object} an McpServerRow.
	 */
	function loaderRowToServer(row, catalog) {
		const config = row.config !== null && typeof row.config === 'object' ? row.config : {}
		const serverName = text(config.serverName)
		const transport = transportOf(config.transport)
		const { tools } = serverName === '' ? { tools: [] } : toolsFromCatalog(serverName, catalog)
		return {
			rowId: row.entryId,
			serverName,
			transport,
			target: describeTarget(config),
			enabled: row.enabled,
			declared: false,
			// A note is our own management metadata; an outer row's configuration is
			// not ours to annotate, so it reads as "no note" rather than pretending.
			note: '',
			phase: row.fiberPhase ?? null,
			toolCount: tools.length,
			tools,
			addressable: row.addressable,
			readOnlyReason: row.readOnlyReason,
			editable: false,
			config: maskedConfigOf(config),
			...(lastErrors.has(serverName) ? { lastError: lastErrors.get(serverName) } : {})
		}
	}

	/**
	 * One `McpServerRow` for a server this plugin declared.
	 *
	 * A declaration that matches no live loader row is still listed — that is
	 * precisely the "persisted, restart pending" state the UI must show — and
	 * its `phase` is null while its tools read as zero.
	 *
	 * `rowId` is null by contract for a declared server: it is not a Loader
	 * entry, because `ctx.loader.create()` is deliberately never used (see
	 * LIVE-MOUNT FINDINGS #3). It is addressed by `serverName` everywhere, and
	 * never persisted, which is exactly what keeps the user's `cordis.yml` clean.
	 *
	 * @param {object} declaration - a stored declaration.
	 * @param {object|undefined} live - the mounted fiber, when one exists.
	 * @returns {object} an McpServerRow.
	 */
	function declarationToServer(declaration, live, catalog) {
		const config = declaration.config ?? {}
		const { tools } = toolsFromCatalog(declaration.serverName, catalog)
		return {
			rowId: null,
			serverName: declaration.serverName,
			transport: transportOf(config.transport),
			target: describeTarget(config),
			enabled: declaration.enabled !== false,
			declared: true,
			note: text(declaration.note),
			phase: live === undefined ? null : 'active',
			toolCount: tools.length,
			tools,
			addressable: true,
			readOnlyReason: null,
			editable: true,
			config: maskedConfigOf(config),
			...(lastErrors.has(declaration.serverName) ? { lastError: lastErrors.get(declaration.serverName) } : {})
		}
	}

	/**
	 * The full inventory: declared servers plus outer-layer rows.
	 *
	 * A serverName present in both is reported ONCE as declared, because this
	 * plugin's own instance is the one it manages; an outer row of the same name
	 * cannot coexist with it in the live tree anyway (the MCP client reserves
	 * the namespace per scope).
	 *
	 * @returns {Promise<{servers: object[], managerAvailable: boolean, mcpClientAvailable: boolean}>}
	 */
	async function describe() {
		const managerAvailable = pluginManager() !== undefined
		const mcpClientAvailable = await clientAvailable()
		const servers = []
		const seen = new Set()
		// One tool-registry enumeration for the whole inventory, shared by every row.
		const catalog = readToolCatalog()

		let declared = []
		try {
			declared = readDeclared() ?? []
		} catch (error) {
			log(`skill-mcp-panel: could not read MCP declarations: ${String(error)}`)
		}
		for (const declaration of declared) {
			if (declaration === null || typeof declaration !== 'object') continue
			const serverName = text(declaration.serverName)
			if (serverName === '') continue
			if (seen.has(serverName)) continue
			seen.add(serverName)
			servers.push(declarationToServer({ ...declaration, serverName }, mounts.get(serverName), catalog))
		}

		const loaderRows = await readLoaderRows()
		for (const row of loaderRows.rows) {
			const serverName = text(row.config?.serverName)
			if (serverName !== '' && seen.has(serverName)) continue
			if (serverName !== '') seen.add(serverName)
			servers.push(loaderRowToServer(row, catalog))
		}

		servers.sort((a, b) => a.serverName.localeCompare(b.serverName))
		const inventory = { servers, managerAvailable, mcpClientAvailable }
		lastInventory = inventory
		return inventory
	}

	/**
	 * Mount one server live, through the Loader-provided MCP client module.
	 *
	 * `failOnStartupError` is forced to `true` for the live instance so a dead
	 * server rejects instead of settling silently — see LIVE-MOUNT FINDINGS #5.
	 * Without this the fiber settles for a command that does not exist and the
	 * caller is told `applied` about a server that never started.
	 *
	 * @param {string} serverName
	 * @param {object} config - a normalised transport config.
	 * @returns {Promise<{ok: boolean, error: string|null}>}
	 */
	async function mount(serverName, config) {
		const fail = (error, code) => {
			const resolvedCode = code ?? classifyMountError(error)
			recordLastError(serverName, error, config)
			return { ok: false, error: sanitizeError(error, config), code: resolvedCode }
		}
		if (disposed) return fail('the MCP manager is shutting down.', 'generic')
		// Pre-flight the spawn the client is about to perform. This covers every
		// path that mounts (add, import, toggle, startup restore) with one check,
		// and it is the difference between "the command is missing" and a generic
		// connection failure an hour later.
		if (config?.transport === 'stdio') {
			const resolved = resolveExecutable(config.command)
			if (resolved.error !== null) return fail(resolved.error, 'command-not-found')
		}
		if (config?.expandTemplates === true) {
			// The credential store is a service that finishes loading its file
			// asynchronously; a boot-time restore can reach this line first.
			await waitForService('credentials', 5000, abortController.signal)
			if (disposed || abortController.signal.aborted) return fail('the MCP manager is shutting down.', 'generic')
			const credentialError = await credentialProblem(config)
			if (credentialError !== null) return fail(credentialError, 'credential-missing')
		}
		const module = await loadClientModule()
		if (module === false) return fail(`${MCP_CLIENT_MODULE} is not available`, 'mcp-client-unavailable')
		if (typeof ctx?.plugin !== 'function') return fail('ctx.plugin is unavailable', 'generic')

		// mcp-client is a NAMESPACE plugin (no default export): the module itself
		// is the plugin object. See LIVE-MOUNT FINDINGS #1.
		const plugin = module.default ?? module
		let fiber
		try {
			fiber = ctx.plugin(plugin, { ...config, serverName, failOnStartupError: true })
			await withTimeout(fiber, { ms: mountTimeoutMs, signal: abortController.signal, label: `mount ${serverName}` })
		} catch (error) {
			// On timeout/abort a partially-started fiber must not leak its child.
			if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
				try {
					await withTimeout(Promise.resolve(fiber?.dispose?.()), { ms: 2000, label: 'dispose timed-out mount' })
				} catch {}
				const message = error?.name === 'AbortError'
					? 'the MCP manager is shutting down.'
					: `mount timed out after ${mountTimeoutMs}ms`
				return fail(message, 'generic')
			}
			// The wrapper message alone ("initial connection or tool
			// synchronization failed") hides the real reason, which the client keeps
			// in `cause`. Without it the panel reported a server with no tools and
			// no explanation of why.
			return fail(describeFailure(error))
		}
		if (typeof fiber?.dispose !== 'function') {
			// A settled fiber without a disposer cannot be un-mounted; refuse it
			// rather than leak a connection this module could never close.
			return fail('the mounted fiber exposed no disposer')
		}
		if (disposed) {
			try {
				await withTimeout(Promise.resolve(fiber.dispose()), { ms: 2000, label: 'dispose after shutdown' })
			} catch {}
			return fail('the MCP manager is shutting down.', 'generic')
		}
		mounts.set(serverName, fiber)
		clearLastError(serverName)
		return { ok: true, error: null }
	}

	/**
	 * Dispose the live mount for one server and wait for it to settle.
	 *
	 * The await matters: `fiber.dispose()` is asynchronous and the server's tools
	 * stay registered until it resolves, so a caller that returned early would
	 * report a removal the registry has not performed yet.
	 *
	 * @param {string} serverName
	 * @returns {Promise<{removed: boolean, error: string|null}>}
	 */
	async function disposeMount(serverName) {
		const fiber = mounts.get(serverName)
		if (fiber === undefined) return { removed: false, error: null }
		try {
			await fiber.dispose()
		} catch (error) {
			const message = String(error?.message ?? error)
			recordLastError(serverName, message, undefined)
			return { removed: true, error: message }
		}
		mounts.delete(serverName)
		clearLastError(serverName)
		return { removed: true, error: null }
	}

	/**
	 * Read the tools a freshly mounted server registered.
	 *
	 * This is a BOUNDED POLL, not the source of the success claim. The client's
	 * `apply()` awaits `connection.ready`, and the initial `tools/list` sync runs
	 * (`enqueueSync`) before that promise resolves — so a settled fiber mounted
	 * with `failOnStartupError: true` has already registered its generation.
	 * Reading immediately is therefore normally enough; the short loop only
	 * covers a registry whose visibility lags registration by a microtask.
	 *
	 * The timeout is deliberately tiny and the count is reported as observed:
	 * a server that legitimately exposes zero tools must NOT be reported as a
	 * failed mount, and one that exposes tools must not be reported as empty.
	 *
	 * @param {string} serverName
	 * @param {number} [timeoutMs]
	 * @returns {Promise<number>} the observed tool count (0 when the server has none).
	 */
	async function awaitTools(serverName, timeoutMs = 500) {
		const deadline = Date.now() + timeoutMs
		let count = toolsFor(serverName).tools.length
		while (count === 0 && Date.now() < deadline && !disposed) {
			await new Promise((resolve) => setTimeout(resolve, 10))
			count = toolsFor(serverName).tools.length
		}
		return count
	}

	/**
	 * Enable or disable one MCP server.
	 *
	 * A declared server is mounted/unmounted live. An outer-layer row can only be
	 * toggled through the plugin manager, whose `ChangeResult.application` maps
	 * onto {@link STATUS} — including the honest `restart-required` and
	 * `overridden` outcomes, which must never be flattened into `applied`.
	 *
	 * @param {object} op - an `mcp.toggle` operation.
	 * @returns {Promise<object>} an ApplyResult.
	 */
	async function toggle(op) {
		const serverName = text(op?.serverName ?? op?.target)
		if (serverName === '') return result(OP.MCP_TOGGLE, STATUS.REFUSED, 'serverName is required.')
		const enabled = op?.enabled === undefined ? true : Boolean(op.enabled)

		const declared = readDeclaredSafe()
		const declaration = declared.find((item) => item.serverName === serverName)
		if (declaration !== undefined) return await toggleDeclared(declaration, enabled)

		const loaderRows = await readLoaderRows()
		const row = loaderRows.rows.find((item) => text(item.config?.serverName) === serverName)
		if (row === undefined) {
			return result(OP.MCP_TOGGLE, STATUS.REFUSED, `no MCP server named "${serverName}" is declared or mounted.`, serverName)
		}
		return await toggleLoaderRow(row, enabled)
	}

	/** The declared list, never throwing into an apply path. */
	function readDeclaredSafe() {
		try {
			const declared = readDeclared()
			return Array.isArray(declared) ? declared.filter((item) => item !== null && typeof item === 'object') : []
		} catch (error) {
			log(`skill-mcp-panel: could not read MCP declarations: ${String(error)}`)
			return []
		}
	}

	/** Persist a declaration list, surfacing a failure instead of swallowing it. */
	async function persist(next) {
		await writeDeclared(next)
	}

	/**
	 * Toggle a server this plugin declared.
	 * @param {object} declaration
	 * @param {boolean} enabled
	 * @returns {Promise<object>} an ApplyResult.
	 */
	async function toggleDeclared(declaration, enabled) {
		const serverName = declaration.serverName
		const live = mounts.has(serverName)
		// "ALREADY IN THAT STATE" IS ABOUT THE PERSISTED INTENT, NOT LIVENESS.
		// The two are different after any host restart: nothing replays the
		// declarations, so `mounts` is empty while the declaration still says
		// `enabled: true`. Comparing only against `mounts` produced a switch that
		// could not be moved: the row reported enabled, the browser therefore
		// sent `enabled: false`, and that request answered "already disabled"
		// without persisting anything — an unrecoverable loop with the server
		// never running. The declaration is the durable answer to "should this
		// run", so it decides the no-op case, and an unmounted-but-declared
		// enable is a real mount request rather than a no-op.
		const wanted = declaration.enabled !== false
		if (!enabled ? live === false && wanted === false : live === true && wanted === true) {
			clearLastError(serverName)
			return result(OP.MCP_TOGGLE, STATUS.UNCHANGED, `"${serverName}" is already ${enabled ? 'enabled' : 'disabled'}.`, serverName)
		}
		if (!enabled && live === false && wanted === true) {
			// Declared enabled but not mounted: nothing to close, only the intent
			// has to change. Reporting `applied` is honest — the switch moved.
			try {
				await persist(readDeclaredSafe().map((item) => (item.serverName === serverName ? { ...item, enabled: false } : item)))
			} catch (writeError) {
				recordLastError(serverName, writeError, declaration.config)
				return result(OP.MCP_TOGGLE, STATUS.REFUSED, `could not save the declaration: ${String(writeError?.message ?? writeError)}`, serverName)
			}
			clearLastError(serverName)
			return result(OP.MCP_TOGGLE, STATUS.APPLIED, `"${serverName}" is disabled; it was not running.`, serverName)
		}

		if (!enabled) {
			const { removed, error } = await disposeMount(serverName)
			// The declaration object belongs to the settings provider; it is never
			// mutated here. Persistence goes through `persist`, and the in-memory
			// view is derived from what was read, freshly, on the next call.
			try {
				await persist(readDeclaredSafe().map((item) => (item.serverName === serverName ? { ...item, enabled: false } : item)))
			} catch (writeError) {
				recordLastError(serverName, writeError, declaration.config)
				return result(OP.MCP_TOGGLE, STATUS.REFUSED, `could not save the declaration: ${String(writeError?.message ?? writeError)}`, serverName)
			}
			if (error !== null) {
				recordLastError(serverName, error, declaration.config)
				return result(OP.MCP_TOGGLE, STATUS.REFUSED, `"${serverName}" was persisted as disabled but its connection did not close cleanly: ${error}`, serverName)
			}
			clearLastError(serverName)
			return result(
				OP.MCP_TOGGLE,
				STATUS.APPLIED,
				removed ? `"${serverName}" is disabled and its connection is closed; its tools are gone.` : `"${serverName}" is disabled.`,
				serverName
			)
		}

		const { config, error: configError } = normalizeConfig(declaration.config, declaration.config)
		if (config === null) {
			return withCode(result(OP.MCP_TOGGLE, STATUS.REFUSED, `"${serverName}" cannot be enabled: ${configError}`, serverName), configErrorCode(configError), { serverName })
		}
		const mounted = await mount(serverName, config)
		try {
			await persist(readDeclaredSafe().map((item) => (item.serverName === serverName ? { ...item, enabled: true } : item)))
		} catch (writeError) {
			await disposeMount(serverName)
			recordLastError(serverName, writeError, config)
			return result(OP.MCP_TOGGLE, STATUS.REFUSED, `could not save the declaration: ${String(writeError?.message ?? writeError)}`, serverName)
		}
		if (!mounted.ok) {
			return withCode(
				result(
					OP.MCP_TOGGLE,
					STATUS.RESTART_REQUIRED,
					`"${serverName}" was saved as enabled but cannot be mounted live (${mounted.error}); it takes effect after a restart.`,
					serverName
				),
				mounted.code ?? classifyMountError(mounted.error),
				failureParams(serverName, config, mounted.code ?? classifyMountError(mounted.error), mounted.error),
			)
		}
		const count = await awaitTools(serverName)
		return result(
			OP.MCP_TOGGLE,
			STATUS.APPLIED,
			count > 0 ? `"${serverName}" is connected; ${count} tool(s) are registered.` : `"${serverName}" is connected and exposes no tools.`,
			serverName
		)
	}

	/**
	 * Toggle an outer-loader row through the plugin manager.
	 *
	 * The whole point of this path is that its outcomes are not binary: a profile
	 * patch can require a restart, and a higher-priority layer can override the
	 * request entirely. Both are reported as themselves.
	 *
	 * @param {object} row
	 * @param {boolean} enabled
	 * @returns {Promise<object>} an ApplyResult.
	 */
	async function toggleLoaderRow(row, enabled) {
		const serverName = text(row.config?.serverName) || 'unnamed'
		const manager = pluginManager()
		if (manager === undefined || typeof manager.setPluginEnabled !== 'function') {
			return result(
				OP.MCP_TOGGLE,
				STATUS.REFUSED,
				`"${serverName}" belongs to an outer layer and no plugin manager is available, so it cannot be toggled from here.`,
				serverName
			)
		}
		if (row.readOnlyReason !== null && row.readOnlyReason !== '') {
			return result(OP.MCP_TOGGLE, STATUS.REFUSED, `"${serverName}" is read-only: ${row.readOnlyReason}.`, serverName)
		}
		if (row.entryId === null) {
			return result(OP.MCP_TOGGLE, STATUS.REFUSED, `"${serverName}" has no addressable loader entry.`, serverName)
		}
		let change
		try {
			change = await manager.setPluginEnabled(row.entryId, enabled)
		} catch (error) {
			recordLastError(serverName, error, row.config)
			return withCode(result(OP.MCP_TOGGLE, STATUS.REFUSED, `the plugin manager failed: ${String(error?.message ?? error)}`, serverName), 'generic')
		}
		const outcome = mapChangeResult(OP.MCP_TOGGLE, change, serverName)
		if (change?.application === 'applied' || change?.application === 'restart-required') clearLastError(serverName)
		else if (change?.application === 'failed' || change?.application === 'cancelled' || change?.application === 'overridden') recordLastError(serverName, outcome.detail, row.config)
		return outcome
	}

	/**
	 * Reconnect one server and register its tools again.
	 *
	 * This is the recovery action for the states the panel can SEE but not fix
	 * any other way: a client whose connection died, whose retry budget was
	 * exhausted, or whose generation swap was rolled back leaves its row in
	 * place with zero tools, and only a reconnect brings the tools back. Two
	 * ownership paths answer honestly:
	 *
	 * - A server THIS plugin declared is unmounted and mounted again through the
	 *   client module it owns, then the live registry is read back.
	 * - A Loader row from an outer layer is restarted through its own fiber.
	 *   `fiber.restart()` is an in-memory operation: it disposes the plugin and
	 *   re-applies it with the SAME config, so no composition file is rewritten
	 *   and the reserved serverName is released by the dispose half first.
	 *
	 * A reconnect that ends with zero tools is reported as itself, never as a
	 * failure: a server may legitimately expose none. The status only claims
	 * what the registry proves.
	 *
	 * @param {object} op - an `mcp.reregister` operation.
	 * @returns {Promise<object>} an ApplyResult.
	 */
	async function reregister(op) {
		const serverName = text(op?.serverName ?? op?.target)
		if (serverName === '') return result(OP.MCP_REREGISTER, STATUS.REFUSED, 'serverName is required.', serverName)
		if (disposed) return result(OP.MCP_REREGISTER, STATUS.REFUSED, 'the MCP manager is shutting down.', serverName)

		const declaration = readDeclaredSafe().find((item) => item.serverName === serverName)
		if (declaration !== undefined) {
			if (declaration.enabled === false) {
				return result(OP.MCP_REREGISTER, STATUS.REFUSED, `"${serverName}" is disabled; enable it before re-registering its tools.`, serverName)
			}
			const { config, error } = normalizeConfig(declaration.config, declaration.config)
			if (config === null) {
				return withCode(result(OP.MCP_REREGISTER, STATUS.REFUSED, `"${serverName}" cannot be re-registered: ${error}.`, serverName), configErrorCode(error), { serverName })
			}
			// One live instance per serverName: the old generation has to close
			// before the new one can reserve the namespace, exactly as configure.
			const closed = await disposeMount(serverName)
			if (closed.error !== null) {
				recordLastError(serverName, closed.error, config)
				return result(
					OP.MCP_REREGISTER,
					STATUS.REFUSED,
					`"${serverName}" was disconnected for the re-registration, but its previous connection did not close cleanly: ${closed.error}`,
					serverName
				)
			}
			const mounted = await mount(serverName, config)
			if (!mounted.ok) {
				return withCode(result(
					OP.MCP_REREGISTER,
					STATUS.REFUSED,
					`"${serverName}" was disconnected for the re-registration, but reconnecting failed (${mounted.error}); its tools are not registered.`,
					serverName
				), mounted.code ?? classifyMountError(mounted.error), failureParams(serverName, config, mounted.code ?? classifyMountError(mounted.error), mounted.error))
			}
			const count = await awaitTools(serverName)
			clearLastError(serverName)
			return result(
				OP.MCP_REREGISTER,
				STATUS.APPLIED,
				count > 0
					? `"${serverName}" was re-registered; ${count} tool(s) are registered.`
					: `"${serverName}" was re-registered; it exposes no tools.`,
				serverName
			)
		}

		const loaderRows = await readLoaderRows()
		const row = loaderRows.rows.find((item) => text(item.config?.serverName) === serverName)
		if (row === undefined) {
			return result(OP.MCP_REREGISTER, STATUS.REFUSED, `no MCP server named "${serverName}" is declared or mounted.`, serverName)
		}
		if (row.enabled === false) {
			return result(OP.MCP_REREGISTER, STATUS.REFUSED, `"${serverName}" is disabled; enable it before re-registering its tools.`, serverName)
		}
		const entry = await loaderEntryFor(serverName)
		const fiber = entry?.fiber
		if (fiber === undefined || fiber === null) {
			return result(
				OP.MCP_REREGISTER,
				STATUS.REFUSED,
				`"${serverName}" has no live fiber in this host, so its tools cannot be re-registered here; restart the host instead.`,
				serverName
			)
		}
		if (typeof fiber.restart !== 'function') {
			return result(
				OP.MCP_REREGISTER,
				STATUS.REFUSED,
				`"${serverName}" exposes no restartable fiber, so its tools cannot be re-registered here; restart the host instead.`,
				serverName
			)
		}
		try {
			await fiber.restart()
		} catch (error) {
			recordLastError(serverName, error, row.config)
			return withCode(result(OP.MCP_REREGISTER, STATUS.REFUSED, `"${serverName}" could not be re-registered: ${describeFailure(error)}`, serverName), 'generic')
		}
		const count = await awaitTools(serverName, 2000)
		clearLastError(serverName)
		return result(
			OP.MCP_REREGISTER,
			STATUS.APPLIED,
			count > 0
				? `"${serverName}" was re-registered; ${count} tool(s) are registered.`
				: `"${serverName}" was re-registered; it currently exposes no tools (its connection may have failed).`,
			serverName
		)
	}

	/**
	 * Map a plugin manager `ChangeResult` onto an {@link STATUS}.
	 *
	 * `failed`, `cancelled`, and any unknown value become `refused`, so a future
	 * application state can never be mistaken for success.
	 *
	 * @param {string} kind
	 * @param {object} change
	 * @param {string} serverName
	 * @returns {object} an ApplyResult.
	 */
	function mapChangeResult(kind, change, serverName) {
		const application = change?.application
		const diagnostic = text(change?.error?.diagnostic) || text(change?.error?.code)
		const suffix = diagnostic === '' ? '' : ` (${diagnostic})`
		switch (application) {
			case 'applied':
				return result(kind, STATUS.APPLIED, `"${serverName}" was updated and is live now.`, serverName)
			case 'restart-required':
				return result(kind, STATUS.RESTART_REQUIRED, `"${serverName}" was saved; a host restart is required before it takes effect.`, serverName)
			case 'overridden':
				return result(kind, STATUS.REFUSED, `"${serverName}" is overridden by a higher-priority layer, so the change has no effect.`, serverName)
			case 'failed':
				return result(kind, STATUS.REFUSED, `"${serverName}" could not be changed: ${diagnostic === '' ? 'the plugin manager reported a failure' : diagnostic}.`, serverName)
			case 'cancelled':
				return result(kind, STATUS.REFUSED, `the change to "${serverName}" was cancelled; nothing was saved.`, serverName)
			default:
				return result(kind, STATUS.REFUSED, `"${serverName}": the plugin manager returned an unrecognised outcome (${String(application)}).`, serverName)
		}
	}

	/**
	 * Declare a new server, or rewrite one already declared.
	 *
	 * The duplicate rule is strict and ordered: the name is validated, then
	 * checked against BOTH the declarations and the live loader rows, and only
	 * then is anything written. A refused op therefore leaves no trace.
	 *
	 * @param {object} op - an `mcp.add` operation.
	 * @returns {Promise<object>} an ApplyResult.
	 */
	async function add(op) {
		const serverName = text(op?.serverName)
		if (!SERVER_NAME_PATTERN.test(serverName)) {
			return withCode(result(
				OP.MCP_ADD,
				STATUS.REFUSED,
				`serverName "${serverName}" is invalid: it must match ${SERVER_NAME_PATTERN} (1-32 characters of A-Z, a-z, 0-9, "_" or "-").`,
				serverName
			), 'config-invalid', { serverName, name: serverName, field: 'serverName' })
		}
		const declared = readDeclaredSafe()
		if (declared.some((item) => item.serverName === serverName)) {
			return withCode(result(OP.MCP_ADD, STATUS.REFUSED, `"${serverName}" is already declared. Use configure to change it, or remove it first.`, serverName), 'name-duplicate', { serverName, name: serverName })
		}
		const loaderRows = await readLoaderRows()
		if (loaderRows.rows.some((row) => text(row.config?.serverName) === serverName)) {
			return withCode(result(OP.MCP_ADD, STATUS.REFUSED, `"${serverName}" is already mounted by an outer composition layer, so it cannot be declared here.`, serverName), 'name-duplicate', { serverName, name: serverName })
		}

		const { config, error } = normalizeConfig(op?.config, op?.current)
		if (config === null) return withCode(result(OP.MCP_ADD, STATUS.REFUSED, `"${serverName}" was not added: ${error}.`, serverName), configErrorCode(error), { serverName })
		const { note, error: noteError } = normalizeNote(op?.note)
		if (noteError !== null) return withCode(result(OP.MCP_ADD, STATUS.REFUSED, `"${serverName}" was not added: ${noteError}.`, serverName), 'config-invalid', { serverName, field: 'note' })

		// The same pre-flight the import path performs: do not persist a server
		// whose command cannot be spawned at all.
		const enabled = op?.enabled === undefined ? true : Boolean(op.enabled)
		if (enabled && config.transport === 'stdio') {
			const resolved = resolveExecutable(config.command)
			if (resolved.error !== null) {
				return withCode(result(OP.MCP_ADD, STATUS.REFUSED, `"${serverName}" was not added: ${resolved.error}.`, serverName), 'command-not-found', failureParams(serverName, config, 'command-not-found'))
			}
		}

		// Credential templates are expanded by the MCP client at mount time; an
		// unresolved reference would leave a saved row that can never connect.
		if (enabled) {
			const credentialError = await credentialProblem(config)
			if (credentialError !== null) {
				const credential = credentialParam(credentialError)
				return withCode(result(OP.MCP_ADD, STATUS.REFUSED, '"' + serverName + '" was not added: ' + credentialError + '.', serverName), 'credential-missing', { serverName, name: credential ?? serverName, ...(credential === undefined ? {} : { credential }) })
			}
		}

		const record = {
			serverName,
			config,
			enabled,
			note
		}
		try {
			await persist([...declared, record])
		} catch (writeError) {
			recordLastError(serverName, writeError, config)
			return result(OP.MCP_ADD, STATUS.REFUSED, `"${serverName}" was not saved: ${String(writeError?.message ?? writeError)}`, serverName)
		}

		if (!record.enabled) {
			clearLastError(serverName)
			return result(OP.MCP_ADD, STATUS.APPLIED, `"${serverName}" was declared and is disabled.`, serverName)
		}
		const mounted = await mount(serverName, config)
		if (!mounted.ok) {
			return withCode(result(
				OP.MCP_ADD,
				STATUS.RESTART_REQUIRED,
				`"${serverName}" was declared but cannot be mounted live (${mounted.error}); it takes effect after a restart.`,
				serverName
			), mounted.code ?? classifyMountError(mounted.error), failureParams(serverName, config, mounted.code ?? classifyMountError(mounted.error), mounted.error))
		}
		const count = await awaitTools(serverName)
		return result(
			OP.MCP_ADD,
			STATUS.APPLIED,
			count > 0 ? `"${serverName}" was declared and is connected; ${count} tool(s) are registered.` : `"${serverName}" was declared and is connected; it exposes no tools.`,
			serverName
		)
	}

	/**
	 * Turn either a pasted document or an explicit reviewed list into the entries
	 * this module can actually import.
	 *
	 * Both paths converge here so the write/mount pipeline below has ONE shape to
	 * handle. The document path derives the name from the document key and has no
	 * note (a document carries neither a note nor a review step); the reviewed
	 * path carries the name and note the user confirmed, and re-validates both —
	 * the browser is never trusted to have kept them sane.
	 *
	 * @param {object} op - an `mcp.import` operation.
	 * @returns {Array<{serverName: string|null, config: object|null, enabled: boolean, note: string, error: string|null}>}
	 */
	function prepareImportEntries(op) {
		if (Array.isArray(op?.entries)) {
			return op.entries.map((entry) => {
				const serverName = text(entry?.serverName)
				if (serverName === '') {
					return {
						serverName: null,
						config: null,
						enabled: true,
						note: '',
						error: 'a name is required: give every imported server a name.',
						detailCode: 'import-unnamed'
					}
				}
				if (!SERVER_NAME_PATTERN.test(serverName)) {
					return {
						serverName,
						config: null,
						enabled: true,
						note: '',
						error: `"${serverName}" is not a valid serverName: it must match ${SERVER_NAME_PATTERN} (1-32 characters of A-Z, a-z, 0-9, "_" or "-").`,
						detailCode: 'config-invalid',
						detailParams: { serverName, field: 'serverName' },
					}
				}
				const note = normalizeNote(entry?.note)
				if (note.error !== null) {
					return { serverName, config: null, enabled: true, note: '', error: `"${serverName}": ${note.error}.`, detailCode: 'config-invalid', detailParams: { serverName, field: 'note' } }
				}
				const { config, error } = normalizeConfig(entry?.config, entry?.config)
				if (config === null) {
					return { serverName, config: null, enabled: true, note: note.note, error: `"${serverName}" is invalid: ${error}.`, detailCode: configErrorCode(error), detailParams: { serverName } }
				}
				return { serverName, config, enabled: entry?.enabled !== false, note: note.note, error: null }
			})
		}

		const parsed = parseMcpServers(op?.json ?? op?.servers ?? op?.mcpServers)
		const explicitName = text(op?.name)
		const explicitNote = normalizeNote(op?.note)

		// The page's single-stage form sends a name (and optionally a note) for the
		// ONE server being pasted. A document that carries several servers cannot
		// take one name, so it is refused with the instruction rather than silently
		// importing the extras unnamed.
		if (explicitName !== '') {
			if (parsed.entries.length !== 1) {
				return [
					{
						serverName: explicitName,
						config: null,
						enabled: true,
						note: '',
						error: `this document contains ${parsed.entries.length} servers, but a name and note describe one server; import them one at a time (or omit the name).`,
						detailCode: 'import-multi',
						detailParams: { count: parsed.entries.length },
					},
				]
			}
			const entry = parsed.entries[0]
			const reasons = []
			if (!SERVER_NAME_PATTERN.test(explicitName)) {
				reasons.push(
					`"${explicitName}" is not a valid serverName: it must match ${SERVER_NAME_PATTERN} (1-32 characters of A-Z, a-z, 0-9, "_" or "-").`
				)
			}
			if (explicitNote.error !== null) reasons.push(`${explicitNote.error}.`)
			if (entry.configError !== null) reasons.push(entry.configError)
			if (reasons.length > 0) {
				let detailCode = 'config-invalid'
				if (!SERVER_NAME_PATTERN.test(explicitName)) detailCode = 'config-invalid'
				else if (explicitNote.error !== null) detailCode = 'config-invalid'
				else if (entry.configError !== null) detailCode = configErrorCode(entry.configError)
				return [
					{
						serverName: explicitName,
						config: entry.config,
						enabled: entry.enabled,
						note: explicitNote.note,
						error: reasons.join(' '),
						detailCode,
						detailParams: { serverName: explicitName }
					}
				]
			}
			return [
				{
					serverName: explicitName,
					config: entry.config,
					enabled: entry.enabled,
					note: explicitNote.note,
					error: null
				}
			]
		}

		return parsed.entries.map((entry) => {
			const reasons = []
			if (entry.serverName === null) reasons.push('this entry has no name; give it one when you import it')
			if (entry.nameError !== null) reasons.push(entry.nameError)
			if (entry.configError !== null) reasons.push(entry.configError)
			const base = {
				serverName: entry.serverName,
				config: entry.config,
				enabled: entry.enabled,
				note: '',
				error: reasons.length === 0 ? null : `${reasons.join(' ')}`
			}
			if (reasons.length > 0) {
				if (entry.serverName === null) base.detailCode = 'import-unnamed'
				else if (entry.nameError !== null) base.detailCode = 'config-invalid'
				else if (entry.configError !== null) base.detailCode = configErrorCode(entry.configError)
				if (entry.serverName !== null) base.detailParams = { serverName: entry.serverName }
			}
			return base
		})
	}

	/**
	 * Read a pasted document WITHOUT importing it.
	 *
	 * Kept for API users and diagnostics: it answers per entry and writes
	 * nothing. The page no longer calls it — its single-stage form names exactly
	 * one server — but a script may want to inspect a document before importing.
	 *
	 * @param {object} op - an `mcp.preview` operation carrying the same document fields.
	 * @returns {object[]} one ApplyResult per entry, each carrying a `preview` payload.
	 */
	function previewDocument(op) {
		const parsed = parseMcpServers(op?.json ?? op?.servers ?? op?.mcpServers)
		return parsed.entries.map((entry) => {
			const detail =
				entry.config === null
					? entry.configError ?? 'this entry cannot be imported as written'
					: `would import ${describeTarget(entry.config)}`
			const outcome = result(OP.MCP_PREVIEW, STATUS.UNCHANGED, detail, entry.serverName ?? undefined)
			outcome.preview = {
				serverName: entry.serverName,
				note: '',
				config: entry.config,
				enabled: entry.enabled,
				nameError: entry.nameError,
				configError: entry.configError
			}
			return outcome
		})
	}

	/**
	 * Declare every server of a pasted JSON document in one write.
	 *
	 * ONE PERSIST FOR THE WHOLE DOCUMENT, then mount per server. A per-server
	 * write that fails halfway leaves the settings document holding half of what
	 * the user pasted, with no way to tell which half; one write means every
	 * accepted server is stored, or none is. Mounts stay per server because they
	 * genuinely are independent: one dead `npx` package must not stop the other
	 * servers from coming up.
	 *
	 * The result is an ARRAY, one entry per server in document order — the page
	 * renders one row per pasted server, and `applyBatch` flattens it. A name
	 * that already exists is reported as `unchanged` (declared here) or refused
	 * (owned by an outer layer) instead of silently overwriting a server the user
	 * did not intend to change; `mcp.configure` remains the way to update one.
	 *
	 * @param {object} op - an `mcp.import` operation carrying `json` (text),
	 *   `servers` (object), or `entries` (the reviewed list).
	 * @returns {Promise<object[]>} one ApplyResult per pasted server.
	 */
	async function importServers(op) {
		const prepared = prepareImportEntries(op)
		const results = new Array(prepared.length)

		const declared = readDeclaredSafe()
		const declaredNames = new Set(declared.map((item) => item.serverName))
		const loaderRows = await readLoaderRows()
		const outerNames = new Set(
			loaderRows.rows.map((row) => text(row.config?.serverName)).filter((name) => name !== '')
		)

		const accepted = []
		const acceptedNames = new Set()
		for (const [index, entry] of prepared.entries()) {
			if (entry.error !== null) {
				results[index] = withCode(result(OP.MCP_IMPORT, STATUS.REFUSED, entry.error, entry.serverName ?? undefined), entry.detailCode, entry.detailParams)
				continue
			}
			const serverName = entry.serverName
			// Validate what would be spawned BEFORE anything is persisted: a missing
			// command is a configuration error, not a transient failure, and saving
			// it would leave a row that can never produce tools.
			if (entry.enabled && entry.config.transport === 'stdio') {
				const resolved = resolveExecutable(entry.config.command)
				if (resolved.error !== null) {
					results[index] = withCode(result(
						OP.MCP_IMPORT,
						STATUS.REFUSED,
						'"' + serverName + '" was not added: ' + resolved.error + '.',
						serverName
					), 'command-not-found', failureParams(serverName, entry.config, 'command-not-found'))
					continue
				}
			}
			// Credential templates are expanded by the MCP client at mount time; an
			// unresolved reference would be a saved row that can never connect.
			if (entry.enabled) {
				const credentialError = await credentialProblem(entry.config)
				if (credentialError !== null) {
					const credential = credentialParam(credentialError)
					results[index] = withCode(result(
						OP.MCP_IMPORT,
						STATUS.REFUSED,
						'"' + serverName + '" was not added: ' + credentialError + '.',
						serverName
					), 'credential-missing', { serverName, name: credential ?? serverName, ...(credential === undefined ? {} : { credential }) })
					continue
				}
			}
			if (outerNames.has(serverName)) {
				results[index] = withCode(result(
					OP.MCP_IMPORT,
					STATUS.REFUSED,
					'"' + serverName + '" is already mounted by an outer composition layer, so it cannot be declared here.',
					serverName
				), 'name-duplicate', { serverName, name: serverName })
				continue
			}
			if (declaredNames.has(serverName)) {
				results[index] = result(
					OP.MCP_IMPORT,
					STATUS.UNCHANGED,
					'"' + serverName + '" is already declared here and was left untouched; edit it to change it.',
					serverName
				)
				continue
			}
			// The reviewed list can contain the same name twice after an edit; the
			// declaration store is keyed by name, so importing both would leave one
			// of them silently misplaced.
			if (acceptedNames.has(serverName)) {
				results[index] = withCode(result(
					OP.MCP_IMPORT,
					STATUS.REFUSED,
					'"' + serverName + '" appears more than once in this import; give each entry a distinct name.',
					serverName
				), 'name-duplicate', { serverName, name: serverName })
				continue
			}
			acceptedNames.add(serverName)
			accepted.push({ index, entry })
		}

		if (accepted.length === 0) return results

		try {
			await persist([
				...declared,
				...accepted.map(({ entry }) => ({
					serverName: entry.serverName,
					config: entry.config,
					enabled: entry.enabled,
					note: entry.note
				}))
			])
		} catch (writeError) {
			const reason = String(writeError?.message ?? writeError)
			for (const { index, entry } of accepted) {
				recordLastError(entry.serverName, writeError, entry.config)
				results[index] = result(OP.MCP_IMPORT, STATUS.REFUSED, `"${entry.serverName}" was not added: ${reason}`, entry.serverName)
			}
			return results
		}

		for (const { index, entry } of accepted) {
			const { serverName, config, enabled } = entry
			if (!enabled) {
				clearLastError(serverName)
				results[index] = result(OP.MCP_IMPORT, STATUS.APPLIED, `"${serverName}" was added and is disabled.`, serverName)
				continue
			}
			const mounted = await mount(serverName, config)
			if (!mounted.ok) {
				results[index] = withCode(result(
					OP.MCP_IMPORT,
					STATUS.RESTART_REQUIRED,
					`"${serverName}" was added but cannot be mounted live (${mounted.error}); it takes effect after a restart.`,
					serverName
				), mounted.code ?? classifyMountError(mounted.error), failureParams(serverName, config, mounted.code ?? classifyMountError(mounted.error), mounted.error))
				continue
			}
			const count = await awaitTools(serverName)
			clearLastError(serverName)
			results[index] = result(
				OP.MCP_IMPORT,
				STATUS.APPLIED,
				count > 0
					? `"${serverName}" was added and is connected; ${count} tool(s) are registered.`
					: `"${serverName}" was added and is connected; it exposes no tools.`,
				serverName
			)
		}
		return results
	}

	/**
	 * Rewrite one server's transport configuration.
	 *
	 * A declared server is re-mounted so the new connection replaces the old
	 * one; an outer row has no in-place configuration channel from here and is
	 * refused rather than silently declared twice under the same name.
	 *
	 * @param {object} op - an `mcp.configure` operation.
	 * @returns {Promise<object>} an ApplyResult.
	 */
	async function configure(op) {
		const serverName = text(op?.serverName ?? op?.target)
		if (serverName === '') return result(OP.MCP_CONFIGURE, STATUS.REFUSED, 'serverName is required.', serverName)

		const declared = readDeclaredSafe()
		const index = declared.findIndex((item) => item.serverName === serverName)
		if (index === -1) {
			const loaderRows = await readLoaderRows()
			const row = loaderRows.rows.find((item) => text(item.config?.serverName) === serverName)
			if (row !== undefined) {
				return result(
					OP.MCP_CONFIGURE,
					STATUS.REFUSED,
					`"${serverName}" belongs to an outer composition layer; edit that layer instead — this plugin cannot rewrite it.`,
					serverName
				)
			}
			return result(OP.MCP_CONFIGURE, STATUS.REFUSED, `no MCP server named "${serverName}" is declared.`, serverName)
		}

		const previous = declared[index]
		const { config, error } = normalizeConfig(op?.config, previous.config)
		if (config === null) return withCode(result(OP.MCP_CONFIGURE, STATUS.REFUSED, `"${serverName}" was not changed: ${error}.`, serverName), configErrorCode(error), { serverName })
		// An omitted note keeps the stored one, so a form that does not carry the
		// field can never wipe it; an explicit `''` clears it.
		const { note, error: noteError } = normalizeNote(op?.note === undefined ? previous.note : op.note)
		if (noteError !== null) return withCode(result(OP.MCP_CONFIGURE, STATUS.REFUSED, `"${serverName}" was not changed: ${noteError}.`, serverName), 'config-invalid', { serverName, field: 'note' })

		const wasMounted = mounts.has(serverName)
		const wasEnabled = previous.enabled !== false
		// Tear the old connection down FIRST: two live instances cannot share one
		// serverName (the client reserves the namespace per scope), so mounting
		// before disposing would fail on the reservation.
		if (wasMounted) await disposeMount(serverName)

		const next = declared.map((item, position) => (position === index ? { ...item, config, note } : item))
		try {
			await persist(next)
		} catch (writeError) {
			// The old connection is already gone; restore what can be restored so a
			// failed save does not leave the server silently down.
			recordLastError(serverName, writeError, config)
			if (wasMounted) await mount(serverName, previous.config)
			return result(OP.MCP_CONFIGURE, STATUS.REFUSED, `"${serverName}" was not changed: ${String(writeError?.message ?? writeError)}`, serverName)
		}

		clearLastError(serverName)
		if (!wasEnabled) {
			return result(OP.MCP_CONFIGURE, STATUS.APPLIED, `"${serverName}" was saved; it is disabled, so the new configuration applies when it is enabled.`, serverName)
		}
		const mounted = await mount(serverName, config)
		if (!mounted.ok) {
			return withCode(result(
				OP.MCP_CONFIGURE,
				STATUS.RESTART_REQUIRED,
				`"${serverName}" was saved but cannot be mounted live (${mounted.error}); it takes effect after a restart.`,
				serverName
			), mounted.code ?? classifyMountError(mounted.error), failureParams(serverName, config, mounted.code ?? classifyMountError(mounted.error), mounted.error))
		}
		const count = await awaitTools(serverName)
		return result(
			OP.MCP_CONFIGURE,
			STATUS.APPLIED,
			count > 0 ? `"${serverName}" was reconfigured and reconnected; ${count} tool(s) are registered.` : `"${serverName}" was reconfigured and reconnected; it exposes no tools.`,
			serverName
		)
	}

	/**
	 * Remove a server this plugin declared.
	 *
	 * Only declared servers may be removed: an outer row is not this plugin's to
	 * delete, and saying so is better than deleting a row the user hand-wrote.
	 *
	 * @param {object} op - an `mcp.remove` operation.
	 * @returns {Promise<object>} an ApplyResult.
	 */
	async function remove(op) {
		const serverName = text(op?.serverName ?? op?.target)
		if (serverName === '') return result(OP.MCP_REMOVE, STATUS.REFUSED, 'serverName is required.', serverName)

		const declared = readDeclaredSafe()
		if (!declared.some((item) => item.serverName === serverName)) {
			const loaderRows = await readLoaderRows()
			if (loaderRows.rows.some((row) => text(row.config?.serverName) === serverName)) {
				return result(
					OP.MCP_REMOVE,
					STATUS.REFUSED,
					`"${serverName}" belongs to an outer composition layer and cannot be removed from here.`,
					serverName
				)
			}
			return result(OP.MCP_REMOVE, STATUS.REFUSED, `no MCP server named "${serverName}" is declared.`, serverName)
		}

		// Dispose first, then persist: a mount left running for a removed
		// declaration would keep its tools registered with nothing owning it.
		const { removed, error } = await disposeMount(serverName)
		try {
			await persist(declared.filter((item) => item.serverName !== serverName))
		} catch (writeError) {
			recordLastError(serverName, writeError, declared.find((item) => item.serverName === serverName)?.config)
			return result(OP.MCP_REMOVE, STATUS.REFUSED, `"${serverName}" was not removed: ${String(writeError?.message ?? writeError)}`, serverName)
		}
		if (error !== null) {
			recordLastError(serverName, error, declared.find((item) => item.serverName === serverName)?.config)
			return result(OP.MCP_REMOVE, STATUS.REFUSED, `"${serverName}" was removed from the configuration but its connection did not close cleanly: ${error}`, serverName)
		}
		clearLastError(serverName)
		return result(
			OP.MCP_REMOVE,
			STATUS.APPLIED,
			removed ? `"${serverName}" was removed and its connection closed; its tools are gone.` : `"${serverName}" was removed.`,
			serverName
		)
	}

	/**
	 * Apply one MCP operation.
	 *
	 * The single public entry point, so every kind shares one refusal convention:
	 * an unknown or malformed operation is refused with a reason, never thrown.
	 *
	 * Two kinds answer with an ARRAY, one element per entry in the document and in
	 * document order: `mcp.preview` (what WOULD be imported, nothing written) and
	 * `mcp.import` (what WAS imported, one result each). Every other kind answers
	 * with a single ApplyResult.
	 *
	 * @param {object} op - an operation carrying a `kind` from {@link OP}.
	 * @returns {Promise<object|object[]>} an ApplyResult, or one per imported server.
	 */
	/**
	 * Scrub every outgoing ApplyResult detail (and preview error text) with
	 * the same sanitizer as row.lastError. Context includes the operation
	 * (raw configs/import document) plus currently declared configs, so
	 * toggle/reregister/remove errors that echo a stored secret are covered
	 * too. Ordinary text with no detected secret is unchanged.
	 */
	function sanitizeOutcome(outcome, context) {
		const list = Array.isArray(outcome) ? outcome : [outcome]
		for (const item of list) {
			if (item === null || typeof item !== 'object') continue
			if (typeof item.detail === 'string') item.detail = sanitizeError(item.detail, context)
			if (item.preview !== null && typeof item.preview === 'object' && typeof item.preview.configError === 'string') {
				item.preview.configError = sanitizeError(item.preview.configError, context)
			}
			if (item.detailParams !== null && typeof item.detailParams === 'object') {
				for (const [key, value] of Object.entries(item.detailParams)) {
					if (typeof value === 'string') item.detailParams[key] = sanitizeError(value, context)
				}
			}
		}
		return outcome
	}

	async function applyRaw(op) {
		const kind = op?.kind
		if (disposed) {
			return withCode(result(String(kind ?? 'unknown'), STATUS.REFUSED, 'the MCP manager is shutting down.'), 'generic')
		}
		try {
			switch (kind) {
				case OP.MCP_TOGGLE:
					return await toggle(op)
				case OP.MCP_REREGISTER:
					return await reregister(op)
				case OP.MCP_ADD:
					return await add(op)
				case OP.MCP_IMPORT:
					return await importServers(op)
				case OP.MCP_PREVIEW:
					return previewDocument(op)
				case OP.MCP_CONFIGURE:
					return await configure(op)
				case OP.MCP_REMOVE:
					return await remove(op)
				default:
					return withCode(result(String(kind ?? 'unknown'), STATUS.REFUSED, `"${String(kind)}" is not an MCP operation.`), 'generic')
			}
		} catch (error) {
			// A manager must never let one bad operation take down a whole batch.
			return withCode(result(String(kind ?? 'unknown'), STATUS.REFUSED, `the operation failed: ${String(error?.message ?? error)}`), 'generic')
		}
	}

	async function applyInner(op) {
		const outcome = await applyRaw(op)
		return sanitizeOutcome(outcome, [op, readDeclaredSafe()])
	}

	/** Public entry: serialize every MCP operation (declarations + mounts). */
	function apply(op) {
		return opQueue.run(() => applyInner(op))
	}

	/**
	 * Apply operations in order, one result each.
	 *
	 * Operations are sequential on purpose: two operations on one server would
	 * otherwise race on the serverName reservation and on the declarations file.
	 *
	 * @param {object[]} ops
	 * @returns {Promise<object[]>} one ApplyResult per operation; an import
	 *   contributes one per server it was asked to declare.
	 */
	async function applyBatch(ops) {
		return await opQueue.run(async () => {
			const list = Array.isArray(ops) ? ops : []
			const results = []
			for (const op of list) {
				const outcome = await applyInner(op)
				if (Array.isArray(outcome)) results.push(...outcome)
				else results.push(outcome)
			}
			return results
		})
	}

	/**
	 * Re-read the live inventory and refresh the cached module probe.
	 *
	 * This is synchronous by contract (the settings card calls it while
	 * rendering), so it drops the cached inventory and capability flags rather
	 * than awaiting a Loader import; the next `describe()` re-probes.
	 *
	 * @returns {void}
	 */
	function refresh() {
		lastInventory = null
		if (clientModule === false) clientModule = undefined
	}

	/**
	 * Release every mount this manager created.
	 *
	 * Disposal is awaited so a caller tearing down the host can be sure the child
	 * processes are gone; `disposed` also stops the tool-wait loop from spinning
	 * during shutdown.
	 *
	 * @returns {Promise<void>}
	 */
	let disposePromise
	async function dispose() {
		if (disposePromise !== undefined) return disposePromise
		disposed = true
		abortController.abort()
		disposePromise = opQueue.run(async () => {
			const names = [...mounts.keys()]
			for (const serverName of names) await disposeMount(serverName)
			mounts.clear()
			lastErrors.clear()
		}).then(() => undefined, () => undefined)
		return disposePromise
	}

	/**
	 * Mount every declared, enabled server that is not mounted yet.
	 *
	 * WHY THIS MUST EXIST: nothing else in the tree replays a declaration. A
	 * declaration is a settings document entry, not a Loader row, so the host
	 * has no reason to instantiate it at startup — without this the servers a
	 * user added last session stay dead after every restart while the panel
	 * still lists them as enabled. That is the difference between "persisted"
	 * (F6.6) and "persisted, so it comes back".
	 *
	 * Failure is per-server and never throws: one dead command must not stop the
	 * others from mounting, and a dead one stays declared so the next start or
	 * an explicit toggle can retry it. Results are returned for diagnostics.
	 *
	 * @returns {Promise<Array<{serverName: string, mounted: boolean, error: string|null}>>}
	 */
	async function restoreDeclared() {
		return await opQueue.run(async () => {
			const outcomes = []
			if (disposed) return outcomes
			for (const declaration of readDeclaredSafe()) {
				if (disposed) break
				const serverName = text(declaration.serverName)
				if (serverName === '') continue
				if (declaration.enabled === false) continue
				if (mounts.has(serverName)) continue
				// A serverName already taken by an outer row cannot also be mounted
				// here: the client reserves the namespace per scope, so the attempt
				// would only fail loudly. Report it instead.
				const taken = toolsFor(serverName).tools.length > 0
				if (taken) {
					outcomes.push({ serverName, mounted: false, error: 'a server with this name is already registered' })
					continue
				}
				const { config, error } = normalizeConfig(declaration.config, declaration.config)
				if (config === null) {
					outcomes.push({ serverName, mounted: false, error })
					continue
				}
				const mounted = await mount(serverName, config)
				outcomes.push({ serverName, mounted: mounted.ok, error: mounted.error })
			}
			return outcomes
		})
	}

	// `normalizeConfig` is returned as well so a host module can pre-validate a
	// form submission without duplicating the schema rules.
	return { describe, apply, applyBatch, refresh, dispose, restoreDeclared, normalizeConfig }
}

export default createMcpManager
