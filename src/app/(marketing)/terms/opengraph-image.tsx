import { SHARE_CARD_SIZE, SHARE_CARD_TYPE, renderShareCard } from '@/lib/og/shareCard';

export const alt = 'StreetServes Terms of Service';
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: 'Legal',
    title: 'Terms of Service',
    subtitle: 'The terms for using StreetServes.',
  });
}
