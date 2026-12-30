import type { KeyboardEvent, Ref } from 'react';

import { Button } from '@/shared/ui/Button.tsx';
import { ControlGroup } from '@/shared/ui/ControlGroup.tsx';
import { Search, X } from '@/shared/ui/icons.ts';
import { TextField } from '@/shared/ui/TextField.tsx';

import { SEARCH_MAX_LENGTH } from '../domain/listSearch.ts';

type SearchFilterProps = {
  ref: Ref<HTMLInputElement>;
  text: string;
  onChange: (text: string) => void;
  onEnter: () => void;
  // Called by the ✕ and Escape. The ✕ disappears once the box is empty, so this
  // moves focus to the box.
  onClear: () => void;
  onLeave: () => void;
};

export function SearchFilter({
  ref,
  text,
  onChange,
  onEnter,
  onClear,
  onLeave,
}: SearchFilterProps) {
  function searchOrClear(event: KeyboardEvent<HTMLInputElement>) {
    // A key that picks or drops a word in an input method isn't for the search.
    if (event.nativeEvent.isComposing) {
      return;
    }
    if (event.key === 'Enter') {
      onEnter();
    }
    if (event.key === 'Escape' && text !== '') {
      onClear();
    }
  }

  return (
    <ControlGroup
      field={
        <TextField
          ref={ref}
          label="Search"
          icon={Search}
          placeholder="Company or position"
          maxLength={SEARCH_MAX_LENGTH}
          enterKeyHint="search"
          value={text}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          onKeyDown={searchOrClear}
          onBlur={onLeave}
          action={
            text === '' ? undefined : (
              <Button icon={X} label="Clear search" onClick={onClear} />
            )
          }
        />
      }
    />
  );
}
