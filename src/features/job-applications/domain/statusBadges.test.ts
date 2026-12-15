import { describe, expect, it } from 'vitest';

import {
  CircleCheck,
  CircleX,
  Clock,
  Gift,
  MessageCircle,
  Undo2,
} from '@/shared/ui/icons.ts';

import { statusBadges } from './statusBadges.ts';

describe('statusBadges', () => {
  it.each([
    { status: 'APPLIED', name: 'Applied', tone: 'blue', icon: Clock },
    {
      status: 'INTERVIEW',
      name: 'Interview',
      tone: 'violet',
      icon: MessageCircle,
    },
    { status: 'OFFER', name: 'Offer', tone: 'orange', icon: Gift },
    { status: 'ACCEPTED', name: 'Accepted', tone: 'olive', icon: CircleCheck },
    { status: 'REJECTED', name: 'Rejected', tone: 'red', icon: CircleX },
    { status: 'WITHDRAWN', name: 'Withdrawn', tone: 'neutral', icon: Undo2 },
  ] as const)(
    'shows $status as "$name", in the $tone tone',
    ({ status, name, tone, icon }) => {
      expect(statusBadges[status]).toEqual({ label: name, tone, icon });
    },
  );
});
