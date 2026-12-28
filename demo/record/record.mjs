// Records every app scene as a clip plus an event log (cursor, taps, zoom
// targets, spoken lines). Usage: node record/record.mjs [wide|vertical] [clip...]
//
// The page runs SLOW times slower than real life while frames are captured,
// then timestamps are divided by SLOW, so motion plays back smoothly.
// The cursor is not in the footage: it is drawn in the edit from the log.
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const { chromium } = createRequire(import.meta.url)('playwright')
const demo   = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const format = process.argv[2] === 'vertical' ? 'vertical' : 'wide'
const only   = process.argv.slice(3)
const SLOW   = Number(process.env.SLOW ?? 4)
const SIZE   = { wide: { width: 1280, height: 720 }, vertical: { width: 540, height: 640 } }[format]
const OUT    = path.join(demo, 'output/clips', format)
const MAIN   = 'http://localhost:3100'
const INDUSTRIES = 'http://localhost:3200'
const PASSWORD = 'demo-only'   // local demo accounts only, see app/seed-us.ts

const config = JSON.parse(readFileSync(path.join(demo, 'config/demo.json'), 'utf8'))
const voice  = JSON.parse(readFileSync(path.join(demo, 'output/audio/manifest.json'), 'utf8'))
const lineOf = (id) => voice.lines.find((l) => l.id === id) ?? voice.sentences.find((l) => l.id === id)
const norm   = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const wait   = (seconds) => new Promise((r) => setTimeout(r, seconds * 1000 * SLOW))
mkdirSync(OUT, { recursive: true })

/** Show dinner-time timestamps whatever time of day the recording runs. */
function eveningTimezone() {
  let offset = 19 - new Date().getUTCHours()
  if (offset < -12) offset += 24
  if (offset > 14)  offset -= 24
  return `Etc/GMT${offset >= 0 ? '-' : '+'}${Math.abs(offset)}`   // Etc zones have inverted signs
}

/** Runs in the page before any app code: stretch timers, log spoken sentences. */
function slowPage(slow) {
  const now = performance.now.bind(performance)
  const start = now()
  performance.now = () => start + (now() - start) / slow
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (cb) => raf(() => cb(performance.now()))
  for (const name of ['setTimeout', 'setInterval']) {
    const original = window[name].bind(window)
    window[name] = (fn, ms = 0, ...args) => original(fn, ms * slow, ...args)
  }
  const realFetch = window.fetch.bind(window)
  let lastText = []
  window.fetch = (url, init) => {
    if (String(url).endsWith('/api/speak')) lastText.push(JSON.parse(init.body).text)
    return realFetch(url, init)
  }
  const play = HTMLAudioElement.prototype.play
  HTMLAudioElement.prototype.play = function () { window.__spoke?.(lastText.shift() ?? ''); return play.call(this) }
}

class Recorder {
  constructor(page, name) { Object.assign(this, { page, name, frames: [], events: [], mouse: null }) }
  get t() { return (Date.now() - this.t0) / 1000 / SLOW }
  log(type, data = {}) { this.events.push({ t: Number(this.t.toFixed(3)), type, ...data }) }

  async start() {
    this.dir = path.join(demo, '.work/frames', format, this.name)
    rmSync(this.dir, { recursive: true, force: true }); mkdirSync(this.dir, { recursive: true })
    this.cdp = await this.page.context().newCDPSession(this.page)
    await this.cdp.send('Animation.enable')
    await this.cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / SLOW })
    this.cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      this.cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
      const file = path.join(this.dir, `${String(this.frames.length).padStart(5, '0')}.jpg`)
      writeFileSync(file, Buffer.from(data, 'base64'))
      this.frames.push({ file, at: metadata.timestamp * 1000 })
    })
    this.t0 = Date.now()
    await this.cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 4096, maxHeight: 4096 })
  }

  /** Narration starts now; returns after the line (plus a breath) has passed. */
  async say(id, pause = 0.35) { this.log('voice', { id }); await wait(lineOf(id).duration + pause) }

  async box(target) {
    const b = await target.boundingBox()
    if (!b) throw new Error(`${this.name}: element is not visible`)
    return b
  }

  /** Camera moves to an element (or back to the full screen with null). */
  async focus(target, zoom = 1.4) {
    if (!target) return this.log('focus', { zoom: 1, x: SIZE.width / 2, y: SIZE.height / 2 })
    const b = await this.box(target)
    this.log('focus', { zoom, x: b.x + b.width / 2, y: b.y + b.height / 2 })
  }

  async highlight(target, seconds) {
    const b = await this.box(target)
    this.log('highlight', { x: b.x, y: b.y, w: b.width, h: b.height, seconds })
  }

  async moveTo(target, seconds = 0.7) {
    const b = await this.box(target)
    const to = { x: b.x + b.width / 2, y: b.y + b.height / 2 }
    const from = this.mouse ?? { x: SIZE.width * 0.62, y: SIZE.height * 0.9 }
    const bend = { x: (from.x + to.x) / 2 + (to.y - from.y) * 0.16, y: (from.y + to.y) / 2 - (to.x - from.x) * 0.10 }
    const steps = Math.max(10, Math.round(seconds * 22))
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, e = u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2
      const at = (k) => (1 - e) ** 2 * from[k] + 2 * (1 - e) * e * bend[k] + e ** 2 * to[k]
      this.log('cursor', { x: at('x'), y: at('y') })
      await this.page.mouse.move(at('x'), at('y'))
      await wait(seconds / steps)
    }
    this.mouse = to
  }

  async click(target, seconds) {
    await this.moveTo(target, seconds)
    await wait(0.12)
    this.log('click', this.mouse)
    await this.page.mouse.click(this.mouse.x, this.mouse.y)
  }

  /** Touch-screen tap: no travelling pointer, just the ripple. */
  async tap(target) {
    const b = await this.box(target)
    const p = { x: b.x + b.width / 2, y: b.y + b.height / 2 }
    this.log('tap', p)
    await this.page.mouse.click(p.x, p.y)
  }

  /** Eased scroll that brings an element to `top` px from the top of the view. */
  async scrollTo(target, top = 24, seconds = 1.1, scroller = null) {
    const run = target.evaluate((el, [top, ms, sel]) => new Promise((done) => {
      const box = sel ? document.querySelector(sel) : document.scrollingElement
      const base = sel ? box.getBoundingClientRect().top : 0
      const from = box.scrollTop
      const to = Math.min(box.scrollHeight - box.clientHeight, from + el.getBoundingClientRect().top - base - top)
      const t0 = performance.now()
      const step = () => {
        const u = Math.min(1, (performance.now() - t0) / ms)
        box.scrollTo(0, from + (to - from) * (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2))
        u < 1 ? requestAnimationFrame(step) : done()
      }
      step()
    }), [top, seconds * 1000, scroller])
    await run
  }

  async stop() {
    const end = this.t
    await this.cdp.send('Page.stopScreencast')
    if (!this.frames.length) throw new Error(`${this.name}: no frames captured`)
    const list = this.frames.map((f, i) => {
      const from = i === 0 ? this.t0 : f.at
      const to = this.frames[i + 1]?.at ?? this.t0 + end * SLOW * 1000
      return `file '${f.file}'\nduration ${Math.max(0.001, (to - from) / 1000 / SLOW).toFixed(5)}`
    })
    const listFile = path.join(this.dir, 'frames.txt')
    writeFileSync(listFile, `${list.join('\n')}\nfile '${this.frames.at(-1).file}'\n`)
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', listFile,
      '-vf', 'fps=30,scale=in_range=full:out_range=tv,format=yuv420p', '-t', String(end),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-g', '15', '-movflags', '+faststart', path.join(OUT, `${this.name}.mp4`)])
    writeFileSync(path.join(OUT, `${this.name}.json`), JSON.stringify({ duration: Number(end.toFixed(3)), size: SIZE, events: this.events }, null, 1))
    rmSync(this.dir, { recursive: true, force: true })
    console.log(`${format}/${this.name}: ${end.toFixed(1)}s, ${(this.frames.length / end).toFixed(0)} captured fps`)
  }
}

const browser = await chromium.launch({
  args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
})

async function openPage(name) {
  const context = await browser.newContext({
    viewport: SIZE, deviceScaleFactor: 2, locale: 'en-US', timezoneId: eveningTimezone(), permissions: ['microphone'],
  })
  const page = await context.newPage()
  page.on('pageerror', (e) => console.error(`[${name}]`, e.message))
  return { page, context, rec: new Recorder(page, name) }
}

async function openVoice(name, base, tenantId, theme) {
  const session = await openPage(name)
  const { page, rec } = session
  const shops = await (await page.request.get(`${base}/api/shops`)).json()
  const shop  = shops.find((s) => base === MAIN ? s.branchCode === 'ATX-01' : s.tenantId === tenantId)
  const login = await page.request.post(`${base}/api/agent-auth`, { data: { shopId: shop.id, username: `agent-${shop.branchCode.toLowerCase()}`, password: PASSWORD } })
  if (!login.ok()) throw new Error(`Agent login failed (${login.status()}). Is app/stack.sh running?`)
  await page.exposeFunction('__spoke', (text) => {
    const line = voice.sentences.find((s) => norm(s.text) === norm(text))
    if (line) rec.log('voice', { id: line.id })
  })
  await page.addInitScript(slowPage, SLOW)
  return { ...session, url: `${base}/voice?theme=${theme}` }
}

async function openDashboard(name) {
  const session = await openPage(name)
  const login = await session.page.request.post(`${MAIN}/api/dashboard/auth`, { data: { username: 'admin', password: PASSWORD } })
  if (!login.ok()) throw new Error(`Dashboard login failed (${login.status()}). Is app/stack.sh running?`)
  await session.page.addInitScript(slowPage, SLOW)
  await session.page.goto(`${MAIN}/dashboard`)
  await session.page.getByText('Business health').waitFor()
  return session
}

const clips = {
  // The full conversation, ending on the reference number the customer keeps.
  async talk() {
    await fetch('http://localhost:4010/reset')
    const { page, context, rec, url } = await openVoice('talk', MAIN, 'demo-restaurant', 'nexus')
    await page.goto(url, { waitUntil: 'commit' })
    await page.getByText('Copper Fern Kitchen').waitFor()
    await rec.start()
    const mic = page.locator('.nx-btn')
    const idle = page.getByText('Tap to speak', { exact: true })
    const conversation = page.locator('.nx-convo')

    await rec.say('talk1', 0.1)
    await idle.waitFor()
    for (let i = 0; i < config.conversation.turns.length; i++) {
      await rec.focus(mic, format === 'wide' ? 1.3 : 1)
      await wait(0.35)
      await rec.tap(mic)
      await wait(0.3)
      rec.log('voice', { id: `customer${i}` })
      await wait(lineOf(`customer${i}`).duration + 0.15)
      await rec.tap(mic)
      await rec.focus(conversation, format === 'wide' ? 1.18 : 1)
      if (i === 0) await idle.waitFor({ timeout: 90_000 })
    }
    const ticket = page.locator('.nx-ticket-card')
    await ticket.waitFor({ timeout: 90_000 })
    await wait(0.4)
    await rec.focus(page.locator('.nx-conf-card'), format === 'wide' ? 1.25 : 1.05)
    await wait(0.2)
    await rec.highlight(ticket, 2.4)
    await rec.say('talk2', 0.25)
    await rec.stop()
    await context.close()
  },

  // The same conversation, seconds later, as a ticket for the manager.
  async ticket() {
    const { page, context, rec } = await openDashboard('ticket')
    await page.getByRole('button', { name: /^Reviews/ }).click()
    const row = page.locator('button', { hasText: 'Michael Carter' }).first()
    await row.waitFor()
    if (format === 'vertical') await rec.scrollTo.call({ page }, page.getByText('follow-up tracker'), 14, 0.05)
    await page.waitForTimeout(800)
    await rec.start()
    await wait(0.3)
    rec.log('voice', { id: 'dash1' })
    await wait(0.4)
    await rec.focus(row, format === 'wide' ? 1.35 : 1.08)
    await wait(0.5)
    await rec.highlight(row, 1.3)
    await rec.click(row, 0.9)
    await rec.focus(null)
    const dialog = page.getByRole('dialog')
    await dialog.waitFor()
    await wait(0.45)
    const contact  = dialog.getByText('Customer contact').locator('xpath=ancestor::div[contains(@class,"rounded")][1]')
    const summary  = dialog.getByText('waited 40 minutes').first()
    const deadline = dialog.getByText('SLA', { exact: true }).locator('xpath=ancestor::div[2]')
    rec.log('voice', { id: 'dash2' })
    const words = lineOf('dash2').words
    const at = (w) => words.find((x) => norm(x.w) === w).s
    const base = rec.t
    const until = async (s) => { const left = base + s - rec.t; if (left > 0) await wait(left) }
    await rec.focus(summary, format === 'wide' ? 1.35 : 1.1)
    await rec.highlight(summary, at('who') - 0.1)
    await until(at('who') - 0.1)
    await rec.focus(contact, format === 'wide' ? 1.35 : 1.1)
    await rec.highlight(contact, 0.9)
    await until(at('deadline') - 0.35)
    if (format === 'vertical') await deadline.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await rec.focus(deadline, format === 'wide' ? 1.35 : 1.1)
    await rec.highlight(deadline, 1.2)
    await until(lineOf('dash2').duration + 0.45)
    const button = dialog.getByRole('button', { name: 'Mark Contacted' })
    if (format === 'vertical') await button.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    rec.log('voice', { id: 'dash3' })
    await rec.focus(button, format === 'wide' ? 1.5 : 1.15)
    await rec.click(button, 0.55)
    await dialog.getByRole('button', { name: 'Mark Resolved' }).waitFor()
    rec.log('success')
    await wait(1.75)
    await rec.stop()
    await context.close()
  },

  async analytics() {
    const { page, context, rec } = await openDashboard('analytics')
    const health = page.getByText('Business health')
    await rec.scrollTo.call({ page }, health, 20, 0.05)
    await page.waitForTimeout(800)
    await rec.start()
    await wait(0.25)
    await rec.say('ana1', 0.05)
    rec.log('voice', { id: 'ana2' })
    await wait(0.35)
    await rec.scrollTo(page.getByText('Outlet Performance', { exact: true }), 14, 1.0)
    await wait(0.45)
    await rec.scrollTo(page.getByText('Top Issues Requiring Attention'), 40, 1.1)
    await rec.focus(page.getByText('Long Wait For Table').or(page.getByText('long wait for table')).first(), format === 'wide' ? 1.3 : 1.06)
    await wait(1.5)
    await rec.stop()
    await context.close()
  },

  async reports() {
    const { page, context, rec } = await openDashboard('reports')
    await page.getByRole('button', { name: 'Reports' }).click()
    await page.getByRole('button', { name: 'All Time' }).click()
    await page.getByRole('button', { name: 'Apply Filters' }).click()
    const tabs = page.getByRole('button', { name: /Shop Comparison/ })
    await tabs.waitFor()
    await page.waitForTimeout(500 * SLOW)
    await rec.scrollTo.call({ page }, tabs, 24, 0.05)
    await page.waitForTimeout(500)
    await rec.start()
    await wait(0.2)
    rec.log('voice', { id: 'rep1' })
    await wait(0.9)
    await rec.click(page.getByRole('button', { name: /Issue Heat Map/ }), 0.8)
    await wait(1.0)
    rec.log('voice', { id: 'rep2' })
    const row = page.getByRole('row', { name: /Phoenix Midtown/ })
    await rec.focus(row, format === 'wide' ? 1.3 : 1.06)
    await wait(0.4)
    await rec.highlight(row, lineOf('rep2').duration - 0.6)
    await wait(lineOf('rep2').duration + 0.1)
    await rec.stop()
    await context.close()
  },
}

for (const { tenantId, theme, db } of config.industries) {
  clips[tenantId] = async () => {
    const base = db === 'main' ? MAIN : INDUSTRIES
    const { page, context, rec, url } = await openVoice(tenantId, base, tenantId, theme)
    await page.goto(url, { waitUntil: 'commit' })
    await page.locator('.nx-convo').waitFor()
    await page.getByText("Hi, I'm").first().waitFor()
    await page.waitForTimeout(400)
    await rec.start()
    const mic = page.locator('.nx-btn')
    await wait(0.9)
    await rec.tap(mic)
    await wait(3.2)
    await rec.stop()
    await context.close()
  }
}

for (const name of only.length ? only : Object.keys(clips)) await clips[name]()
await browser.close()
