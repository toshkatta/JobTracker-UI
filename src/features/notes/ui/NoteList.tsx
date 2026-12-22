import { CardStack } from '@/shared/ui/CardStack.tsx';

import type { Note } from '../domain/note.ts';
import { NoteCard } from './NoteCard.tsx';

type NoteListProps = {
  notes: Note[];
  onDelete: (note: Note) => void;
};

export function NoteList({ notes, onDelete }: NoteListProps) {
  return (
    <CardStack label="Notes">
      {notes.map((note) => (
        <li key={note.id}>
          <NoteCard note={note} onDelete={() => onDelete(note)} />
        </li>
      ))}
    </CardStack>
  );
}
