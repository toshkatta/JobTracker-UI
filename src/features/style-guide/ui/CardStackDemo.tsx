import { useState } from 'react';

import { Badge } from '@/shared/ui/Badge.tsx';
import { Button } from '@/shared/ui/Button.tsx';
import { CardStack } from '@/shared/ui/CardStack.tsx';
import { EmptyState } from '@/shared/ui/EmptyState.tsx';
import { Info, Plus, Trash2 } from '@/shared/ui/icons.ts';
import { TextCard } from '@/shared/ui/TextCard.tsx';

import pageStyles from './StyleGuidePage.module.css';

const FIRST_CARDS = [
  { id: 1, text: 'Two things to bring:\n  - the first\n  - the second' },
  { id: 2, text: `A long word: ${'abcdefghij'.repeat(20)}` },
];

export function CardStackDemo() {
  const [cards, setCards] = useState(FIRST_CARDS);
  const [nextId, setNextId] = useState(FIRST_CARDS.length + 1);

  function addCard() {
    setCards([...cards, { id: nextId, text: `Card ${nextId}` }]);
    setNextId(nextId + 1);
  }

  return (
    <>
      <h3>Text cards in a card stack</h3>
      <p className={pageStyles.label}>
        One column. The text keeps its line breaks and spaces, and a long word
        wraps. Added cards unfold, removed ones fold away.
      </p>
      <CardStack
        label="Text cards"
        items={cards.map(({ id, text }) => ({
          key: String(id),
          content: (
            <TextCard
              caption="2 Dec 2026, 14:00"
              corner={
                id === 2 && <Badge tone="accent" icon={Info} label="Accent" />
              }
              actions={
                <Button
                  icon={Trash2}
                  iconTone="red"
                  label={`Remove card ${id}`}
                  onClick={() => {
                    setCards(cards.filter((card) => card.id !== id));
                  }}
                />
              }
              text={text}
            />
          ),
        }))}
        emptyState={<EmptyState icon={Info} message="No cards." />}
      />
      <div className={pageStyles.row}>
        <Button icon={Plus} onClick={addCard}>
          Add a card
        </Button>
      </div>
    </>
  );
}
