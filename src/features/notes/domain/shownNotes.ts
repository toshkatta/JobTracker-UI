import type { Note } from './note.ts';

export type NoteFlag = { noteId: string; isImportant: boolean };

type UnansweredChanges = {
  savedNotes: Note[];
  idsBeingDeleted: (string | undefined)[];
  flagsBeingSaved: (NoteFlag | undefined)[];
};

// The Notes as the User left them, ahead of the API's answers.
export function getShownNotes({
  savedNotes,
  idsBeingDeleted,
  flagsBeingSaved,
}: UnansweredChanges): Note[] {
  return savedNotes
    .filter(({ id }) => !idsBeingDeleted.includes(id))
    .map((note) => {
      const flag = flagsBeingSaved.find((change) => change?.noteId === note.id);
      return flag === undefined
        ? note
        : { ...note, important: flag.isImportant };
    });
}
