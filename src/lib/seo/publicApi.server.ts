import 'server-only';

import { env, isMapDemo } from '@/lib/env';

/**
 * Phase 9 — a server-side read of a PUBLIC API endpoint, for metadata, structured data and the
 * sitemap. Same rules as the sponsorship catalogue read (`catalogue.server.ts`):
 *
 * - Cached with ISR, so crawlers and link previews never wait on the API.
 * - `{ ok: false }` on any failure. Callers then fall back to generic metadata and never to an
 *   invented value: a page must not describe a business it could not read.
 * - `notFound` is kept apart from a failure, because they mean different things to a crawler —
 *   "this page does not exist" (noindex) versus "we could not check just now" (leave it be).
 *
 * Demo builds have no backend, so they skip the call entirely rather than wait on a timeout.
 */
export type PublicRead<T> = { ok: true; data: T } | { ok: false; notFound: boolean };

export const SEO_REVALIDATE_SECONDS = 300;

export async function readPublic<T>(
  path: string,
  revalidate: number = SEO_REVALIDATE_SECONDS,
): Promise<PublicRead<T>> {
  if (isMapDemo) return { ok: false, notFound: false };
  try {
    const res = await fetch(`${env.apiUrl}${path}`, {
      next: { revalidate, tags: ['seo'] },
      signal: AbortSignal.timeout(5_000),
    });
    if (res.status === 404) return { ok: false, notFound: true };
    if (!res.ok) return { ok: false, notFound: false };
    const body = (await res.json()) as { data?: T };
    return body.data === undefined ? { ok: false, notFound: false } : { ok: true, data: body.data };
  } catch {
    return { ok: false, notFound: false };
  }
}
