/**
 * `/ice-cream-giveaway` — the public Great Ice Cream Giveaway page (Phase 5). Live dashboard,
 * dates, registration and the road to the anticipated June 2027 attempt. Opens light, like every
 * marketing page. The sponsor sales page is `/sponsor/ice-cream-giveaway`.
 *
 * Phase 9: each upcoming event the API lists is also published as a schema.org `Event` (free,
 * located only by its public area label). No event data means no Event markup — never a placeholder.
 */
import type { Metadata } from 'next';
import { GiveawayCampaignPage } from '@/features/campaigns/components/GiveawayCampaignPage';
import { JsonLd } from '@/lib/seo/JsonLd';
import { readPublic } from '@/lib/seo/publicApi.server';
import { giveawayEventJsonLd, type PublicCampaignEvent } from '@/lib/seo/schema';
import { absoluteUrl } from '@/lib/site';

const CAMPAIGN_SLUG = 'ice-cream-2027';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'The Great Ice Cream Giveaway',
  alternates: { canonical: '/ice-cream-giveaway' },
  description:
    'Register for free ice cream at StreetServes giveaway events in Silicon Valley and follow the road to an anticipated world record attempt in June 2027.',
};

export default async function IceCreamGiveawayCampaignPage() {
  const events = await readPublic<{ upcoming: PublicCampaignEvent[] }>(
    `/campaigns/${CAMPAIGN_SLUG}/events`,
  );
  const pageUrl = absoluteUrl('/ice-cream-giveaway');
  return (
    <>
      {events.ok
        ? events.data.upcoming.map((e) => <JsonLd key={e.id} data={giveawayEventJsonLd(e, pageUrl)} />)
        : null}
      <GiveawayCampaignPage />
    </>
  );
}
