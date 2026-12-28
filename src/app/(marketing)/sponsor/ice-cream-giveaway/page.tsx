/**
 * `/sponsor/ice-cream-giveaway` — the Great Ice Cream Giveaway sponsor landing page.
 *
 * Public. Shares the marketing shell and the SponsorCheckout component with `/sponsor`; what
 * differs is the rate card (one-time 90-day packages instead of monthly), the comparison matrix,
 * and the public roster filter — see `IceCreamGiveawayPage` for the implementation.
 */
import type { Metadata } from 'next';
import { IceCreamGiveawayPage } from '@/features/marketing/sponsor/IceCreamGiveawayPage';
import { getSponsorCatalogue } from '@/features/marketing/sponsor/catalogue.server';
import { JsonLd } from '@/lib/seo/JsonLd';
import { sponsorOffersJsonLd } from '@/lib/seo/schema';
import { absoluteUrl } from '@/lib/site';

/** The rate card is read on the server and refreshed at most every five minutes. */
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Sponsor the Great Ice Cream Giveaway',
  alternates: { canonical: '/sponsor/ice-cream-giveaway' },
  description:
    'Sponsor the Great Ice Cream Giveaway in Silicon Valley: 90-day packages with shout-outs, videos, postcards and your logo at every giveaway event.',
};

export default async function IceCreamGiveawaySponsorPage() {
  const catalogue = await getSponsorCatalogue('ice_cream_giveaway');
  return (
    <>
      {catalogue ? (
        <JsonLd
          data={sponsorOffersJsonLd(
            'Great Ice Cream Giveaway sponsorships',
            catalogue.tiers.map((t) => ({
              name: `${t.name} giveaway sponsorship`,
              priceCents: t.priceCents,
              duration: 'P90D',
              pageUrl: absoluteUrl('/sponsor/ice-cream-giveaway'),
            })),
          )}
        />
      ) : null}
      <IceCreamGiveawayPage catalogue={catalogue} />
    </>
  );
}
