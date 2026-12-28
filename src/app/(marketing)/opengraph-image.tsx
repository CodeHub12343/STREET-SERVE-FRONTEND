import { marketingConfig } from '@/features/marketing/marketing.config';
import { SHARE_CARD_SIZE, SHARE_CARD_TYPE, renderShareCard } from '@/lib/og/shareCard';

export const alt = 'StreetServes — the live map of your city’s mobile economy';
export const size = SHARE_CARD_SIZE;
export const contentType = SHARE_CARD_TYPE;

export default function Image() {
  return renderShareCard({
    eyebrow: marketingConfig.isLive
      ? `Live in ${marketingConfig.coverage}`
      : `Launching in ${marketingConfig.launchCity}`,
    title: 'The live map of your city’s mobile economy',
    subtitle:
      'Food trucks, mobile pros and street sellers on one map. Wave them down, skip the line, or start earning.',
  });
}
