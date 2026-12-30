import type {
  RegisteredRouter,
  ValidateLinkOptions,
} from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { LinkCard } from './LinkCard.tsx';
import { Summary, type SummaryDetail } from './Summary.tsx';
import type { TextIcon } from './TextWithIcon.tsx';

type SummaryCardProps<TLinkOptions> = {
  // Where the card leads: the whole card is one link, named by its content.
  link: ValidateLinkOptions<RegisteredRouter, TLinkOptions>;
  title: string;
  // Sits after the title's last word.
  titleIcon?: TextIcon;
  subtitle: string;
  // Sits in the top-right corner, such as a badge.
  corner: ReactNode;
  details: SummaryDetail[];
};

// One of many: a summary in a link card, under the page's own heading.
export function SummaryCard<TLinkOptions>({
  link,
  ...summary
}: SummaryCardProps<TLinkOptions>) {
  return (
    <LinkCard {...link}>
      <Summary titleLevel={2} {...summary} />
    </LinkCard>
  );
}
