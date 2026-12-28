import { Easing, Freeze, OffthreadVideo, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { C, FPS, ramp, useTimeline } from './theme'
import type { ClipEvent } from './types'

type Of<T extends ClipEvent['type']> = Extract<ClipEvent, { type: T }>
const only = <T extends ClipEvent['type']>(events: ClipEvent[], type: T) => events.filter((e): e is Of<T> => e.type === type)

/** Camera eases between recorded focus points, never showing past the edge. */
function camera(events: ClipEvent[], t: number, w: number, h: number) {
  let cam = { zoom: 1, x: w / 2, y: h / 2 }
  for (const f of only(events, 'focus')) {
    const u = interpolate(t, [f.t - 0.1, f.t + 0.75], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.45, 0, 0.15, 1) })
    cam = { zoom: cam.zoom + (f.zoom - cam.zoom) * u, x: cam.x + (f.x - cam.x) * u, y: cam.y + (f.y - cam.y) * u }
  }
  const halfW = w / 2 / cam.zoom, halfH = h / 2 / cam.zoom
  return { zoom: cam.zoom, x: Math.min(w - halfW, Math.max(halfW, cam.x)), y: Math.min(h - halfH, Math.max(halfH, cam.y)) }
}

function cursorAt(events: ClipEvent[], t: number) {
  const path = only(events, 'cursor')
  if (!path.length || t < path[0].t) return null
  const next = path.findIndex((p) => p.t > t)
  if (next === -1) return path[path.length - 1]
  const a = path[next - 1], b = path[next]
  const u = (t - a.t) / (b.t - a.t)
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }
}

/** App recording with camera moves, spotlight, cursor and tap ripples drawn on top. */
export const Footage = ({ name, width, lead = 0, zoom = true }: { name: string; width: number; lead?: number; zoom?: boolean }) => {
  const frame = useCurrentFrame()
  const clip = useTimeline().clips[name]
  const format = useTimeline().format
  const t = frame / FPS - lead
  const { width: w, height: h } = clip.size
  const scale = width / w
  const cam = zoom ? camera(clip.events, t, w, h) : { zoom: 1, x: w / 2, y: h / 2 }
  const cursor = cursorAt(clip.events, t)
  const pressed = only(clip.events, 'click').some((c) => t > c.t - 0.06 && t < c.t + 0.14)
  const lastFrame = Math.max(0, Math.floor(clip.duration * FPS) - 2)
  const videoFrame = Math.round(Math.max(0, t) * FPS)

  return (
    <div style={{ width, height: h * scale, overflow: 'hidden', position: 'relative', background: C.ink }}>
      <div style={{
        width: w, height: h, transformOrigin: '0 0', position: 'absolute',
        transform: `scale(${scale * cam.zoom}) translate(${w / 2 / cam.zoom - cam.x}px, ${h / 2 / cam.zoom - cam.y}px)`,
      }}>
        {/* Holds the first and last frame outside the clip's own length. */}
        <Freeze frame={Math.min(videoFrame, lastFrame)}>
          <OffthreadVideo src={staticFile(`clips/${format}/${name}.mp4`)} muted style={{ width: '100%', height: '100%', position: 'absolute' }} />
        </Freeze>
        {only(clip.events, 'highlight').map((e, i) => {
          const show = ramp(frame, lead + e.t, lead + e.t + 0.25) * (1 - ramp(frame, lead + e.t + e.seconds, lead + e.t + e.seconds + 0.25))
          return show > 0 && (
            <div key={i} style={{
              position: 'absolute', left: e.x - 5, top: e.y - 5, width: e.w + 10, height: e.h + 10, borderRadius: 14, opacity: show,
              border: `2.5px solid ${C.cyan}`, boxShadow: `0 0 26px rgba(25,217,245,0.65), 0 0 0 3000px rgba(4,10,34,0.42)`,
            }} />
          )
        })}
        {[...only(clip.events, 'click'), ...only(clip.events, 'tap')].map((e, i) => {
          const age = t - e.t
          if (age < 0 || age > 0.75) return null
          return [0, 0.13].map((delay) => {
            const u = Math.max(0, Math.min(1, (age - delay) / 0.6))
            const size = (e.type === 'tap' ? 170 : 90) * (0.2 + 0.8 * (1 - (1 - u) ** 3))
            return <div key={`${i}-${delay}`} style={{
              position: 'absolute', left: e.x - size / 2, top: e.y - size / 2, width: size, height: size, borderRadius: '50%',
              border: `${4 * (1 - u) + 0.5}px solid ${e.type === 'tap' ? C.white : C.sky}`, background: `rgba(74,124,255,${0.28 * (1 - u)})`, opacity: u ? 1 - u : 0,
            }} />
          })
        })}
        {cursor && (
          <svg width={34} height={34} viewBox="0 0 24 24" style={{ position: 'absolute', left: cursor.x - 5, top: cursor.y - 3, transformOrigin: '5px 3px', transform: `scale(${pressed ? 0.82 : 1})`, filter: 'drop-shadow(0 3px 5px rgba(0,0,0,0.4))' }}>
            <path d="M4 2.5v17.2l4.6-4.3 3 6.8 3-1.3-3-6.7h6.2z" fill="#0B1433" stroke="#fff" strokeWidth={1.7} strokeLinejoin="round" />
          </svg>
        )}
      </div>
    </div>
  )
}
