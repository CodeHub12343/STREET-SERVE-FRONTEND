import type { Metadata } from 'next';
import { AdminShareRewards } from '@/features/sharing/components/AdminShareRewards';

export const metadata: Metadata = { title: 'Sharing rewards — review' };

/** `/admin/share-rewards` — first-promotion review and the reward review queue (Phase 7). */
export default function AdminShareRewardsPage() {
  return <AdminShareRewards />;
}
