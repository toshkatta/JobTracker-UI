import type { BadgeTone } from '@/shared/ui/Badge.tsx';
import {
  CircleCheck,
  CircleX,
  Clock,
  Gift,
  MessageCircle,
  Undo2,
  type Icon,
} from '@/shared/ui/icons.ts';

import type { Status } from './jobApplication.ts';

export type StatusBadge = { label: string; tone: BadgeTone; icon: Icon };

// Each Status's glossary name, and the tone and icon the design spec gives it.
export const statusBadges = {
  APPLIED: { label: 'Applied', tone: 'blue', icon: Clock },
  INTERVIEW: { label: 'Interview', tone: 'violet', icon: MessageCircle },
  OFFER: { label: 'Offer', tone: 'orange', icon: Gift },
  ACCEPTED: { label: 'Accepted', tone: 'olive', icon: CircleCheck },
  REJECTED: { label: 'Rejected', tone: 'red', icon: CircleX },
  WITHDRAWN: { label: 'Withdrawn', tone: 'neutral', icon: Undo2 },
} satisfies Record<Status, StatusBadge>;
