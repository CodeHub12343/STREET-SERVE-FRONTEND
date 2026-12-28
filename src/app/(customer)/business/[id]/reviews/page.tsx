import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Reviews } from '@/features/business';

/** Transactional step of a profile — kept out of search results; the profile itself is the indexable page. */
export const metadata: Metadata = { title: 'Reviews', robots: { index: false, follow: true } };

export default function ReviewsPage({ params }: { params: { id: string } }) {
  // Reviews reads useSearchParams (transactionId) — needs a Suspense boundary for `next build`.
  return (
    <Suspense>
      <Reviews businessId={params.id} />
    </Suspense>
  );
}
