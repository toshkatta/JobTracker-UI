import { Badge } from '@/shared/ui/Badge.tsx';
import { Card } from '@/shared/ui/Card.tsx';
import { CardGrid } from '@/shared/ui/CardGrid.tsx';
import { Flag, Info } from '@/shared/ui/icons.ts';
import { LinkCard } from '@/shared/ui/LinkCard.tsx';
import { Summary } from '@/shared/ui/Summary.tsx';
import { SummaryCard } from '@/shared/ui/SummaryCard.tsx';

import { CardStackDemo } from './CardStackDemo.tsx';
import { NarrowTextCardDemo } from './NarrowTextCardDemo.tsx';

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
        1 column below 640px, 2 up to 1024px, 3 above. Long text wraps, the
        cards in a row share one height, and their details line up. An icon
        after the title stays with its last word, and hovering it says what it
        means. A value can take a badge tone&apos;s text colour.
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
            titleIcon={{ tone: 'accent', icon: Flag, label: 'What it means' }}
            subtitle="A subtitle that is also long enough to wrap onto more lines"
            corner={<Badge tone="neutral" icon={Info} label="Neutral" />}
            details={[
              { label: 'First label', value: '2 Dec 2026' },
              { label: 'Second label', value: '27 days ago', tone: 'orange' },
            ]}
          />
        </li>
      </CardGrid>
      <h3>Summary that heads its page</h3>
      <p className={pageStyles.label}>
        A larger title and a subtitle in the text colour. From 640px to 1023px
        the details stand in two columns.
      </p>
      <Card>
        <Summary
          title="Acme"
          isPageHeading
          subtitle="Backend Engineer"
          corner={<Badge tone="blue" icon={Info} label="Blue" />}
          details={[
            { label: 'First label', value: '2 Dec 2026' },
            { label: 'Second label', value: '9 Dec 2026' },
            { label: 'Third label', value: '12 Dec 2026' },
            { label: 'Fourth label', value: '15 Dec 2026' },
          ]}
        />
      </Card>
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
      <CardStackDemo />
      <NarrowTextCardDemo />
    </section>
  );
}
