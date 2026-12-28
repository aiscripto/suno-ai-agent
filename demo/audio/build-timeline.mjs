// Turns the voice durations and the recorded clips into one timeline per
// format (wide, vertical, and a short story cut of the vertical one): scene times, every spoken line, word-timed captions, sound cues.
// Writes video/src/generated/<format>.json, output/timeline-<format>.json,
// subtitles (.srt) and the scene list used for YouTube chapters.
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const demo  = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read  = (p) => JSON.parse(readFileSync(path.join(demo, p), 'utf8'))
const config = read('config/demo.json')
const voice  = read('output/audio/manifest.json')
const lines  = Object.fromEntries([...voice.lines, ...voice.sentences].map((l) => [l.id, l]))
const BEAT   = 0.5   // 120 bpm; every cut lands on a beat
const snap   = (s) => Math.ceil(s / BEAT - 1e-6) * BEAT

function build(format, story = false) {
  const scenes = []
  let now = 0
  const add = (id, title, duration, voices, extra = {}) => {
    scenes.push({ id, title, start: now, duration, voices, ...extra })
    now += duration
  }
  /** Narration-led scene: [lineId, pause before it] pairs. */
  const spoken = (id, title, list, tail, extra) => {
    let t = 0
    const voices = list.map(([line, pause]) => { t += pause; const v = { id: line, at: t }; t += lines[line].duration; return v })
    add(id, title, snap(t + tail), voices, extra)
  }
  const clipOf = (name) => read(`output/clips/${format}/${name}.json`)
  /** `from`/`to` name spoken lines: the scene opens on the first and ends after the last. */
  const filmed = (id, title, name, { from, to } = {}) => {
    const clip = clipOf(name)
    const spokenAt = (line) => clip.events.find((e) => e.type === 'voice' && e.id === line).t
    // Let the transition clear before the action; a cut also shows the tap before the first line.
    const lead = from ? 0.9 - spokenAt(from) : 0.2
    const last = to ? spokenAt(to) : Infinity
    const voices = clip.events.filter((e) => e.type === 'voice' && e.t + lead >= 0 && e.t <= last).map((e) => ({ id: e.id, at: e.t + lead }))
    if (to) return add(id, title, snap(last + lead + lines[to].duration + 0.5), voices, { clip: name, lead })
    // Long silence before a narrator line (the app was saving): speak sooner, end sooner.
    let end = clip.duration + lead
    voices.forEach((v, i) => {
      if (!i || lines[v.id].role !== 'narrator') return
      const quiet = voices[i - 1].at + lines[voices[i - 1].id].duration
      if (v.at - quiet > 1.2) { v.at = quiet + 0.6; end = v.at + lines[v.id].duration + 0.9 }
    })
    add(id, title, snap(end), voices, { clip: name, lead })
  }

  function middle() {
    filmed('analytics', 'See what customers love', 'analytics')
    filmed('reports', 'Compare every location', 'reports')

    const parts = []
    const indVoices = []
    let t = 0
    for (const item of config.industries) {
      const length = snap(lines[item.line].duration + 0.4)
      parts.push({ ...item, at: t, length })
      indVoices.push({ id: item.line, at: t + 0.2 })
      t += length
    }
    indVoices.push({ id: 'ind2', at: t + 0.3 })
    add('industries', 'One agent, many industries', snap(t + 0.3 + lines.ind2.duration + 0.5), indVoices, { parts, gridAt: t })

    spoken('why', 'Why it is easy to start', [['why1', 0.3], ['why2', 0.35], ['ben1', 0.55], ['ben2', 0.3], ['ben3', 0.3]], 0.5)
  }

  spoken('hook', 'The customer you never hear from', [['hook1', 0.3], ['hook2', 0.55], ['hook3', 0.3], ['hook4', 0.4], ['hook5', 0.55]], 0.55)
  if (!story) spoken('problem', 'Why feedback gets lost', [['prob1', 0.3], ['prob2', 0.45]], 0.6)
  spoken('solution', 'Meet NexusAgent', [['sol1', 0.55], ['sol2', 0.5]], 0.45)
  filmed('talk', 'A real conversation', 'talk', story ? { from: 'customer0', to: 'agent0_2' } : {})
  filmed('ticket', 'From complaint to follow-up', 'ticket')
  if (!story) middle()
  spoken('cta', 'Book your free consultation', [['cta1', 0.4], ['cta2', 0.5]], 3.2)

  // ── Captions: short phrases, each word with its own time ─────────────────────
  const captions = []
  for (const scene of scenes) {
    for (const v of scene.voices) {
      const line = lines[v.id]
      const start = scene.start + v.at
      v.start = Number(start.toFixed(3)); v.duration = line.duration; v.role = line.role
      const words = line.words.map((w) => ({ w: w.w, s: Number((start + w.s).toFixed(3)), e: Number((start + w.e).toFixed(3)) }))
      const limit = format === 'wide' ? 38 : 24
      const length = (c) => c.map((w) => w.w).join(' ').length
      const chunks = []
      let chunk = []
      const flush = () => { if (chunk.length) chunks.push(chunk); chunk = [] }
      words.forEach((word, i) => {
        chunk.push(word)
        const text = chunk.map((w) => w.w).join(' ')
        const next = words[i + 1]
        const left = words.slice(i + 1).map((w) => w.w).join(' ').length
        const pause = /[.!?]$/.test(word.w) || (/,$/.test(word.w) && text.length > limit * 0.45)
        if (!next || text.length + 1 + next.w.length > limit || (pause && (left > 6 || /[.!?]$/.test(word.w)))) flush()
      })
      flush()
      // Even out neighbours in the same sentence, so a line never ends on one lonely word.
      chunks.forEach((c, i) => {
        const before = chunks[i - 1]
        if (!before || /[.!?]$/.test(before.at(-1).w) || (c.length > 1 && /,$/.test(before.at(-1).w))) return
        if (length(c) > length(before) * 0.5) return
        while (before.length > 2 && length(c) + before.at(-1).w.length < length(before)) c.unshift(before.pop())
      })
      for (const c of chunks) captions.push({ role: line.role, scene: scene.id, line: v.id, words: c, s: c[0].s, e: c.at(-1).e })
    }
  }
  captions.sort((a, b) => a.s - b.s)
  captions.forEach((c, i) => { c.e = Math.min(c.e + 0.25, captions[i + 1]?.s ?? Infinity) })

  // ── Sound cues ───────────────────────────────────────────────────────────────
  const cues = []
  const has = (id) => scenes.some((s) => s.id === id)
  const cue = (at, sound, gain = 1) => cues.push({ at: Number(at.toFixed(3)), sound, gain })
  const at = (scene, line) => { const s = scenes.find((x) => x.id === scene); return s.start + s.voices.find((v) => v.id === line).at }
  for (const s of scenes.slice(1)) cue(s.start - 0.22, 'whoosh', s.id === 'solution' ? 1.2 : 0.8)
  for (const id of ['hook2', 'hook3']) cue(at('hook', id), 'thud', 0.7)
  cue(at('hook', 'hook4'), 'door', 1)
  if (has('problem')) {
    cue(at('problem', 'prob1') + 0.05, 'pop', 0.7); cue(at('problem', 'prob1') + 1.75, 'pop', 0.7)
    cue(at('problem', 'prob2') + 1.2, 'impact', 0.9)
  }
  cue(scenes.find((s) => s.id === 'solution').start + 0.05, 'impact', 0.8)
  for (const s of scenes.filter((x) => x.clip)) {
    for (const e of clipOf(s.clip).events) {
      const when = s.start + s.lead + e.t
      if (when < s.start || when > s.start + s.duration) continue
      if (e.type === 'tap') cue(when, 'tap', 1)
      if (e.type === 'click') cue(when, 'click', 1)
      if (e.type === 'highlight') cue(when, 'pop', 0.35)
      if (e.type === 'success') cue(when + 0.05, 'success', 0.8)
    }
  }
  if (has('industries')) {
    const ind = scenes.find((s) => s.id === 'industries')
    for (const p of ind.parts.slice(1)) cue(ind.start + p.at - 0.12, 'swish', 0.7)
    cue(ind.start + ind.gridAt - 0.1, 'whoosh', 0.7)
    for (const id of ['why1', 'why2', 'ben1', 'ben2', 'ben3']) cue(at('why', id), 'pop', 0.7)
  }
  cue(at('cta', 'cta2'), 'pop', 0.8); cue(at('cta', 'cta2') + lines.cta2.duration + 0.35, 'click', 1); cue(at('cta', 'cta2') + lines.cta2.duration + 0.4, 'success', 0.9)

  return { format, duration: now, scenes, captions, cues, clips: Object.fromEntries(['talk', 'ticket', 'analytics', 'reports', ...config.industries.map((i) => i.tenantId)].map((n) => [n, clipOf(n)])), brand: config.brand, cta: config.cta }
}

const stamp = (s, sep = ',') => {
  const ms = Math.round(s * 1000)
  const p = (n, l = 2) => String(n).padStart(l, '0')
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}${sep}${p(ms % 1000, 3)}`
}

for (const format of ['wide', 'vertical', 'story']) {
  const story = format === 'story'
  const recorded = story ? 'vertical' : format
  if (!existsSync(path.join(demo, `output/clips/${recorded}/demo-retail.json`))) { console.log(`skipping ${format}: record ${recorded} first`); continue }
  const timeline = build(recorded, story)
  mkdirSync(path.join(demo, 'video/src/generated'), { recursive: true })
  writeFileSync(path.join(demo, `video/src/generated/${format}.json`), JSON.stringify(timeline))
  writeFileSync(path.join(demo, `output/timeline-${format}.json`), JSON.stringify(timeline, null, 1))
  if (!story) cpSync(path.join(demo, `output/clips/${format}`), path.join(demo, `video/public/clips/${format}`), { recursive: true })
  const who = { customer: 'Customer: ', agent: 'Ava: ' }
  let previous = null
  writeFileSync(path.join(demo, `output/captions-${format}.srt`), timeline.captions.map((c, i) => {
    const label = c.role !== previous && who[c.role] ? who[c.role] : ''
    previous = c.role
    return `${i + 1}\n${stamp(c.s)} --> ${stamp(c.e)}\n${label}${c.words.map((w) => w.w).join(' ')}\n`
  }).join('\n'))
  const chapters = timeline.scenes.map((s) => `${Math.floor(s.start / 60)}:${String(Math.floor(s.start % 60)).padStart(2, '0')} ${s.title}`).join('\n')
  writeFileSync(path.join(demo, `output/scenes-${format}.txt`), `${chapters}\n`)
  console.log(`${format}: ${timeline.duration}s\n${chapters}`)
}
