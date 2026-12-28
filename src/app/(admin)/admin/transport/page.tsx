import type { Metadata } from 'next';
import { AdminRideFund } from '@/features/transport/components/AdminRideFund';
import { AdminTransport } from '@/features/transport/components/AdminTransport';

export const metadata: Metadata = { title: 'Rideshare — verification and ride fund' };

/**
 * `/admin/transport` — operator, driver, document and vehicle verification (Phase 3), and the city
 * ride fund: balance vs ledger, funded-ride flags, credit partners (Phase 4).
 */
export default function AdminTransportPage() {
  return (
    <>
      <AdminTransport />
      <div style={{ height: 24 }} />
      <AdminRideFund />
    </>
  );
}
