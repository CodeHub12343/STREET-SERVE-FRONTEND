import type { Metadata } from 'next';
import { AdminYouthInterest } from '@/features/youth/components/AdminYouthInterest';

export const metadata: Metadata = { title: 'Future Entrepreneurs — interest lists' };

/** `/admin/youth-interest` — the adult interest lists for the proposed youth program (Phase 8A). */
export default function AdminYouthInterestPage() {
  return <AdminYouthInterest />;
}
