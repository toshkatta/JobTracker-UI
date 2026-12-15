import { NO_BREAK_SPACE } from '@/shared/text/characters.ts';
import { EuroAmount } from '@/shared/ui/EuroAmount.tsx';

import styles from './StyleGuidePage.module.css';

// Amounts arrive formatted: grouping digits is a feature's domain formatter.
const AMOUNTS = [
  { amount: `55${NO_BREAK_SPACE}000`, name: 'grouped' },
  { amount: '0', name: 'zero' },
  {
    amount: `2${NO_BREAK_SPACE}147${NO_BREAK_SPACE}483${NO_BREAK_SPACE}647`,
    name: 'large',
  },
  { amount: undefined, name: 'missing' },
] as const;

export function AmountSection() {
  return (
    <section className={styles.section} aria-labelledby="amounts">
      <h2 id="amounts">Amounts</h2>
      <p className={styles.label}>
        Tabular digits after a decorative euro icon; screen readers hear a
        hidden "€". A missing amount shows the text it's given instead.
      </p>
      <ul className={styles.row}>
        {AMOUNTS.map(({ amount, name }) => (
          <li key={name} className={styles.swatch}>
            <EuroAmount amount={amount} missingText="not set" />
            <code className={styles.label}>{name}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}
