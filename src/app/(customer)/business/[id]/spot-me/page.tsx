import type { Metadata } from 'next';
import { SpotMe } from '@/features/gifting';

/** Transactional step of a profile — kept out of search results; the profile itself is the indexable page. */
export const metadata: Metadata = { title: 'Spot Me', robots: { index: false, follow: true } };

export default function SpotMePage({ params }: { params: { id: string } }) {
  return <SpotMe businessId={params.id} />;
}
