import type { BadgeTone } from '@/shared/ui/Badge.tsx';

// Tones only: the tone and icon each Status gets is the job-applications
// domain's mapping (ADR 0001), so every badge here has the same generic icon.
export const TONES = [
  { tone: 'blue', label: 'Blue' },
  { tone: 'violet', label: 'Violet' },
  { tone: 'orange', label: 'Orange' },
  { tone: 'olive', label: 'Olive' },
  { tone: 'red', label: 'Red' },
  { tone: 'neutral', label: 'Neutral' },
  { tone: 'accent', label: 'Accent' },
] as const satisfies readonly { tone: BadgeTone; label: string }[];
