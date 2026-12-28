'use client';

/**
 * `/earn-by-sharing` — the participant side of sharing rewards (spec §10.5 workflow 2):
 * feed (reward shown up front) → join (18+ and the disclosure rule) → unique link → share sheet →
 * status timeline → reward history.
 */
import { useState } from 'react';
import styled from 'styled-components';
import { HandCoins, Link2 } from 'lucide-react';
import { Banner } from '@/components/feedback/Banner';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Skeleton } from '@/components/feedback/Skeleton';
import { Button } from '@/components/primitives/Button';
import { Modal } from '@/components/primitives/Modal';
import { AppApiError } from '@/lib/api/errors';
import { useConnectPayouts } from '@/features/consignment/hooks/useConsignment';
import { formatCents } from '@/lib/money';
import {
  ACTION_LABEL,
  PROMOTION_TYPE_LABEL,
  REWARD_STATUS_LABEL,
  STAGE_HELP,
  STAGE_LABELS,
  browserDeviceId,
  sharingCopy,
} from '../content';
import {
  useJoinPromotion,
  useMySharing,
  usePromotionFeed,
  type FeedPromotion,
  type JoinResult,
  type MySharing,
} from '../sharing.api';
import { ShareSheet } from './ShareSheet';

function formatEnds(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function EarnBySharing() {
  const feed = usePromotionFeed();
  const mine = useMySharing();
  const [joining, setJoining] = useState<FeedPromotion | null>(null);

  return (
    <Page>
      <header>
        <h1>{sharingCopy.feedTitle}</h1>
        <Intro>{sharingCopy.feedIntro}</Intro>
      </header>

      <Steps aria-label="How it works">
        {sharingCopy.howItWorks.map((s, i) => (
          <li key={s}>
            <Num aria-hidden>{i + 1}</Num>
            {s}
          </li>
        ))}
      </Steps>

      <section aria-labelledby="feed-h">
        <H2 id="feed-h">Promotions paying now</H2>
        {feed.isLoading ? (
          <Skeleton $h="160px" $radius={16} />
        ) : feed.isError ? (
          <Banner tone="danger" action={<Button size="compact" onClick={() => void feed.refetch()}>Retry</Button>}>
            Promotions couldn’t load.
          </Banner>
        ) : !feed.data?.length ? (
          <EmptyState icon={<HandCoins size={28} />} title="Nothing to share yet" description={sharingCopy.feedEmpty} />
        ) : (
          <Cards>
            {feed.data.map((p) => (
              <Card key={p.id}>
                {p.media[0]?.kind === 'image' ? <Cover src={p.media[0].url} alt="" loading="lazy" /> : null}
                <Kicker>
                  {PROMOTION_TYPE_LABEL[p.type]} · {p.businessName}
                </Kicker>
                <h3>{p.title}</h3>
                {p.description ? <Desc>{p.description}</Desc> : null}
                <Reward>
                  Earn <strong>{formatCents(p.rewardPerConversionCents)}</strong> when someone new{' '}
                  {ACTION_LABEL[p.qualifyingAction]}.
                </Reward>
                <Meta>
                  Up to {p.maxRewardsPerSharer} reward{p.maxRewardsPerSharer === 1 ? '' : 's'} per person · ends{' '}
                  {formatEnds(p.endsAt)}
                </Meta>
                <Button onClick={() => setJoining(p)}>{p.joined ? 'Share again' : 'Get my link'}</Button>
              </Card>
            ))}
          </Cards>
        )}
      </section>

      <section aria-labelledby="mine-h">
        <H2 id="mine-h">Your sharing</H2>
        {mine.isLoading ? <Skeleton $h="120px" $radius={16} /> : mine.data ? <MyTimeline data={mine.data} /> : null}
      </section>

      {joining ? <JoinModal promotion={joining} onClose={() => setJoining(null)} /> : null}
    </Page>
  );
}

function JoinModal({ promotion, onClose }: { promotion: FeedPromotion; onClose: () => void }) {
  const join = useJoinPromotion();
  const [adult, setAdult] = useState(false);
  const [disclose, setDisclose] = useState(false);
  const [link, setLink] = useState<JoinResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  function submit() {
    setError(null);
    join.mutate(
      { id: promotion.id, deviceFingerprint: browserDeviceId() },
      {
        onSuccess: setLink,
        onError: (e) => setError(e instanceof AppApiError ? e.message : 'Couldn’t get your link. Try again.'),
      },
    );
  }

  return (
    <Modal open onClose={onClose} title={link ? 'Share your link' : sharingCopy.joinTitle}>
      {link ? (
        <ShareSheet link={link} />
      ) : (
        <JoinForm
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <p>
            You’ll earn {formatCents(promotion.rewardPerConversionCents)} each time someone new to StreetServes opens your
            link and {ACTION_LABEL[promotion.qualifyingAction]} within 24 hours.
          </p>
          <Why>{sharingCopy.disclosureWhy}</Why>
          <Check>
            <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
            {sharingCopy.adultLabel}
          </Check>
          <Check>
            <input type="checkbox" checked={disclose} onChange={(e) => setDisclose(e.target.checked)} />
            {sharingCopy.disclosureLabel}
          </Check>
          {error ? <ErrorText role="alert">{error}</ErrorText> : null}
          <Button type="submit" disabled={!adult || !disclose || join.isPending}>
            {join.isPending ? 'Getting your link…' : 'Get my link'}
          </Button>
        </JoinForm>
      )}
    </Modal>
  );
}

function HeldBanner() {
  const connect = useConnectPayouts();
  return (
    <Banner
      tone="info"
      action={
        <Button size="compact" onClick={() => connect.mutate()} disabled={connect.isPending}>
          Connect payouts
        </Button>
      }
    >
      You have approved rewards waiting. Connect a payout account to receive them.
    </Banner>
  );
}

function MyTimeline({ data }: { data: MySharing }) {
  if (!data.links.length) {
    return <Muted>When you join a promotion, each link’s progress shows here.</Muted>;
  }
  return (
    <>
      <Totals>
        <div>
          <span>Paid to you</span>
          <strong>{formatCents(data.totals.paidCents)}</strong>
        </div>
        <div>
          <span>Approved, awaiting payout</span>
          <strong>{formatCents(data.totals.heldCents)}</strong>
        </div>
        <div>
          <span>Under review</span>
          <strong>{formatCents(data.totals.pendingCents)}</strong>
        </div>
      </Totals>
      {data.totals.heldCents > 0 ? <HeldBanner /> : null}

      <List>
        {data.links.map((l) => (
          <LinkCard key={l.code}>
            <Kicker>{l.businessName}</Kicker>
            <h3>{l.campaignTitle}</h3>
            <Url>
              <Link2 size={14} aria-hidden /> {l.url}
            </Url>
            <Stages>
              <Stage title={STAGE_HELP.intent}>
                <span>{STAGE_LABELS.intent}</span>
                <strong>{l.sharedUnverified}</strong>
              </Stage>
              <Stage title={STAGE_HELP.click}>
                <span>{STAGE_LABELS.click}</span>
                <strong>{l.linkClicked}</strong>
              </Stage>
              <Stage title={STAGE_HELP.qualified}>
                <span>{STAGE_LABELS.qualified}</span>
                <strong>{l.qualified}</strong>
              </Stage>
              <Stage title={STAGE_HELP.rejected}>
                <span>{STAGE_LABELS.rejected}</span>
                <strong>{l.rejected.length}</strong>
              </Stage>
            </Stages>
            {l.rejected.length ? (
              <Reasons>
                {l.rejected.map((r, i) => (
                  <li key={`${r.reason}-${i}`}>{r.message ?? 'Didn’t meet a rule.'}</li>
                ))}
              </Reasons>
            ) : null}
          </LinkCard>
        ))}
      </List>

      {data.rewards.length ? (
        <>
          <H3>Reward history</H3>
          <List>
            {data.rewards.map((r) => (
              <Row key={r.id}>
                <span>
                  {r.campaignTitle}
                  <small>{new Date(r.createdAt).toLocaleDateString('en-US')}</small>
                </span>
                <span>
                  <strong>{formatCents(r.amountCents)}</strong>
                  <small>{REWARD_STATUS_LABEL[r.status]}</small>
                  {r.rejectionReason ? <small>{r.rejectionReason}</small> : null}
                </span>
              </Row>
            ))}
          </List>
        </>
      ) : null}
    </>
  );
}

const Page = styled.div`
  display: grid;
  gap: 22px;
  padding: 20px 16px 32px;
  h1 {
    font-size: 26px;
    line-height: 1.2;
  }
  h3 {
    font-size: 17px;
    line-height: 1.3;
  }
`;
const Intro = styled.p`
  margin-top: 8px;
  color: ${({ theme }) => theme.color.textSecondary};
  line-height: 1.5;
`;
const Steps = styled.ol`
  list-style: none;
  display: grid;
  gap: 8px;
  li {
    display: flex;
    gap: 10px;
    align-items: center;
    font-size: 15px;
  }
`;
const Num = styled.span`
  flex: none;
  width: 26px;
  height: 26px;
  border-radius: ${({ theme }) => theme.radius.pill};
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 700;
  background: ${({ theme }) => theme.color.accentPrimary};
  color: ${({ theme }) => theme.color.accentPrimaryText};
`;
const H2 = styled.h2`
  font-size: 19px;
  margin-bottom: 12px;
`;
const H3 = styled.h3`
  margin: 18px 0 8px;
`;
const Cards = styled.div`
  display: grid;
  gap: 12px;
`;
const Card = styled.article`
  display: grid;
  gap: 8px;
  padding: 16px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
`;
const Cover = styled.img`
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 10px;
`;
const Kicker = styled.p`
  font-size: 12px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const Desc = styled.p`
  font-size: 14px;
  line-height: 1.45;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const Reward = styled.p`
  font-size: 15px;
  strong {
    font-size: 18px;
  }
`;
const Meta = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const JoinForm = styled.form`
  display: grid;
  gap: 14px;
  p {
    line-height: 1.45;
  }
`;
const Why = styled.p`
  font-size: 14px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const Check = styled.label`
  display: flex;
  gap: 10px;
  align-items: flex-start;
  font-size: 15px;
  line-height: 1.4;
  input {
    flex: none;
    width: 20px;
    height: 20px;
    margin-top: 1px;
  }
`;
const ErrorText = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.color.statusDangerText};
`;
const Muted = styled.p`
  color: ${({ theme }) => theme.color.textSecondary};
`;
const Totals = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 8px;
  margin-bottom: 12px;
  div {
    padding: 12px;
    border-radius: ${({ theme }) => theme.radius.card}px;
    border: 1px solid ${({ theme }) => theme.color.line};
    display: grid;
    gap: 4px;
  }
  span {
    font-size: 12px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  strong {
    font-size: 18px;
  }
`;
const List = styled.ul`
  list-style: none;
  display: grid;
  gap: 10px;
`;
const LinkCard = styled.li`
  display: grid;
  gap: 8px;
  padding: 14px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card}px;
`;
const Url = styled.p`
  display: flex;
  gap: 6px;
  align-items: center;
  font-size: 13px;
  overflow-wrap: anywhere;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const Stages = styled.dl`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
  gap: 6px;
`;
const Stage = styled.div`
  padding: 8px;
  border-radius: 10px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  display: grid;
  gap: 2px;
  span {
    font-size: 12px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  strong {
    font-size: 17px;
  }
`;
const Reasons = styled.ul`
  font-size: 13px;
  color: ${({ theme }) => theme.color.textSecondary};
  padding-left: 18px;
`;
const Row = styled.li`
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
  span {
    display: grid;
    gap: 2px;
  }
  span:last-child {
    text-align: right;
  }
  small {
    font-size: 12px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;
