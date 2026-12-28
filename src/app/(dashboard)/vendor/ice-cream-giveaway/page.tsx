'use client';

/** `/vendor/ice-cream-giveaway` — apply a truck to the Great Ice Cream Giveaway and record free ice creams at live events. */
import { VendorGiveaway } from '@/features/campaigns/components/VendorGiveaway';
import { useRequireRole } from '@/lib/auth/guards';

export default function VendorIceCreamGiveawayPage() {
  useRequireRole('vendor');
  return <VendorGiveaway />;
}
