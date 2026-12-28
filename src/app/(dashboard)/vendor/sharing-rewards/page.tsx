'use client';

/** `/vendor/sharing-rewards` — create promotions that pay for new customers, and read their reports. */
import { VendorSharingRewards } from '@/features/sharing/components/VendorSharingRewards';
import { useRequireRole } from '@/lib/auth/guards';

export default function VendorSharingRewardsPage() {
  useRequireRole('vendor');
  return <VendorSharingRewards />;
}
