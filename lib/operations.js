/**
 * Apply-operation handlers for skill toggles and baseline configuration.
 * MCP operations are owned by lib/mcp-manager.js and dispatched from here.
 *
 * Every detail string, status and refusal wording is preserved verbatim from
 * the pre-split index.js; structured detailCode/detailParams are additive
 * optional fields (never replacing detail).
 *
 * @module @lstions/dsh-skill-mcp-panel/operations
 */

import { OP, STATUS } from './contract.js'
import { Config, normaliseRoots, resolveConfig } from './config.js'
import { refusal } from './http.js'
import {
  describeVerdict,
  planToggle,
  readCatalog,
  verifyDisabled,
  verifyEnabled,
} from './toggle.js'

/** Operation kinds handled by the MCP manager. */
const MCP_KINDS = new Set([
  OP.MCP_TOGGLE,
  OP.MCP_REREGISTER,
  OP.MCP_CONFIGURE,
  OP.MCP_ADD,
  OP.MCP_PREVIEW,
  OP.MCP_IMPORT,
  OP.MCP_REMOVE,
])

/** Attach optional structured reason fields without touching existing fields. */
function coded(result, detailCode, detailParams) {
  if (detailCode !== undefined) result.detailCode = detailCode
  if (detailParams !== undefined && Object.keys(detailParams).length > 0) result.detailParams = detailParams
  return result
}

/**
 * @param {object} deps
 * @param {object} deps.ctx - Cordis context.
 * @param {object} deps.configStore - ConfigStore.
 * @param {object} deps.state - state builder (markChanged/readRevision).
 * @param {object} deps.baseConfig - resolved base config (known field check).
 * @param {() => boolean} deps.isWritable
 * @param {(ops: object[]) => Promise<void>} deps.writeSettings
 * @param {() => void} deps.settleConfigChanges
 * @param {() => object|undefined} deps.getMcpManager
 * @returns {{ applyOps: Function, applySkillToggle: Function, applySkillBulk: Function, applyConfigSet: Function, applyConfigUnset: Function }}
 */
export function createApplyOperations(deps) {
  const { ctx, configStore, state, baseConfig, isWritable, writeSettings, settleConfigChanges, getMcpManager } = deps
  const readDisabled = () => configStore.disabled()
  const providerName = () => configStore.discovery().providerName

  /** Read back one name and describe whether a disable really took effect. */
  async function verifyOne(name, enabled) {
    if (enabled) {
      const catalog = await readCatalog(ctx, undefined)
      return verifyEnabled({ catalog, name, providerName: providerName() })
    }
    const verdicts = await verifyDisabled({
      ctx,
      names: [name],
      providerName: providerName(),
    })
    return verdicts.get(name) ?? { effective: false, shadowedBy: 'another-provider', provider: null, present: false }
  }

  /** Apply one skill enable/disable operation, verifying the outcome by read-back. */
  async function applySkillToggle(op) {
    const kind = OP.SKILL_TOGGLE
    const name = typeof op?.name === 'string' && op.name !== ''
      ? op.name
      : typeof op?.target === 'string' && op.target !== '' ? op.target : undefined
    if (name === undefined) {
      return coded(refusal(kind, 'Refused: "name" must be a non-empty skill name.'), 'generic')
    }
    if (typeof op?.enabled !== 'boolean') {
      return coded(refusal(kind, `Refused: "enabled" must be true or false for "${name}".`, name), 'generic')
    }
    if (!isWritable()) {
      return coded(
        refusal(kind, 'Refused: no writable settings provider is present, so a toggle could not be persisted.', name),
        'provider-unwritable',
        { name },
      )
    }

    const plan = planToggle(readDisabled(), name, op.enabled)
    if (!plan.changed) {
      const verdict = await verifyOne(name, op.enabled)
      return {
        kind,
        ok: true,
        status: STATUS.UNCHANGED,
        detail: describeVerdict(name, op.enabled, verdict, false),
        target: name,
      }
    }

    await writeSettings([plan.op])
    // Drop the registry cache BEFORE reading back, or the verdict is computed
    // from the catalog that still contains the skill we just switched off.
    settleConfigChanges()
    const verdict = await verifyOne(name, op.enabled)
    const achieved = op.enabled ? verdict.ok === true : verdict.effective === true
    return {
      kind,
      ok: achieved,
      status: STATUS.APPLIED,
      detail: describeVerdict(name, op.enabled, verdict, true),
      target: name,
    }
  }

  /** Apply a bulk skill operation as ONE settings write (F3.5). */
  async function applySkillBulk(op) {
    const rows = []
    if (Array.isArray(op?.skills)) {
      for (const item of op.skills) {
        if (item !== null && typeof item === 'object' && typeof item.name === 'string') {
          rows.push({ name: item.name, enabled: item.enabled === true })
        }
      }
    } else if (Array.isArray(op?.names)) {
      for (const item of op.names) {
        if (typeof item === 'string' && item !== '') rows.push({ name: item, enabled: op.enabled === true })
      }
    }
    if (rows.length === 0) {
      return [coded(refusal(OP.SKILL_BULK, 'Refused: supply "skills" ([{name, enabled}]) or "names" with "enabled".'), 'generic')]
    }
    if (!isWritable()) {
      return rows.map((row) => coded(
        refusal(OP.SKILL_BULK, 'Refused: no writable settings provider is present, so toggles could not be persisted.', row.name),
        'provider-unwritable',
        { name: row.name },
      ))
    }

    const disabled = readDisabled()
    const plans = []
    const results = []
    for (const row of rows) {
      const plan = planToggle(disabled, row.name, row.enabled)
      if (!plan.changed) {
        results.push({ row, plan, skipped: true })
        continue
      }
      plans.push(plan.op)
      results.push({ row, plan, skipped: false })
    }

    if (plans.length > 0) {
      await writeSettings(plans)
      settleConfigChanges()
    }

    const hostCatalog = await readCatalog(ctx, undefined)
    const disableNames = results.filter((entry) => entry.row.enabled === false).map((entry) => entry.row.name)
    const verdicts = disableNames.length > 0
      ? await verifyDisabled({ ctx, names: disableNames, providerName: providerName(), hostCatalog })
      : new Map()

    return results.map(({ row, skipped }) => {
      const verdict = row.enabled
        ? verifyEnabled({ catalog: hostCatalog, name: row.name, providerName: providerName() })
        : verdicts.get(row.name) ?? { effective: false, shadowedBy: null, provider: null, present: false }
      const achieved = row.enabled ? verdict.ok === true : verdict.effective === true
      return {
        kind: OP.SKILL_BULK,
        ok: skipped ? true : achieved,
        status: skipped ? STATUS.UNCHANGED : STATUS.APPLIED,
        detail: describeVerdict(row.name, row.enabled, verdict, !skipped),
        target: row.name,
      }
    })
  }

  /** Current full config view used by config.set validation/comparison. */
  function currentFullConfig() {
    return { ...configStore.full(), roots: configStore.discovery().roots }
  }

  /** Validate and persist one baseline configuration field (F7). */
  async function applyConfigSet(op) {
    const kind = OP.CONFIG_SET
    const key = Array.isArray(op?.path) ? op.path[0] : op?.key
    const value = op?.value
    if (typeof key !== 'string' || key === '') {
      return coded(refusal(kind, 'Refused: "path" or "key" must name a configuration field.'), 'config-invalid')
    }
    if (key === 'skills' || key === 'mcpServers') {
      return coded(
        refusal(kind, `Refused: "${key}" is managed through its own operations, not config.set.`, key),
        'config-invalid',
        { field: key },
      )
    }
    if (!Object.hasOwn(Config.dict ?? {}, key) && !(key in (baseConfig ?? {}))) {
      return coded(
        refusal(kind, `Refused: "${key}" is not a configurable field.`, key),
        'config-invalid',
        { field: key },
      )
    }
    if (!isWritable()) {
      return coded(
        refusal(kind, 'Refused: no writable settings provider is present.', key),
        'provider-unwritable',
        { field: key },
      )
    }

    let candidate
    try {
      candidate = resolveConfig({ ...currentFullConfig(), [key]: value })
    } catch (error) {
      return coded(refusal(kind, `Refused: ${String(error.message ?? error)}`, key), 'config-invalid', { field: key })
    }
    if (key === 'roots') candidate = { ...candidate, roots: normaliseRoots(candidate.roots) }
    if (JSON.stringify(candidate[key]) === JSON.stringify(currentFullConfig()[key])) {
      return { kind, ok: true, status: STATUS.UNCHANGED, detail: `"${key}" already has that value.`, target: key }
    }

    await writeSettings([{ op: 'set', path: [key], value: key === 'roots' ? candidate.roots : candidate[key] }])
    settleConfigChanges()
    return { kind, ok: true, status: STATUS.APPLIED, detail: `"${key}" is now in force; discovery re-reads it immediately.`, target: key }
  }

  /** Remove a baseline override so the row default applies again. */
  async function applyConfigUnset(op) {
    const kind = OP.CONFIG_UNSET
    const key = Array.isArray(op?.path) ? op.path[0] : op?.key
    if (typeof key !== 'string' || key === '') {
      return coded(refusal(kind, 'Refused: "path" or "key" must name a configuration field.'), 'config-invalid')
    }
    if (key === 'skills' || key === 'mcpServers') {
      return coded(
        refusal(kind, `Refused: "${key}" is managed through its own operations.`, key),
        'config-invalid',
        { field: key },
      )
    }
    if (!isWritable()) {
      return coded(
        refusal(kind, 'Refused: no writable settings provider is present.', key),
        'provider-unwritable',
        { field: key },
      )
    }
    await writeSettings([{ op: 'unset', path: [key] }])
    settleConfigChanges()
    return { kind, ok: true, status: STATUS.APPLIED, detail: `"${key}" was reset to the row default.`, target: key }
  }

  /**
   * Apply a batch of operations, one result each, in order.
   * @param {object[]} ops
   * @param {{ revision?: number }} [meta]
   * @returns {Promise<object[]>}
   */
  async function applyOps(ops, meta) {
    void meta
    const results = []
    for (const op of Array.isArray(ops) ? ops : []) {
      const kind = op?.kind
      try {
        if (kind === OP.SKILL_TOGGLE) {
          results.push(await applySkillToggle(op))
        } else if (kind === OP.SKILL_BULK) {
          results.push(...await applySkillBulk(op))
        } else if (kind === OP.CONFIG_SET) {
          results.push(await applyConfigSet(op))
        } else if (kind === OP.CONFIG_UNSET) {
          results.push(await applyConfigUnset(op))
        } else if (MCP_KINDS.has(kind)) {
          const mcpManager = getMcpManager()
          if (mcpManager === undefined) {
            results.push(coded(refusal(kind, 'Refused: the MCP manager is unavailable in this host.'), 'generic'))
          } else {
            const outcome = await mcpManager.apply(op)
            if (Array.isArray(outcome)) results.push(...outcome)
            else results.push(outcome)
          }
        } else {
          results.push(coded(refusal(kind, `Unknown operation kind ${JSON.stringify(kind)}.`), 'generic'))
        }
      } catch (error) {
        results.push(coded(
          refusal(kind, `The operation failed: ${String(error.message ?? error)}`, op?.name ?? op?.target),
          'generic',
        ))
      }
    }
    return results
  }

  return { applyOps, applySkillToggle, applySkillBulk, applyConfigSet, applyConfigUnset }
}
