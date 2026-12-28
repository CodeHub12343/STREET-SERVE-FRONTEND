'use client';

import { WaveInbox } from '@/features/vendor/components/WaveInbox';
import { VendorBusinessGate } from '@/features/vendor/components/VendorBusinessGate';
import { useRequireRole } from '@/lib/auth/guards';

export default function VendorWaveDownsPage() {
  useRequireRole('vendor');
  return (
    <VendorBusinessGate module="wave_down">
      {(businessId) => <WaveInbox businessId={businessId} />}
    </VendorBusinessGate>
  );
}
