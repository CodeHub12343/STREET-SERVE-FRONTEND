'use client';

/**
 * `/admin/share-rewards` — the two human checkpoints in sharing rewards (spec §10.5 workflow 3):
 *   1. a business's FIRST promotion, before strangers are paid for it;
 *   2. rewards at or above the review threshold, or that tripped a fraud signal.
 * Approving a reward books it to the ledger and pays it; rejecting releases its reservation back to
 * the business and tells the sharer why.
 */
import { useState } from 'react';
import styled from 'styled-components';
import { Banner } from '@/components/feedback/Banner';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useToast } from '@/components/feedback/ToastProvider';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { AppApiError } from '@/lib/api/errors';
import { formatCents } from '@/lib/money';
import { ShieldCheck } from 'lucide-react';
import { ACTION_LABEL, PROMOTION_TYPE_LABEL, SIGNAL_LABEL } from '../content';
import {
  useDecideReward,
  usePromotionsForReview,
  useReviewPromotion,
  useRewardQueue,
  type QueuedReward,
  type ReviewPromotion,
} from '../sharing.api';

export function AdminShareRewards() {
  const queue = useRewardQueue();
  const promos = usePromotionsForReview();
  return (
    <Page>
      <header>
        <h1>Sharing rewards review</h1>
        <Muted>
          A reward is only created after a new person arrived through a sharer’s link and completed the
          promotion’s action. Shares themselves are never checked or paid.
        </Muted>
      </header>

      <section aria-labelledby="promos-h">
        <h2 id="promos-h">First promotions waiting to go live</h2>
        {promos.isLoading ? (
          <Skeleton $h="100px" $radius={16} />
        ) : promos.isError ? (
          <Banner tone="danger">Couldn’t load promotions.</Banner>
        ) : !promos.data?.length ? (
          <Muted>None waiting.</Muted>
        ) : (
          <List>
            {promos.data.map((p) => (
              <PromotionItem key={p.id} p={p} />
            ))}
          </List>
        )}
      </section>

      <section aria-labelledby="queue-h">
        <h2 id="queue-h">Rewards waiting for a decision</h2>
        {queue.isLoading ? (
          <Skeleton $h="160px" $radius={16} />
        ) : queue.isError ? (
          <Banner tone="danger" action={<Button size="compact" onClick={() => void queue.refetch()}>Retry</Button>}>
            Couldn’t load the queue.
          </Banner>
        ) : !queue.data?.length ? (
          <EmptyState icon={<ShieldCheck size={28} />} title="Queue is clear" description="Nothing is waiting for review." />
        ) : (
          <List>
            {queue.data.map((r) => (
              <RewardItem key={r.id} r={r} />
            ))}
          </List>
        )}
      </section>
    </Page>
  );
}

function PromotionItem({ p }: { p: ReviewPromotion }) {
  const review = useReviewPromotion();
  const { show } = useToast();
  const [note, setNote] = useState('');
  const decide = (decision: 'approve' | 'reject') =>
    review.mutate(
      { id: p.id, decision, note: note.trim() || undefined },
      {
        onSuccess: () => show(decision === 'approve' ? 'Promotion is live.' : 'Sent back to the business.', 'success'),
        onError: (e) => show(e instanceof AppApiError ? e.message : 'That didn’t work.', 'danger'),
      },
    );
  return (
    <Item>
      <Kicker>
        {p.businessName ?? 'Business'} · {PROMOTION_TYPE_LABEL[p.type]}
      </Kicker>
      <h3>{p.title}</h3>
      {p.description ? <Muted>{p.description}</Muted> : null}
      <Muted>
        {formatCents(p.rewardPerConversionCents)} per new person who {ACTION_LABEL[p.qualifyingAction]}; up to{' '}
        {formatCents(p.budgetCapCents)} in total; {p.maxRewardsPerSharer} per sharer.
      </Muted>
      <Input label="Note to the business (required to send back)" value={note} onChange={(e) => setNote(e.target.value)} />
      <Actions>
        <Button size="compact" onClick={() => decide('approve')} disabled={review.isPending}>
          Approve and publish
        </Button>
        <Button
          size="compact"
          variant="destructive"
          onClick={() => decide('reject')}
          disabled={review.isPending || note.trim().length < 3}
        >
          Send back
        </Button>
      </Actions>
    </Item>
  );
}

function RewardItem({ r }: { r: QueuedReward }) {
  const decide = useDecideReward();
  const { show } = useToast();
  const [reason, setReason] = useState('');
  const run = (decision: 'approve' | 'reject') =>
    decide.mutate(
      { id: r.id, decision, reason: reason.trim() || undefined },
      {
        onSuccess: (out) => show(`Reward ${out.status === 'rejected' ? 'rejected' : out.status === 'paid' ? 'paid' : 'approved'}.`, 'success'),
        onError: (e) => show(e instanceof AppApiError ? e.message : 'That didn’t work.', 'danger'),
      },
    );
  return (
    <Item>
      <Kicker>
        {r.businessName ?? 'Business'} · {r.campaignTitle ?? 'Promotion'}
      </Kicker>
      <h3>{formatCents(r.amountCents)}</h3>
      <Facts>
        <li>Why it’s here: {r.signals.map((s) => SIGNAL_LABEL[s] ?? s).join('; ') || 'Manual review'}</li>
        <li>Action: {r.qualifyingAction ? ACTION_LABEL[r.qualifyingAction] : 'unknown'}</li>
        <li>New person’s account age: {r.recipientAccountAgeDays ?? '?'} days</li>
        <li>Minutes from arriving to acting: {r.minutesFromArrivalToAction ?? '?'}</li>
        <li>Rewards for this sharer in 24 hours: {r.sharerRewards24h}</li>
        <li>Sharer id: {r.sharerId}</li>
      </Facts>
      <Input label="Reason shown to the sharer (required to reject)" value={reason} onChange={(e) => setReason(e.target.value)} />
      <Actions>
        <Button size="compact" onClick={() => run('approve')} disabled={decide.isPending}>
          Approve and pay
        </Button>
        <Button
          size="compact"
          variant="destructive"
          onClick={() => run('reject')}
          disabled={decide.isPending || reason.trim().length < 3}
        >
          Reject
        </Button>
      </Actions>
    </Item>
  );
}

const Page = styled.div`
  display: grid;
  gap: 22px;
  max-width: 900px;
  h1 {
    font-size: 26px;
  }
  h2 {
    font-size: 19px;
    margin-bottom: 10px;
  }
  h3 {
    font-size: 18px;
  }
`;
const Muted = styled.p`
  font-size: 14px;
  line-height: 1.45;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const List = styled.ul`
  list-style: none;
  display: grid;
  gap: 12px;
`;
const Item = styled.li`
  display: grid;
  gap: 10px;
  padding: 16px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
`;
const Kicker = styled.p`
  font-size: 12px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const Facts = styled.ul`
  font-size: 14px;
  padding-left: 18px;
  display: grid;
  gap: 2px;
`;
const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;
