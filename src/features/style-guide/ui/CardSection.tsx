import { Badge } from '@/shared/ui/Badge.tsx';
import { Button } from '@/shared/ui/Button.tsx';
import { Card } from '@/shared/ui/Card.tsx';
import { CardGrid } from '@/shared/ui/CardGrid.tsx';
import { CardStack } from '@/shared/ui/CardStack.tsx';
import { Info, Mail } from '@/shared/ui/icons.ts';
import { LinkCard } from '@/shared/ui/LinkCard.tsx';
import { SummaryCard } from '@/shared/ui/SummaryCard.tsx';
import { TextCard } from '@/shared/ui/TextCard.tsx';

import styles from './CardSection.module.css';
import pageStyles from './StyleGuidePage.module.css';

export function CardSection() {
  return (
    <section className={pageStyles.section} aria-labelledby="cards">
      <h2 id="cards">Cards</h2>
      <div className={styles.cards}>
        <Card>
          <h3 className={styles.title}>Plain card</h3>
          <p className={styles.text}>A bordered surface with no shadow.</p>
        </Card>
        <LinkCard to="/style-guide" hash="cards">
          <h3 className={styles.title}>Backend Engineer</h3>
          <p className={styles.text}>Acme</p>
        </LinkCard>
      </div>
      <h3>Summary link cards in a card grid</h3>
      <p className={pageStyles.label}>
        1 column below 640px, 2 up to 1024px, 3 above. Long text wraps, and the
        cards in a row share one height.
      </p>
      <CardGrid label="Summary cards">
        <li>
          <SummaryCard
            link={{ to: '/style-guide', hash: 'cards' }}
            title="Acme"
            subtitle="Backend Engineer"
            corner={<Badge tone="blue" icon={Info} label="Blue" />}
            details={[
              { label: 'First label', value: '2 Dec 2026' },
              { label: 'Second label', value: '9 Dec 2026' },
            ]}
          />
        </li>
        <li>
          <SummaryCard
            link={{ to: '/style-guide', hash: 'cards' }}
            title="A title long enough to wrap onto a second line"
            subtitle="A subtitle that is also long enough to wrap onto more lines"
            corner={<Badge tone="neutral" icon={Info} label="Neutral" />}
            details={[
              { label: 'First label', value: '2 Dec 2026' },
              { label: 'Second label', value: '9 Dec 2026' },
            ]}
          />
        </li>
      </CardGrid>
      <h3>Card grid while the next cards load</h3>
      <p className={pageStyles.label}>
        The cards on screen stay, dimmed, with the list busy.
      </p>
      <CardGrid label="Reloading summary cards" state="reloading">
        <li>
          <SummaryCard
            link={{ to: '/style-guide', hash: 'cards' }}
            title="Acme"
            subtitle="Backend Engineer"
            corner={<Badge tone="blue" icon={Info} label="Blue" />}
            details={[
              { label: 'First label', value: '2 Dec 2026' },
              { label: 'Second label', value: '9 Dec 2026' },
            ]}
          />
        </li>
      </CardGrid>
      <h3>Text cards in a card stack</h3>
      <p className={pageStyles.label}>
        One column. The text keeps its line breaks and spaces, and a long word
        wraps.
      </p>
      <CardStack label="Text cards">
        <li>
          <TextCard
            caption="2 Dec 2026, 14:00"
            text={'Two things to bring:\n  - the first\n  - the second'}
          />
        </li>
        <li>
          <TextCard
            caption="9 Dec 2026, 14:30"
            corner={<Badge tone="accent" icon={Info} label="Accent" />}
            actions={<Button variant="ghost" icon={Mail} label="Action" />}
            text={`A long word: ${'abcdefghij'.repeat(20)}`}
          />
        </li>
      </CardStack>
    </section>
  );
}
