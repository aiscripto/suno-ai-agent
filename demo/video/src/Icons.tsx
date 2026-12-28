import type { ReactNode } from 'react'

const Icon = ({ size, color = 'currentColor', children }: { size: number; color?: string; children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">{children}</svg>
)
type P = { size: number; color?: string }

export const Bubble  = (p: P) => <Icon {...p}><path d="M21 12a8 8 0 0 1-8 8H4l2.2-3A8 8 0 1 1 21 12z" /><path d="M9 10.5h7M9 14h4" /></Icon>
export const Phone   = (p: P) => <Icon {...p}><path d="M5 3.5h3.6l1.7 4.4-2.2 1.5a12 12 0 0 0 6.5 6.5l1.5-2.2 4.4 1.7V19a1.8 1.8 0 0 1-2 1.8A16.7 16.7 0 0 1 3.2 5.500A1.8 1.8 0 0 1 5 3.500z" /></Icon>
export const Mail    = (p: P) => <Icon {...p}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7.500 8 6 8-6" /></Icon>
export const Card    = (p: P) => <Icon {...p}><rect x="5" y="3" width="14" height="18" rx="2.500" /><path d="M9 8h6M9 12h6M9 16h3" /></Icon>
export const Mic     = (p: P) => <Icon {...p}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" /></Icon>
export const Browser = (p: P) => <Icon {...p}><rect x="3" y="4" width="18" height="16" rx="2.500" /><path d="M3 9h18M6.500 6.500h.01M9 6.500h.01" /></Icon>
export const Tablet  = (p: P) => <Icon {...p}><rect x="4.500" y="2.500" width="15" height="19" rx="2.500" /><path d="M11 18.500h2" /></Icon>
export const NoForm  = (p: P) => <Icon {...p}><rect x="5" y="3" width="14" height="18" rx="2.500" /><path d="M9 8h6M9 12h6M3 21 21 3" /></Icon>
export const Star    = ({ size, color, fill }: P & { fill: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><path d="m12 2.600 2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.500l-5.900 3.100 1.200-6.500L2.500 9.500l6.600-.900z" fill={fill ? color : 'none'} stroke={color} strokeWidth={1.500} strokeLinejoin="round" /></svg>
)
