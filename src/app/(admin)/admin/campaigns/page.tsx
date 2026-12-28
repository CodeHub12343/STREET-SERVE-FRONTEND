import type { Metadata } from 'next';
import { AdminCampaigns } from '@/features/campaigns/components/AdminCampaigns';

export const metadata: Metadata = { title: 'Ice Cream Giveaway — campaign admin' };

/** `/admin/campaigns` — events, truck approvals, record-attempt status, reports and exports. */
export default function AdminCampaignsPage() {
  return <AdminCampaigns />;
}
