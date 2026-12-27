import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadPlaywright, resolveChromium } from './playwright.mjs'
import { parseCookieJar, readSigninUrl, redactUrl } from './auth.mjs'

export async function launchBrowser(options = {}) {
  const pw = await loadPlaywright()
  const executablePath = resolveChromium()
  const browser = await pw.chromium.launch({
    executablePath,
    headless: !options.headed,
    args: ['--no-sandbox'],
    timeout: 30000,
  })
  return {
    browser,
    info: {
      playwrightFile: pw.file,
      playwrightDir: pw.dir,
      executablePath,
      browserVersion: browser.version(),
    },
  }
}

export function createDiagnostics(page) {
  const diag = {
    console: [],
    pageErrors: [],
    failedRequests: [],
    requests: [],
    stateResponses: [],
    applyResponses: [],
    stateRequests: 0,
    applyRequests: 0,
  }
  page.on('console', (msg) => {
    const type = msg.type()
    if (type === 'error' || type === 'warning') {
      diag.console.push({ type, text: msg.text().slice(0, 1200) })
    }
  })
  page.on('pageerror', (error) => {
    diag.pageErrors.push(String(error && error.message ? error.message : error).slice(0, 1200))
  })
  page.on('requestfailed', (request) => {
    const failure = request.failure()
    const url = redactUrl(request.url())
    if (url.includes('favicon')) return
    diag.failedRequests.push({ url, error: failure ? failure.errorText : 'failed', resourceType: request.resourceType() })
  })
  page.on('request', (request) => {
    const url = redactUrl(request.url())
    diag.requests.push({ method: request.method(), url })
    if (url.includes('/skill-mcp-panel/state')) diag.stateRequests += 1
    if (url.includes('/skill-mcp-panel/apply')) diag.applyRequests += 1
  })
  page.on('response', (response) => {
    const url = redactUrl(response.url())
    if (url.includes('/skill-mcp-panel/state')) diag.stateResponses.push({ status: response.status(), url })
    if (url.includes('/skill-mcp-panel/apply')) diag.applyResponses.push({ status: response.status(), method: response.request().method() })
  })
  diag.reset = () => {
    diag.console.length = 0
    diag.pageErrors.length = 0
    diag.failedRequests.length = 0
    diag.requests.length = 0
    diag.stateResponses.length = 0
    diag.applyResponses.length = 0
    diag.stateRequests = 0
    diag.applyRequests = 0
  }
  diag.errorCount = () => {
    const consoleErrors = diag.console.filter((m) => m.type === 'error').length
    return consoleErrors + diag.pageErrors.length + diag.failedRequests.length
  }
  diag.summary = () => ({
    consoleErrors: diag.console.filter((m) => m.type === 'error'),
    consoleWarnings: diag.console.filter((m) => m.type === 'warning'),
    pageErrors: diag.pageErrors,
    failedRequests: diag.failedRequests,
    stateRequests: diag.stateRequests,
    applyRequests: diag.applyRequests,
    stateResponses: diag.stateResponses,
    applyResponses: diag.applyResponses,
  })
  return diag
}

export async function fetchState(context, baseUrl) {
  const url = String(baseUrl).replace(/\/$/, '') + '/skill-mcp-panel/state'
  let response
  try {
    response = await context.request.get(url, { timeout: 15000 })
  } catch (error) {
    return { status: 0, error: String(error && error.message ? error.message : error), url }
  }
  const text = await response.text()
  let body
  try { body = JSON.parse(text) } catch {}
  return { status: response.status(), body, text, url }
}

export async function ensureAuth(session, options = {}) {
  const { context, page, baseUrl } = session
  const cookiesLoaded = session.cookiesLoaded || 0
  if (options.auth !== 'signin') {
    const state = await fetchState(context, baseUrl)
    if (state.status === 200) return { ok: true, source: 'cookie', status: 200, cookiesLoaded }
  }
  const signinUrl = readSigninUrl(options.signinFile)
  if (!signinUrl) {
    return { ok: false, detail: 'not authenticated and no signin url at ' + String(options.signinFile) }
  }
  try {
    await page.goto(signinUrl, { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForTimeout(800)
  } catch (error) {
    return { ok: false, detail: 'signin navigation failed: ' + error.message + ' (' + redactUrl(signinUrl) + ')' }
  }
  const after = await fetchState(context, baseUrl)
  if (after.status === 200) return { ok: true, source: 'signin', status: 200, cookiesLoaded }
  return { ok: false, detail: 'state HTTP ' + after.status + ' after signin (' + redactUrl(signinUrl) + ')' }
}

export async function waitForShell(page) {
  const shell = page.locator('button[aria-label="新建会话"], button[aria-label="New session"], button[aria-label="插件"], button[aria-label="Plugins"], [data-skn-root]').first()
  await shell.waitFor({ state: 'visible', timeout: 25000 })
}

export async function modalPresent(page) {
  return await page.evaluate(() => {
    const roots = [...document.querySelectorAll('[role="presentation"]')]
    return roots.some((el) => {
      const visible = !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length)
      return visible && !!el.querySelector('[aria-hidden="true"]')
    })
  }).catch(() => false)
}

export async function dismissHostModals(page) {
  const actions = []
  for (let i = 0; i < 8; i += 1) {
    let acted = false
    const bodyText = await page.locator('body').innerText().catch(() => '')
    const present = await modalPresent(page)
    const noticeOpen = /Preview Notice|预览版说明|预览说明/.test(bodyText) && /Continue|继续/.test(bodyText)
    if (noticeOpen) {
      const cont = page.getByRole('button', { name: /^(Continue|继续)$/ }).first()
      if ((await cont.count()) > 0 && (await cont.isVisible().catch(() => false))) {
        await cont.click({ timeout: 2500 }).catch(() => {})
        actions.push('continue')
        acted = true
        await page.waitForTimeout(450)
      }
    }
    if (!acted) {
      const closeBtn = page.locator('button[aria-label="关闭"], button[aria-label="Close"]').first()
      const closeVisible = (await closeBtn.count()) > 0 && (await closeBtn.isVisible().catch(() => false))
      const onboardingOpen = /开始使用|Get started/.test(bodyText)
      if (closeVisible && (present || onboardingOpen)) {
        await closeBtn.click({ timeout: 2500 }).catch(() => {})
        actions.push('close')
        acted = true
        await page.waitForTimeout(400)
      }
    }
    if (!acted && present) {
      await page.keyboard.press('Escape').catch(() => {})
      actions.push('escape')
      acted = true
      await page.waitForTimeout(400)
    }
    if (!acted) break
  }
  return actions
}

async function safeClick(page, locator, options = {}) {
  const timeout = options.timeout || 8000
  try {
    await locator.click({ timeout })
  } catch (error) {
    await dismissHostModals(page)
    await page.waitForTimeout(450)
    await locator.click({ timeout })
  }
}

export async function newSession(browser, options = {}) {
  const baseUrl = String(options.baseUrl || 'http://100.64.0.9:3090').replace(/\/$/, '')
  const locale = options.locale || 'zh-CN'
  const viewport = options.viewport || { width: 1440, height: 900 }
  const context = await browser.newContext({
    viewport,
    locale,
    colorScheme: options.colorScheme || 'light',
    ignoreHTTPSErrors: true,
    ...(options.hasTouch === true ? { hasTouch: true } : {}),
  })
  let cookiesLoaded = 0
  if (options.cookieJar && existsSync(options.cookieJar)) {
    const cookies = parseCookieJar(options.cookieJar)
    if (cookies.length > 0) {
      await context.addCookies(cookies)
      cookiesLoaded = cookies.length
    }
  }
  const page = await context.newPage()
  const diag = createDiagnostics(page)
  const session = { baseUrl, context, page, diag, locale, viewport, cookiesLoaded }
  const auth = await ensureAuth(session, options)
  if (!auth.ok) {
    await context.close().catch(() => {})
    throw new Error('Authentication failed: ' + auth.detail)
  }
  session.auth = auth
  const currentUrl = page.url()
  if (!currentUrl || !currentUrl.startsWith(baseUrl) || /[?&]token=/.test(currentUrl)) {
    await page.goto(baseUrl + '/', { waitUntil: 'domcontentloaded', timeout: 30000 })
  }
  await waitForShell(page)
  await page.waitForTimeout(900)
  const modalActions = []
  for (let round = 0; round < 4; round += 1) {
    modalActions.push(...(await dismissHostModals(page)))
    await page.waitForTimeout(400)
    if (!(await modalPresent(page))) break
  }
  session.modalActions = modalActions
  return session
}

export async function visibleRoot(page) {
  const root = page.locator('[data-skn-root]:visible, .skn_page:visible').first()
  await root.waitFor({ state: 'visible', timeout: 20000 })
  return root
}

async function clickSidebar(page, nameRegex, selector) {
  const bySelector = page.locator(selector).first()
  if ((await bySelector.count()) > 0 && (await bySelector.isVisible().catch(() => false))) {
    await bySelector.click()
    return
  }
  await page.getByRole('button', { name: nameRegex }).first().click()
}

export async function openEntry(page, entry) {
  await dismissHostModals(page)
  if (entry === 'sidebar') {
    const btn = page.locator('button[aria-label="技能与 MCP"], button[aria-label="Skills & MCP"]').first()
    if ((await btn.count()) > 0 && (await btn.isVisible().catch(() => false))) await safeClick(page, btn)
    else await safeClick(page, page.getByRole('button', { name: /技能与 MCP|Skills & MCP/ }).first())
    await page.waitForTimeout(500)
    await page.locator('[role="tab"]').first().waitFor({ state: 'visible', timeout: 15000 })
    return await visibleRoot(page)
  }
  if (entry === 'pluginsTab' || entry === 'detail') {
    await clickSidebar(page, /^(插件|Plugins)$/, 'button[aria-label="插件"], button[aria-label="Plugins"]')
    await page.waitForTimeout(700)
    await page.getByRole('tab').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    if (entry === 'pluginsTab') {
      const tab = page.getByRole('tab', { name: /技能与 MCP|Skills & MCP/ }).first()
      await tab.waitFor({ state: 'visible', timeout: 12000 })
      await safeClick(page, tab)
      await page.waitForTimeout(900)
      return await visibleRoot(page)
    }
    const mine = page.getByRole('tab', { name: /^我的$|^Mine$/ }).first()
    if ((await mine.count()) > 0 && (await mine.isVisible().catch(() => false))) {
      await safeClick(page, mine)
      await page.waitForTimeout(500)
    }
    const row = page.locator('[data-plugin-package="@lstions/dsh-skill-mcp-panel"] button').first()
    if ((await row.count()) > 0) {
      await safeClick(page, row)
    } else {
      const fallback = page.locator('button[aria-label="技能与 MCP"], button[aria-label="Skills & MCP"]').last()
      await safeClick(page, fallback)
    }
    await page.locator('.skn_pageDetail:visible, [data-skn-root][data-skn-surface="detail"]:visible').first().waitFor({ state: 'visible', timeout: 15000 })
    await page.waitForTimeout(600)
    return await visibleRoot(page)
  }
  throw new Error('unknown entry: ' + entry)
}

export async function rootInfo(root) {
  return await root.evaluate((node) => {
    const tabs = [...node.querySelectorAll('[role="tab"]')].map((el) => ({
      id: el.id,
      text: (el.innerText || '').trim(),
      selected: el.getAttribute('aria-selected'),
      tabindex: el.getAttribute('tabindex'),
      controls: el.getAttribute('aria-controls'),
    }))
    const panels = [...node.querySelectorAll('[role="tabpanel"]')].map((el) => ({
      id: el.id,
      labelledby: el.getAttribute('aria-labelledby'),
      hidden: el.hasAttribute('hidden') || el.hidden === true,
      visible: !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length),
    }))
    const headings = [...node.querySelectorAll('h1,h2,h3,h4')].map((el) => (el.innerText || '').trim()).slice(0, 8)
    return {
      tabs,
      panels,
      headings,
      text: (node.innerText || ''),
      attrs: [...node.attributes].map((a) => a.name + '=' + a.value),
    }
  })
}

export async function getFocus(page) {
  return await page.evaluate(() => {
    const el = document.activeElement
    if (!el) return null
    return {
      tag: el.tagName.toLowerCase(),
      id: el.id,
      role: el.getAttribute('role'),
      label: el.getAttribute('aria-label'),
      text: (el.innerText || '').trim().slice(0, 80),
    }
  })
}

export async function switchInfo(locator) {
  const tag = await locator.evaluate((el) => el.tagName.toLowerCase())
  const role = await locator.getAttribute('role')
  const ariaChecked = await locator.getAttribute('aria-checked')
  const ariaBusy = await locator.getAttribute('aria-busy')
  let checked
  if (ariaChecked !== null) checked = ariaChecked === 'true'
  else if (tag === 'input') checked = await locator.isChecked().catch(() => false)
  else checked = (await locator.getAttribute('checked')) !== null
  return { tag, role, ariaChecked, ariaBusy, checked }
}

export async function overflowInfo(page) {
  return await page.evaluate(() => {
    const de = document.documentElement
    const body = document.body
    const vw = window.innerWidth
    const candidates = [...document.querySelectorAll('[data-skn-root], .skn_page')]
    const root = candidates.find((el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length)) || candidates[0] || null
    const rectOf = (el) => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x), right: Math.round(r.right), width: Math.round(r.width), height: Math.round(r.height) }
    }
    const rootRect = rectOf(root)
    const controls = root ? [...root.querySelectorAll('button, input, select, textarea, a, [role="tab"], [role="switch"]')] : []
    const clipped = controls.filter((el) => {
      const r = el.getBoundingClientRect()
      if (!r.width && !r.height) return false
      return r.left < -0.5 || r.right > vw + 0.5
    }).map((el) => ({
      tag: el.tagName.toLowerCase(),
      text: (el.innerText || '').trim().slice(0, 24),
      label: el.getAttribute('aria-label'),
      right: Math.round(el.getBoundingClientRect().right),
      left: Math.round(el.getBoundingClientRect().left),
      cls: String(el.className || '').slice(0, 50),
    }))
    // Ancestor scroll containers that clip the page root (host frame uses overflow:hidden/clip).
    const clippedByAncestor = []
    let node = root ? root.parentElement : null
    while (node && node !== document.body) {
      const cs = getComputedStyle(node)
      if ((cs.overflowX === 'hidden' || cs.overflowX === 'clip') && node.clientWidth < vw) {
        if (rootRect && rootRect.right > node.getBoundingClientRect().right + 0.5) {
          clippedByAncestor.push({ cls: String(node.className || '').slice(0, 50), clientWidth: node.clientWidth, scrollWidth: node.scrollWidth })
        }
      }
      node = node.parentElement
    }
    const rootScrollOverflow = root ? root.scrollWidth > root.clientWidth + 1 : false
    const rootOverflow = rootRect ? (rootRect.right > vw + 1 || rootRect.left < -1 || rootRect.width > vw + 1) : false
    return {
      innerWidth: vw,
      innerHeight: window.innerHeight,
      docScrollWidth: de.scrollWidth,
      docClientWidth: de.clientWidth,
      bodyScrollWidth: body.scrollWidth,
      bodyClientWidth: body.clientWidth,
      rootScrollWidth: root ? root.scrollWidth : null,
      rootClientWidth: root ? root.clientWidth : null,
      rootRect,
      horizontalOverflow: de.scrollWidth > de.clientWidth + 1,
      rootScrollOverflow,
      rootOverflow,
      clippedCount: clipped.length,
      clippedExamples: clipped.slice(0, 8),
      clippedByAncestor,
    }
  })
}

export async function themeInfo(page) {
  return await page.evaluate(() => {
    const body = document.body
    const cs = getComputedStyle(body)
    return {
      mediaDark: window.matchMedia('(prefers-color-scheme: dark)').matches,
      bodyDarkAttr: body.hasAttribute('data-ds-dark-theme'),
      themeSource: document.documentElement.getAttribute('data-ds-theme-source'),
      bodyBg: cs.backgroundColor,
      bodyColor: cs.color,
    }
  })
}

export async function setTheme(page, scheme) {
  await page.emulateMedia({ colorScheme: scheme })
  await page.waitForTimeout(450)
}

export async function shot(page, outDir, name, options = {}) {
  const dir = join(outDir, 'screenshots')
  mkdirSync(dir, { recursive: true })
  const file = join(dir, name.endsWith('.png') ? name : name + '.png')
  await page.screenshot({ path: file, fullPage: Boolean(options.fullPage) })
  return file
}

export async function readState(session) {
  return await fetchState(session.context, session.baseUrl)
}

export function writeJson(file, data) {
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n')
}

export function formatError(error) {
  if (!error) return 'unknown error'
  return String(error.stack || error.message || error).slice(0, 3000)
}
