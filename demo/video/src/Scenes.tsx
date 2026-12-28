import type { CSSProperties, ReactNode } from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Footage } from './Footage'
import { Browser, Bubble, Card, Mail, Mic, NoForm, Phone, Star } from './Icons'
import { C, FONT, FPS, lineAt, pop, ramp, useFill, useTimeline, useWide } from './theme'
import type { Scene } from './types'

const glass: CSSProperties = { background: 'rgba(16,28,68,0.82)', border: `1.5px solid ${C.line}`, borderRadius: 28, boxShadow: '0 30px 80px rgba(0,0,0,0.45)' }

/** Slow drifting light behind every dark scene. */
export const Backdrop = ({ tint = C.blue }: { tint?: string }) => {
  const t = useCurrentFrame() / FPS
  const fill = useFill()
  return (
    <AbsoluteFill style={{ ...fill, background: `radial-gradient(60% 70% at ${50 + 18 * Math.sin(t * 0.35)}% ${38 + 10 * Math.cos(t * 0.3)}%, ${tint}66, transparent 70%), linear-gradient(160deg, ${C.navy}, ${C.ink} 70%)` }}>
      <AbsoluteFill style={{
        backgroundImage: `linear-gradient(${C.line} 1px, transparent 1px), linear-gradient(90deg, ${C.line} 1px, transparent 1px)`,
        backgroundSize: '80px 80px', backgroundPosition: `0 ${(t * 14) % 80}px`, opacity: 0.35,
        maskImage: 'radial-gradient(70% 60% at 50% 45%, #000, transparent)',
      }} />
    </AbsoluteFill>
  )
}

const Center = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => {
  const wide = useWide()
  return <div style={{ position: 'absolute', left: 0, right: 0, top: wide ? 0 : 200, height: wide ? 940 : 1180, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, color: C.white, ...style }}>{children}</div>
}

/** Headline whose words rise in one after another. */
const Headline = ({ text, at, size, color = C.white, align = 'center' }: { text: string; at: number; size: number; color?: string; align?: 'center' | 'left' }) => {
  const frame = useCurrentFrame()
  return (
    <div style={{ fontFamily: FONT, fontSize: size, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.06, color, textAlign: align, textWrap: 'balance' }}>
      {text.split(' ').map((word, i) => {
        const p = pop(frame, at + i * 0.07, 16, 170)
        return <span key={i} style={{ display: 'inline-block', whiteSpace: 'pre', opacity: Math.min(1, p * 1.3), transform: `translateY(${(1 - p) * size * 0.55}px) rotate(${(1 - p) * 4}deg)` }}>{word}{' '}</span>
      })}
    </div>
  )
}

// ── 1. Hook: someone leaves, the door closes, nobody knows why ─────────────────
export const Hook = ({ scene }: { scene: Scene }) => {
  const frame = useCurrentFrame()
  const wide = useWide()
  const at = (id: string) => lineAt(scene, id)
  const walk = ramp(frame, -0.6, at('hook4') + 0.1)
  const closed = ramp(frame, at('hook4') - 0.05, at('hook4') + 0.4)
  const lost = ramp(frame, at('hook5') - 0.15, at('hook5') + 0.35)
  const step = Math.sin((frame / FPS) * 9) * (1 - closed)
  const size = wide ? 1 : 1.15
  const signs = [{ id: 'hook2', icon: Bubble, label: 'No complaint' }, { id: 'hook3', icon: Phone, label: 'No call' }]

  return (
    <AbsoluteFill>
      <Backdrop tint={closed > 0.5 ? '#0D1A45' : C.blue} />
      <Center>
        {/* Doorway with warm light that goes out when the door shuts */}
        <div style={{ position: 'absolute', width: 330 * size, height: 600 * size, transform: `translateY(20px) scale(${1.02 + 0.10 * walk})`, opacity: 1 - lost * 0.75, filter: `blur(${lost * 5}px)` }}>
          <div style={{ position: 'absolute', inset: -14, borderRadius: 18, background: '#22315F' }} />
          <div style={{ position: 'absolute', inset: 0, borderRadius: 8, background: 'linear-gradient(180deg,#FFE9BF,#FFB84A 78%,#E98A2E)', boxShadow: `0 0 ${170 * (1 - closed)}px ${50 * (1 - closed)}px rgba(255,184,74,0.45)` }} />
          <div style={{ position: 'absolute', left: '50%', top: '100%', width: 0, height: 0, opacity: 0.5 * (1 - closed), transform: 'translateX(-50%)', borderLeft: '300px solid transparent', borderRight: '300px solid transparent', borderBottom: '210px solid rgba(255,184,74,0.30)' }} />
          <svg viewBox="0 0 100 230" style={{ position: 'absolute', left: '50%', bottom: 6 + walk * 58, width: 215 * size, transformOrigin: '50% 100%', transform: `translateX(-50%) scale(${1 - walk * 0.45}) rotate(${step * 1.2}deg)`, opacity: 1 - closed }}>
            <g fill="#16224C">
              <circle cx="50" cy="24" r="19" />
              <path d="M28 52c6-6 38-6 44 0 5 5 7 60 5 70-1 5-8 5-9 0l-4-42v52H36V80l-4 42c-1 5-8 5-9 0-2-10 0-65 5-70z" />
              <path d={`M36 128 h13 l${-3 + step * 5} 92 h-13z`} /><path d={`M51 128 h13 l${3 - step * 5} 92 h-13z`} />
            </g>
          </svg>
          <div style={{ position: 'absolute', inset: 0, borderRadius: 8, transformOrigin: '0 50%', transform: `perspective(1400px) rotateY(${-100 * (1 - closed)}deg)`, background: 'linear-gradient(120deg,#2A3C78,#17234F)', border: '2px solid #3A4E92', opacity: closed > 0.01 ? 1 : 0 }}>
            <div style={{ position: 'absolute', right: 24, top: '50%', width: 16, height: 66, borderRadius: 9, background: C.amber }} />
          </div>
        </div>

        {/* What did not happen */}
        {signs.map(({ id, icon: Glyph, label }, i) => {
          const p = pop(frame, at(id), 13, 180)
          const strike = ramp(frame, at(id) + 0.35, at(id) + 0.6)
          const side = i ? 1 : -1
          return (
            <div key={id} style={{ position: 'absolute', transform: wide ? `translate(${side * 470}px, 0) scale(${p})` : `translate(${side * 352}px, -60px) scale(${p * 0.8})`, opacity: p * (1 - lost), textAlign: 'center' }}>
              <div style={{ ...glass, width: 220, height: 220, borderRadius: 60, display: 'grid', placeItems: 'center', position: 'relative' }}>
                <Glyph size={112} color={C.white} />
                <div style={{ position: 'absolute', width: 250 * strike, height: 13, borderRadius: 9, background: C.red, transform: 'rotate(-45deg)', boxShadow: `0 0 24px ${C.red}` }} />
              </div>
              <div style={{ marginTop: 22, fontSize: 38, fontWeight: 700, color: C.soft }}>{label}</div>
            </div>
          )
        })}
        {lost > 0 && (
          <div style={{ position: 'absolute', transform: `scale(${0.8 + 0.2 * pop(frame, at('hook5'), 11)})`, opacity: lost, fontSize: wide ? 420 : 460, fontWeight: 800, color: C.white, textShadow: `0 0 120px ${C.sky}` }}>?</div>
        )}
      </Center>
    </AbsoluteFill>
  )
}

// ── 2. Problem: empty cards, ignored surveys, public review ────────────────────
export const Problem = ({ scene }: { scene: Scene }) => {
  const frame = useCurrentFrame()
  const wide = useWide()
  const first = lineAt(scene, 'prob1')
  const slam = lineAt(scene, 'prob2') + 1.2
  const hit = pop(frame, slam, 13, 210)
  const t = frame / FPS - slam
  const shake = t > 0 && t < 0.45 ? Math.sin(t * 90) * 13 * (1 - t / 0.45) : 0
  const cards = [
    { icon: Card, title: 'Comment cards', value: '0', note: 'filled in this week', at: first },
    { icon: Mail, title: 'Survey emails', value: 'Unread', note: 'sent two days later', at: first + 1.75 },
  ]
  return (
    <AbsoluteFill style={{ transform: `translate(${shake}px, ${shake * 0.6}px)` }}>
      <Backdrop tint={t > 0 ? '#7A1530' : '#24336B'} />
      <Center style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 70 : 44 }}>
        {cards.map(({ icon: Glyph, title, value, note, at }, i) => {
          const p = pop(frame, at, 14, 150)
          return (
            <div key={title} style={{ ...glass, width: wide ? 560 : 780, padding: wide ? '52px 54px' : '40px 50px', opacity: p * (1 - hit * 0.6), transform: `translateY(${(1 - p) * 160}px) rotate(${(i ? 2.5 : -2.5) * p}deg) scale(${1 - hit * 0.08})`, filter: `blur(${hit * 5}px)` }}>
              <Glyph size={84} color={C.sky} />
              <div style={{ fontSize: 42, fontWeight: 700, marginTop: 24, color: C.soft }}>{title}</div>
              <div style={{ fontSize: 124, fontWeight: 800, letterSpacing: '-0.05em', lineHeight: 1.1 }}>{value}</div>
              <div style={{ fontSize: 34, color: C.soft, fontWeight: 500 }}>{note}</div>
            </div>
          )
        })}
        {t > -0.05 && (
          <div style={{ position: 'absolute', width: wide ? 1040 : 900, background: '#fff', color: C.ink, borderRadius: 32, padding: '50px 58px', transform: `scale(${1.7 - 0.7 * hit}) rotate(${-2 * hit}deg)`, opacity: Math.min(1, hit * 1.6), boxShadow: '0 50px 140px rgba(0,0,0,0.65)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
              <div style={{ width: 84, height: 84, borderRadius: '50%', background: '#E4E9F6', color: '#42507D', display: 'grid', placeItems: 'center', fontSize: 38, fontWeight: 800 }}>M</div>
              <div>
                <div style={{ fontSize: 34, fontWeight: 800 }}>Public review</div>
                <div style={{ fontSize: wide ? 27 : 24, color: '#5A6788', fontWeight: 600, whiteSpace: 'nowrap' }}>Posted just now. Everyone can see it.</div>
              </div>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={wide ? 58 : 44} color={i ? '#C9D1E4' : C.red} fill={!i} />)}</div>
            </div>
            <div style={{ fontSize: wide ? 56 : 54, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.15, marginTop: 32 }}>“40 minute wait. Cold food. Never going back.”</div>
          </div>
        )}
      </Center>
    </AbsoluteFill>
  )
}

// ── 3. Solution: the listening orb, the name, then the product on a tablet ──────
const Orb = ({ size }: { size: number }) => {
  const t = useCurrentFrame() / FPS
  return (
    <div style={{ width: size, height: size, position: 'relative', display: 'grid', placeItems: 'center' }}>
      {[0, 1, 2].map((i) => {
        const u = (t * 0.55 + i / 3) % 1
        return <div key={i} style={{ position: 'absolute', width: size, height: size, borderRadius: '50%', border: `3px solid ${C.cyan}`, transform: `scale(${1 + u * 0.9})`, opacity: (1 - u) * 0.6 }} />
      })}
      <div style={{ width: size, height: size, borderRadius: '50%', transform: `scale(${1 + 0.03 * Math.sin(t * 5)})`, background: 'radial-gradient(circle at 34% 26%, #9BF3FF, #19C9F5 28%, #2A62FF 66%, #0A12B8)', boxShadow: '0 0 0 10px rgba(25,217,245,0.16), 0 0 110px rgba(25,217,245,0.6)', display: 'grid', placeItems: 'center' }}>
        <Mic size={size * 0.46} color="#fff" />
      </div>
    </div>
  )
}

export const Solution = ({ scene }: { scene: Scene }) => {
  const frame = useCurrentFrame()
  const wide = useWide()
  const { brand } = useTimeline()
  const second = lineAt(scene, 'sol2')
  const orb = pop(frame, 0.1, 12, 130)
  const away = ramp(frame, second - 0.25, second + 0.35)
  const tablet = pop(frame, second, 17, 95)
  const talk = second + 2.5, find = second + 4.3
  const width = wide ? 1060 : 820
  const chips = [{ text: 'Customers just talk', at: talk, color: C.cyan }, { text: 'You find out what to fix', at: find, color: C.green }]
  return (
    <AbsoluteFill>
      <Backdrop />
      <Center style={{ flexDirection: 'column', gap: wide ? 40 : 60, opacity: 1 - away, transform: `translateY(${-away * 160}px) scale(${1 - away * 0.2})` }}>
        <div style={{ transform: `scale(${orb})`, marginBottom: 30 }}><Orb size={wide ? 270 : 320} /></div>
        <Headline text={brand.product} at={0.65} size={wide ? 176 : 158} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, opacity: ramp(frame, 1.7, 2.1), fontSize: 36, fontWeight: 600, color: C.soft }}>
          from <Img src={staticFile('brand/aiscripto-logo-on-dark.png')} style={{ height: 84 }} />
        </div>
      </Center>
      <Center style={{ perspective: 1800 }}>
        <div style={{ position: 'relative', opacity: Math.min(1, tablet * 1.3), transform: `translateY(${(1 - tablet) * 640 + (wide ? -20 : 0)}px) rotateX(${22 * (1 - tablet) + 5}deg) rotateY(${wide ? -9 + 7 * ramp(frame, second, second + 6) : 0}deg)` }}>
          <Device width={width}><Footage name="talk" width={width} zoom={false} /></Device>
          {/* Counter stand */}
          <div style={{ width: 300, height: 26, margin: '0 auto', background: 'linear-gradient(#33446F,#18244C)', borderRadius: '0 0 40px 40px' }} />
        </div>
        {chips.map((c, i) => {
          const p = pop(frame, c.at, 13, 170)
          return <div key={c.text} style={{ ...glass, position: 'absolute', ...(wide ? (i ? { right: 110, bottom: 130 } : { left: 110, top: 150 }) : (i ? { right: 60, bottom: 70 } : { left: 60, top: 70 })), padding: '24px 36px', borderRadius: 999, fontSize: wide ? 44 : 46, fontWeight: 800, transform: `scale(${p})`, opacity: p, border: `2px solid ${c.color}`, boxShadow: `0 0 60px ${c.color}55, 0 20px 50px rgba(0,0,0,0.5)` }}>
            <span style={{ display: 'inline-block', width: 18, height: 18, borderRadius: '50%', background: c.color, marginRight: 18 }} />{c.text}
          </div>
        })}
      </Center>
    </AbsoluteFill>
  )
}

const Device = ({ children, width }: { children: ReactNode; width: number }) => (
  <div style={{ width: width + 44, padding: 22, borderRadius: 46, background: 'linear-gradient(145deg,#2B3763,#0C142F)', boxShadow: '0 0 0 2px #4A5A94, 0 60px 140px rgba(0,0,0,0.6)' }}>
    <div style={{ borderRadius: 26, overflow: 'hidden' }}>{children}</div>
  </div>
)

// ── 4–7. Filmed scenes ─────────────────────────────────────────────────────────
const CHIP: Record<string, { number: string; text: string }> = {
  talk:      { number: '1', text: 'Customers just talk' },
  ticket:    { number: '2', text: 'You get a clear follow-up' },
  analytics: { number: '3', text: 'See the whole picture' },
  reports:   { number: '4', text: 'Compare every location' },
}

export const Filmed = ({ scene }: { scene: Scene }) => {
  const frame = useCurrentFrame()
  const wide = useWide()
  const enter = pop(frame, 0, 18, 110)
  const width = wide ? 1500 : 940
  const chip = CHIP[scene.id]
  const chipIn = pop(frame, 0.35, 14, 160)
  const tablet = scene.id === 'talk'
  const inner = <Footage name={scene.clip!} width={width} lead={scene.lead} />
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <Backdrop tint={tablet ? C.blue : '#2C6BFF'} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: wide ? 36 : 262, display: 'flex', justifyContent: 'center', transform: `scale(${0.93 + 0.07 * enter}) translateY(${(1 - enter) * 60}px)` }}>
        {tablet ? <Device width={width - 44}><Footage name={scene.clip!} width={width - 44} lead={scene.lead} /></Device> : (
          <div style={{ borderRadius: 24, overflow: 'hidden', boxShadow: '0 0 0 2px rgba(148,178,255,0.35), 0 50px 130px rgba(0,0,0,0.55)' }}>
            <div style={{ height: 46, background: '#E6ECF9', display: 'flex', alignItems: 'center', gap: 10, padding: '0 22px', color: '#4B5B85', fontSize: 21, fontWeight: 700, position: 'relative' }}>
              {['#FF6058', '#FFBD2E', '#28C941'].map((c) => <span key={c} style={{ width: 15, height: 15, borderRadius: '50%', background: c }} />)}
              <span style={{ position: 'absolute', left: 0, right: 0, textAlign: 'center' }}>Manager dashboard</span>
            </div>
            {inner}
          </div>
        )}
      </div>
      <div style={{ position: 'absolute', ...(wide ? { left: 74, top: 22 } : { left: 0, right: 0, top: 150, display: 'flex', justifyContent: 'center' }), transform: `translateY(${(1 - chipIn) * -90}px)`, opacity: Math.min(1, chipIn) }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 16, background: C.blue, borderRadius: 999, padding: '10px 30px 10px 12px', color: '#fff', fontWeight: 800, fontSize: wide ? 32 : 46, boxShadow: '0 14px 40px rgba(10,30,110,0.6), inset 0 0 0 2px rgba(255,255,255,0.22)' }}>
          <span style={{ width: wide ? 46 : 62, height: wide ? 46 : 62, borderRadius: '50%', background: '#fff', color: C.blue, display: 'grid', placeItems: 'center' }}>{chip.number}</span>{chip.text}
        </div>
      </div>
    </AbsoluteFill>
  )
}

// ── 8. Industries ──────────────────────────────────────────────────────────────
const TINT: Record<string, string> = { ember: '#D9571C', nexus: C.blue, emerald: '#0B9A6C', daylight: '#3B6FE8' }

export const Industries = ({ scene }: { scene: Scene }) => {
  const frame = useCurrentFrame()
  const wide = useWide()
  const { clips } = useTimeline()
  const parts = scene.parts!
  const t = frame / FPS
  const current = parts.findLastIndex((p) => t >= p.at)
  const part = parts[current]
  const grid = pop(frame, scene.gridAt!, 17, 120)
  const inGrid = t >= scene.gridAt! - 0.02
  const swap = pop(frame, part.at, 18, 150)
  const width = wide ? 1060 : 800

  if (inGrid) {
    const w = wide ? 700 : 486
    return (
      <AbsoluteFill>
        <Backdrop />
        <Center style={{ flexWrap: 'wrap', gap: wide ? '26px 34px' : '34px 24px', alignContent: 'center', padding: wide ? '0 200px' : '0 30px' }}>
          {parts.map((p, i) => {
            const show = pop(frame, scene.gridAt! + i * 0.09, 15, 150)
            return (
              <div key={p.tenantId} style={{ width: w, borderRadius: 24, overflow: 'hidden', position: 'relative', transform: `scale(${0.6 + 0.4 * show})`, opacity: show * grid, boxShadow: `0 0 0 3px ${TINT[p.theme]}, 0 24px 60px rgba(0,0,0,0.5)` }}>
                <Footage name={p.tenantId} width={w} zoom={false} lead={scene.gridAt! - 1.6} />
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '46px 24px 16px', background: 'linear-gradient(transparent, rgba(4,8,26,0.92))', fontSize: 38, fontWeight: 800 }}>{p.label}</div>
              </div>
            )
          })}
        </Center>
      </AbsoluteFill>
    )
  }
  return (
    <AbsoluteFill>
      <Backdrop tint={TINT[part.theme]} />
      <Center style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 80 : 56, padding: wide ? '0 90px' : 0 }}>
        <div style={{ width: wide ? 580 : 900, textAlign: wide ? 'left' : 'center' }}>
          <div style={{ fontSize: 34, fontWeight: 700, color: C.soft, marginBottom: 12 }}>Made for</div>
          <Headline key={part.tenantId} text={part.label} at={part.at + 0.05} size={wide ? 104 : 118} align={wide ? 'left' : 'center'} />
          <div style={{ display: 'flex', gap: 12, marginTop: 34, justifyContent: wide ? 'flex-start' : 'center' }}>
            {parts.map((p, i) => <span key={p.tenantId} style={{ height: 10, borderRadius: 9, width: i === current ? 90 : 36, background: i === current ? '#fff' : 'rgba(255,255,255,0.3)' }} />)}
          </div>
        </div>
        <div style={{ transform: `translateX(${(1 - swap) * (wide ? 420 : 300)}px) rotate(${(1 - swap) * 3}deg)`, opacity: Math.min(1, swap * 1.3) }}>
          <Device width={width}><Footage name={part.tenantId} width={width} zoom={false} lead={part.at + 0.1 - Math.max(0, clips[part.tenantId].duration - 4.2)} /></Device>
        </div>
      </Center>
    </AbsoluteFill>
  )
}

// ── 9. Easy to start, then the three results ───────────────────────────────────
export const Why = ({ scene }: { scene: Scene }) => {
  const frame = useCurrentFrame()
  const wide = useWide()
  const at = (id: string) => lineAt(scene, id)
  const turn = at('ben1') - 0.3
  const leave = ramp(frame, turn, turn + 0.35)
  const easy = [
    { icon: Phone, art: 'app', title: 'No app', at: at('why1') },
    { icon: NoForm, art: 'form', title: 'No forms', at: at('why1') + 1.45 },
    { icon: Browser, art: 'web', title: 'Runs in the browser', at: at('why2') },
  ]
  const results = [
    { text: 'Hear more customers', id: 'ben1', color: C.cyan },
    { text: 'Win back unhappy ones', id: 'ben2', color: C.amber },
    { text: 'Know what to fix first', id: 'ben3', color: C.green },
  ]
  return (
    <AbsoluteFill>
      <Backdrop />
      <Center style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 48 : 40, opacity: 1 - leave, transform: `scale(${1 - leave * 0.15})` }}>
        {easy.map(({ icon: Glyph, art, title, at: when }) => {
          const p = pop(frame, when, 14, 160)
          return (
            <div key={art} style={{ ...glass, width: wide ? 500 : 820, padding: wide ? '64px 30px' : '44px 56px', display: 'flex', flexDirection: wide ? 'column' : 'row', alignItems: 'center', gap: 36, textAlign: wide ? 'center' : 'left', transform: `translateY(${(1 - p) * 130}px) scale(${0.85 + 0.15 * p})`, opacity: Math.min(1, p * 1.2) }}>
              <div style={{ width: 170, height: 170, flexShrink: 0, borderRadius: 48, background: `linear-gradient(145deg, ${C.sky}, ${C.blue})`, display: 'grid', placeItems: 'center', boxShadow: '0 20px 50px rgba(26,75,219,0.5)' }}>
                {art === 'app' ? <NoApp /> : <Glyph size={92} color="#fff" />}
              </div>
              <div style={{ fontSize: wide ? 46 : 56, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>{title}</div>
            </div>
          )
        })}
      </Center>
      <Center style={{ flexDirection: 'column', gap: wide ? 34 : 54, opacity: leave }}>
        {results.map((r) => {
          const p = pop(frame, at(r.id), 15, 170)
          return (
            <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: wide ? 40 : 28, width: wide ? 1240 : 960, opacity: Math.min(1, p * 1.3), transform: `translateX(${(1 - p) * -200}px)` }}>
              <svg width={wide ? 120 : 96} height={wide ? 120 : 96} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                <circle cx="12" cy="12" r="11" fill={r.color} />
                <path d="m7 12.500 3.400 3.400L17 9" fill="none" stroke={C.ink} strokeWidth={2.600} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ramp(frame, at(r.id) + 0.1, at(r.id) + 0.4)} />
              </svg>
              <span style={{ fontSize: wide ? 104 : 74, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1.1, whiteSpace: 'nowrap' }}>{r.text}</span>
            </div>
          )
        })}
      </Center>
    </AbsoluteFill>
  )
}

const NoApp = () => (
  <svg width={96} height={96} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3v11m-4.500-4L12 14.500 16.500 10M4.500 17v1.500A2 2 0 0 0 6.500 20.500h11a2 2 0 0 0 2-2V17M3 3l18 18" />
  </svg>
)

// ── 10. Call to action, on white so the logo keeps its own colours ─────────────
export const Cta = ({ scene }: { scene: Scene }) => {
  const frame = useCurrentFrame()
  const wide = useWide()
  const { cta } = useTimeline()
  const fill = useFill()
  const offer = lineAt(scene, 'cta2')
  const said = offer + scene.voices.find((v) => v.id === 'cta2')!.duration
  const button = pop(frame, offer, 12, 150)
  const press = said + 0.35
  const t = frame / FPS
  const down = t > press && t < press + 0.16
  const u = ramp(frame, press - 0.8, press - 0.05)
  const ring = Math.max(0, Math.min(1, (t - press) / 0.7))
  const glow = 0.5 + 0.5 * Math.sin(t * 5)
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <AbsoluteFill style={{ ...fill, background: 'radial-gradient(80% 90% at 50% 0%, #FFFFFF, #E3EBFF 78%, #CFDCFF)' }} />
      <Center style={{ flexDirection: 'column', color: C.ink, gap: wide ? 44 : 64 }}>
        <Img src={staticFile('brand/aiscripto-logo.png')} style={{ height: wide ? 170 : 210, transform: `scale(${pop(frame, 0.1, 14)})` }} />
        <div style={{ maxWidth: wide ? 1500 : 960 }}><Headline text={cta.headline} at={lineAt(scene, 'cta1')} size={wide ? 112 : 108} color={C.ink} /></div>
        <div style={{ position: 'relative', transform: `scale(${button * (down ? 0.95 : 1)})`, marginTop: 8 }}>
          <div style={{ background: `linear-gradient(180deg, #2E63F5, ${C.blue})`, color: '#fff', fontSize: wide ? 60 : 48, fontWeight: 800, letterSpacing: '-0.02em', padding: wide ? '36px 74px' : '38px 46px', borderRadius: 999, whiteSpace: 'nowrap', boxShadow: `0 26px 70px rgba(26,75,219,${0.35 + 0.2 * glow})` }}>{cta.button}</div>
          {ring > 0 && ring < 1 && <div style={{ position: 'absolute', inset: -46 * ring, borderRadius: 999, border: `5px solid ${C.blue}`, opacity: 1 - ring }} />}
          {t > press - 0.8 && (
            <svg width={76} height={76} viewBox="0 0 24 24" style={{ position: 'absolute', left: `calc(72% + ${interpolate(u, [0, 1], [330, 0])}px)`, top: `calc(56% + ${interpolate(u, [0, 1], [210, 0])}px)`, transform: `scale(${down ? 0.85 : 1})`, filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.3))' }}>
              <path d="M4 2.500v17.200l4.600-4.300 3 6.800 3-1.300-3-6.700h6.200z" fill={C.ink} stroke="#fff" strokeWidth={1.600} strokeLinejoin="round" />
            </svg>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: wide ? 'row' : 'column', alignItems: 'center', gap: wide ? 34 : 22, opacity: ramp(frame, offer + 0.5, offer + 0.9) }}>
          <div style={{ fontSize: wide ? 48 : 58, fontWeight: 800, letterSpacing: '-0.02em', color: C.blue }}>{cta.email}</div>
          {wide && <div style={{ width: 4, height: 44, borderRadius: 2, background: '#A9B8E2' }} />}
          <div style={{ fontSize: wide ? 44 : 42, fontWeight: 700, color: '#34436F' }}>{cta.contact}</div>
        </div>
      </Center>
    </AbsoluteFill>
  )
}
