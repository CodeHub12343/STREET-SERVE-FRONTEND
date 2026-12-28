/** `/ice-cream-giveaway/pass/[code]` — a registrant's pass, from the link in their message. Not indexed. */
import type { Metadata } from 'next';
import { PassPage } from '@/features/campaigns/components/PassPage';

export const metadata: Metadata = {
  title: 'Your giveaway pass',
  robots: { index: false, follow: false },
};

export default function GiveawayPassPage({ params }: { params: { code: string } }) {
  return <PassPage code={params.code} />;
}
