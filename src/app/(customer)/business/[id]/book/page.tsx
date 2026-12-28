import type { Metadata } from 'next';
import { BookingFlow } from '@/features/scheduling';

/** Transactional step of a profile — kept out of search results; the profile itself is the indexable page. */
export const metadata: Metadata = { title: 'Book', robots: { index: false, follow: true } };

export default function BookPage({ params }: { params: { id: string } }) {
  return <BookingFlow businessId={params.id} />;
}
