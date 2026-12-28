import { SHARE_CARD_SIZE, SHARE_CARD_TYPE, renderShareCard } from '@/lib/og/shareCard';

export const alt = 'The Great Ice Cream Giveaway by StreetServes';
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: 'The Great Ice Cream Giveaway',
    title: 'Free ice cream across Silicon Valley',
    subtitle: 'Register for a pass and follow the road to an anticipated world record attempt in June 2027.',
  });
}
