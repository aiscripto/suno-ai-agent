import '@fontsource-variable/plus-jakarta-sans'
import { Composition } from 'remotion'
import { Film } from './Film'
import wide from './generated/wide.json'
import vertical from './generated/vertical.json'
import type { Timeline } from './types'
import { FPS } from './theme'

const frames = (t: { duration: number }) => Math.round(t.duration * FPS)

export const Root = () => (
  <>
    <Composition id="wide" component={Film} width={1920} height={1080} fps={FPS}
      durationInFrames={frames(wide)} defaultProps={{ timeline: wide as unknown as Timeline }} />
    <Composition id="vertical" component={Film} width={1080} height={1920} fps={FPS}
      durationInFrames={frames(vertical)} defaultProps={{ timeline: vertical as unknown as Timeline }} />
  </>
)
