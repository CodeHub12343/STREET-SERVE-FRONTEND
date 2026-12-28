'use client';

import { VendorBusinessGate } from '@/features/vendor/components/VendorBusinessGate';
import { VendorSettings } from '@/features/vendor/components/VendorSettings';
import { useRequireRole } from '@/lib/auth/guards';

export default function VendorSettingsPage() {
  useRequireRole('vendor');
  return (
    <VendorBusinessGate>{(businessId) => <VendorSettings businessId={businessId} />}</VendorBusinessGate>
  );
}
