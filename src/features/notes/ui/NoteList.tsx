import { CardStack } from '@/shared/ui/CardStack.tsx';

import type { Note } from '../domain/note.ts';
import { NoteCard } from './NoteCard.tsx';

type NoteListProps = {
  notes: Note[];
};

export function NoteList({ notes }: NoteListProps) {
  return (
    <CardStack label="Notes">
      {notes.map((note) => (
        <li key={note.id}>
          <NoteCard note={note} />
        </li>
      ))}
    </CardStack>
  );
}
