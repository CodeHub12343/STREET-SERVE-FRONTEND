/**
 * Phase 9 (master spec §15) — every public page has its own title (≤ 60 characters once the
 * " · StreetServes" template is added), its own description (≤ 155), and a canonical URL.
 *
 * Search engines truncate past those lengths and fold duplicate titles together, so a page that
 * breaks the budget silently loses its search snippet. Reads the real `metadata` exports.
 */
import { describe, expect, it, vi } from 'vitest';
import type { Metadata } from 'next';
import { DESCRIPTION_MAX, TITLE_MAX, TITLE_SUFFIX, toDescription, toTitle } from '@/lib/seo/text';
import { serializeJsonLd } from '@/lib/seo/JsonLd';
import { businessJsonLd, businessSchemaType, giveawayEventJsonLd } from '@/lib/seo/schema';
import { HOME_CITIES } from '@/lib/seo/homeCities';

vi.mock('server-only', () => ({}));
// Page modules render client components; their metadata is all this test reads.
vi.mock('@/features/marketing/components/sections', () => ({}));
vi.mock('@/features/marketing/landing', () => ({}));

async function meta(path: string): Promise<Metadata> {
  const mod = (await import(path)) as {
    metadata?: Metadata;
    generateMetadata?: () => Promise<Metadata>;
  };
  if (mod.metadata) return mod.metadata;
  return mod.generateMetadata!();
}

const PAGES = {
  '/': '@/app/(marketing)/page',
  '/sponsor': '@/app/(marketing)/sponsor/page',
  '/sponsor/ice-cream-giveaway': '@/app/(marketing)/sponsor/ice-cream-giveaway/page',
  '/ice-cream-giveaway': '@/app/(marketing)/ice-cream-giveaway/page',
  '/future-entrepreneurs': '@/app/(marketing)/future-entrepreneurs/page',
  '/help': '@/app/(marketing)/help/page',
  '/terms': '@/app/(marketing)/terms/page',
  '/privacy': '@/app/(marketing)/privacy/page',
  '/map': '@/app/(customer)/map/page',
  '/impact/rides': '@/app/(marketing)/impact/rides/page',
} as const;

function finalTitle(m: Metadata): string {
  const t = m.title;
  if (typeof t === 'string') return `${t}${TITLE_SUFFIX}`;
  if (t && typeof t === 'object' && 'absolute' in t && t.absolute) return t.absolute;
  throw new Error('page has no title');
}

describe('public page metadata', () => {
  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();

  it.each(Object.entries(PAGES))('%s fits the title and description budget', async (path, mod) => {
    const m = await meta(mod);
    const title = finalTitle(m);
    expect(title.length, title).toBeLessThanOrEqual(TITLE_MAX);
    // The brand once appeared twice ("X — StreetServes · StreetServes").
    expect(title.match(/StreetServes/g)?.length ?? 0, title).toBeLessThanOrEqual(1);
    const description = String(m.description ?? '');
    expect(description.length, description).toBeGreaterThan(50);
    expect(description.length, description).toBeLessThanOrEqual(DESCRIPTION_MAX);
    expect(m.alternates?.canonical).toBe(path);
    titles.set(path, title);
    descriptions.set(path, description);
  });

  it('no two public pages share a title or a description', () => {
    expect(new Set(titles.values()).size).toBe(titles.size);
    expect(new Set(descriptions.values()).size).toBe(descriptions.size);
  });
});

describe('text budget helpers', () => {
  it('cuts at a word boundary and only adds an ellipsis when it cut', () => {
    expect(toDescription('Short and sweet.')).toBe('Short and sweet.');
    const long = toDescription('word '.repeat(80));
    expect(long.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
    expect(long.endsWith('word…')).toBe(true);
    expect(toTitle('A'.repeat(200)).length + TITLE_SUFFIX.length).toBeLessThanOrEqual(TITLE_MAX);
  });
});

describe('structured data', () => {
  const biz = {
    id: '65a1b2c3d4e5f6a7b8c9d0e1',
    name: 'Taco </script><script>alert(1)</script> Truck',
    description: 'Tacos & more',
    logoUrl: null,
    coverPhotoUrl: 'https://x.r2.dev/c.jpg',
    categoryId: 'c1',
    hours: [
      { day: 0, open: '11:00', close: '20:00' },
      { day: 9, open: '11:00', close: '20:00' },
      { day: 1, open: 'noon', close: '20:00' },
    ],
    status: 'active',
    homeCity: 'san-jose',
  };

  it('cannot break out of its script tag, whatever a vendor types', () => {
    const out = serializeJsonLd(businessJsonLd(biz, undefined, 'San José'));
    expect(out).not.toMatch(/<\/script/i);
    expect(out).not.toContain('<');
    expect(JSON.parse(out).name).toBe(biz.name);
  });

  it('describes a business without inventing a rating, an address or a position', () => {
    const ld = businessJsonLd(biz, { _id: 'c1', slug: 'tacos', name: 'Tacos', top_level_tab: 'food' }, 'San José');
    expect(ld['@type']).toBe('FoodEstablishment');
    expect(ld).not.toHaveProperty('aggregateRating');
    expect(ld).not.toHaveProperty('address');
    expect(ld).not.toHaveProperty('geo');
    // Malformed hours are dropped, not guessed at.
    expect(ld.openingHoursSpecification).toEqual([
      expect.objectContaining({ dayOfWeek: 'https://schema.org/Sunday', opens: '11:00', closes: '20:00' }),
    ]);
    expect(ld.areaServed).toEqual({ '@type': 'City', name: 'San José, CA' });
    expect(businessSchemaType('coffee')).toBe('CafeOrCoffeeShop');
    expect(businessSchemaType('services')).toBe('LocalBusiness');
  });

  it('publishes a giveaway as a free event at its public area only', () => {
    const ld = giveawayEventJsonLd(
      { id: 'e1', title: 'Test Day', startsAt: '2027-03-01T18:00:00Z', areaLabel: 'Downtown San José' },
      'https://streetserves.com/ice-cream-giveaway',
    );
    expect(ld.isAccessibleForFree).toBe(true);
    expect(ld.offers.price).toBe(0);
    expect(ld.location.name).toBe('Downtown San José');
    expect(JSON.stringify(ld)).not.toMatch(/latitude|longitude|geo/);
  });
});

describe('home cities', () => {
  it('mirror the backend list exactly', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const backend = join(__dirname, '..', '..', '..', 'STREET-SERVE-APPLICATION-BACKEND', 'src', 'config', 'constants.ts');
    let source: string;
    try {
      source = readFileSync(backend, 'utf8');
    } catch {
      return; // the backend repo is not checked out next to this one (e.g. frontend-only CI)
    }
    const block = /export const HOME_CITIES = \[([\s\S]*?)\] as const;/.exec(source)?.[1] ?? '';
    const slugs = [...block.matchAll(/slug: '([a-z-]+)'/g)].map((m) => m[1]);
    expect(slugs).toEqual(HOME_CITIES.map((c) => c.slug));
  });
});
