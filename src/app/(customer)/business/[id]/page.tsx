import type { Metadata } from 'next';
import { MapHome } from '@/features/livemap';
import { homeCityName } from '@/lib/seo/homeCities';
import { JsonLd } from '@/lib/seo/JsonLd';
import { readPublic } from '@/lib/seo/publicApi.server';
import { businessJsonLd, type PublicBusiness, type PublicCategory } from '@/lib/seo/schema';
import { toDescription, toTitle } from '@/lib/seo/text';

/**
 * C-14 deep link — opens the business profile sheet over the map (SheetStack). Reuses MapHome with
 * the business preselected so the map context is preserved.
 *
 * Phase 9 (§15): the sheet itself renders in the browser, so this server component is where a
 * crawler and a link preview learn what the page is. It reads the same public endpoint the sheet
 * does and emits the title, description, canonical, robots rule and schema.org data from it.
 *
 * Indexing follows the API's `indexable` flag — the SAME rule that decides whether the sitemap
 * lists the profile (backend `seo.rules.ts`), so the two can never disagree. A business the API
 * says does not exist is `noindex`. When the API could not be reached, the page keeps generic
 * metadata and does not claim anything about the business.
 */
export const revalidate = 300;

async function load(id: string) {
  const [biz, categories] = await Promise.all([
    readPublic<PublicBusiness>(`/businesses/${encodeURIComponent(id)}`),
    readPublic<PublicCategory[]>('/catalog/categories', 3600),
  ]);
  const category =
    biz.ok && categories.ok ? categories.data.find((c) => c._id === biz.data.categoryId) : undefined;
  return { biz, category };
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const canonical = `/business/${params.id}`;
  const { biz, category } = await load(params.id);
  if (!biz.ok) {
    return {
      title: 'Business profile',
      alternates: { canonical },
      ...(biz.notFound ? { robots: { index: false, follow: true } } : {}),
    };
  }
  const b = biz.data;
  const city = homeCityName(b.homeCity);
  const where = city ? ` in ${city}, CA` : '';
  const kind = category?.name ? `${category.name}${where}` : `Mobile business${where}`;
  const description = toDescription(
    b.description?.trim()
      ? b.description
      : `${b.name} — ${kind}. Find them on the StreetServes live map, wave them down or order ahead.`,
  );
  const title = toTitle(category?.name ? `${b.name} · ${category.name}` : b.name);
  const images = [b.coverPhotoUrl, b.logoUrl].filter((u): u is string => Boolean(u));
  return {
    title,
    description,
    alternates: { canonical },
    robots: b.indexable ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title: b.name,
      description,
      type: 'website',
      url: canonical,
      siteName: 'StreetServes',
      ...(images.length ? { images: images.map((url) => ({ url, alt: b.name })) } : {}),
    },
    twitter: { card: images.length ? 'summary_large_image' : 'summary', title: b.name, description },
  };
}

export default async function BusinessPage({ params }: { params: { id: string } }) {
  const { biz, category } = await load(params.id);
  const b = biz.ok ? biz.data : null;
  const city = b ? homeCityName(b.homeCity) : null;
  return (
    <>
      {b?.indexable ? <JsonLd data={businessJsonLd(b, category, city)} /> : null}
      {b ? (
        /*
         * For visitors without JavaScript, who would otherwise get an empty map shell. It repeats
         * only what the profile sheet shows, so it is the same page, not a crawler-only one.
         */
        <noscript>
          <article>
            <h1>{b.name}</h1>
            {category ? <p>{category.name}{city ? ` · ${city}, CA` : ''}</p> : null}
            {b.description ? <p>{b.description}</p> : null}
            <p>Open this page with JavaScript turned on to see where they are now and to order.</p>
          </article>
        </noscript>
      ) : null}
      <MapHome initialBusinessId={params.id} />
    </>
  );
}
