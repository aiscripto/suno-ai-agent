// Local stand-in for the OpenAI API, so the real app runs end to end without a
// key: same routes, same streaming, same hidden tokens, same database writes.
// Replies come from config/demo.json. SLOW stretches every delay so the
// recording can be sped back up to a smooth 30 fps.
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const demo  = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cfg   = JSON.parse(readFileSync(path.join(demo, 'config/demo.json'), 'utf8')).conversation
const voice = JSON.parse(readFileSync(path.join(demo, 'output/audio/manifest.json'), 'utf8'))
const SLOW  = Number(process.env.SLOW ?? 4)
const PORT  = Number(process.env.MOCK_AI_PORT ?? 4010)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms * SLOW))
const norm  = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
let turn = 0

/** Silent WAV: the browser needs real playback time, the voice is mixed in later. */
function silence(seconds) {
  const rate = 8000
  const data = Buffer.alloc(Math.round(seconds * rate) * 2)
  const head = Buffer.alloc(44)
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22)
  head.writeUInt32LE(rate, 24); head.writeUInt32LE(rate * 2, 28)
  head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34)
  head.write('data', 36); head.writeUInt32LE(data.length, 40)
  return Buffer.concat([head, data])
}

function replyFor(messages) {
  const index = messages.filter((m) => m.role === 'user').length - 1
  const last  = index >= cfg.turns.length - 1
  const text  = cfg.turns[Math.min(index, cfg.turns.length - 1)].agent
  const review = `[REVIEW:${JSON.stringify(cfg.review)}]`
  return last ? { text, hidden: ` [LEAD:${JSON.stringify(cfg.lead)}] ${review} [END_CALL]` } : { text, hidden: ` ${review}` }
}

createServer(async (req, res) => {
  const chunks = []
  for await (const c of req) chunks.push(c)
  const body = Buffer.concat(chunks)
  const json = (value) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(value)) }

  if (req.url === '/reset') { turn = 0; return json({ ok: true }) }

  if (req.url.endsWith('/audio/transcriptions')) {
    await sleep(350)
    const t = cfg.turns[Math.min(turn++, cfg.turns.length - 1)]
    return json({ text: t.transcript ?? t.customer })
  }

  if (req.url.endsWith('/audio/speech')) {
    const { input } = JSON.parse(body.toString())
    const line = voice.sentences.find((s) => norm(s.text) === norm(input))
    if (!line) console.warn('[mock-ai] no voice line for:', input)
    await sleep(700)   // about what a cloud voice takes; also lets the text finish first
    res.writeHead(200, { 'Content-Type': 'audio/wav' })
    return res.end(silence((line?.duration ?? 1.5) * SLOW))
  }

  if (req.url.endsWith('/chat/completions')) {
    const { messages, stream } = JSON.parse(body.toString())
    if (!stream) {
      await sleep(300)
      return json({ id: 'demo', object: 'chat.completion', choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: JSON.stringify(cfg.summary) } }] })
    }
    const { text, hidden } = replyFor(messages)
    res.writeHead(200, { 'Content-Type': 'text/event-stream' })
    const send = (delta, finish = null) =>
      res.write(`data: ${JSON.stringify({ id: 'demo', object: 'chat.completion.chunk', choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`)
    await sleep(450)
    for (const word of text.match(/\S+\s*/g)) { send({ content: word }); await sleep(22) }
    send({ content: hidden })
    send({}, 'stop')
    res.write('data: [DONE]\n\n')
    return res.end()
  }

  res.writeHead(404); res.end()
}).listen(PORT, () => console.log(`[mock-ai] http://localhost:${PORT} (SLOW=${SLOW})`))
