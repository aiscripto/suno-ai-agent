import { AbsoluteFill, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { Captions } from './Captions'
import { Cta, Filmed, Hook, Industries, Problem, Solution, Why } from './Scenes'
import { C, FONT, FPS, StageContext, TimelineContext, ramp, useFill } from './theme'
import type { Stage } from './theme'
import type { Scene, Timeline } from './types'

const SCENES: Record<string, (p: { scene: Scene }) => React.ReactNode> = {
  hook: Hook, problem: Problem, solution: Solution, talk: Filmed, ticket: Filmed, analytics: Filmed, reports: Filmed, industries: Industries, why: Why, cta: Cta,
}

/** Brand bars sweep across each cut; the scene changes underneath them. */
const Sweep = ({ at }: { at: number }) => {
  const u = interpolate(useCurrentFrame() / FPS, [at - 0.3, at + 0.36], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.5, 0, 0.3, 1) })
  const fill = useFill()
  if (u <= 0 || u >= 1) return null
  return (
    <AbsoluteFill style={{ ...fill, overflow: 'hidden' }}>
      {[C.blue, C.cyan, C.sky].map((color, i) => (
        <div key={color} style={{ position: 'absolute', top: '-10%', height: '120%', width: '150%', background: color, transform: `translateX(${interpolate(u, [0, 1], [-190 - i * 16, 120 - i * 16])}%) skewX(-14deg)`, zIndex: i === 0 ? 3 : 2 - i }} />
      ))}
    </AbsoluteFill>
  )
}

/** Opens on the cover, so the first frame is the thumbnail. It covers the start and adds no time. */
const Cover = ({ file }: { file: string }) => {
  const frame = useCurrentFrame()
  const out = ramp(frame, 0.45, 0.8)
  if (out >= 1) return null
  return <Img src={staticFile(`brand/covers/${file}`)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 1 - out, transform: `scale(${1 + 0.08 * out})` }} />
}

export const Film = ({ timeline, cover, stage = { scale: 1, top: 0 } }: { timeline: Timeline; cover: string; stage?: Stage }) => {
  const { width, height } = useVideoConfig()
  const frame = useCurrentFrame()
  const wide = timeline.format === 'wide'
  const t = frame / FPS
  const scene = timeline.scenes.findLast((s) => t >= s.start)
  const showsApp = scene?.clip || scene?.parts
  return (
    <TimelineContext.Provider value={timeline}>
      <StageContext.Provider value={stage}>
      <AbsoluteFill style={{ background: C.ink, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 0, top: stage.top, width: width / stage.scale, height: (height - stage.top) / stage.scale, transformOrigin: '0 0', transform: `scale(${stage.scale})` }}>
        {timeline.scenes.map((s) => {
          const Body = SCENES[s.id]
          return (
            <Sequence key={s.id} name={s.title} from={Math.round(s.start * FPS)} durationInFrames={Math.round(s.duration * FPS)}>
              <Body scene={s} />
            </Sequence>
          )
        })}
        {showsApp && (
          <div style={{ position: 'absolute', fontFamily: FONT, fontSize: wide ? 21 : 26, fontWeight: 600, color: 'rgba(214,225,255,0.72)', ...(wide ? { right: 34, bottom: 18 } : { left: 0, right: 0, top: 1580, textAlign: 'center' }) }}>
            Demo data. Fictional businesses.
          </div>
        )}
        {timeline.scenes.slice(1).map((s) => <Sweep key={s.id} at={s.start} />)}
        {/* Company logo on every scene; the closing slide shows it large instead. */}
        {scene?.id !== 'cta' && (
          <Img src={staticFile('brand/aiscripto-logo-on-dark.png')} style={{ position: 'absolute', filter: 'drop-shadow(0 2px 10px rgba(3,8,28,0.7))', ...(wide ? { left: 48, bottom: 34, width: 240 } : { left: '50%', marginLeft: -115, top: 58, width: 230 }) }} />
        )}
        <Captions />
        </div>
        <Cover file={cover} />
      </AbsoluteFill>
      </StageContext.Provider>
    </TimelineContext.Provider>
  )
}
