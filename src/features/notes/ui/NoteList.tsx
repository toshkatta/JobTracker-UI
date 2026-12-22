import { CardStack } from '@/shared/ui/CardStack.tsx';

import type { Note } from '../domain/note.ts';
import { NoNotes } from './NoNotes.tsx';
import { NoteCard } from './NoteCard.tsx';

type NoteListProps = {
  notes: Note[];
  onDelete: (note: Note) => void;
};

export function NoteList({ notes, onDelete }: NoteListProps) {
  return (
    <CardStack
      label="Notes"
      items={notes.map((note) => ({
        key: note.id,
        content: <NoteCard note={note} onDelete={() => onDelete(note)} />,
      }))}
      emptyState={<NoNotes />}
    />
  );
}
