/**
 * ═══ Sponsorship catalogue — the shape every sponsorship surface renders from ═══
 *
 * The tiers, prices, quantities and rate-card values live in ONE place: the backend tier tables,
 * served by `GET /sponsors/tiers?scope=catalogue`. This module only describes that response and
 * derives display rows from it. It deliberately holds no tier data of its own — the landing page,
 * `/sponsor`, the giveaway page, the checkout and the inquiry form used to each carry a copy, and
 * a copy is a second price list waiting to drift (audit F7).
 */

export type SponsorProgram = 'platform' | 'ice_cream_giveaway';

export interface RateCardLine {
  label: string;
  valueCents: number;
}

export interface GiveawayBenefits {
  shoutouts: number;
  promotionalVideos: number;
  postcards: number;
  logoPlacement: 'standard' | 'premium' | 'priority' | 'premier';
  featuredBusinessProfile: boolean;
  spotlightVideos: number;
  eventRecognition: 'standard' | 'premium' | 'premier';
  coBrandedGiveaway: boolean;
  reporting: 'final' | 'monthly';
  categoryExclusivity: false | 'optional' | 'negotiable';
}

export interface GiveawayTier {
  slug: string;
  name: string;
  priceCents: number;
  termMonths: number;
  selfServe: boolean;
  kicker: string;
  pitch: string;
  blurb: string;
  rateCardCents: number;
  lines: RateCardLine[];
  note: string | null;
  benefits: GiveawayBenefits;
}

export interface AnnualTier {
  slug: string;
  name: string;
  kicker: string;
  priceCents: number;
  termMonths: number;
  selfServe: boolean;
  blurb: string;
  summary: string;
  deliverables: { shoutouts: number; videos: number; postcards: number };
  perks: string[];
}

interface CatalogueBase {
  rateCardVersion: string;
  priceMode: 'one_time';
  termMonths: number[];
}
export interface GiveawayCatalogue extends CatalogueBase {
  program: 'ice_cream_giveaway';
  tiers: GiveawayTier[];
}
export interface AnnualCatalogue extends CatalogueBase {
  program: 'platform';
  tiers: AnnualTier[];
}
export type SponsorCatalogue = GiveawayCatalogue | AnnualCatalogue;

/** Minimal structural check on an untrusted response — enough that rendering cannot throw. */
export function isCatalogue(raw: unknown, program: SponsorProgram): raw is SponsorCatalogue {
  if (!raw || typeof raw !== 'object') return false;
  const c = raw as Record<string, unknown>;
  if (c.program !== program || !Array.isArray(c.tiers) || c.tiers.length === 0) return false;
  return c.tiers.every((t: unknown) => {
    if (!t || typeof t !== 'object') return false;
    const r = t as Record<string, unknown>;
    if (typeof r.slug !== 'string' || typeof r.name !== 'string') return false;
    if (typeof r.priceCents !== 'number' || typeof r.selfServe !== 'boolean') return false;
    return program === 'ice_cream_giveaway'
      ? Array.isArray(r.lines) && typeof r.rateCardCents === 'number' && !!r.benefits
      : !!r.deliverables && Array.isArray(r.perks);
  });
}

/** "$3K", "$10K", "$1M" — card headline prices. */
export function shortPrice(cents: number): string {
  const dollars = cents / 100;
  if (dollars >= 1_000_000) return `$${trim(dollars / 1_000_000)}M`;
  if (dollars >= 1_000) return `$${trim(dollars / 1_000)}K`;
  return `$${trim(dollars)}`;
}
function trim(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

const LEVEL = {
  standard: 'Standard',
  premium: 'Premium',
  priority: 'Priority',
  premier: 'Premier',
} as const;

/**
 * The giveaway comparison matrix, derived from each tier's benefits so it can never disagree with
 * the cards above it or the fulfilment targets the tracker seeds. One row per benefit.
 */
export function giveawayComparison(tiers: GiveawayTier[]): {
  columnNames: string[];
  rows: { label: string; values: string[] }[];
} {
  const n = (v: number) => v.toLocaleString('en-US');
  const yes = (v: boolean) => (v ? 'Yes' : '—');
  const row = (label: string, f: (t: GiveawayTier) => string) => ({ label, values: tiers.map(f) });
  return {
    columnNames: tiers.map((t) => `${t.name} ${shortPrice(t.priceCents)}`),
    rows: [
      row('Advertising period', (t) => (t.termMonths === 3 ? '90 days' : `${t.termMonths} months`)),
      row('Social-media shout-outs', (t) => n(t.benefits.shoutouts)),
      row('Branded promotional videos', (t) => n(t.benefits.promotionalVideos)),
      row('Printed & distributed postcards', (t) => n(t.benefits.postcards)),
      row('Sponsor logo placement', (t) => LEVEL[t.benefits.logoPlacement]),
      row('Featured business profile', (t) => yes(t.benefits.featuredBusinessProfile)),
      row('Dedicated sponsor spotlight videos', (t) =>
        t.benefits.spotlightVideos > 0 ? n(t.benefits.spotlightVideos) : '—',
      ),
      row('Giveaway event recognition', (t) => LEVEL[t.benefits.eventRecognition]),
      row('Co-branded giveaway opportunity', (t) => yes(t.benefits.coBrandedGiveaway)),
      row('Campaign reporting', (t) => (t.benefits.reporting === 'monthly' ? 'Monthly' : 'Final')),
      row('Category exclusivity', (t) =>
        t.benefits.categoryExclusivity === 'optional'
          ? 'Optional'
          : t.benefits.categoryExclusivity === 'negotiable'
            ? 'Negotiable'
            : '—',
      ),
      row('Proposed rate-card value', (t) => `$${n(t.rateCardCents / 100)}`),
    ],
  };
}

/** The checkout lists self-serve tiers only; contact-only tiers go through the inquiry form. */
export function checkoutTiers(catalogue: SponsorCatalogue | null) {
  if (!catalogue) return [];
  return catalogue.tiers
    .filter((t) => t.selfServe)
    .map((t) => ({
      slug: t.slug,
      name: t.name,
      priceCents: t.priceCents,
      selfServe: true,
      blurb: t.blurb,
    }));
}

/** Options for the inquiry form's package picker. */
export function inquiryTierOptions(catalogue: SponsorCatalogue | null) {
  return [
    { value: '', label: 'Not sure yet' },
    ...(catalogue?.tiers ?? []).map((t) => ({ value: t.slug, label: t.name })),
  ];
}
