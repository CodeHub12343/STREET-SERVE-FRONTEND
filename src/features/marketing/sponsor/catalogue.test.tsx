import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement } from 'react';

import { renderWithTheme, screen, within } from '@/test/test-utils';
import { giveawayProgram, sponsorshipTiers } from '../content';
import { SponsorshipTiers } from '../components/sections/SponsorshipTiers';
import { GiveawayCallout } from '../components/sections/GiveawayCallout';
import {
  checkoutTiers,
  giveawayComparison,
  inquiryTierOptions,
  isCatalogue,
  shortPrice,
  type AnnualCatalogue,
  type GiveawayCatalogue,
  type GiveawayTier,
} from './catalogue';

/**
 * The sponsorship surfaces render from ONE source — the backend rate card — and hold no copy of
 * it. The fixtures below stand in for `GET /sponsors/tiers?scope=catalogue` (rate card
 * 2026-12-r2); the backend's own tests pin the real table.
 */

const checkoutSpy = vi.fn();
const inquirySpy = vi.fn();
vi.mock('./SponsorCheckout', () => ({
  SponsorCheckout: (props: unknown) => {
    checkoutSpy(props);
    return <div data-testid="checkout" />;
  },
}));
vi.mock('./SponsorInquiryForm', () => ({
  SponsorInquiryForm: (props: unknown) => {
    inquirySpy(props);
    return <div data-testid="inquiry" />;
  },
}));

function g(
  slug: string,
  name: string,
  priceCents: number,
  rateCardCents: number,
  b: Partial<GiveawayTier['benefits']> & {
    shoutouts: number;
    promotionalVideos: number;
    postcards: number;
    spotlightVideos: number;
  },
  selfServe = true,
): GiveawayTier {
  return {
    slug,
    name,
    priceCents,
    termMonths: 3,
    selfServe,
    kicker: `${name} kicker`,
    pitch: `${name} pitch`,
    blurb: `${b.shoutouts} shout-outs`,
    rateCardCents,
    lines: [
      { label: `${b.shoutouts} shout-outs`, valueCents: b.shoutouts * 2_500 },
      { label: 'The rest', valueCents: rateCardCents - b.shoutouts * 2_500 },
    ],
    note: null,
    benefits: {
      logoPlacement: 'standard',
      featuredBusinessProfile: false,
      eventRecognition: 'standard',
      coBrandedGiveaway: false,
      reporting: 'final',
      categoryExclusivity: false,
      ...b,
    },
  };
}

const giveaway: GiveawayCatalogue = {
  program: 'ice_cream_giveaway',
  rateCardVersion: '2026-12-r2',
  priceMode: 'one_time',
  termMonths: [3],
  tiers: [
    g('silver', 'Silver', 300_000, 350_000, {
      shoutouts: 20,
      promotionalVideos: 14,
      postcards: 550,
      spotlightVideos: 1,
    }),
    g('gold', 'Gold', 500_000, 727_500, {
      shoutouts: 45,
      promotionalVideos: 24,
      postcards: 1_000,
      spotlightVideos: 1,
      logoPlacement: 'premium',
      featuredBusinessProfile: true,
      reporting: 'monthly',
    }),
    g('platinum', 'Platinum', 1_000_000, 1_515_000, {
      shoutouts: 80,
      promotionalVideos: 48,
      postcards: 3_000,
      spotlightVideos: 2,
      logoPlacement: 'priority',
      coBrandedGiveaway: true,
      reporting: 'monthly',
      categoryExclusivity: 'optional',
    }),
    g(
      'diamond',
      'Diamond',
      2_500_000,
      3_285_000,
      {
        shoutouts: 150,
        promotionalVideos: 96,
        postcards: 6_500,
        spotlightVideos: 4,
        logoPlacement: 'premier',
        reporting: 'monthly',
        categoryExclusivity: 'negotiable',
      },
      false,
    ),
  ],
};

function a(
  slug: string,
  name: string,
  priceCents: number,
  shoutouts: number,
  videos: number,
  postcards: number,
  selfServe = true,
) {
  return {
    slug,
    name,
    kicker: `${name} kicker`,
    priceCents,
    termMonths: 12,
    selfServe,
    blurb: `${shoutouts} shout-outs`,
    summary: `${name} summary`,
    deliverables: { shoutouts, videos, postcards },
    perks: [`${name} perk`],
  };
}

const annual: AnnualCatalogue = {
  program: 'platform',
  rateCardVersion: '2026-12-r2',
  priceMode: 'one_time',
  termMonths: [12],
  tiers: [
    a('silver', 'Silver', 1_000_000, 120, 58, 5_000),
    a('gold', 'Gold', 5_000_000, 438, 120, 10_000),
    a('platinum', 'Platinum', 10_000_000, 876, 240, 50_000),
    a('diamond', 'Diamond', 50_000_000, 876, 360, 20_000, false),
    a('kingdom-legacy', 'Kingdom Legacy', 100_000_000, 876, 438, 500_000, false),
  ],
};

function withQuery(ui: ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithTheme(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('no local copy of the rate card', () => {
  it('the marketing content no longer carries tier prices or quantities', () => {
    expect('tiers' in sponsorshipTiers).toBe(false);
    expect('packages' in giveawayProgram).toBe(false);
    expect('comparison' in giveawayProgram).toBe(false);
  });
});

describe('catalogue helpers', () => {
  it('derives the comparison matrix from the tier benefits', () => {
    const c = giveawayComparison(giveaway.tiers);
    expect(c.columnNames).toEqual(['Silver $3K', 'Gold $5K', 'Platinum $10K', 'Diamond $25K']);
    const row = (label: string) => c.rows.find((r) => r.label === label)!.values;
    expect(row('Social-media shout-outs')).toEqual(['20', '45', '80', '150']);
    expect(row('Branded promotional videos')).toEqual(['14', '24', '48', '96']);
    expect(row('Printed & distributed postcards')).toEqual(['550', '1,000', '3,000', '6,500']);
    expect(row('Dedicated sponsor spotlight videos')).toEqual(['1', '1', '2', '4']);
    expect(row('Campaign reporting')).toEqual(['Final', 'Monthly', 'Monthly', 'Monthly']);
    expect(row('Category exclusivity')).toEqual(['—', '—', 'Optional', 'Negotiable']);
    expect(row('Proposed rate-card value')).toEqual(['$3,500', '$7,275', '$15,150', '$32,850']);
  });

  it('checkout lists only self-serve tiers; the inquiry form lists every tier', () => {
    expect(checkoutTiers(giveaway).map((t) => t.slug)).toEqual(['silver', 'gold', 'platinum']);
    expect(checkoutTiers(annual).map((t) => t.slug)).toEqual(['silver', 'gold', 'platinum']);
    expect(checkoutTiers(null)).toEqual([]);
    expect(inquiryTierOptions(annual).map((o) => o.value)).toEqual([
      '',
      'silver',
      'gold',
      'platinum',
      'diamond',
      'kingdom-legacy',
    ]);
    expect(inquiryTierOptions(null)).toEqual([{ value: '', label: 'Not sure yet' }]);
  });

  it('accepts a well-formed catalogue and rejects anything else', () => {
    expect(isCatalogue(giveaway, 'ice_cream_giveaway')).toBe(true);
    expect(isCatalogue(annual, 'platform')).toBe(true);
    expect(isCatalogue(giveaway, 'platform')).toBe(false);
    expect(isCatalogue({ ...annual, tiers: [] }, 'platform')).toBe(false);
    expect(isCatalogue({ ...annual, tiers: [{ slug: 'x' }] }, 'platform')).toBe(false);
    expect(isCatalogue(null, 'platform')).toBe(false);
  });

  it('prints short prices', () => {
    expect(shortPrice(300_000)).toBe('$3K');
    expect(shortPrice(50_000_000)).toBe('$500K');
    expect(shortPrice(100_000_000)).toBe('$1M');
  });
});

describe('landing-page sections', () => {
  it('annual cards render the served quantities; contact-only tiers link to the inquiry form', () => {
    renderWithTheme(<SponsorshipTiers catalogue={annual} />);
    expect(screen.getByText('$10K')).toBeInTheDocument();
    expect(screen.getByText('$1M')).toBeInTheDocument();
    expect(screen.getAllByText('876')).toHaveLength(3);
    expect(screen.getByText('58')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Contact us about Kingdom Legacy/ })).toHaveAttribute(
      'href',
      '/sponsor?tier=kingdom-legacy#inquiry',
    );
    expect(screen.getByRole('link', { name: /Choose Silver/ })).toBeInTheDocument();
  });

  it('says so when the rate card cannot be loaded, instead of inventing one', () => {
    renderWithTheme(<SponsorshipTiers catalogue={null} />);
    expect(screen.getByRole('status')).toHaveTextContent(/couldn’t be loaded/);
    expect(screen.queryByText('$10K')).not.toBeInTheDocument();
  });

  it('the giveaway callout derives its count, starting price and postcard range', () => {
    renderWithTheme(<GiveawayCallout catalogue={giveaway} />);
    expect(screen.getByText('$3K')).toBeInTheDocument();
    expect(
      screen.getByText('550 to 6,500 postcards distributed to real households.'),
    ).toBeInTheDocument();
  });

  it('the giveaway callout drops the derived figures when the rate card is missing', () => {
    renderWithTheme(<GiveawayCallout catalogue={null} />);
    expect(screen.queryByText('$3K')).not.toBeInTheDocument();
    expect(screen.queryByText(/postcards distributed to real households/)).not.toBeInTheDocument();
    expect(screen.getByText('90 days')).toBeInTheDocument();
  });
});

describe('the giveaway sponsor page', () => {
  beforeEach(() => {
    checkoutSpy.mockClear();
    inquirySpy.mockClear();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ data: [] }), { status: 200 })),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('renders every package, its lines and the comparison from the served catalogue', async () => {
    const { IceCreamGiveawayPage } = await import('./IceCreamGiveawayPage');
    withQuery(<IceCreamGiveawayPage catalogue={giveaway} />);
    expect(
      screen.getByRole('heading', { name: '4 ways to back the giveaway.' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('$3,500.00').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /Contact us about Diamond/ })).toHaveAttribute(
      'href',
      '/sponsor/ice-cream-giveaway?tier=diamond#inquiry',
    );
    const table = screen.getByRole('table');
    const shoutRow = within(table).getByRole('row', { name: /Social-media shout-outs/ });
    expect(shoutRow).toHaveTextContent('20');
    expect(shoutRow).toHaveTextContent('150');
    // The checkout and inquiry form get the same catalogue — one source for every surface.
    expect(checkoutSpy).toHaveBeenCalledWith(
      expect.objectContaining({ catalogue: giveaway, program: 'ice_cream_giveaway' }),
    );
    expect(inquirySpy).toHaveBeenCalledWith(expect.objectContaining({ catalogue: giveaway }));
  });

  it('shows an honest notice and no comparison when the catalogue is missing', async () => {
    const { IceCreamGiveawayPage } = await import('./IceCreamGiveawayPage');
    withQuery(<IceCreamGiveawayPage catalogue={null} />);
    expect(screen.getAllByRole('status')[0]).toHaveTextContent(/couldn’t be loaded/);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
