/**
 * Pure MCP configuration/format helpers: validation, secret masking, URL
 * redaction, command pre-flight and cause-chain formatting. No Cordis context
 * or connection lifecycle lives here (manager.js owns that).
 *
 * @module @lstions/dsh-skill-mcp-panel/mcp/format
 */

import { accessSync, constants as fsConstants, statSync } from 'node:fs'
import { delimiter, isAbsolute, join } from 'node:path'
import {
  hasCredentialTemplate,
  SECRET_KEY_PATTERN,
  SECRET_MASK,
  STATUS,
  templateSyntaxError,
  unmaskDict,
} from './contract.js'
import { maskDeep } from './mask.js'

/**
 * Module specifier of the MCP client bridge, as it appears in composition rows
 * and in the Loader's `options.name`.
 */
export const MCP_CLIENT_MODULE = '@deepseek-ai/dsh-mcp-client'

/** Valid `serverName`, matching the MCP client's own schema exactly. */
export const SERVER_NAME_PATTERN = /^[A-Za-z0-9_-]{1,32}$/

/** Transport kinds this module understands. */
export const TRANSPORTS = Object.freeze(['stdio', 'streamable-http'])

/**
 * Keys of the per-transport connection options, used to build the `config`
 * object handed to the MCP client and to mask secrets on the way out.
 */
const STDIO_KEYS = Object.freeze(['command', 'args', 'env', 'cwd'])
const HTTP_KEYS = Object.freeze(['url', 'headers'])
/** Options shared by both transports. */
export const COMMON_KEYS = Object.freeze(['toolCallTimeoutMs', 'failOnStartupError', 'expandTemplates', 'reconnect'])

/** Fiber states mirrored from Cordis, so `phase` never depends on internals. */
export const FIBER_PHASE = Object.freeze({
	0: 'pending',
	1: 'loading',
	2: 'active',
	3: 'failed',
	4: null,
	5: 'unloading'
})

/**
 * Build an `ApplyResult` (see `contract.js`).
 * @param {string} kind - the requested {@link OP}.
 * @param {string} status - one of `STATUS`.
 * @param {string} detail - human-readable outcome.
 * @param {string} [target] - name or row id the operation addressed.
 * @returns {object} an ApplyResult.
 */
export function result(kind, status, detail, target) {
	const out = { kind, ok: status === STATUS.APPLIED || status === STATUS.UNCHANGED, status, detail }
	if (target !== undefined) out.target = target
	return out
}

/** Coerce a possibly-absent value to a trimmed string, or `''`. */
export function text(value) {
	return typeof value === 'string' ? value.trim() : value === undefined || value === null ? '' : String(value).trim()
}

/** Upper bound on a user note, so one paste cannot fill the settings document. */
export const NOTE_MAX_LENGTH = 200

/**
 * Normalise the optional human note stored beside a server.
 *
 * The note is management metadata, not connection data: it never reaches the MCP
 * client, and it is what lets a list of similarly named servers (several
 * `npx` entries, say) stay distinguishable. Absent means "no note", which is
 * different from a note that was cleared — both are stored as `''`.
 *
 * @param {unknown} value - the submitted note.
 * @returns {{note: string, error: string|null}}
 */
export function normalizeNote(value) {
	if (value === undefined || value === null) return { note: '', error: null }
	if (typeof value !== 'string') return { note: '', error: 'a note must be a string' }
	const note = value.trim()
	if (note.length > NOTE_MAX_LENGTH) {
		return { note: '', error: `a note may be at most ${NOTE_MAX_LENGTH} characters` }
	}
	return { note, error: null }
}

/**
 * Resolve an executable the way the host will when it spawns the MCP server.
 *
 * THE FAILURE THIS PREVENTS: a server whose command does not exist is persisted
 * first and only fails when the client tries to spawn it, leaving the panel with
 * a row that can never produce tools ("saved, takes effect after restart" and no
 * tools, forever). The spawn uses THIS process's PATH — the same PATH the MCP
 * client has, because it spawns from the host — so resolving here is the honest
 * pre-flight.
 *
 * @param {string} command - the configured command: a bare name or a path.
 * @param {NodeJS.ProcessEnv} [env] - environment whose PATH/PATHEXT to use.
 * @returns {{path: string|null, error: string|null}}
 */
export function resolveCommand(command, env = process.env) {
	const raw = text(command)
	if (raw === '') return { path: null, error: 'command is empty' }
	const windows = process.platform === 'win32'
	const hasSeparator = raw.includes('/') || (windows && raw.includes('\\'))
	const extensions = windows
		? (env.PATHEXT ?? '.COM;.EXE;.BAT;.CMD').split(';').filter((entry) => entry !== '')
		: ['']
	const candidates = []
	if (hasSeparator || isAbsolute(raw)) {
		candidates.push(raw)
	} else {
		// Windows setups may expose PATH as `Path`; both are consulted before giving up.
		for (const dir of (env.PATH ?? env.Path ?? '').split(delimiter)) {
			if (dir === '') continue
			for (const extension of extensions) candidates.push(join(dir, raw + extension))
		}
	}
	for (const candidate of candidates) {
		try {
			if (!statSync(candidate).isFile()) continue
			accessSync(candidate, fsConstants.X_OK)
			return { path: candidate, error: null }
		} catch {}
	}
	return {
		path: null,
		error: hasSeparator || isAbsolute(raw)
			? 'command "' + raw + '" does not exist or is not executable'
			: 'command "' + raw + '" was not found on PATH'
	}
}

/**
 * Flatten an error and its `cause` chain into one actionable sentence.
 *
 * The MCP client wraps the real failure ("initial connection or tool
 * synchronization failed") and keeps the reason in `cause`: a spawn ENOENT, a
 * package download error, a handshake timeout. Reporting only the wrapper told
 * the user nothing about why their server had no tools, so the chain is walked
 * (bounded, cycle-safe) and joined.
 *
 * @param {unknown} error - a thrown value.
 * @returns {string} every distinct message, outermost first.
 */
export function describeFailure(error) {
	const messages = []
	const seen = new Set()
	const add = (value) => {
		if (value === null || value === undefined) return
		const message = typeof value?.message === 'string' ? value.message.trim() : String(value).trim()
		if (message !== '' && !seen.has(message)) {
			seen.add(message)
			messages.push(message)
		}
		if (Array.isArray(value?.errors)) for (const inner of value.errors) add(inner)
	}
	let current = error
	for (let depth = 0; depth < 4 && current !== null && current !== undefined; depth += 1) {
		add(current)
		current = current?.cause
	}
	return messages.join(': ') || 'unknown error'
}

/**
 * Normalise one submitted connection config into the exact shape the MCP client
 * schema accepts, dropping unknown keys so a stray UI field can never make the
 * mount fail validation.
 *
 * Secrets are reconciled against `current` here: `unmaskDict` restores any value
 * the browser echoed back as {@link SECRET_MASK} from the live configuration, so
 * saving a form the user never touched cannot overwrite a real token with the
 * mask.
 *
 * @param {object} raw - submitted config, secrets possibly masked.
 * @param {object} [current] - the live config holding real values.
 * @returns {{config: object, error: string|null}} the normalised config or a reason.
 */
export function normalizeConfig(raw, current = {}) {
	const source = raw !== null && typeof raw === 'object' ? raw : {}
	const transport = text(source.transport)
	if (!TRANSPORTS.includes(transport)) {
		return { config: null, error: `transport must be one of ${TRANSPORTS.join(', ')}` }
	}
	const config = { transport }

	if (transport === 'stdio') {
		const command = text(source.command)
		if (command === '') return { config: null, error: 'command is required for a stdio server' }
		config.command = command
		const args = Array.isArray(source.args)
			? source.args.filter((item) => typeof item === 'string')
			: typeof source.args === 'string' && source.args.trim() !== ''
				? [source.args.trim()]
				: []
		config.args = args
		const env = unmaskDict(source.env, current?.env)
		config.env = {}
		for (const [key, value] of Object.entries(env)) {
			if (typeof value === 'string') config.env[key] = value
		}
		config.cwd = text(source.cwd)
	} else {
		const url = text(source.url)
		if (url === '') return { config: null, error: 'url is required for a streamable-http server' }
		try {
			new URL(url)
		} catch {
			return { config: null, error: `url is not a valid absolute URL: ${url}` }
		}
		// The browser is shown a redacted URL (userinfo dropped, secret query
		// values masked). If it echoes that redacted form back unchanged, keep the
		// stored URL — otherwise "edit the note" would silently drop credentials
		// the user never touched.
		const currentUrl = text(current?.url)
		config.url = currentUrl !== '' && url === redactUrl(currentUrl) ? currentUrl : url
		const headers = unmaskDict(source.headers, current?.headers)
		config.headers = {}
		for (const [key, value] of Object.entries(headers)) {
			if (typeof value === 'string') config.headers[key] = value
		}
	}

	for (const key of COMMON_KEYS) {
		const value = source[key]
		if (value === undefined || value === null) continue
		if (key === 'toolCallTimeoutMs') {
			const ms = Number(value)
			if (!Number.isFinite(ms) || ms <= 0) return { config: null, error: 'toolCallTimeoutMs must be a positive number' }
			config.toolCallTimeoutMs = ms
		} else if (key === 'failOnStartupError') {
			config.failOnStartupError = Boolean(value)
		} else if (key === 'expandTemplates') {
			config.expandTemplates = Boolean(value)
		} else if (value !== null && typeof value === 'object') {
			config.reconnect = value
		}
	}

	// A credential template only works when the client expands it; asking the
	// user to set a second flag would be a trap (the literal token would be sent
	// to the server as the header value). Any well-formed token turns expansion
	// on by itself, and then every template occurrence must be a token — the same
	// rule the client enforces at mount time, checked before anything is saved.
	const templateStrings = configTemplateStrings(config)
	if (templateStrings.some((entry) => hasCredentialTemplate(entry.value))) config.expandTemplates = true
	if (config.expandTemplates === true) {
		for (const entry of templateStrings) {
			const error = templateSyntaxError(entry.value, entry.path)
			if (error !== null) return { config: null, error }
		}
	}
	return { config, error: null }
}

/**
 * Every transport string that can carry a credential template, with its
 * configuration path. Mirrors the MCP client's own list (it resolves exactly
 * these strings), so a token anywhere else is not silently ignored.
 *
 * @param {object} config - a normalised transport config.
 * @returns {Array<{path: string, value: string}>}
 */
export function configTemplateStrings(config) {
	if (config === null || typeof config !== 'object') return []
	const entries = []
	if (config.transport === 'stdio') {
		entries.push({ path: 'command', value: config.command ?? '' })
		for (const [index, arg] of (Array.isArray(config.args) ? config.args : []).entries()) {
			entries.push({ path: 'args[' + index + ']', value: arg })
		}
		entries.push({ path: 'cwd', value: config.cwd ?? '' })
		for (const [key, value] of Object.entries(config.env ?? {})) {
			entries.push({ path: 'env.' + key, value: String(value) })
		}
	} else {
		entries.push({ path: 'url', value: config.url ?? '' })
		for (const [key, value] of Object.entries(config.headers ?? {})) {
			entries.push({ path: 'headers.' + key, value: String(value) })
		}
	}
	return entries
}

/**
 * The display target of a server: the command line for stdio, the URL for HTTP.
 *
 * The URL form is redacted before display. A masked `config` still carries the
 * raw URL — masking covers the `headers` dictionary, not a URL a user pasted a
 * token into — so a credential embedded as userinfo or as a secret-looking query
 * parameter would otherwise leak through the one field the card shows verbatim.
 * A command line is shown as-is: it is the thing the user needs to read, and
 * `env` (where stdio secrets actually live) is masked separately.
 *
 * @param {object} config - a resolved server config.
 * @returns {string}
 */
export function describeTarget(config) {
	if (config?.transport === 'streamable-http') return redactUrl(text(config.url))
	const command = text(config?.command)
	if (command === '') return ''
	const args = Array.isArray(config?.args) ? config.args : []
	return [command, ...args].join(' ')
}

/**
 * Strip credentials and secret-looking query values from a URL for display.
 * An unparseable value is returned unchanged rather than hidden, so a
 * malformed URL stays visible as the problem it is.
 *
 * @param {string} value - the raw URL.
 * @returns {string} a display-safe URL.
 */
export function redactUrl(value) {
	if (value === '') return ''
	let url
	try {
		url = new URL(value)
	} catch {
		return value
	}
	if (url.username !== '' || url.password !== '') {
		url.username = ''
		url.password = ''
	}
	for (const key of [...url.searchParams.keys()]) {
		if (SECRET_KEY_PATTERN.test(key)) url.searchParams.set(key, SECRET_MASK)
	}
	return url.toString()
}

/**
 * For browser-facing rows: deep-mask the whole transport config (env/headers at
 * any depth, template references kept verbatim) and redact credentials out of
 * an HTTP URL (userinfo and secret-looking query parameters).
 *
 * @param {object} config - a stored or loader-row transport config.
 * @returns {object} a display/edit-safe copy.
 */
export function maskedConfigOf(config) {
  if (config === null || typeof config !== 'object') return config
  const masked = maskDeep(config)
  if (config.url !== undefined) masked.url = redactUrl(text(config.url))
  return masked
}
