/**
 * `/near/<city>/<category>` — Phase 9 local landing pages (master spec §15).
 *
 * Exists ONLY where the API has enough real, listable businesses for the pair (backend
 * `seo.service.localPage`); everything else is a 404, so the site never publishes thin or
 * templated location pages. Rendered on demand and cached for an hour; the sitemap lists exactly
 * the pairs `GET /seo/local-pages` returns.
 */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LocalListingPage } from '@/features/seo/LocalListingPage';
import { endpoints } from '@/lib/api/endpoints';
import type { LocalPageData } from '@/features/seo/localPage';
import { JsonLd } from '@/lib/seo/JsonLd';
import { readPublic } from '@/lib/seo/publicApi.server';
import { breadcrumbJsonLd, itemListJsonLd } from '@/lib/seo/schema';
import { toDescription, toTitle } from '@/lib/seo/text';
import { absoluteUrl } from '@/lib/site';

export const revalidate = 3600;

type Params = { params: { city: string; category: string } };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

async function load({ city, category }: Params['params']) {
  if (!SLUG.test(city) || !SLUG.test(category)) notFound();
  const res = await readPublic<LocalPageData>(endpoints.seo.local(city, category), 3600);
  if (!res.ok) {
    if (res.notFound) notFound();
    // The API could not be reached: an error (retried by crawlers), never an empty page.
    throw new Error('Local page could not be loaded');
  }
  return res.data;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const d = await load(params);
  const path = `/near/${d.city}/${d.category}`;
  const title = toTitle(`${d.categoryName} in ${d.cityName}, CA`);
  const description = toDescription(
    `${d.businesses.length} ${d.categoryName.toLowerCase()} that call ${d.cityName} home, on StreetServes. See their menus and find who is out now on the live map.`,
  );
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, type: 'website', siteName: 'StreetServes' },
  };
}

export default async function LocalPage({ params }: Params) {
  const d = await load(params);
  const path = `/near/${d.city}/${d.category}`;
  return (
    <>
      <JsonLd
        data={itemListJsonLd(
          `${d.categoryName} in ${d.cityName}, CA`,
          d.businesses.map((b) => ({ name: b.name, url: absoluteUrl(`/business/${b.id}`) })),
        )}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'StreetServes', path: '/' },
          { name: `${d.categoryName} in ${d.cityName}`, path },
        ])}
      />
      <LocalListingPage data={d} />
    </>
  );
}
