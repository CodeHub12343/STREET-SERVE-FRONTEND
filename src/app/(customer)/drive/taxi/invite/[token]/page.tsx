'use client';

/** `/drive/taxi/invite/[token]` — the link a taxi company sends to a driver it invites. */
import { useParams } from 'next/navigation';
import { TabPage } from '@/components/layout/TabPage';
import { InviteAccept } from '@/features/transport/components/InviteAccept';

export default function TaxiInvitePage() {
  const { token } = useParams<{ token: string }>();
  return (
    <TabPage title="Driver invite" backHref="/drive/taxi" backLabel="Drive a taxi">
      <InviteAccept token={token} />
    </TabPage>
  );
}
