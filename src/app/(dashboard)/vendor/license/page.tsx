'use client';

import { LicenseManager } from '@/features/vendor/components/LicenseManager';
import { VendorBusinessGate } from '@/features/vendor/components/VendorBusinessGate';
import { useRequireRole } from '@/lib/auth/guards';

export default function VendorLicensePage() {
  useRequireRole('vendor');
  return (
    <VendorBusinessGate module="licensing">
      {(businessId) => <LicenseManager businessId={businessId} />}
    </VendorBusinessGate>
  );
}
