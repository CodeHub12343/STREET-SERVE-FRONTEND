/**
 * `/robots.txt`. Generated (replacing the static `public/robots.txt`) so the sitemap line carries
 * the real origin and the disallow list is the same one the sitemap test checks against.
 */
import type { MetadataRoute } from 'next';
import { NON_INDEXABLE_PREFIXES, SITE_URL } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: [...NON_INDEXABLE_PREFIXES] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
