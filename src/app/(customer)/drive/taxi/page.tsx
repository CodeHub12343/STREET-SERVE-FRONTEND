'use client';

/** `/drive/taxi` — taxi drivers: shift, ride requests, the current trip, earnings (Phase 3). */
import { TabPage } from '@/components/layout/TabPage';
import { DriveTaxi } from '@/features/transport/components/DriveTaxi';

export default function DriveTaxiPage() {
  return (
    <TabPage title="Drive a taxi" backHref="/drive" backLabel="Drive">
      <DriveTaxi />
    </TabPage>
  );
}
