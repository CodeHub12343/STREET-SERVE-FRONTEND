'use client';

/**
 * H-04 Live Inventory (docs/13 H-04) — which sellers hold what, with a recall action. The map layer
 * (seller pins) shares the M3 Map when a token is set; this ships the accessible holder list.
 */
import { useState } from 'react';
import styled from 'styled-components';
import { MessageCircle } from 'lucide-react';
import { Avatar } from '@/components/primitives/Avatar';
import { Button } from '@/components/primitives/Button';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { useToast } from '@/components/feedback/ToastProvider';
import { AppApiError } from '@/lib/api/errors';
import { useOpenWorkThread } from '@/features/messaging/hooks/useWorkThread';
import { useHubHolders, useRecallStock } from '../hooks/useHub';
import { Store as StoreIcon } from 'lucide-react';

function overdue(iso: string): boolean {
  return new Date(iso).getTime() < Date.now();
}

export function HubInventory({ hubId }: { hubId: string }) {
  const { show } = useToast();
  const { data: holders, isLoading } = useHubHolders(hubId);
  const recall = useRecallStock(hubId);
  /**
   * The hub's side of the conversation. Recall serves binding notice; a message is the thing you do
   * BEFORE that — "are you still out with these?" — and until now there was no channel for it, so
   * the only tool a hub had for a late seller was the one that ends the arrangement.
   */
  const message = useOpenWorkThread();
  /** Which row is mid-confirm. Recall is binding notice, so it does not fire on one tap. */
  const [confirming, setConfirming] = useState<string | null>(null);

  if (isLoading) return <Wrap><Skeleton $h="120px" $radius={16} /></Wrap>;
  if (!holders || holders.length === 0) {
    return <EmptyState icon={<StoreIcon size={28} strokeWidth={1.75} />} title="No inventory out" description="When sellers check out your products, you’ll see who holds what here." />;
  }

  return (
    <Wrap>
      {holders.map((h) => (
        <Card key={h.checkoutId} $overdue={overdue(h.returnDeadline)}>
          {/*
            Who and what, kept together on one line at every width. Only the ACTIONS drop to their
            own row on a narrow screen — splitting the avatar from the name would be a worse card,
            not a more responsive one.
          */}
          <Head>
            <Avatar name={h.sellerName} size={40} />
            <Info>
              <Seller>{h.sellerName}</Seller>
              <Prod>{h.quantity - h.soldQty} of {h.quantity} {h.productName} remaining</Prod>
            </Info>
            {overdue(h.returnDeadline) ? <Overdue>Overdue</Overdue> : null}
          </Head>
          {/*
            ═══ Two taps, because this is binding. ═══

            Recall serves §37 termination notice: it cannot be withdrawn by the seller, it cancels
            auto-renewal, and it puts a dated obligation on someone who is out working. A one-tap
            button that fires that off a mis-tap — sitting inches from a scrolling list — is not a
            confirmation the action deserves. The confirm step also states what actually happens,
            which the old toast got wrong in both directions.
          */}
          {confirming === h.checkoutId ? (
            <Confirm>
              <ConfirmText>
                Give {h.sellerName} notice to return {h.quantity - h.soldQty} {h.productName}?
              </ConfirmText>
              <ConfirmActions>
                <Button
                  size="compact"
                  variant="secondary"
                  loading={recall.isPending}
                  onClick={() =>
                    recall.mutate(h.checkoutId, {
                      onSuccess: (res) => {
                        setConfirming(null);
                        /**
                         * The server's own deadline, not a guess. The notice period varies with the
                         * value of the goods, so the only honest thing to show is what came back.
                         */
                        show(
                          res.terminationEffectiveAt
                            ? `Notice given. ${h.sellerName} has until ${new Date(res.terminationEffectiveAt).toLocaleDateString()} to return unsold stock.`
                            : `Notice given to ${h.sellerName}.`,
                          'success',
                        );
                      },
                      onError: (e) => {
                        setConfirming(null);
                        show(
                          e instanceof AppApiError
                            ? e.message
                            : 'Couldn’t give notice. Please try again.',
                          'danger',
                        );
                      },
                    })
                  }
                >
                  Give notice
                </Button>
                <Button size="compact" variant="tertiary" onClick={() => setConfirming(null)}>
                  Cancel
                </Button>
              </ConfirmActions>
            </Confirm>
          ) : (
            /* Labelled for what it does. "Recall" implies today; §37 gives the seller days. */
            <RowActions>
              <Button
                size="compact"
                variant="tertiary"
                loading={message.isPending}
                onClick={() =>
                  message.mutate(
                    { subjectType: 'consignment', subjectRefId: h.checkoutId },
                    {
                      onError: (e) =>
                        show(
                          e instanceof AppApiError ? e.message : 'Couldn’t open that conversation',
                          'danger',
                        ),
                    },
                  )
                }
              >
                <MessageCircle size={15} /> Message
              </Button>
              <Button
                size="compact"
                variant="secondary"
                onClick={() => setConfirming(h.checkoutId)}
              >
                Recall
              </Button>
            </RowActions>
          )}
        </Card>
      ))}
    </Wrap>
  );
}

const Wrap = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  max-width: 640px;
`;
/**
 * ═══ A card on mobile, a row on desktop. ═══
 *
 * This was one flex row holding an avatar, two lines of text, an OVERDUE badge and two buttons. At
 * 430px that is four competing children on a single line: the product name wrapped to four words a
 * line and "Recall" was pushed clean off the right edge, taking the page into a horizontal scroll.
 * The most important action on the screen was the one you could not reach.
 *
 * Mobile-first: stack by default, and only go back to a single row once there is genuinely room
 * (sm = 640px). `min-width: 0` on the grid is what actually lets the text shrink — without it a
 * long product name sets the track width and the overflow comes straight back.
 */
const Card = styled.div<{ $overdue: boolean }>`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  min-width: 0;
  padding: ${({ theme }) => theme.space[3]}px ${({ theme }) => theme.space[4]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 1px solid ${({ theme, $overdue }) => ($overdue ? theme.color.statusDanger : theme.color.line)};

  ${({ theme }) => theme.media.sm} {
    display: flex;
    align-items: center;
  }
`;
/** Avatar + name + badge — one line at every width. */
const Head = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[3]}px;
  min-width: 0;

  ${({ theme }) => theme.media.sm} {
    flex: 1;
  }
`;
const Info = styled.div`
  flex: 1;
  min-width: 0;
`;
const Seller = styled.p`
  font-weight: 700;
  font-size: 15px;
`;
const Prod = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
/** The confirm takes the card's full width — it replaces the buttons rather than crowding them. */
const Confirm = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
  min-width: 0;

  ${({ theme }) => theme.media.sm} {
    flex: 1 1 100%;
  }
`;
const ConfirmText = styled.p`
  font-size: 13px;
  line-height: 1.45;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const ConfirmActions = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.space[2]}px;
`;
/**
 * Message sits beside Recall — the softer action first, since it is the one to reach for.
 *
 * On mobile the two split the full width, which both removes the overflow and gives each a real
 * tap target instead of two buttons crushed against the right edge.
 */
const RowActions = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.space[2]}px;

  > * {
    flex: 1;
  }
  ${({ theme }) => theme.media.sm} {
    > * {
      flex: initial;
    }
  }
`;
const Overdue = styled.span`
  /* Never squeezed: it is the reason the row is worth reading. */
  flex: none;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.statusDangerText};
`;
