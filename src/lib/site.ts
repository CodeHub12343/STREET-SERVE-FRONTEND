/**
 * The site's canonical origin — the one URL search engines, social cards and the sitemap use.
 *
 * `NEXT_PUBLIC_SITE_URL` overrides it (a staging deploy should NOT advertise itself as the
 * canonical site). Without it, the production domain is used, so a preview build that forgets the
 * variable still points canonicals at the real site rather than at a throwaway preview host.
 */
const raw = process.env.NEXT_PUBLIC_SITE_URL || 'https://streetserves.com';

export const SITE_URL = raw.replace(/\/+$/, '');

/** Absolute URL for a site path (`/terms` → `https://streetserves.com/terms`). */
export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * Public, indexable pages. Everything else — dashboards, checkout, payment links, verification
 * callbacks, invite links — is either private or one-off and is kept out of the index.
 */
export const INDEXABLE_PATHS = [
  '/',
  '/map',
  '/sponsor',
  '/sponsor/ice-cream-giveaway',
  '/ice-cream-giveaway',
  '/future-entrepreneurs',
  '/help',
  '/terms',
  '/privacy',
] as const;

/** Paths crawlers must not index. Prefix match. */
export const NON_INDEXABLE_PREFIXES = [
  '/admin',
  '/api',
  '/vendor',
  '/seller',
  '/hub',
  '/shelter',
  '/pay/',
  '/verify',
  '/payouts',
  '/brand/accept',
  '/gift/',
  '/sign-in',
  '/sign-up',
  '/offline',
  '/sponsor/campaign',
  '/ice-cream-giveaway/pass/',
  // Share short links redirect to a business profile; the profile is the page to index (§15).
  '/s/',
] as const;
