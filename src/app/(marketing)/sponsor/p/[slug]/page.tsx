/**
 * `/sponsor/p/[slug]` — public sponsor profile.
 *
 * Lives under `/sponsor/p/` rather than `/sponsor/[slug]` so it does NOT collide with the two
 * fixed child routes (`/sponsor/campaign`, `/sponsor/ice-cream-giveaway`). Nested routing in
 * Next's App Router cannot have both a dynamic segment and a fixed sibling without the fixed one
 * winning; the `/p/` scoping is the simplest way to keep the two mental models apart.
 *
 * Phase 9: the title and description come from the sponsor's public profile, read on the server.
 * A profile the API does not publish (inactive, or a tier without a profile) is `noindex`.
 */
import type { Metadata } from 'next';
import { SponsorProfilePage } from '@/features/marketing/sponsor/SponsorProfilePage';
import { readPublic } from '@/lib/seo/publicApi.server';
import { toDescription, toTitle } from '@/lib/seo/text';

interface PublicSponsor {
  name: string;
  logoUrl: string | null;
  about: string | null;
  slug: string;
}

export const revalidate = 300;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const res = await readPublic<PublicSponsor>(`/sponsors/${encodeURIComponent(params.slug)}`);
  if (!res.ok) {
    return {
      title: 'Sponsor profile',
      ...(res.notFound ? { robots: { index: false, follow: true } } : {}),
    };
  }
  const s = res.data;
  const description = toDescription(
    s.about?.trim() ? s.about : `${s.name} sponsors StreetServes, the live map of mobile businesses in Silicon Valley.`,
  );
  return {
    title: toTitle(`${s.name} · Sponsor`),
    description,
    alternates: { canonical: `/sponsor/p/${s.slug}` },
    openGraph: {
      title: `${s.name} — StreetServes sponsor`,
      description,
      url: `/sponsor/p/${s.slug}`,
      ...(s.logoUrl ? { images: [{ url: s.logoUrl, alt: s.name }] } : {}),
    },
  };
}

export default function PublicSponsorProfileRoute({ params }: { params: { slug: string } }) {
  return <SponsorProfilePage slug={params.slug} />;
}
