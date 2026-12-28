'use client';

/** `/operator` — the taxi company / independent driver portal (Phase 3). */
import { TabPage } from '@/components/layout/TabPage';
import { OperatorPortal } from '@/features/transport/components/OperatorPortal';

export default function OperatorPage() {
  return (
    <TabPage title="Taxi operator" backHref="/drive/taxi" backLabel="Drive a taxi">
      <OperatorPortal />
    </TabPage>
  );
}
