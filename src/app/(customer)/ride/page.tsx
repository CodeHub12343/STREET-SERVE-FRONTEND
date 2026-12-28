'use client';

/** `/ride` — book a ride with a participating independent taxi (Phase 3). */
import { TabPage } from '@/components/layout/TabPage';
import { RideScreen } from '@/features/transport/components/RideScreen';

export default function RidePage() {
  return (
    <TabPage title="Ride">
      <RideScreen />
    </TabPage>
  );
}
