import { formatDateTime, parseInstant } from '@/shared/time/instants.ts';
import { AppearingBadge } from '@/shared/ui/AppearingBadge.tsx';
import { Badge } from '@/shared/ui/Badge.tsx';
import { Button } from '@/shared/ui/Button.tsx';
import { Flag, Pencil, Trash2 } from '@/shared/ui/icons.ts';
import { TextCard } from '@/shared/ui/TextCard.tsx';

import type { Note } from '../domain/note.ts';
import { isNoteUpdated } from '../domain/noteUpdate.ts';
import { ImportantToggle } from './ImportantToggle.tsx';

type NoteCardProps = {
  note: Note;
  onEdit: () => void;
  onDelete: () => void;
  onNoteChangeSettled: () => void;
};

export function NoteCard({
  note,
  onEdit,
  onDelete,
  onNoteChangeSettled,
}: NoteCardProps) {
  const { content, important, createdAt, updatedAt } = note;

  return (
    <TextCard
      caption={
        <>
          <time dateTime={createdAt}>
            {formatDateTime(parseInstant(createdAt))}
          </time>
          {isNoteUpdated(note) && (
            <>
              {' · updated '}
              <time dateTime={updatedAt}>
                {formatDateTime(parseInstant(updatedAt))}
              </time>
            </>
          )}
        </>
      }
      badge={
        <AppearingBadge isShown={important}>
          <Badge tone="accent" icon={Flag} label="Important" />
        </AppearingBadge>
      }
      actions={
        <>
          <ImportantToggle
            note={note}
            onNoteChangeSettled={onNoteChangeSettled}
          />
          <Button
            icon={Pencil}
            iconTone="blue"
            label="Edit note"
            onClick={onEdit}
          />
          <Button
            icon={Trash2}
            iconTone="red"
            label="Delete note"
            onClick={onDelete}
          />
        </>
      }
      text={content}
    />
  );
}
