'use client';

import { MenuManager } from '@/features/vendor/components/MenuManager';
import { VendorBusinessGate } from '@/features/vendor/components/VendorBusinessGate';
import { useRequireRole } from '@/lib/auth/guards';

export default function VendorMenuPage() {
  useRequireRole('vendor');
  return (
    <VendorBusinessGate module="menu">
      {(businessId) => <MenuManager businessId={businessId} />}
    </VendorBusinessGate>
  );
}
