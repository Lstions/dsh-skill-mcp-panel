// Shared helpers for the task-14 "skills workbench" E2E cases (PM spec AC-01..33).
// Anchors are the ones agreed with frontend-arch (spec §6.7 + message 2026-12-26).

export const NEW_UI_SECTIONS = [
  'AC-01..06 平铺清单/健康条/搜索/筛选/行详情',
  'AC-09..15 选择/全选/批量确认/部分失败/撤销',
  'AC-17..18 冲突视图/快捷修复',
  'AC-19..24 设置模式/健康检查/来源目录/失焦不写/入口',
  'AC-25..30 键盘/ARIA/响应式/主题/性能',
  'AC-C1..C14 双行工作台顶栏/告警弹层/窄屏筛选/上下文工具带',
]

export async function isNewSkillsUi(page) {
  return await page.evaluate(() => {
    const statusGroup = document.querySelector('[data-skn-status-group]') || document.querySelector('[data-skn-health]')
    return !!(document.querySelector('[data-skn-skills-table]')
      && statusGroup
      && document.querySelector('#skn-settings-trigger'))
  }).catch(() => false)
}

export function gapLegacy(t, sections) {
  for (const label of sections) {
    t.gap(label + ' — 新技能管理台 UI 未落地（旧 UI 仍为 legacy，task-14 实现中）', true, 'legacy UI detected; awaiting frontend-arch rebuild')
  }
}

export async function waitFor(fn, timeoutMs = 4000, interval = 120) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    let value
    try { value = await fn() } catch { value = undefined }
    if (value) return value
    await new Promise((resolve) => setTimeout(resolve, interval))
  }
  return undefined
}

export async function waitRows(root, expected, timeoutMs = 5000) {
  return await waitFor(async () => (await skRows(root).count()) === expected, timeoutMs)
}

export function skRows(root) {
  return root.locator('[data-skn-skills-table] [data-skn-skill]')
}

export async function rowNames(root) {
  return await skRows(root).evaluateAll((els) => els.map((el) => {
    const toggle = el.querySelector('[data-skn-skill-toggle]')
    const fromToggle = toggle && toggle.getAttribute('data-skn-skill-toggle')
    const fromAttr = el.getAttribute('data-skn-skill')
    if (fromToggle) return fromToggle
    if (fromAttr && fromAttr !== 'true') return fromAttr
    const nameEl = el.querySelector('button[id^="skn-skill-toggle-"], button')
    return (nameEl && (nameEl.textContent || '').trim()) || ''
  }))
}

export async function findRow(root, name) {
  const rows = skRows(root)
  const count = await rows.count()
  for (let i = 0; i < count; i += 1) {
    const row = rows.nth(i)
    const attr = await row.getAttribute('data-skn-skill')
    if (attr === name) return row
    const toggle = row.locator('[data-skn-skill-toggle]').first()
    if ((await toggle.count()) > 0) {
      const value = await toggle.getAttribute('data-skn-skill-toggle')
      if (value === name) return row
    }
    const btn = row.locator('button[id^="skn-skill-toggle-"]').first()
    if ((await btn.count()) > 0 && (await btn.innerText()).trim() === name) return row
  }
  return null
}

export function searchInput(root) {
  return root.locator('#skn-skills-search').first()
}

export function categorySelect(root) {
  return root.locator('[data-skn-filter-category]').first()
}

export function rootSelect(root) {
  return root.locator('[data-skn-filter-root]').first()
}

export function clearFiltersButton(root) {
  return root.locator('[data-skn-clear-filters]').first()
}

export function showMoreButton(root) {
  return root.locator('[data-skn-show-more]').first()
}

export function listFooter(root) {
  return root.locator('[data-skn-list-footer]').first()
}

export function selectAllCheckbox(root) {
  return root.locator('[data-skn-select-all]').first()
}

export function rowCheckbox(row) {
  return row.locator('input[type="checkbox"]:not([role="switch"])').first()
}

export function rowSwitch(row) {
  return row.locator('[role="switch"]').first()
}

export function bulkBar(root) {
  return root.locator('[data-skn-bulk]').first()
}

export function bulkConfirm(root) {
  return root.locator('[data-skn-confirm]').first()
}

export function bulkEnableButton(root) {
  return root.locator('[data-skn-bulk-enable]').first()
}

export function bulkDisableButton(root) {
  return root.locator('[data-skn-bulk-disable]').first()
}

export function bulkClearButton(root) {
  return root.locator('[data-skn-bulk-clear]').first()
}

export function bulkConfirmButton(root) {
  return root.locator('[data-skn-bulk-confirm]').first()
}

export function bulkCancelButton(root) {
  return root.locator('[data-skn-bulk-cancel]').first()
}

export function noticeBar(root) {
  return root.locator('[data-skn-notice]').first()
}

export function healthRadios(root) {
  return root.locator('[data-skn-status-group] [data-skn-status], [data-skn-health] [data-skn-status]')
}

export async function readHealth(root) {
  return await healthRadios(root).evaluateAll((els) => els.map((el) => ({
    key: el.getAttribute('data-skn-status'),
    text: (el.innerText || '').trim(),
    aria: el.getAttribute('aria-label'),
    role: el.getAttribute('role') || (el.closest('[role="radiogroup"]') ? 'radio' : el.tagName.toLowerCase()),
    checked: el.checked === true || el.getAttribute('aria-checked') === 'true',
    tabindex: el.getAttribute('tabindex'),
    disabled: el.getAttribute('aria-disabled') === 'true' || el.disabled === true,
  })))
}

export function parseCount(entry) {
  const source = String(entry.aria || entry.text || '')
  const match = source.match(/(\d+)/)
  return match ? Number(match[1]) : NaN
}

export function shortRoot(rootPath) {
  const parts = String(rootPath || '').split('/').filter(Boolean)
  return parts.slice(-2).join('/')
}

export function fieldsOf(skill) {
  return [skill.name, skill.description || '', skill.category || '', skill.root || '', skill.path || '', skill.provider || '', shortRoot(skill.root)].join('\n').toLowerCase()
}

export function stateMatches(state, query) {
  const tokens = String(query || '').toLowerCase().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return state.skills || []
  return (state.skills || []).filter((skill) => tokens.every((token) => fieldsOf(skill).includes(token)))
}

export function expectedCounts(state, filters = {}) {
  const { query = '', category = '', root = '' } = filters
  const base = stateMatches(state, query).filter((skill) => {
    if (category && (skill.category || '') !== category) return false
    if (root && skill.root !== root) return false
    return true
  })
  const enabled = base.filter((skill) => skill.enabled !== false).length
  const disabled = base.filter((skill) => skill.enabled === false && skill.effective !== false).length
  const ineffective = base.filter((skill) => skill.enabled === false && skill.effective === false).length
  return { all: base.length, enabled, disabled, ineffective }
}

export async function waitHealthCounts(root, expected, timeoutMs = 4000) {
  return await waitFor(async () => {
    const health = await readHealth(root)
    const map = {}
    for (const entry of health) map[entry.key] = parseCount(entry)
    return expected && Object.entries(expected).every(([key, value]) => map[key] === value) ? map : undefined
  }, timeoutMs)
}

export async function selectOptionContaining(select, text) {
  const options = await select.locator('option').evaluateAll((els) => els.map((el) => ({ value: el.value, text: (el.textContent || '').trim() })))
  const found = options.find((option) => option.text.includes(text))
  if (!found) return undefined
  await select.selectOption(found.value)
  return found
}

export function skillToggleButton(root, name) {
  return root.locator('[data-skn-skill-toggle="' + name + '"], #skn-skill-toggle-' + name).first()
}

export function settingsTrigger(root) {
  return root.locator('#skn-settings-trigger').first()
}

export function settingsBack(root) {
  return root.locator('#skn-settings-back').first()
}

export function confirmByAttr(scope, key) {
  return scope.locator('[data-skn-' + key + ']').first()
}

export async function applyResponseCount(session) {
  return session.diag.applyResponses.length
}

export function waitApply(page, status = 200, timeoutMs = 20000) {
  return page.waitForResponse((res) => res.url().includes('/skill-mcp-panel/apply')
    && res.request().method() === 'POST' && res.status() === status, { timeout: timeoutMs })
}

export function applyResultBody(body) {
  return body && Array.isArray(body.results) ? body.results : []
}

export async function filledDraftRowCount(root) {
  return await root.locator('[data-skn-source-row]').count()
}

export async function rawText(locator) {
  return await locator.innerText().catch(() => '')
}

// ── Chrome redesign (task-22, AC-C1..C14) helpers ─────────────────────────
export function chromeRoot(root) {
  return root.locator('[data-skn-chrome]').first()
}

export function navBand(root) {
  return root.locator('[data-skn-nav-band]').first()
}

export function toolBand(root) {
  return root.locator('[data-skn-tool-band]').first()
}

export function statusGroup(root) {
  return root.locator('[data-skn-status-group]').first()
}

export function alertButton(root) {
  return root.locator('[data-skn-alert-button]').first()
}

export function alertsPopover(root) {
  return root.locator('#skn-alerts-popover').first()
}

export function alertItems(root) {
  return root.locator('[data-skn-alert-item]')
}

export function filtersButton(root) {
  return root.locator('[data-skn-filters-button]').first()
}

export function filtersPanel(root) {
  return root.locator('[data-skn-filters-panel]').first()
}

export async function textOrEmpty(locator) {
  if ((await locator.count()) === 0) return ''
  return await rawText(locator)
}

export function noticeUndoButton(root) {
  const notice = noticeBar(root)
  return notice.locator('[data-skn-undo], button').filter({ hasText: /撤销|Undo/ }).first()
}

export function noticeDismissButton(root) {
  const notice = noticeBar(root)
  return notice.locator('[data-skn-notice-dismiss], button[aria-label*="关闭"], button[aria-label*="Dismiss" i], button[aria-label*="关闭通知"]').first()
}

export function refreshButton(root) {
  return root.getByRole('button', { name: /刷新|Refresh/ }).first()
}

export function quickFixButton(root, conflictName) {
  return root.locator('[data-skn-conflict="' + conflictName + '"] [data-skn-conflict-use]').first()
}

export function conflictCard(root, conflictName) {
  return root.locator('[data-skn-conflict="' + conflictName + '"]').first()
}

export function conflictPreview(root) {
  return root.locator('[data-skn-conflict-preview]').first()
}

export function subnavButton(root, key) {
  return root.locator('[data-skn-subnav-item="' + key + '"]').first()
}

export function healthPanel(root) {
  return root.locator('[data-skn-health-panel]').first()
}

export function settingsRoot(root) {
  return root.locator('[data-skn-settings]').first()
}

export function sourceRows(root) {
  return root.locator('[data-skn-sources] [data-skn-source-row]')
}

export function sourceAddInput(root) {
  return root.locator('#skn-source-add-input').first()
}

export function sourceAddButton(root) {
  return root.locator('[data-skn-source-add]').first()
}

export function sourcesSave(root) {
  return root.locator('[data-skn-sources-save]').first()
}

export function sourcesCancel(root) {
  return root.locator('[data-skn-sources-cancel]').first()
}

export function sourcesError(root) {
  return root.locator('[data-skn-sources-error]').first()
}

export function configField(root, key) {
  return root.locator('#skill-mcp-panel-page-' + key).first()
}

export function entryModeField(root) {
  return root.locator('#skill-mcp-panel-entry-mode').first()
}
