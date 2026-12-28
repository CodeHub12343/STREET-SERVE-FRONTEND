/**
 * `/help` — public help centre (Phase 9). Moved out of the signed-in app so people can read how
 * StreetServes works before they sign up; the in-app Help links still point here.
 */
import type { Metadata } from 'next';
import { HELP_FAQ } from '@/features/help/faq';
import { HelpCentre } from '@/features/help/HelpCentre';
import { JsonLd } from '@/lib/seo/JsonLd';

export const metadata: Metadata = {
  title: 'Help & support',
  alternates: { canonical: '/help' },
  description:
    'Answers about StreetServes line-up discounts, wave-downs, cancelled orders and seller payouts, plus how to contact support or open a dispute.',
};

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: HELP_FAQ.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
};

export default function HelpPage() {
  return (
    <>
      <JsonLd data={faqJsonLd} />
      <HelpCentre />
    </>
  );
}
