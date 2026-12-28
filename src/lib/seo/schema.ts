/**
 * Phase 9 (master spec §15) — schema.org builders.
 *
 * Rule for every builder: describe only what the page itself shows and the API actually returned.
 * No `aggregateRating` (reviews are not on the profile's server HTML, and Google treats ratings it
 * cannot see on the page as spam), no street address or coordinates for a mobile business (it has
 * no fixed address, and its live position is not public), no invented availability.
 */
import { absoluteUrl, SITE_URL } from '@/lib/site';

const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export interface PublicBusiness {
  id: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  coverPhotoUrl: string | null;
  categoryId: string;
  hours: { day: number; open: string; close: string }[];
  status: string;
  homeCity: string | null;
  indexable?: boolean;
}

export interface PublicCategory {
  _id: string;
  slug: string;
  name: string;
  top_level_tab: string;
}

/** The schema.org type a category maps to. Food and coffee have their own; the rest are generic. */
export function businessSchemaType(tab: string | undefined): string {
  if (tab === 'food') return 'FoodEstablishment';
  if (tab === 'coffee') return 'CafeOrCoffeeShop';
  return 'LocalBusiness';
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export function businessJsonLd(
  b: PublicBusiness,
  category: PublicCategory | undefined,
  homeCityName: string | null,
) {
  const images = [b.coverPhotoUrl, b.logoUrl].filter((u): u is string => Boolean(u));
  const hours = b.hours
    .filter((h) => h.day >= 0 && h.day <= 6 && HHMM.test(h.open) && HHMM.test(h.close))
    .map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: `https://schema.org/${DAY[h.day]}`,
      opens: h.open,
      closes: h.close,
    }));
  return {
    '@context': 'https://schema.org',
    '@type': businessSchemaType(category?.top_level_tab),
    '@id': absoluteUrl(`/business/${b.id}#business`),
    name: b.name,
    url: absoluteUrl(`/business/${b.id}`),
    ...(b.description ? { description: b.description } : {}),
    ...(images.length ? { image: images } : {}),
    ...(b.logoUrl ? { logo: b.logoUrl } : {}),
    ...(category ? { additionalType: category.name } : {}),
    // Owner-declared home city: where they usually trade, never a live position.
    ...(homeCityName ? { areaServed: { '@type': 'City', name: `${homeCityName}, CA` } } : {}),
    ...(hours.length ? { openingHoursSpecification: hours } : {}),
    isPartOf: { '@type': 'WebSite', name: 'StreetServes', url: SITE_URL },
  };
}

export interface PublicCampaignEvent {
  id: string;
  title?: string | null;
  startsAt: string;
  endsAt?: string | null;
  areaLabel?: string | null;
  status?: string;
}

/**
 * One giveaway event. Free (price 0) and labelled as a giveaway, located only by its public area
 * label — the same coarse place the page prints, never a precise stop.
 */
export function giveawayEventJsonLd(e: PublicCampaignEvent, pageUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: e.title || 'StreetServes free ice cream giveaway',
    startDate: e.startsAt,
    ...(e.endsAt ? { endDate: e.endsAt } : {}),
    eventStatus:
      e.status === 'cancelled' ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    isAccessibleForFree: true,
    location: {
      '@type': 'Place',
      name: e.areaLabel || 'Silicon Valley, CA',
      address: { '@type': 'PostalAddress', addressRegion: 'CA', addressCountry: 'US' },
    },
    offers: {
      '@type': 'Offer',
      price: 0,
      priceCurrency: 'USD',
      availability: 'https://schema.org/LimitedAvailability',
      url: pageUrl,
    },
    organizer: { '@type': 'Organization', name: 'StreetServes', url: SITE_URL },
    url: pageUrl,
  };
}

export interface SponsorOfferInput {
  name: string;
  priceCents: number | null;
  /** e.g. "P90D" for a 90-day package, "P1Y" for annual. */
  duration?: string;
  pageUrl: string;
}

/**
 * The sponsorship packages as an `OfferCatalog`. Contact-only tiers (no self-serve price) are
 * listed without a price rather than with a made-up one.
 */
export function sponsorOffersJsonLd(catalogName: string, offers: SponsorOfferInput[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'OfferCatalog',
    name: catalogName,
    itemListElement: offers.map((o) => ({
      '@type': 'Offer',
      name: o.name,
      url: o.pageUrl,
      ...(o.priceCents != null
        ? { price: (o.priceCents / 100).toFixed(2), priceCurrency: 'USD' }
        : {}),
      ...(o.duration ? { eligibleDuration: { '@type': 'QuantitativeValue', name: o.duration } } : {}),
      seller: { '@type': 'Organization', name: 'StreetServes', url: SITE_URL },
    })),
  };
}

export function itemListJsonLd(name: string, items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      url: it.url,
    })),
  };
}

export function breadcrumbJsonLd(crumbs: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}
