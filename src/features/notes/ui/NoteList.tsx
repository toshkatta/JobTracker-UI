import { CardStack } from '@/shared/ui/CardStack.tsx';

import type { Note } from '../domain/note.ts';
import { NoNotes } from './NoNotes.tsx';
import { NoteCard } from './NoteCard.tsx';

type NoteListProps = {
  notes: Note[];
  onEdit: (note: Note) => void;
  onDelete: (note: Note) => void;
  onNoteChangeSettled: () => void;
};

export function NoteList({
  notes,
  onEdit,
  onDelete,
  onNoteChangeSettled,
}: NoteListProps) {
  return (
    <CardStack
      label="Notes"
      items={notes.map((note) => ({
        key: note.id,
        content: (
          <NoteCard
            note={note}
            onEdit={() => onEdit(note)}
            onDelete={() => onDelete(note)}
            onNoteChangeSettled={onNoteChangeSettled}
          />
        ),
      }))}
      emptyState={<NoNotes />}
    />
  );
}
