import { useCurrentFrame } from 'remotion'
import { C, FONT, FPS, pop, useTimeline, useWide } from './theme'
import type { Role } from './types'

const SPEAKER: Record<Role, { label: string | null; color: string }> = {
  narrator: { label: null, color: C.sky },
  customer: { label: 'Customer', color: C.amber },
  agent:    { label: 'Ava', color: C.cyan },
}

/** Word-by-word subtitles: the spoken word lifts and sits on a colour block. */
export const Captions = () => {
  const { captions } = useTimeline()
  const wide = useWide()
  const frame = useCurrentFrame()
  const t = frame / FPS
  const caption = captions.find((c) => t >= c.s - 0.04 && t < c.e)
  if (!caption) return null
  const { label, color } = SPEAKER[caption.role]
  const enter = pop(frame, caption.s - 0.04, 18, 220)
  const light = caption.scene === 'cta'

  return (
    <div style={{
      position: 'absolute', left: 0, right: 0, top: wide ? 958 : 1398, height: wide ? 90 : 170, fontFamily: FONT,
      display: 'flex', flexDirection: wide ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: wide ? 18 : 12,
      transform: `translateY(${(1 - enter) * 18}px)`, opacity: Math.min(1, enter * 1.4),
    }}>
      {label && (
        <span style={{ background: color, color: C.ink, fontWeight: 800, fontSize: wide ? 26 : 30, padding: '6px 18px', borderRadius: 999 }}>{label}</span>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: wide ? '0 4px' : '6px 4px', maxWidth: wide ? 1700 : 980 }}>
        {caption.words.map((word, i) => {
          const active = t >= word.s && t < (caption.words[i + 1]?.s ?? caption.e)
          const said = t >= word.s
          return (
            <span key={i} style={{
              fontSize: wide ? 50 : 60, fontWeight: 800, lineHeight: 1.2, letterSpacing: '-0.02em', padding: '2px 11px 5px', borderRadius: 14,
              color: active ? (caption.role === 'narrator' ? '#fff' : C.ink) : light ? C.ink : '#fff',
              opacity: said ? 1 : 0.55, background: active ? (light ? C.blue : color) : 'transparent',
              transform: active ? 'translateY(-3px)' : undefined,
              textShadow: light || active ? undefined : '0 3px 16px rgba(0,0,0,0.75)',
            }}>{word.w}</span>
          )
        })}
      </div>
    </div>
  )
}
