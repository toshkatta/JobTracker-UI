import { Card } from '@/shared/ui/Card.tsx';
import { LinkCard } from '@/shared/ui/LinkCard.tsx';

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
    </section>
  );
}
