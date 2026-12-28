import type { Metadata } from 'next';
import { GiftFlow } from '@/features/gifting';

/** Transactional step of a profile — kept out of search results; the profile itself is the indexable page. */
export const metadata: Metadata = { title: 'Gift', robots: { index: false, follow: true } };

export default function GiftPage({ params }: { params: { id: string } }) {
  return <GiftFlow businessId={params.id} />;
}
