import { formatDateTime, parseInstant } from '@/shared/time/instants.ts';
import { Badge } from '@/shared/ui/Badge.tsx';
import { Flag } from '@/shared/ui/icons.ts';
import { TextCard } from '@/shared/ui/TextCard.tsx';

import type { Note } from '../domain/note.ts';

type NoteCardProps = {
  note: Note;
};

export function NoteCard({ note }: NoteCardProps) {
  const { content, important, createdAt } = note;

  return (
    <TextCard
      caption={
        <time dateTime={createdAt}>
          {formatDateTime(parseInstant(createdAt))}
        </time>
      }
      corner={
        important && <Badge tone="accent" icon={Flag} label="Important" />
      }
      text={content}
    />
  );
}
