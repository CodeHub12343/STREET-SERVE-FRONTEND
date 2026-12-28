/**
 * `/sitemap.xml`.
 *
 * Static public pages, plus — Phase 9 (§15) — the dynamic pages read from the live API:
 *
 * - business profiles: approved and active only, via `GET /seo/businesses`, which applies the same
 *   listability rule the profile's own robots tag uses (backend `seo.rules.ts`);
 * - local landing pages (`/near/<city>/<category>`): only pairs that reach the listing threshold;
 * - public sponsor profiles: only tiers that include one;
 * - the ride-fund dashboard: only once rideshare is open in this build's city.
 *
 * Re-built at most every hour. If the API cannot be reached the sitemap still serves the static
 * pages rather than failing: a missing entry heals on the next build; a sitemap error does not.
 * Demo builds read nothing, so sample businesses can never reach a sitemap.
 */
import type { MetadataRoute } from 'next';
import { endpoints } from '@/lib/api/endpoints';
import { env } from '@/lib/env';
import { readPublic } from '@/lib/seo/publicApi.server';
import { INDEXABLE_PATHS, absoluteUrl } from '@/lib/site';

export const revalidate = 3600;

const PRIORITY: Record<(typeof INDEXABLE_PATHS)[number], number> = {
  '/': 1,
  '/map': 0.9,
  '/sponsor': 0.8,
  '/sponsor/ice-cream-giveaway': 0.8,
  '/ice-cream-giveaway': 0.8,
  '/future-entrepreneurs': 0.6,
  '/help': 0.5,
  '/terms': 0.3,
  '/privacy': 0.3,
};

type Dated = { updatedAt: string | null };
const lastModified = (d: Dated) => (d.updatedAt ? new Date(d.updatedAt) : undefined);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = INDEXABLE_PATHS.map((path) => ({
    url: absoluteUrl(path),
    changeFrequency: path === '/terms' || path === '/privacy' ? 'monthly' : 'weekly',
    priority: PRIORITY[path],
  }));

  const [businesses, localPages, sponsors, rides] = await Promise.all([
    readPublic<({ id: string } & Dated)[]>(endpoints.seo.businesses, 3600),
    readPublic<({ city: string; category: string } & Dated)[]>(endpoints.seo.localPages, 3600),
    readPublic<({ slug: string } & Dated)[]>(endpoints.seo.sponsors, 3600),
    readPublic<{ open: boolean }>(`/impact/rides?city=${encodeURIComponent(env.defaultCity)}`, 3600),
  ]);

  return [
    ...staticEntries,
    ...(rides.ok && rides.data.open
      ? [{ url: absoluteUrl('/impact/rides'), changeFrequency: 'daily' as const, priority: 0.5 }]
      : []),
    ...(localPages.ok
      ? localPages.data.map((p) => ({
          url: absoluteUrl(`/near/${p.city}/${p.category}`),
          lastModified: lastModified(p),
          changeFrequency: 'weekly' as const,
          priority: 0.6,
        }))
      : []),
    ...(businesses.ok
      ? businesses.data.map((b) => ({
          url: absoluteUrl(`/business/${b.id}`),
          lastModified: lastModified(b),
          changeFrequency: 'weekly' as const,
          priority: 0.5,
        }))
      : []),
    ...(sponsors.ok
      ? sponsors.data.map((s) => ({
          url: absoluteUrl(`/sponsor/p/${s.slug}`),
          lastModified: lastModified(s),
          changeFrequency: 'monthly' as const,
          priority: 0.3,
        }))
      : []),
  ];
}
