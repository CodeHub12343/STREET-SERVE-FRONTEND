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
import { TabPage } from '@/components/layout/TabPage';
import { Button } from '@/components/primitives/Button';
import { Modal } from '@/components/primitives/Modal';
import { AppApiError } from '@/lib/api/errors';
import { useConnectPayouts } from '@/features/consignment/hooks/useConsignment';
import { useTravel } from '@/features/marketing/landing/kit/page';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { Big, BigButton, bleed, Mid, NavyBand, Page, Paper, Sheet, Small, Stack, Text } from '@/features/transport/components/parts';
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
import { Funnel, TYPE_PAINT, Voucher } from './Voucher';

function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function EarnBySharing() {
  const feed = usePromotionFeed();
  const mine = useMySharing();
  const [joining, setJoining] = useState<FeedPromotion | null>(null);
  const totals = mine.data?.totals;

  return (
    <TabPage title={sharingCopy.feedTitle}>
      <Page>
        <Hero>
          <Fan promotions={feed.data ?? []} />
          {totals && totals.paidCents > 0 ? (
            <div>
              <Text as="span">Paid to you</Text>
              <Big className="tnum">{formatCents(totals.paidCents)}</Big>
            </div>
          ) : (
            <Big>{sharingCopy.feedHeadline}</Big>
          )}
          <Text>{sharingCopy.feedIntro}</Text>
        </Hero>

        {totals && totals.heldCents > 0 ? <HeldBanner /> : null}

        <Feed aria-labelledby="feed-h">
          <Mid id="feed-h">Promotions paying now</Mid>
          {feed.isLoading ? (
            <Skeleton $h="320px" $radius={26} />
          ) : feed.isError ? (
            <Banner tone="danger" action={<Button size="compact" onClick={() => void feed.refetch()}>Retry</Button>}>
              Promotions couldn’t load.
            </Banner>
          ) : !feed.data?.length ? (
            <EmptyState icon={<HandCoins size={28} />} title="Nothing to share yet" description={sharingCopy.feedEmpty} />
          ) : (
            feed.data.map((p) => (
              <article key={p.id}>
                <Voucher
                  type={p.type}
                  amountCents={p.rewardPerConversionCents}
                  lead={`${PROMOTION_TYPE_LABEL[p.type]} at ${p.businessName}`}
                  terms={`when someone new ${ACTION_LABEL[p.qualifyingAction]}`}
                >
                  {p.media[0]?.kind === 'image' ? <Cover src={p.media[0].url} alt="" loading="lazy" /> : null}
                  <h3>{p.title}</h3>
                  {p.description ? <Text>{p.description}</Text> : null}
                  <Small>
                    Up to {p.maxRewardsPerSharer} reward{p.maxRewardsPerSharer === 1 ? '' : 's'} per person, until{' '}
                    {formatDay(p.endsAt)}
                  </Small>
                  <BigButton type="button" onClick={() => setJoining(p)}>
                    {p.joined ? 'Share again' : 'Get my link'}
                  </BigButton>
                </Voucher>
              </article>
            ))
          )}
        </Feed>

        <HowItWorks />

        <Stack as="section" $gap={16} aria-labelledby="mine-h">
          <Mid id="mine-h">Your sharing</Mid>
          {mine.isLoading ? (
            <Skeleton $h="120px" $radius={24} />
          ) : mine.isError ? (
            <Banner tone="danger" action={<Button size="compact" onClick={() => void mine.refetch()}>Retry</Button>}>
              Your links and rewards couldn’t load.
            </Banner>
          ) : mine.data ? (
            <MyTimeline data={mine.data} />
          ) : null}
        </Stack>

        {joining ? <JoinModal promotion={joining} onClose={() => setJoining(null)} /> : null}
      </Page>
    </TabPage>
  );
}

/** Up to three live rewards, fanned like the vouchers they are. Nothing is drawn when none are live. */
function Fan({ promotions }: { promotions: FeedPromotion[] }) {
  const ref = useTravel<HTMLDivElement>('--open', 0.5);
  const top = promotions.slice(0, 3);
  if (!top.length) return null;
  return (
    <FanBox ref={ref} aria-hidden>
      {top.map((p, i) => (
        <span
          key={p.id}
          style={
            {
              '--at': i - (top.length - 1) / 2,
              background: TYPE_PAINT[p.type].bg,
              color: TYPE_PAINT[p.type].ink,
              boxShadow: p.type === 'announcement' ? `inset 0 0 0 2px ${paint.mist}` : undefined,
            } as React.CSSProperties
          }
        >
          {formatCents(p.rewardPerConversionCents)}
        </span>
      ))}
    </FanBox>
  );
}

function HowItWorks() {
  const ref = useTravel<HTMLOListElement>('--drawn', 0.75);
  return (
    <Stack as="section" $gap={18} aria-labelledby="how-h">
      <Mid id="how-h">From your link to your account</Mid>
      <Route ref={ref}>
        {sharingCopy.howItWorks.map((s, i) => (
          <li key={s}>
            <b aria-hidden>{i + 1}</b>
            <span>{s}</span>
          </li>
        ))}
      </Route>
    </Stack>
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
          <Small>{sharingCopy.disclosureWhy}</Small>
          <Check>
            <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
            {sharingCopy.adultLabel}
          </Check>
          <Check>
            <input type="checkbox" checked={disclose} onChange={(e) => setDisclose(e.target.checked)} />
            {sharingCopy.disclosureLabel}
          </Check>
          {error ? <ErrorText role="alert">{error}</ErrorText> : null}
          <BigButton type="submit" disabled={!adult || !disclose || join.isPending}>
            {join.isPending ? 'Getting your link…' : 'Get my link'}
          </BigButton>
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
    return <Text>When you join a promotion, each link’s progress shows here.</Text>;
  }
  const { paidCents, heldCents, pendingCents } = data.totals;
  return (
    <>
      {heldCents + pendingCents > 0 ? (
        <Waiting>
          {heldCents > 0 ? (
            <div>
              <strong className="tnum">{formatCents(heldCents)}</strong>
              <span>approved, awaiting payout</span>
            </div>
          ) : null}
          {pendingCents > 0 ? (
            <div>
              <strong className="tnum">{formatCents(pendingCents)}</strong>
              <span>under review</span>
            </div>
          ) : null}
        </Waiting>
      ) : null}

      {data.links.map((l) => (
        <Sheet as="article" key={l.code}>
          <div>
            <Small>{l.businessName}</Small>
            <LinkTitle>{l.campaignTitle}</LinkTitle>
          </div>
          <Url>
            <Link2 size={16} aria-hidden /> {l.url.replace(/^https?:\/\//, '')}
          </Url>
          <Funnel
            rows={[
              { label: STAGE_LABELS.intent, value: l.sharedUnverified, help: STAGE_HELP.intent },
              { label: STAGE_LABELS.click, value: l.linkClicked },
              { label: STAGE_LABELS.qualified, value: l.qualified },
            ]}
          />
          {l.rejected.length ? (
            <Rejected>
              <summary>
                {STAGE_LABELS.rejected}: {l.rejected.length}
              </summary>
              <ul>
                {l.rejected.map((r, i) => (
                  <li key={`${r.reason}-${i}`}>{r.message ?? 'Didn’t meet a rule.'}</li>
                ))}
              </ul>
            </Rejected>
          ) : null}
        </Sheet>
      ))}

      {data.rewards.length ? (
        <Paper>
          <PaperTitle>Reward history</PaperTitle>
          <History>
            {data.rewards.map((r) => (
              <li key={r.id}>
                <span>
                  {r.campaignTitle}
                  <small>
                    {formatDay(r.createdAt)}. {REWARD_STATUS_LABEL[r.status]}
                    {r.rejectionReason ? `. ${r.rejectionReason}` : ''}
                  </small>
                </span>
                <strong className="tnum">{formatCents(r.amountCents)}</strong>
              </li>
            ))}
            <li>
              <span>Paid to you so far</span>
              <strong className="tnum">{formatCents(paidCents)}</strong>
            </li>
          </History>
        </Paper>
      ) : null}
    </>
  );
}

const Hero = styled(NavyBand)`
  margin-top: -${({ theme }) => theme.space[4]}px;
  padding-block: 28px 36px;
  overflow: clip;
`;
const FanBox = styled.div`
  position: relative;
  height: 190px;
  span {
    position: absolute;
    left: 50%;
    top: 18px;
    display: grid;
    place-items: center;
    width: 122px;
    height: 164px;
    margin-left: -61px;
    border-radius: 18px;
    ${display}
    font-size: 32px;
    transform-origin: 50% 130%;
    transform: rotate(calc(var(--at) * (12deg + var(--open, 0.4) * 14deg)));
    filter: drop-shadow(0 10px 14px rgba(0, 0, 0, 0.35));
  }
`;
const Feed = styled.section`
  ${bleed}
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 22px;
  overflow-x: clip;
`;
const Cover = styled.img`
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 14px;
`;
/** A line that is drawn down the four steps as they are read. */
const Route = styled.ol`
  position: relative;
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 26px;
  &::before {
    content: '';
    position: absolute;
    left: 26px;
    top: 26px;
    bottom: 26px;
    width: 4px;
    margin-left: -2px;
    border-radius: 2px;
    background: ${paint.brick};
    transform: scaleY(var(--drawn, 1));
    transform-origin: top;
  }
  li {
    position: relative;
    display: grid;
    grid-template-columns: 52px minmax(0, 1fr);
    align-items: center;
    gap: 16px;
    font-size: 17px;
    line-height: 1.4;
  }
  b {
    ${display}
    display: grid;
    place-items: center;
    width: 52px;
    height: 52px;
    border-radius: 50%;
    font-size: 24px;
    background: ${paint.brick};
    color: ${paint.white};
  }
`;
const Waiting = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 16px;
  strong {
    ${display}
    display: block;
    font-size: 34px;
  }
  span {
    font-size: 14px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;
const LinkTitle = styled.h3`
  ${display}
  font-size: 24px;
  line-height: 1.1;
  overflow-wrap: anywhere;
`;
const Url = styled.p`
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 15px;
  font-weight: 600;
  overflow-wrap: anywhere;
  svg {
    flex: none;
  }
`;
const Rejected = styled.details`
  font-size: 15px;
  line-height: 1.45;
  summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    font-weight: 650;
    cursor: pointer;
  }
  ul {
    display: grid;
    gap: 6px;
    padding-left: 18px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;
const PaperTitle = styled.h3`
  ${display}
  font-size: 22px;
`;
const History = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: baseline;
    gap: 12px;
    padding: 12px 0;
    font-size: 16px;
  }
  li + li {
    border-top: 1px dashed #c9c3b2;
  }
  small {
    display: block;
    font-size: 13px;
    color: #5b5e68;
  }
`;
const JoinForm = styled.form`
  display: grid;
  gap: 16px;
  p {
    line-height: 1.45;
  }
`;
const Check = styled.label`
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
  min-height: 44px;
  font-size: 16px;
  line-height: 1.4;
  cursor: pointer;
  input {
    width: 26px;
    height: 26px;
    accent-color: ${paint.brick};
  }
`;
const ErrorText = styled.p`
  font-size: 14px;
  color: ${({ theme }) => theme.color.statusDangerText};
`;
