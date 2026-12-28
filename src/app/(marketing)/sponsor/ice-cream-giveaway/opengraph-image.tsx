import { SHARE_CARD_SIZE, SHARE_CARD_TYPE, renderShareCard } from '@/lib/og/shareCard';

export const alt = 'The Great Ice Cream Giveaway — sponsor packages';
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

/**
 * Copy rule (Phase 1, §17.4): the record attempt is ANTICIPATED and nothing may suggest Guinness
 * World Records has approved or endorsed it, so the card does not name them and carries the caveat.
 */
export default function Image() {
  return renderShareCard({
    accent: 'pink',
    eyebrow: 'The Great Ice Cream Giveaway',
    title: 'The road to June 2027',
    subtitle:
      'Free ice cream days across Silicon Valley with independent ice cream trucks. 90-day sponsor packages.',
    footnote: 'Anticipated record attempt, subject to approval',
  });
}
