// Renders the picture (no sound) for one format: node render.mjs wide|vertical [frame ...]
// FRAMES=3400-3749 renders only that part. With frame numbers as arguments it saves stills instead, for a quick look before a full render.
import { cpSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundle } from '@remotion/bundler'
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer'

const here = path.dirname(fileURLToPath(import.meta.url))
const [format = 'wide', ...stills] = process.argv.slice(2)
const out = path.join(here, '../output')
const browserExecutable = process.env.CHROME_HEADLESS || undefined

cpSync(path.join(here, '../brand'), path.join(here, 'public/brand'), { recursive: true })
const serveUrl = await bundle({ entryPoint: path.join(here, 'src/index.ts'), publicDir: path.join(here, 'public') })
const composition = await selectComposition({ serveUrl, id: format, browserExecutable })

if (stills.length) {
  mkdirSync(path.join(out, 'stills'), { recursive: true })
  for (const f of stills) {
    await renderStill({ serveUrl, composition, frame: Number(f), scale: 0.5, imageFormat: 'jpeg', output: path.join(out, `stills/${format}-${f.padStart(5, '0')}.jpg`), browserExecutable })
  }
} else {
  const part = process.env.FRAMES?.split('-').map(Number)
  let shown = -1
  await renderMedia({
    serveUrl, composition, codec: 'h264', crf: 17, muted: true, imageFormat: 'jpeg', jpegQuality: 92, x264Preset: 'medium',
    colorSpace: 'bt709', frameRange: part ?? null, concurrency: Number(process.env.CONCURRENCY ?? 4), browserExecutable,
    outputLocation: path.join(out, `picture-${format}${part ? '-part' : ''}.mp4`),
    onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p > shown) { shown = p; console.log(`${format} ${p * 10}%`) } },
  })
}
