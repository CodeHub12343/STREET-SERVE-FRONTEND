import { SHARE_CARD_SIZE, SHARE_CARD_TYPE, renderShareCard } from '@/lib/og/shareCard';

export const alt = 'StreetServes help and support';
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: 'Help & support',
    title: 'How can we help?',
    subtitle: 'Answers about line-up discounts, wave-downs, orders and payouts, and how to reach us.',
  });
}
