export type Role = 'narrator' | 'customer' | 'agent'
export type Word = { w: string; s: number; e: number }
export type Caption = { role: Role; scene: string; line: string; words: Word[]; s: number; e: number }
export type SpokenLine = { id: string; at: number; start: number; duration: number; role: Role }

export type ClipEvent =
  | { t: number; type: 'cursor'; x: number; y: number }
  | { t: number; type: 'click'; x: number; y: number }
  | { t: number; type: 'tap'; x: number; y: number }
  | { t: number; type: 'focus'; x: number; y: number; zoom: number }
  | { t: number; type: 'highlight'; x: number; y: number; w: number; h: number; seconds: number }
  | { t: number; type: 'voice'; id: string }
  | { t: number; type: 'success' }

export type Clip = { duration: number; size: { width: number; height: number }; events: ClipEvent[] }
export type IndustryPart = { tenantId: string; label: string; theme: string; line: string; at: number; length: number }

export type Scene = {
  id: string; title: string; start: number; duration: number; voices: SpokenLine[]
  clip?: string; lead?: number; parts?: IndustryPart[]; gridAt?: number
}

export type Timeline = {
  format: 'wide' | 'vertical'; duration: number; scenes: Scene[]; captions: Caption[]
  clips: Record<string, Clip>
  brand: { company: string; product: string; handle: string }
  cta: { headline: string; button: string; email: string; contact: string }
}
