import '@fontsource-variable/plus-jakarta-sans'
import { Composition } from 'remotion'
import { Film } from './Film'
import wide from './generated/wide.json'
import vertical from './generated/vertical.json'
import story from './generated/story.json'
import type { Timeline } from './types'
import { FPS } from './theme'

const frames = (t: { duration: number }) => Math.round(t.duration * FPS)

export const Root = () => (
  <>
    <Composition id="wide" component={Film} width={1920} height={1080} fps={FPS}
      durationInFrames={frames(wide)} defaultProps={{ timeline: wide as unknown as Timeline, cover: 'cover-16x9.jpg' }} />
    <Composition id="vertical" component={Film} width={1080} height={1920} fps={FPS}
      durationInFrames={frames(vertical)} defaultProps={{ timeline: vertical as unknown as Timeline, cover: 'cover-9x16.jpg' }} />
    <Composition id="portrait" component={Film} width={1080} height={1350} fps={FPS}
      durationInFrames={frames(vertical)} defaultProps={{ timeline: vertical as unknown as Timeline, cover: 'cover-4x5.jpg', stage: { scale: 0.85, top: -32 } }} />
    <Composition id="story" component={Film} width={1080} height={1920} fps={FPS}
      durationInFrames={frames(story)} defaultProps={{ timeline: story as unknown as Timeline, cover: 'cover-9x16.jpg', stage: { scale: 0.82, top: 207 } }} />
  </>
)
