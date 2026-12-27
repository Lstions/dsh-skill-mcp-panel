/** i18n source checks: parity, placeholders, referenced keys, copy-doc count. */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { en, zh, UI_EN, UI_ZH, cardEn, cardZh } from '../src/client/i18n/index.js'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const results = []
const check = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  results.push({ label, ok })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : `\n      expected ${JSON.stringify(expected)}\n      actual   ${JSON.stringify(actual)}`}`)
}
const sameSet = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())
const placeholders = (value) => [...String(value).matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]).sort()

check('page en/zh key sets are equal', sameSet(Object.keys(UI_EN), Object.keys(UI_ZH)), true)
check('card en/zh key sets are equal', sameSet(Object.keys(cardEn), Object.keys(cardZh)), true)
check('page dictionaries have no overlap with card dictionaries', Object.keys(UI_EN).filter((k) => cardEn[k] !== undefined), [])
check('page zh has no empty values', Object.values(UI_ZH).every((v) => typeof v === 'string' && v.trim() !== ''), true)
check('page en has no empty values', Object.values(UI_EN).every((v) => typeof v === 'string' && v.trim() !== ''), true)
check('page en/zh placeholder sets match per key', Object.keys(UI_EN).filter((k) => JSON.stringify(placeholders(UI_EN[k])) !== JSON.stringify(placeholders(UI_ZH[k]))), [])
check('card en/zh placeholder sets match per key', Object.keys(cardEn).filter((k) => JSON.stringify(placeholders(cardEn[k])) !== JSON.stringify(placeholders(cardZh[k]))), [])
check('merged dictionary is a superset of the page table', Object.keys(UI_EN).every((k) => typeof en[k] === 'string' && typeof zh[k] === 'string'), true)
check('legacy card keys remain registered', typeof en.save === 'string' && typeof zh.save === 'string', true)
check('new UI keys are present in both languages', ['mcp.expand', 'mcp.collapse', 'skills.subnav.label', 'config.fallbackHint', 'error.loadTitle', 'mcp.status.disconnected', 'mcp.tools.showing', 'page.crash', 'conflicts.action.reorder', 'mcp.error.providerUnwritable', 'mcp.error.mcpClientUnavailable', 'mcp.error.configInvalid', 'mcp.error.templateInvalid', 'mcp.error.importUnnamed'].every((k) => typeof UI_EN[k] === 'string' && typeof UI_ZH[k] === 'string'), true)

const newKeys = [
  'settings.trigger', 'settings.backToSkills', 'skills.subnav.conflicts', 'skills.selectAll', 'skills.selectRow',
  'skills.option.count', 'skills.bulk.resultPartialEnabled', 'skills.bulk.resultIneffective', 'skills.bulk.resultPartialIneffective',
  'skills.toggle.cancelDisable', 'skills.uneffectiveNotice', 'skills.undoFailed', 'bulk.confirm.title', 'bulk.confirm.note',
  'conflicts.useThis', 'conflicts.preview.title', 'conflicts.clearSearch', 'sources.save', 'sources.serverChanged',
  'health.ok', 'health.unreadable', 'skills.filterStatus.ineffectiveAria', 'skills.copyNameAction', 'sources.removeShort',
]
check('new skills-page keys exist in both languages', newKeys.filter((key) => typeof UI_EN[key] !== 'string' || typeof UI_ZH[key] !== 'string'), [])
check('new skills-page keys have matching placeholders', newKeys.filter((key) => JSON.stringify(placeholders(UI_EN[key])) !== JSON.stringify(placeholders(UI_ZH[key]))), [])
check('bulk result keys keep the agreed parameter names', ['skills.bulk.resultOk', 'skills.bulk.resultEnabled'].filter((key) => !UI_EN[key].includes('{count}')).concat(['skills.bulk.resultPartial', 'skills.bulk.resultPartialEnabled', 'skills.bulk.resultPartialIneffective'].filter((key) => UI_EN[key].includes('{count}'))), [])

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)])
const files = walk(join(root, 'src', 'client')).filter((file) => file.endsWith('.js') && !file.includes('/i18n/'))
const tKeys = new Set()
const literalKeys = new Map()
for (const file of files) {
  const text = readFileSync(file, 'utf8')
  for (const match of text.matchAll(/\bt\(\s*['"]([^'"]+)['"]/g)) tKeys.add(match[1])
  for (const match of text.matchAll(/['"]([a-z][A-Za-z0-9]*(?:\.[A-Za-z0-9_]+)+)['"]/g)) {
    if (!literalKeys.has(match[1])) literalKeys.set(match[1], file.replace(root + '/', ''))
  }
}
const missingT = [...tKeys].filter((key) => en[key] === undefined)
check('every literal t() key exists in the merged dictionary', missingT, [])
const allowedNonKeys = new Set(['plugins.detail.section', 'settings.plugins.tab', 'plugins.tab', 'sidebar.panellist', 'skn.ui.v1', 'skill.toggle', 'skill.bulk'])
const unknownLiterals = [...literalKeys.keys()].filter((key) => en[key] === undefined && !allowedNonKeys.has(key))
check('no source literal key is missing from the dictionary', unknownLiterals, [])

const copy = readFileSync(join(root, 'docs', 'copy-zh-en.md'), 'utf8')
const fence = copy.slice(copy.indexOf('## 计数校验'))
const listed = [...fence.matchAll(/^[a-z][A-Za-z0-9_.]*(?:, [a-z][A-Za-z0-9_.]*)*,?$/gm)].flatMap((line) => line[0].replace(/,$/, '').split(', ')).filter((key) => key !== '')
check('copy doc key list equals UI_EN keys', sameSet(listed, Object.keys(UI_EN)), true)
check('copy doc states the real page-key count', /各 \*\*(\d+)\*\* 个键/.exec(copy)?.[1], String(Object.keys(UI_EN).length))
check('copy doc has no stale 139 count', copy.includes('**139**'), false)

const failed = results.filter((entry) => entry.ok !== true)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
if (failed.length > 0) { console.log('FAILED:\n' + failed.map((e) => '  - ' + e.label).join('\n')); process.exit(1) }
