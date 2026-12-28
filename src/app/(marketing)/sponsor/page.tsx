/**
 * `/sponsor` — the unified Sponsorships & Investors page.
 *
 * Public. It was inside the middleware's protected set, so the one page whose audience is by
 * definition not signed in redirected them to sign-in before they could read what a placement
 * costs. The payment is what's guarded now, not the reading (see SponsorCheckout).
 */
import type { Metadata } from 'next';
import { SponsorshipsInvestors } from '@/features/marketing/sponsor/SponsorshipsInvestors';
import { getSponsorCatalogue } from '@/features/marketing/sponsor/catalogue.server';
import { JsonLd } from '@/lib/seo/JsonLd';
import { sponsorOffersJsonLd } from '@/lib/seo/schema';
import { absoluteUrl } from '@/lib/site';

/** The rate card is read on the server and refreshed at most every five minutes. */
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Sponsorships & Investors',
  alternates: { canonical: '/sponsor' },
  description:
    'Annual StreetServes sponsorships from $10,000 to $1,000,000: logo placement, shout-outs, videos and branded postcards. Or talk to us about investing.',
};

export default async function SponsorPage() {
  const catalogue = await getSponsorCatalogue('platform');
  return (
    <>
      {catalogue ? (
        <JsonLd
          data={sponsorOffersJsonLd(
            'StreetServes annual sponsorships',
            catalogue.tiers.map((t) => ({
              name: `${t.name} sponsorship`,
              priceCents: t.priceCents,
              duration: `P${t.termMonths}M`,
              pageUrl: absoluteUrl('/sponsor'),
            })),
          )}
        />
      ) : null}
      <SponsorshipsInvestors catalogue={catalogue} />
    </>
  );
}
