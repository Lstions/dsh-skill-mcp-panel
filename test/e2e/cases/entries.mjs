import { openEntry, rootInfo, shot, readState } from '../lib/harness.mjs'
import { isNewSkillsUi, readHealth, parseCount, expectedCounts } from '../lib/skills.mjs'

export const meta = {
  id: 'entries',
  title: 'Entry surfaces: sidebar panel, Plugins page tab, plugin detail section (titles, sr-only headings/subtitle, counts, header buttons, no entry card)',
  area: 'smoke',
  mode: 'sandbox',
  write: false,
}

function countRe(n) {
  return new RegExp('共\\s*' + n + '\\s*个技能|' + n + '\\s*skills')
}

async function countMatches(root, isNew, state, total) {
  if (!isNew) return countRe(total).test(await root.innerText())
  const health = await readHealth(root)
  const map = Object.fromEntries(health.map((entry) => [entry.key, parseCount(entry)]))
  return JSON.stringify(map) === JSON.stringify(expectedCounts(state))
}

export async function run(ctx) {
  const { page, session, t, outDir } = ctx
  const stateRes = await readState(session)
  t.eq('GET /skill-mcp-panel/state answers 200', stateRes.status, 200)
  const state = stateRes.body || {}
  const total = (state.skills || []).length

  for (const [surface, entry, shotName] of [['sidebar', 'sidebar', 'entry-01-sidebar-panel'], ['pluginsTab', 'pluginsTab', 'entry-02-plugins-tab'], ['detail', 'detail', 'entry-03-plugin-detail']]) {
    const root = await openEntry(page, entry)
    await page.waitForTimeout(500)
    const isNew = await isNewSkillsUi(page)
    const info = await rootInfo(root)
    t.ok(surface + ': renders the management page with exactly two tabs', info.tabs.length === 2, 'tabs=' + JSON.stringify(info.tabs) + ' headings=' + JSON.stringify(info.headings))
    t.ok(surface + ': shows the skill count derived from state', await countMatches(root, isNew, state, total), isNew ? '' : info.text.slice(0, 200))
    if (isNew) {
      const hasChrome = (await root.locator('[data-skn-chrome]').count()) === 1
      t.ok(surface + ': renders the workbench chrome header', hasChrome)
      const headingInfo = await root.evaluate((node) => {
        const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { w: r.width, h: r.height } }
        const visuallyHidden = (el) => {
          if (!el) return true
          const r = el.getBoundingClientRect()
          const cs = getComputedStyle(el)
          return (r.width <= 2 || r.height <= 2) || String(el.className || '').includes('srOnly') || cs.clip === 'rect(0px, 0px, 0px, 0px)'
        }
        const h1s = [...node.querySelectorAll('h1')].map((el) => ({
          text: (el.textContent || '').trim(),
          cls: String(el.className || ''),
          hidden: visuallyHidden(el),
          box: box(el),
        }))
        const subtitle = node.querySelector('#skn-page-subtitle')
        const visibleHeadings = [...node.querySelectorAll('h1, h2')].filter((el) => !visuallyHidden(el)).map((el) => ({ tag: el.tagName, text: (el.textContent || '').trim().slice(0, 60) }))
        return {
          h1s,
          subtitle: subtitle ? { text: (subtitle.textContent || '').trim(), cls: String(subtitle.className || ''), hidden: visuallyHidden(subtitle), box: box(subtitle) } : null,
          visibleHeadings,
        }
      })
      t.eq(surface + ': chrome has exactly one h1 in the DOM', headingInfo.h1s.length, 1)
      t.includes(surface + ': h1 text is the management title', headingInfo.h1s[0]?.text || '', '技能与 MCP 管理')
      if (surface === 'sidebar') {
        t.eq(surface + ': panel h1 is visible', headingInfo.h1s[0]?.hidden, false)
        t.ok(surface + ': panel has a visible h1 management title', headingInfo.visibleHeadings.some((h) => h.tag === 'H1' && h.text.includes('技能与 MCP 管理')), JSON.stringify(headingInfo.visibleHeadings))
      } else {
        t.eq(surface + ': h1 is sr-only on non-panel surfaces', headingInfo.h1s[0]?.hidden, true)
        t.ok(surface + ': no visible big title is rendered', !headingInfo.visibleHeadings.some((h) => h.text.includes('技能与 MCP 管理')), JSON.stringify(headingInfo.visibleHeadings))
        t.eq(surface + ': no visible h1 is rendered', headingInfo.visibleHeadings.filter((h) => h.tag === 'H1').length, 0)
      }
      t.ok(surface + ': page subtitle exists as sr-only text', headingInfo.subtitle !== null && headingInfo.subtitle.text.includes('查看来源与状态') && headingInfo.subtitle.hidden === true, JSON.stringify(headingInfo.subtitle))
      t.notIncludes(surface + ': no 入口与外观 card is rendered', info.text, '入口与外观')
      t.eq(surface + ': no entry-mode control is rendered on the main surface', await root.locator('#skill-mcp-panel-entry-mode').count(), 0)
      t.eq(surface + ': header exposes one 来源与设置 trigger', await root.locator('#skn-settings-trigger').count(), 1)
      t.ok(surface + ': header exposes a refresh control', (await root.getByRole('button', { name: /刷新|Refresh/ }).count()) > 0)
      t.ok(surface + ': surface does not render raw error text in the header', !/skipped unreadable or invalid skill file|the skill catalog could not be read/i.test(info.text.slice(0, 400)), info.text.slice(0, 300))
    } else {
      t.ok(surface + ': legacy surface shows the skill count', countRe(total).test(info.text), info.text.slice(0, 200))
      if (surface === 'detail') {
        const isDetail = info.attrs.some((a) => a.includes('skn_pageDetail') || a.includes('data-skn-surface=detail'))
        t.ok('plugin detail surface is marked as the detail container', isDetail, 'attrs=' + JSON.stringify(info.attrs))
      }
    }
    if (surface === 'detail') {
      const isDetail = info.attrs.some((a) => a.includes('skn_pageDetail') || a.includes('data-skn-surface=detail')) || (await root.locator('.skn_pageDetail, [data-skn-surface="detail"]').count()) > 0
      t.ok('plugin detail surface is marked as the detail container (new or legacy)', isDetail, 'attrs=' + JSON.stringify(info.attrs))
    }
    await shot(page, outDir, shotName)
  }

  // The plugin stylesheet trims the extra gap the host's empty settings slot leaves above its components block.
  const hostDetail = page.locator('[data-plugin-detail="@lstions/dsh-skill-mcp-panel"]').first()
  const hostTabs = hostDetail.locator('[role="tab"]')
  const settingsTab = hostTabs.filter({ hasText: /^(设置|Settings)$/ })
  const overviewTab = hostTabs.filter({ hasText: /^(概述|Overview)$/ })
  if ((await hostDetail.count()) > 0 && (await settingsTab.count()) > 0 && (await overviewTab.count()) > 0) {
    const gapFor = async (tab, suffix) => {
      await tab.first().click()
      await page.waitForTimeout(350)
      return await hostDetail.evaluate((node, suffix) => {
        const nav = node.querySelector(':scope > [data-tabs="visible"]')
        const panel = node.querySelector('[role="tabpanel"][id$="' + suffix + '"]')
        if (!nav || !panel || panel.hidden) return null
        return Math.round((panel.getBoundingClientRect().top - nav.getBoundingClientRect().bottom) * 10) / 10
      }, suffix)
    }
    const settingsGap = await gapFor(settingsTab, '-settings-panel')
    const overviewGap = await gapFor(overviewTab, '-overview-panel')
    t.ok('host detail settings tab keeps the same gap below its tabs as overview', settingsGap !== null && overviewGap !== null && Math.abs(settingsGap - overviewGap) <= 1.5, JSON.stringify({ settingsGap, overviewGap }))
  } else {
    t.note('host detail settings/overview tabs not present; host gap check skipped')
  }

  const diag = session.diag.summary()
  t.eq('no console errors across entry surfaces', diag.consoleErrors.length, 0, JSON.stringify(diag.consoleErrors))
  t.eq('no page errors across entry surfaces', diag.pageErrors.length, 0, JSON.stringify(diag.pageErrors))
  t.eq('no failed requests across entry surfaces', diag.failedRequests.length, 0, JSON.stringify(diag.failedRequests))
  t.eq('entry navigation sends no write (POST /apply) requests', diag.applyRequests, 0, JSON.stringify(diag.applyResponses))
  t.ok('every /state response was 200', diag.stateResponses.length > 0 && diag.stateResponses.every((r) => r.status === 200), JSON.stringify(diag.stateResponses))
}
