import type { ReactNode } from 'react';

import type { BadgeTone } from './Badge.tsx';
import { joinTokens } from './joinTokens.ts';
import { TextWithIcon, type TextIcon } from './TextWithIcon.tsx';

import badgeStyles from './Badge.module.css';
import styles from './Summary.module.css';

export type SummaryDetail = {
  label: string;
  value: ReactNode;
  // Makes the value stand out, in the tone's text colour.
  tone?: BadgeTone;
};

type SummaryProps = {
  title: string;
  // Sits after the title's last word.
  titleIcon?: TextIcon;
  // Also makes the title larger, and on a tablet sets the details in two columns.
  isPageHeading?: boolean;
  subtitle: string;
  // Such as a badge: in the top-right corner, or under the title when the text
  // is large for the window.
  corner: ReactNode;
  // Labelled values under the title.
  details: SummaryDetail[];
};

// What a summary card and a details panel share, inside their own card.
export function Summary({
  title,
  titleIcon,
  isPageHeading = false,
  subtitle,
  corner,
  details,
}: SummaryProps) {
  const Title = isPageHeading ? 'h1' : 'h2';

  return (
    <div
      className={joinTokens([
        styles.summary,
        isPageHeading && styles.pageSummary,
      ])}
    >
      <div className={styles.heading}>
        <div className={styles.top}>
          <Title className={styles.title}>
            {titleIcon === undefined ? (
              title
            ) : (
              <TextWithIcon text={title} {...titleIcon} />
            )}
          </Title>
          <div className={styles.corner}>{corner}</div>
        </div>
        <p className={styles.subtitle}>{subtitle}</p>
      </div>
      <dl className={styles.details}>
        {details.map(({ label, value, tone }) => (
          <div key={label} className={styles.detail}>
            <dt className={styles.label}>{label}</dt>
            <dd
              className={joinTokens([
                styles.value,
                tone !== undefined && styles.toned,
                tone !== undefined && badgeStyles[tone],
              ])}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
