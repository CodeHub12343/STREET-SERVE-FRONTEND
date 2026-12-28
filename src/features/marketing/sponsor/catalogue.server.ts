import 'server-only';

import { env } from '@/lib/env';
import {
  isCatalogue,
  type AnnualCatalogue,
  type GiveawayCatalogue,
  type SponsorProgram,
} from './catalogue';

/**
 * Server-side read of the sponsorship catalogue for the marketing pages.
 *
 * Fetched on the server (not in the browser) so the packages are in the HTML a search engine and
 * a slow phone receive, and cached with ISR: the rate card changes rarely, and five minutes is the
 * longest a revision takes to reach every page. On any failure this returns null and the page says
 * plainly that packages could not be loaded — it never falls back to a local copy of the prices,
 * because a stale copy is exactly how the site once quoted one price and charged another.
 */
export const CATALOGUE_REVALIDATE_SECONDS = 300;

export async function getSponsorCatalogue(program: 'platform'): Promise<AnnualCatalogue | null>;
export async function getSponsorCatalogue(
  program: 'ice_cream_giveaway',
): Promise<GiveawayCatalogue | null>;
export async function getSponsorCatalogue(program: SponsorProgram) {
  const url = new URL(`${env.apiUrl}/sponsors/tiers`);
  url.searchParams.set('scope', 'catalogue');
  if (program !== 'platform') url.searchParams.set('program', program);
  try {
    const res = await fetch(url, {
      next: { revalidate: CATALOGUE_REVALIDATE_SECONDS, tags: ['sponsor-catalogue'] },
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { data?: unknown };
    return isCatalogue(body.data, program) ? body.data : null;
  } catch {
    return null;
  }
}
