import type { Metadata } from 'next';
import { WaveConfirm } from '@/features/wave';

/** Transactional step of a profile — kept out of search results; the profile itself is the indexable page. */
export const metadata: Metadata = { title: 'Wave down', robots: { index: false, follow: true } };

export default function WaveConfirmPage({ params }: { params: { id: string } }) {
  return <WaveConfirm businessId={params.id} />;
}
