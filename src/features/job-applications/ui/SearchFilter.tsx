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
  // The ✕ disappears once the box is empty, so this moves focus to the box.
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
  function reportEnter(event: KeyboardEvent<HTMLInputElement>) {
    // An Enter that picks a word in an input method isn't meant for the search.
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      onEnter();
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
          onKeyDown={reportEnter}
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
