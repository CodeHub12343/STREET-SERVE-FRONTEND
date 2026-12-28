'use client';

/** `/drive/taxi/invite/[token]` — a driver accepts a taxi company's invite. */
import { useRouter } from 'next/navigation';
import styled from 'styled-components';
import { Banner } from '@/components/feedback/Banner';
import { Button } from '@/components/primitives/Button';
import { AppApiError } from '@/lib/api/errors';
import { useAcceptInvite } from '../transport.api';

export function InviteAccept({ token }: { token: string }) {
  const accept = useAcceptInvite();
  const router = useRouter();
  return (
    <Card>
      <h2>Join a taxi company</h2>
      <p>Accepting links your account to the company that invited you. You then add your licence details and upload your licence for review.</p>
      {accept.isError ? (
        <Banner tone="warning">{accept.error instanceof AppApiError ? accept.error.message : 'This invite could not be accepted.'}</Banner>
      ) : null}
      <Button loading={accept.isPending} onClick={() => accept.mutate(token, { onSuccess: () => router.push('/operator') })}>
        Accept invite
      </Button>
    </Card>
  );
}

const Card = styled.div`
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  h2,
  p {
    margin: 0;
  }
`;
