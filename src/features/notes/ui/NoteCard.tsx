import { formatDateTime, parseInstant } from '@/shared/time/instants.ts';
import { Badge } from '@/shared/ui/Badge.tsx';
import { Button } from '@/shared/ui/Button.tsx';
import { Flag, Trash2 } from '@/shared/ui/icons.ts';
import { TextCard } from '@/shared/ui/TextCard.tsx';

import type { Note } from '../domain/note.ts';

type NoteCardProps = {
  note: Note;
  onDelete: () => void;
};

export function NoteCard({ note, onDelete }: NoteCardProps) {
  const { content, important, createdAt } = note;
  const writtenAt = formatDateTime(parseInstant(createdAt));

  return (
    <TextCard
      caption={<time dateTime={createdAt}>{writtenAt}</time>}
      corner={
        important && <Badge tone="accent" icon={Flag} label="Important" />
      }
      actions={
        <Button
          variant="ghost"
          icon={Trash2}
          label={`Delete note from ${writtenAt}`}
          onClick={onDelete}
        />
      }
      text={content}
    />
  );
}
