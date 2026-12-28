/**
 * `/impact/rides` — Phase 4 public community ride fund dashboard. Ledger-derived figures only.
 *
 * Indexed only once StreetServes Rideshare is open in this build's city (Phase 9): a page of zeros
 * for a service that has not opened is not something to put in search results. The sitemap reads
 * the same `open` flag, so the two switch over together with no code change.
 */
import type { Metadata } from 'next';
import { RideImpactPage } from '@/features/transport/components/RideImpactPage';
import { env } from '@/lib/env';
import { readPublic } from '@/lib/seo/publicApi.server';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const impact = await readPublic<{ open: boolean }>(
    `/impact/rides?city=${encodeURIComponent(env.defaultCity)}`,
  );
  const open = impact.ok && impact.data.open;
  return {
    title: 'Community ride fund',
    alternates: { canonical: '/impact/rides' },
    robots: open ? { index: true, follow: true } : { index: false, follow: true },
    description:
      'What the StreetServes community ride fund has collected and paid for, straight from the ledger: connection fees, sponsorships and funded rides.',
  };
}

export default function RideImpactRoute() {
  return <RideImpactPage />;
}
