'use client';

import { QueueManagement } from '@/features/vendor/components/QueueManagement';
import { VendorBusinessGate } from '@/features/vendor/components/VendorBusinessGate';
import { useRequireRole } from '@/lib/auth/guards';

export default function VendorQueuePage() {
  useRequireRole('vendor');
  return (
    <VendorBusinessGate module="queue">
      {(businessId) => <QueueManagement businessId={businessId} />}
    </VendorBusinessGate>
  );
}
