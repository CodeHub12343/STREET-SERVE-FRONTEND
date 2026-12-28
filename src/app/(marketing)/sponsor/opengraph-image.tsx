import { SHARE_CARD_SIZE, SHARE_CARD_TYPE, renderShareCard } from '@/lib/og/shareCard';

export const alt = 'StreetServes sponsorships and investors';
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: 'Sponsorships & investors',
    title: 'Put your brand on the live map',
    subtitle:
      'Annual sponsorship packages with logo placement, shout-outs, videos and branded postcards.',
  });
}
