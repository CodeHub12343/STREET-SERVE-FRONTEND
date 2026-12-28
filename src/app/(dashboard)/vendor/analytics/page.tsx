'use client';

import { VendorAnalytics } from '@/features/vendor/components/VendorAnalytics';
import { VendorBusinessGate } from '@/features/vendor/components/VendorBusinessGate';
import { useRequireRole } from '@/lib/auth/guards';

export default function VendorAnalyticsPage() {
  useRequireRole('vendor');
  return (
    <VendorBusinessGate>
      {(businessId) => <VendorAnalytics businessId={businessId} />}
    </VendorBusinessGate>
  );
}
