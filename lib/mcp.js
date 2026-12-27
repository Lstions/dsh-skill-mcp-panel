/**
 * @lstions/dsh-skill-mcp-panel — MCP management public module.
 *
 * The implementation is split across mcp/format.js (pure validation/masking
 * helpers), mcp/import.js (pasted-document parsing) and mcp/manager.js (owned
 * declarations, live mounts and operations). This file is the stable facade:
 * every export the host/test harnesses imported before is re-exported here.
 *
 * @module @lstions/dsh-skill-mcp-panel/mcp
 */

export {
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
} from './mcp-format.js'
export { parseMcpServers } from './mcp-import.js'
export { createMcpManager } from './mcp-manager.js'
export { default } from './mcp-manager.js'
