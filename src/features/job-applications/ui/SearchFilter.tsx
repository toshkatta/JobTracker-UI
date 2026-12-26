import { useRef, type KeyboardEvent } from 'react';

import { Button } from '@/shared/ui/Button.tsx';
import { ControlGroup } from '@/shared/ui/ControlGroup.tsx';
import { Search, X } from '@/shared/ui/icons.ts';
import { TextField } from '@/shared/ui/TextField.tsx';

import { SEARCH_MAX_LENGTH } from '../domain/listSearch.ts';

type SearchFilterProps = {
  text: string;
  onChange: (text: string) => void;
  onEnter: () => void;
  onClear: () => void;
  onLeave: () => void;
};

export function SearchFilter({
  text,
  onChange,
  onEnter,
  onClear,
  onLeave,
}: SearchFilterProps) {
  const boxRef = useRef<HTMLInputElement>(null);

  function reportEnter(event: KeyboardEvent<HTMLInputElement>) {
    // An Enter that picks a word in an input method isn't meant for the search.
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      onEnter();
    }
  }

  function clearBox() {
    boxRef.current?.focus();
    onClear();
  }

  return (
    <ControlGroup
      field={
        <TextField
          ref={boxRef}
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
              <Button icon={X} label="Clear search" onClick={clearBox} />
            )
          }
        />
      }
    />
  );
}
