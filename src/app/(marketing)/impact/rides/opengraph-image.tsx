import { SHARE_CARD_SIZE, SHARE_CARD_TYPE, renderShareCard } from '@/lib/og/shareCard';

export const alt = 'The StreetServes community ride fund';
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: 'Community ride fund',
    title: 'Every ride gives back',
    subtitle: 'What the ride fund has collected and paid for, straight from the ledger.',
  });
}
