'use client';

import { OrderQueue } from '@/features/vendor/components/OrderQueue';
import { VendorBusinessGate } from '@/features/vendor/components/VendorBusinessGate';
import { useRequireRole } from '@/lib/auth/guards';

export default function VendorOrdersPage() {
  useRequireRole('vendor');
  return (
    <VendorBusinessGate module="ordering">
      {(businessId) => <OrderQueue businessId={businessId} />}
    </VendorBusinessGate>
  );
}
