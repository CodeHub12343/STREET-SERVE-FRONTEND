'use client';

/**
 * ═══ `/ice-cream-giveaway` — the public Great Ice Cream Giveaway page. ═══
 *
 * The page a visitor lands on from a postcard, a social post or the landing callout. It is NOT the
 * sponsor sales page (`/sponsor/ice-cream-giveaway`): this one is for the public, trucks and
 * sponsors alike, and every number on it is live.
 *
 * Order: what it is, with the pass to turn over → the ways to take part → live dashboard → dates →
 * how it works → the road to June 2027 → register → sponsor and truck panels → the disclaimer (from
 * the backend, so the wording the record-attempt ledger is built on and the wording shown are the
 * same text). Built phone-first: full-width bands, one thumb-reachable action, vertical scroll only.
 */
import Link from 'next/link';
import { useState } from 'react';
import styled, { css } from 'styled-components';
import { ArrowRight, Building2, IceCream2, Trophy, Truck } from 'lucide-react';
import { Skeleton } from '@/components/feedback/Skeleton';
import { display, H2, Lede, pill, Wrap } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { useCampaign } from '../campaigns.api';
import { campaignContent as c, recordAttemptLine } from '../content';
import { CampaignDashboard } from './CampaignDashboard';
import { CampaignEvents } from './CampaignEvents';
import { GiveawayBar } from './GiveawayBar';
import { HowSteps } from './HowSteps';
import { MilestoneTimeline } from './MilestoneTimeline';
import { PassTicket } from './PassTicket';
import { RegistrationForm } from './RegistrationForm';

export const TRUCK_SIGNUP_HREF = '/vendor/ice-cream-giveaway';
export const SPONSOR_HREF = '/sponsor/ice-cream-giveaway';

export function GiveawayCampaignPage() {
  const campaign = useCampaign();
  /** Bumped by "Join the World Record Challenge" so the form remounts with the challenge ticked. */
  const [formMode, setFormMode] = useState<{ challenge: boolean; n: number }>({ challenge: false, n: 0 });

  function openForm(challenge: boolean) {
    setFormMode((m) => ({ challenge, n: m.n + 1 }));
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() =>
      document.getElementById('register')?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }),
    );
  }

  const data = campaign.data;
  const closed = data && data.status !== 'active';

  return (
    <Page>
      <Hero id="giveaway-hero">
        <HeroGrid>
          <Words>
            <Place>{c.eyebrow}</Place>
            <H1>{c.h1}</H1>
            <Positioning>{c.positioning}</Positioning>
            <PrimaryBtn type="button" onClick={() => openForm(false)} disabled={Boolean(closed)}>
              <IceCream2 size={20} aria-hidden /> {c.ctas.register}
            </PrimaryBtn>
            {closed ? (
              <p role="status">
                {data.status === 'paused'
                  ? 'Registration is paused for now. Check back soon.'
                  : 'This campaign has closed. Thank you to everyone who took part.'}
              </p>
            ) : null}
          </Words>
          <PassTicket />
        </HeroGrid>
      </Hero>

      <Ways aria-label="Other ways to take part">
        <Wrap>
          <Way as={Link} href={SPONSOR_HREF}>
            <Building2 size={22} aria-hidden />
            <span>{c.ctas.sponsor}</span>
            <ArrowRight size={20} aria-hidden />
          </Way>
          <Way as={Link} href={TRUCK_SIGNUP_HREF}>
            <Truck size={22} aria-hidden />
            <span>{c.ctas.truck}</span>
            <ArrowRight size={20} aria-hidden />
          </Way>
          <Way type="button" onClick={() => openForm(true)} disabled={Boolean(closed)}>
            <Trophy size={22} aria-hidden />
            <span>{c.ctas.challenge}</span>
            <ArrowRight size={20} aria-hidden />
          </Way>
        </Wrap>
      </Ways>

      <Band aria-labelledby="dash-title">
        <Wrap>
          <Intro>
            <H2 id="dash-title">{c.dashboardTitle}</H2>
            <Lede>{c.dashboardSupport}</Lede>
          </Intro>
          <CampaignDashboard />
        </Wrap>
      </Band>

      <Band aria-labelledby="events-title" $raised>
        <Wrap>
          <Intro>
            <H2 id="events-title">{c.eventsTitle}</H2>
          </Intro>
          <CampaignEvents />
        </Wrap>
      </Band>

      <Band aria-labelledby="how-title">
        <Wrap>
          <Intro>
            <H2 id="how-title">{c.howTitle}</H2>
          </Intro>
          <HowSteps steps={c.how} />
        </Wrap>
      </Band>

      <Road aria-labelledby="road-title">
        <Wrap>
          <Intro>
            <H2 id="road-title">{c.roadTitle}</H2>
            <Lede>{c.roadSupport}</Lede>
            {data ? (
              <Status data-testid="record-attempt-status">{recordAttemptLine(data.recordAttempt)}</Status>
            ) : null}
          </Intro>
          {campaign.isLoading ? (
            <Skeleton $h="200px" $radius={16} />
          ) : (
            <MilestoneTimeline milestones={data?.milestones ?? []} />
          )}
        </Wrap>
      </Road>

      {!closed ? (
        <Band>
          <Wrap>
            {data ? (
              <RegistrationForm
                key={formMode.n}
                recordChallenge={formMode.challenge}
                captchaRequired={data.captchaRequired}
                canSendPass={data.canSendPass ?? false}
                source="ice-cream-giveaway"
              />
            ) : campaign.isError ? (
              <p role="status">Registration can’t be loaded right now. Please try again shortly.</p>
            ) : (
              <Skeleton $h="420px" $radius={16} />
            )}
          </Wrap>
        </Band>
      ) : null}

      <Panels>
        <Panel $tone="navy">
          <h3>{c.sponsorTitle}</h3>
          <p>{c.sponsorBody}</p>
          <PanelLink href={SPONSOR_HREF}>
            See sponsorship packages <ArrowRight size={18} aria-hidden />
          </PanelLink>
        </Panel>
        <Panel $tone="brick">
          <h3>{c.truckTitle}</h3>
          <p>{c.truckBody}</p>
          <PanelLink href={TRUCK_SIGNUP_HREF}>
            Apply with your truck <ArrowRight size={18} aria-hidden />
          </PanelLink>
        </Panel>
      </Panels>

      <Band aria-labelledby="more-title">
        <Wrap>
          <Intro>
            <H2 id="more-title">{c.moreTitle}</H2>
            <Lede>{c.intro}</Lede>
            <Lede>{c.more}</Lede>
            <Closing>{c.closing}</Closing>
          </Intro>
          <Disclaimer data-testid="campaign-disclaimer">
            {data?.disclaimer ??
              'The proposed world record attempt, final event date and qualifying sales requirements are subject to Guinness World Records approval. Complimentary giveaways will be tracked separately from qualifying record-attempt sales.'}
          </Disclaimer>
        </Wrap>
      </Band>

      {!closed ? <GiveawayBar label={c.ctas.register} onPress={() => openForm(false)} /> : null}
    </Page>
  );
}

const Page = styled.div`
  overflow-x: clip;
`;

const Hero = styled.header`
  background: ${paint.pink};
  color: ${paint.ink};
`;

const HeroGrid = styled(Wrap)`
  display: grid;
  padding-top: 32px;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: 1.15fr 1fr;
    align-items: center;
    padding-top: 64px;
    padding-bottom: 64px;
  }
`;

const Words = styled.div`
  display: grid;
  justify-items: start;
  gap: 18px;
`;

const Place = styled.p`
  font-size: 15px;
  font-weight: 700;
`;

const H1 = styled.h1`
  ${display}
  font-size: clamp(46px, 14vw, 92px);
  line-height: 0.94;
  text-wrap: balance;
`;

const Positioning = styled.p`
  max-width: 38ch;
  font-size: 18px;
  line-height: 1.45;
  font-weight: 550;
  text-wrap: pretty;
`;

const PrimaryBtn = styled.button`
  ${pill}
  min-height: 56px;
  width: 100%;
  border-color: transparent;
  background: ${paint.ink};
  color: ${paint.white};
  font-size: 17px;
  svg {
    flex: none;
  }
  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  ${({ theme }) => theme.media.sm} {
    width: auto;
    padding: 0 30px;
  }
`;

const Ways = styled.section`
  background: ${paint.ink};
  color: ${paint.white};
  > div {
    display: grid;
    ${({ theme }) => theme.media.md} {
      grid-template-columns: repeat(3, 1fr);
      gap: 32px;
    }
  }
`;

const Way = styled.button`
  display: grid;
  grid-template-columns: 22px 1fr 20px;
  align-items: center;
  gap: 16px;
  width: 100%;
  min-height: 68px;
  padding: 0;
  border: 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.18);
  background: none;
  color: inherit;
  font: inherit;
  font-size: 17px;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
  &:last-child {
    border-bottom: 0;
  }
  ${({ theme }) => theme.media.md} {
    border-bottom: 0;
  }
  > svg {
    flex: none;
  }
  > svg:last-child {
    transition: transform 180ms ${({ theme }) => theme.motion.easeOut};
  }
  &:hover > svg:last-child,
  &:active > svg:last-child {
    transform: translateX(5px);
  }
  &:focus-visible {
    outline: 3px solid ${paint.pink};
    outline-offset: -3px;
  }
  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`;

const band = css`
  padding: 64px 0;
  ${({ theme }) => theme.media.md} {
    padding: 104px 0;
  }
`;

const Band = styled.section<{ $raised?: boolean }>`
  ${band}
  background: ${({ theme, $raised }) => ($raised ? theme.color.surfaceRaised : 'transparent')};
`;

const Road = styled.section`
  ${band}
  background: linear-gradient(170deg, ${paint.navyRaised}, ${paint.navy} 60%);
  color: ${paint.white};
`;

const Intro = styled.div`
  display: grid;
  gap: 14px;
  margin-bottom: 32px;
`;

const Status = styled.p`
  max-width: 60ch;
  font-size: 15px;
  line-height: 1.5;
  color: ${paint.mist};
  overflow-wrap: anywhere;
`;

const Panels = styled.div`
  display: grid;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
`;

const Panel = styled.section<{ $tone: 'navy' | 'brick' }>`
  display: grid;
  align-content: start;
  justify-items: start;
  gap: 16px;
  padding: 56px 20px;
  background: ${({ $tone }) => paint[$tone]};
  color: ${paint.white};
  h3 {
    ${display}
    font-size: clamp(30px, 8vw, 44px);
    text-wrap: balance;
  }
  p {
    max-width: 44ch;
    font-size: 16px;
    line-height: 1.5;
  }
  ${({ theme }) => theme.media.md} {
    padding: 80px max(32px, calc((100vw - 1176px) / 2));
    &:first-child {
      padding-right: 48px;
    }
    &:last-child {
      padding-left: 48px;
    }
  }
`;

const PanelLink = styled(Link)`
  ${pill}
  svg {
    flex: none;
  }
`;

const Closing = styled.p`
  ${display}
  max-width: 22ch;
  margin-top: 12px;
  font-size: clamp(26px, 7vw, 40px);
  line-height: 1.12;
`;

const Disclaimer = styled.p`
  max-width: 80ch;
  padding-top: 20px;
  border-top: 1px solid ${({ theme }) => theme.color.line2};
  font-size: 13px;
  line-height: 1.5;
  color: ${({ theme }) => theme.color.textSecondary};
`;
