import { createContext, useContext } from 'react'
import { Easing, interpolate, spring } from 'remotion'
import type { Scene, Timeline } from './types'

export const FPS = 30
export const FONT = "'Plus Jakarta Sans Variable', sans-serif"
export const C = {
  ink: '#060B1E', navy: '#0B1433', line: 'rgba(148,178,255,0.18)',
  blue: '#1A4BDB', sky: '#4A7CFF', cyan: '#19D9F5', white: '#F5F8FF', soft: '#A9B8DC',
  red: '#FF4D5E', amber: '#FFB84A', green: '#2BD98F',
}

/**
 * How the vertical layout sits in the frame. 4:5 and stories reuse it, scaled:
 * `top` is where the layout starts, in frame pixels, so it clears the app's own buttons.
 */
export type Stage = { scale: number; top: number }
export const StageContext = createContext<Stage>({ scale: 1, top: 0 })
/** Style for full-bleed layers, which must also fill the space above the layout. */
export const useFill = () => {
  const { scale, top } = useContext(StageContext)
  const above = Math.max(0, top) / scale
  // Two extra pixels each side hide the seam that scaling can leave at the edge.
  return { top: -above - 2, left: -2, width: 'calc(100% + 4px)', height: `calc(100% + ${above + 4}px)` }
}

export const TimelineContext = createContext<Timeline>(null as unknown as Timeline)
export const useTimeline = () => useContext(TimelineContext)
export const useWide = () => useTimeline().format === 'wide'

/** Seconds from scene start at which a line begins. */
export const lineAt = (scene: Scene, id: string) => {
  const line = scene.voices.find((v) => v.id === id)
  if (!line) throw new Error(`${scene.id} has no line ${id}`)
  return line.at
}

/** 0 to 1 spring starting at `at` seconds. */
export const pop = (frame: number, at: number, damping = 15, stiffness = 140) =>
  spring({ frame: frame - at * FPS, fps: FPS, config: { damping, stiffness, mass: 0.8 } })

/** Eased 0 to 1 ramp over [from, to] seconds. */
export const ramp = (frame: number, from: number, to: number) =>
  interpolate(frame / FPS, [from, to], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) })
