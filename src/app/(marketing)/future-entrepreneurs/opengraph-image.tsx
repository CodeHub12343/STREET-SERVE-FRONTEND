import { SHARE_CARD_SIZE, SHARE_CARD_TYPE, renderShareCard } from '@/lib/og/shareCard';

export const alt = 'StreetServes Future Entrepreneurs, a proposed program';
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: 'Proposed program · Not yet open',
    title: 'Future Entrepreneurs',
    subtitle: 'A proposed way for young people to fundraise, with a parent or guardian in charge.',
  });
}
