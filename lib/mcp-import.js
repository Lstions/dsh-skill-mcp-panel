/**
 * Paste/import parsing for MCP server documents (Claude Desktop / VS Code /
 * bare maps / a single raw server object). Pure functions; never throws.
 *
 * @module @lstions/dsh-skill-mcp-panel/mcp/import
 */

import { COMMON_KEYS, SERVER_NAME_PATTERN, normalizeConfig, text } from './mcp-format.js'

/**
 * Wrapper keys a pasted document may use around its server map.
 *
 * `mcpServers` is the Claude Desktop / Claude Code / Cursor spelling and
 * `servers` is the VS Code `.vscode/mcp.json` one. Both are accepted because
 * the failure mode of guessing wrong is a document that looks valid to its
 * author and yields "no servers were found" here.
 */
const IMPORT_WRAPPERS = Object.freeze(['mcpServers', 'servers'])

/**
 * Transport names accepted from a pasted document, lower-cased.
 *
 * The MCP client schema accepts exactly `stdio` and `streamable-http`; the other
 * spellings are what clients in the wild write (`http` in Claude Code and VS
 * Code). `sse` is deliberately ABSENT: the client has no SSE transport, and
 * mapping it onto streamable-http would promise a connection that cannot be
 * established.
 */
const TRANSPORT_ALIASES = Object.freeze({
	stdio: 'stdio',
	http: 'streamable-http',
	'streamable-http': 'streamable-http',
	streamablehttp: 'streamable-http',
	'streamable_http': 'streamable-http'
})

/**
 * Coerce one pasted dictionary (`env` / `headers`) to `Record<string, string>`.
 *
 * Scalar values are stringified because hand-written JSON often carries a
 * number (a port) where the schema wants a string; a null, array, or nested
 * object is REFUSED rather than silently dropped, because dropping an
 * environment variable changes what the server runs with.
 *
 * @param {unknown} value - the submitted dictionary, or undefined.
 * @param {string} where - dotted path used in the error message.
 * @returns {{dict: object|null, error: string|null}}
 */
function importStringDict(value, where) {
	if (value === undefined || value === null) return { dict: {}, error: null }
	if (typeof value !== 'object' || Array.isArray(value)) {
		return { dict: null, error: `${where} must be an object of string values` }
	}
	const dict = {}
	for (const [key, item] of Object.entries(value)) {
		if (typeof item === 'string') dict[key] = item
		else if (typeof item === 'number' || typeof item === 'boolean') dict[key] = String(item)
		else return { dict: null, error: `${where}.${key} must be a string` }
	}
	return { dict, error: null }
}

/**
 * Read one server entry of a pasted document.
 *
 * The accepted shape is the one every MCP client shares: `command`/`args`/
 * `env`/`cwd` for stdio, `url`/`headers` for a remote server, plus an optional
 * `type` (or `transport`) discriminator. Unknown keys are ignored — clients add
 * their own (`alwaysAllow`, `autoApprove`, `inputs`), and refusing them would
 * reject documents that are valid everywhere else.
 *
 * A NAME PROBLEM IS NOT A PARSE FAILURE. The name is exactly what the review
 * step lets the user fix, so an invalid key still yields its normalised
 * configuration plus a `nameError`; only the connection fields themselves can
 * leave `config` null. That distinction is what makes "paste a raw server
 * object, then name it" work instead of failing as malformed.
 *
 * @param {string|null} serverName - the map key, or null for a nameless raw entry.
 * @param {unknown} entry - the entry's value.
 * @returns {{serverName: string|null, config: object|null, enabled: boolean, nameError: string|null, configError: string|null}}
 */
function parseImportedEntry(serverName, entry) {
	const label = serverName === null ? 'this entry' : `"${serverName}"`
	if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
		return {
			serverName,
			config: null,
			enabled: true,
			nameError: null,
			configError: `${label} must be an object describing that server`
		}
	}

	const declaredTransport = text(entry.type ?? entry.transport).toLowerCase()
	let transport
	let configError = null
	if (declaredTransport === '') {
		// No discriminator: infer from the fields the document actually carries,
		// which is what Claude Desktop and Cursor documents rely on.
		if (text(entry.url) !== '') transport = 'streamable-http'
		else if (text(entry.command) !== '') transport = 'stdio'
		else configError = `${label} has neither "command" (stdio) nor "url" (streamable-http)`
	} else if (declaredTransport === 'sse') {
		configError = `${label} asks for the "sse" transport, which this host does not support: use "streamable-http" or "stdio"`
	} else if (Object.prototype.hasOwnProperty.call(TRANSPORT_ALIASES, declaredTransport)) {
		transport = TRANSPORT_ALIASES[declaredTransport]
	} else {
		configError = `${label} declares the unsupported transport "${declaredTransport}"`
	}

	if (configError === null) {
		if (entry.args !== undefined && entry.args !== null && !Array.isArray(entry.args) && typeof entry.args !== 'string') {
			configError = `${label}.args must be an array of strings`
		} else if (Array.isArray(entry.args) && entry.args.some((item) => typeof item !== 'string')) {
			configError = `${label}.args must contain strings only`
		}
	}
	for (const key of ['enabled', 'disabled']) {
		if (configError === null && entry[key] !== undefined && typeof entry[key] !== 'boolean') {
			configError = `${label}.${key} must be a boolean`
		}
	}
	// `disabled` is the spelling some clients use; `enabled` wins when both are
	// present because it is the more explicit statement of intent.
	const enabled = entry.enabled !== undefined ? entry.enabled : entry.disabled !== true

	const env = importStringDict(entry.env, `${label}.env`)
	const headers = importStringDict(entry.headers, `${label}.headers`)
	if (configError === null && env.error !== null) configError = env.error
	if (configError === null && headers.error !== null) configError = headers.error

	let config = null
	if (configError === null) {
		const raw = { transport }
		if (transport === 'stdio') {
			raw.command = entry.command
			raw.args = entry.args
			raw.env = env.dict
			raw.cwd = entry.cwd
		} else {
			raw.url = entry.url
			raw.headers = headers.dict
		}
		for (const key of COMMON_KEYS) {
			if (entry[key] !== undefined) raw[key] = entry[key]
		}

		// `normalizeConfig` stays the single schema gate: the import path must
		// accept exactly what an equivalent form submission accepts, and one
		// validator means the two can never disagree about what is storable.
		const normalized = normalizeConfig(raw, {})
		config = normalized.config
		configError = normalized.error === null ? null : `${label} is invalid: ${normalized.error}`
	}

	const nameError =
		serverName !== null && !SERVER_NAME_PATTERN.test(serverName)
			? `"${serverName}" is not a valid serverName: it must match ${SERVER_NAME_PATTERN} (1-32 characters of A-Z, a-z, 0-9, "_" or "-")`
			: null
	return { serverName, config, enabled, nameError, configError }
}

/**
 * A parse result holding one document-level error.
 * @param {string} error
 * @returns {{entries: object[]}}
 */
function importFailure(error) {
	return {
		entries: [{ serverName: null, config: null, enabled: true, nameError: null, configError: error }]
	}
}

/**
 * Parse a pasted MCP configuration document.
 *
 * Accepted documents, in order of preference:
 *
 *     { "mcpServers": { "bing-search": { "command": "npx", "args": ["-y", "bing-cn-mcp"] } } }
 *     { "servers":     { … } }                       // VS Code .vscode/mcp.json
 *     { "bing-search": { … } }                       // the bare map, same result
 *     { "command": "npx", "args": [ … ] }            // ONE raw server, still unnamed
 *
 * The last form is what "copy the server object itself" produces. It parses to a
 * single entry with `serverName: null` so the review step can ask for a name,
 * instead of rejecting a paste the user copied verbatim.
 *
 * The function never throws: a document that cannot be used comes back as one
 * entry with a reason a human can act on, because the caller is a settings page
 * that must render the problem rather than crash on it.
 *
 * Entries are judged on their own, so one bad key does not discard the servers
 * the user actually wanted, and every entry yields exactly one preview row and
 * one import result downstream.
 *
 * @param {string|object} input - raw JSON text, or an already-parsed document.
 * @returns {{entries: Array<{serverName: string|null, config: object|null, enabled: boolean, nameError: string|null, configError: string|null}>}}
 *   `entries` preserves document order.
 */
export function parseMcpServers(input) {
	let document
	if (typeof input === 'string') {
		const source = input.replace(/^\uFEFF/, '').trim()
		if (source === '') return importFailure('the JSON text is empty')
		try {
			document = JSON.parse(source)
		} catch (error) {
			const reason = String(error?.message ?? error)
			// Two documents pasted one after another is a real paste (a user
			// collecting examples), and "unexpected character after JSON" does not
			// tell them what to do about it.
			const hint = /after JSON/i.test(reason)
				? ' — paste one document at a time, or merge the servers into a single "mcpServers" object'
				: ''
			return importFailure(`the text is not valid JSON: ${reason}${hint}`)
		}
	} else if (input !== null && typeof input === 'object') {
		document = input
	} else {
		return importFailure('no JSON document was supplied')
	}
	if (Array.isArray(document)) return importFailure('the document must be an object keyed by server name, not an array')

	let map = document
	for (const wrapper of IMPORT_WRAPPERS) {
		if (!Object.prototype.hasOwnProperty.call(document, wrapper)) continue
		const value = document[wrapper]
		if (value === null || typeof value !== 'object' || Array.isArray(value)) {
			return importFailure(`"${wrapper}" must be an object keyed by server name`)
		}
		map = value
		break
	}
	// A single server object pasted without its name: still importable, but the
	// name has to come from the caller — the page asks for it, and the headless
	// import path refuses it with that instruction.
	if (typeof map.command === 'string' || typeof map.url === 'string') {
		return { entries: [parseImportedEntry(null, map)] }
	}

	const pairs = Object.entries(map)
	if (pairs.length === 0) return importFailure('no servers were found in the document')
	return { entries: pairs.map(([serverName, entry]) => parseImportedEntry(serverName, entry)) }
}
