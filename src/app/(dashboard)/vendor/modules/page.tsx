'use client';

import { ModulesManager } from '@/features/vendor/components/ModulesManager';
import { VendorBusinessGate } from '@/features/vendor/components/VendorBusinessGate';
import { useRequireRole } from '@/lib/auth/guards';

export default function VendorModulesPage() {
  useRequireRole('vendor');
  return (
    <VendorBusinessGate>{(businessId) => <ModulesManager businessId={businessId} />}</VendorBusinessGate>
  );
}
