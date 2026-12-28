import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { getSponsorCatalogue } from './catalogue.server';

const valid = {
  program: 'ice_cream_giveaway',
  rateCardVersion: '2026-12-r2',
  priceMode: 'one_time',
  termMonths: [3],
  tiers: [
    {
      slug: 'silver',
      name: 'Silver',
      priceCents: 300_000,
      selfServe: true,
      lines: [],
      rateCardCents: 350_000,
      benefits: {},
    },
  ],
};

afterEach(() => vi.unstubAllGlobals());

describe('getSponsorCatalogue (server)', () => {
  it('reads the catalogue scope of the program, cached for five minutes', async () => {
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ data: valid }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    expect(await getSponsorCatalogue('ice_cream_giveaway')).toEqual(valid);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      URL,
      { next: { revalidate: number } },
    ];
    expect(url.searchParams.get('scope')).toBe('catalogue');
    expect(url.searchParams.get('program')).toBe('ice_cream_giveaway');
    expect(url.pathname.endsWith('/sponsors/tiers')).toBe(true);
    expect(init.next.revalidate).toBe(300);
  });

  it('returns null — never a remembered copy — when the API fails or answers nonsense', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('nope', { status: 503 })),
    );
    expect(await getSponsorCatalogue('ice_cream_giveaway')).toBeNull();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('ECONNREFUSED');
      }),
    );
    expect(await getSponsorCatalogue('platform')).toBeNull();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ data: valid }), { status: 200 })),
    );
    // Wrong program in the body is rejected.
    expect(await getSponsorCatalogue('platform')).toBeNull();
  });
});
