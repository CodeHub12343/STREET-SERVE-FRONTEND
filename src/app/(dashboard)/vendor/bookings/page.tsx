'use client';

// Direct imports, not the feature barrels: `@/features/vendor` re-exports the whole vendor feature,
// and pulling one gate component through it put this route over its 260 KB first-load budget.
import { VendorBookings } from '@/features/scheduling/components/VendorBookings';
import { VendorBusinessGate } from '@/features/vendor/components/VendorBusinessGate';
import { useRequireRole } from '@/lib/auth/guards';

export default function VendorBookingsPage() {
  useRequireRole('vendor');
  return (
    <VendorBusinessGate module="booking">
      {(businessId) => <VendorBookings businessId={businessId} />}
    </VendorBusinessGate>
  );
}
