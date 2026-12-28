import { SHARE_CARD_SIZE, SHARE_CARD_TYPE, renderShareCard } from '@/lib/og/shareCard';

export const alt = 'StreetServes Privacy Policy';
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: 'Legal',
    title: 'Privacy Policy',
    subtitle: 'What StreetServes collects, why, and the choices you have.',
  });
}
