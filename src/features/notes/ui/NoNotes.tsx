import { EmptyState } from '@/shared/ui/EmptyState.tsx';
import { NotebookPen } from '@/shared/ui/icons.ts';

export function NoNotes() {
  return (
    <EmptyState
      icon={NotebookPen}
      message="No notes yet. Write down what happened or what to ask next."
    />
  );
}
