/**
 * Landing page ('/') — public, server-rendered. The live-map hero, then the
 * scroll-driven 3D sections in `features/marketing/landing`, plus JSON-LD (Organization + FAQPage built from the same content module the
 * visible FAQ renders — LANDING_PAGE_ACCESSIBILITY.md §2, Checklist §9).
 */
import type { Metadata } from 'next';
import { faq } from '@/features/marketing/content';
import { marketingConfig } from '@/features/marketing/marketing.config';
import { getSponsorCatalogue } from '@/features/marketing/sponsor/catalogue.server';
import { heroMapStyleUrl } from '@/lib/map/mapbox';
import { SITE_URL, absoluteUrl } from '@/lib/site';
import { FaqSection, HeroSection, MetricsStrip, PartnersSection, Testimonials } from '@/features/marketing/components/sections';
import {
  Closing,
  FeatureDeck,
  GoodStack,
  ReceiptSection,
  RideFund,
  RoleCube,
  SponsorSteps,
  WaveStory,
} from '@/features/marketing/landing';

const title = 'StreetServes — the live map of your city’s mobile economy';
const description =
  `Food trucks, mobile pros and street sellers on one live map. Wave one down, join a line, or sell with nothing upfront. ${
    marketingConfig.isLive
      ? `Live in ${marketingConfig.coverage}.`
      : `Launching in ${marketingConfig.launchCity}.`
  }`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: '/' },
  openGraph: {
    title,
    description,
    type: 'website',
    url: '/',
    siteName: 'StreetServes',
    // The 1200×630 card comes from ./opengraph-image.tsx, which Next.js serves as og:image and
    // twitter:image. The square logo used to be cropped badly by every network.
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
  },
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'StreetServes',
  url: SITE_URL,
  description,
  slogan: 'See good, do good.',
  // schema.org wants an absolute URL here; a relative logo is ignored by most consumers.
  logo: absoluteUrl(marketingConfig.logoSrc),
  areaServed: marketingConfig.isLive ? marketingConfig.coverage : marketingConfig.launchCity,
};

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.items.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
};

/**
 * Re-rendered at most every five minutes (ISR): the sponsorship sections read the backend rate
 * card on the server, so a revision reaches the landing page without a redeploy.
 */
export const revalidate = 300;

export default async function HomePage() {
  const [annual, giveaway] = await Promise.all([
    getSponsorCatalogue('platform'),
    getSponsorCatalogue('ice_cream_giveaway'),
  ]);
  // Public pages open light, so that is the style worth fetching early (see `loadHeroMapStyle`).
  const mapStyleUrl = heroMapStyleUrl('light');
  return (
    <>
      {mapStyleUrl && (
        <>
          <link rel="preconnect" href="https://api.mapbox.com" crossOrigin="anonymous" />
          <link rel="preload" as="fetch" href={mapStyleUrl} crossOrigin="anonymous" />
        </>
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <HeroSection />
      <MetricsStrip />
      <WaveStory />
      <FeatureDeck />
      <RideFund />
      <RoleCube />
      <GoodStack giveaway={giveaway} />
      <ReceiptSection />
      <Testimonials />
      <SponsorSteps catalogue={annual} />
      <PartnersSection />
      <FaqSection />
      <Closing />
    </>
  );
}
