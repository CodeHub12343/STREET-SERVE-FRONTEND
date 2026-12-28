'use client';

/**
 * ═══ `/ice-cream-giveaway` — the public Great Ice Cream Giveaway page. ═══
 *
 * The page a visitor lands on from a postcard, a social post or the landing callout. It is NOT the
 * sponsor sales page (`/sponsor/ice-cream-giveaway`): this one is for the public, trucks and
 * sponsors alike, and every number on it is live.
 *
 * Order: what it is → four calls to action → live dashboard → dates → how it works → the road to
 * June 2027 → register → sponsor and truck panels → the disclaimer (from the backend, so the
 * wording the record-attempt ledger is built on and the wording shown are the same text).
 */
import Link from 'next/link';
import { useState } from 'react';
import styled from 'styled-components';
import { ArrowRight, Building2, IceCream2, Trophy, Truck } from 'lucide-react';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useCampaign } from '../campaigns.api';
import { campaignContent as c, recordAttemptLine } from '../content';
import { CampaignDashboard } from './CampaignDashboard';
import { CampaignEvents } from './CampaignEvents';
import { MilestoneTimeline } from './MilestoneTimeline';
import { RegistrationForm } from './RegistrationForm';

export const TRUCK_SIGNUP_HREF = '/vendor/ice-cream-giveaway';
export const SPONSOR_HREF = '/sponsor/ice-cream-giveaway';

export function GiveawayCampaignPage() {
  const campaign = useCampaign();
  /** Bumped by "Join the World Record Challenge" so the form remounts with the challenge ticked. */
  const [formMode, setFormMode] = useState<{ challenge: boolean; n: number }>({ challenge: false, n: 0 });

  function openForm(challenge: boolean) {
    setFormMode((m) => ({ challenge, n: m.n + 1 }));
    requestAnimationFrame(() => document.getElementById('register')?.scrollIntoView({ behavior: 'smooth' }));
  }

  const data = campaign.data;
  const closed = data && data.status !== 'active';

  return (
    <Page>
      <Hero>
        <Badge>
          <IceCream2 size={16} aria-hidden />
          {c.eyebrow}
        </Badge>
        <H1>{c.h1}</H1>
        <Subtitle>{c.subtitle}</Subtitle>
        <Lede>{c.positioning}</Lede>
        <Body>{c.intro}</Body>
        <Ctas>
          <PrimaryBtn type="button" onClick={() => openForm(false)} disabled={Boolean(closed)}>
            <IceCream2 size={18} aria-hidden /> {c.ctas.register}
          </PrimaryBtn>
          <SecondaryLink href={SPONSOR_HREF}>
            <Building2 size={18} aria-hidden /> {c.ctas.sponsor}
          </SecondaryLink>
          <SecondaryLink href={TRUCK_SIGNUP_HREF}>
            <Truck size={18} aria-hidden /> {c.ctas.truck}
          </SecondaryLink>
          <SecondaryBtn type="button" onClick={() => openForm(true)} disabled={Boolean(closed)}>
            <Trophy size={18} aria-hidden /> {c.ctas.challenge}
          </SecondaryBtn>
        </Ctas>
        {data ? <Status data-testid="record-attempt-status">{recordAttemptLine(data.recordAttempt)}</Status> : null}
        {closed ? (
          <Status role="status">
            {data.status === 'paused'
              ? 'Registration is paused for now. Check back soon.'
              : 'This campaign has closed. Thank you to everyone who took part.'}
          </Status>
        ) : null}
      </Hero>

      <Section aria-labelledby="dash-title">
        <H2 id="dash-title">{c.dashboardTitle}</H2>
        <Support>{c.dashboardSupport}</Support>
        <CampaignDashboard />
      </Section>

      <Section aria-labelledby="events-title">
        <H2 id="events-title">{c.eventsTitle}</H2>
        <CampaignEvents />
      </Section>

      <Section aria-labelledby="how-title">
        <H2 id="how-title">{c.howTitle}</H2>
        <Steps>
          {c.how.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </Steps>
      </Section>

      <Section aria-labelledby="road-title">
        <H2 id="road-title">{c.roadTitle}</H2>
        <Support>{c.roadSupport}</Support>
        {campaign.isLoading ? <Skeleton $h="200px" $radius={16} /> : <MilestoneTimeline milestones={data?.milestones ?? []} />}
      </Section>

      {!closed ? (
        <Section>
          {data ? (
            <RegistrationForm
              key={formMode.n}
              recordChallenge={formMode.challenge}
              captchaRequired={data.captchaRequired}
              source="ice-cream-giveaway"
            />
          ) : campaign.isError ? (
            <Support role="status">Registration can’t be loaded right now. Please try again shortly.</Support>
          ) : (
            <Skeleton $h="420px" $radius={16} />
          )}
        </Section>
      ) : null}

      <Panels>
        <Panel>
          <Building2 size={22} aria-hidden />
          <H3>{c.sponsorTitle}</H3>
          <p>{c.sponsorBody}</p>
          <PanelLink href={SPONSOR_HREF}>
            See sponsorship packages <ArrowRight size={16} aria-hidden />
          </PanelLink>
        </Panel>
        <Panel>
          <Truck size={22} aria-hidden />
          <H3>{c.truckTitle}</H3>
          <p>{c.truckBody}</p>
          <PanelLink href={TRUCK_SIGNUP_HREF}>
            Apply with your truck <ArrowRight size={16} aria-hidden />
          </PanelLink>
        </Panel>
      </Panels>

      <Section aria-labelledby="more-title">
        <H2 id="more-title">{c.moreTitle}</H2>
        <Body>{c.more}</Body>
        <Closing>{c.closing}</Closing>
      </Section>

      <Disclaimer data-testid="campaign-disclaimer">
        {data?.disclaimer ??
          'The proposed world record attempt, final event date and qualifying sales requirements are subject to Guinness World Records approval. Complimentary giveaways will be tracked separately from qualifying record-attempt sales.'}
      </Disclaimer>
    </Page>
  );
}

const Page = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[6]}px;
  max-width: 1080px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.space[5]}px ${({ theme }) => theme.space[4]}px
    ${({ theme }) => theme.space[7]}px;
`;

const Hero = styled.header`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[5]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) =>
    `linear-gradient(160deg, color-mix(in srgb, ${theme.color.accentPrimary} 14%, ${theme.color.surfaceRaised}), ${theme.color.surfaceRaised})`};
  border: 1px solid ${({ theme }) => `color-mix(in srgb, ${theme.color.accentPrimary} 28%, ${theme.color.line})`};
`;

const Badge = styled.span`
  justify-self: start;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.accentPrimaryText};
  background: ${({ theme }) => theme.color.surfaceRaised2};
  svg {
    flex: none;
  }
`;

const H1 = styled.h1`
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-size: clamp(30px, 6vw, 52px);
  line-height: 1.05;
  letter-spacing: -0.02em;
`;

const Subtitle = styled.p`
  font-size: clamp(16px, 2.4vw, 20px);
  font-weight: 700;
  color: ${({ theme }) => theme.color.accentPrimaryText};
`;

const Lede = styled.p`
  font-size: 18px;
  line-height: 1.5;
  font-weight: 600;
`;

const Body = styled.p`
  font-size: 16px;
  line-height: 1.6;
  color: ${({ theme }) => theme.color.textSecondary};
  max-width: 760px;
`;

const Ctas = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
  grid-template-columns: minmax(0, 1fr);
  margin-top: ${({ theme }) => theme.space[2]}px;
  @media (min-width: 640px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

const ctaBase = `
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 52px;
  padding: 12px 18px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 15px;
  text-align: center;
  cursor: pointer;
  svg { flex: none; }
  &:disabled { opacity: 0.55; cursor: not-allowed; }
`;

const PrimaryBtn = styled.button`
  ${ctaBase}
  border: 0;
  color: #fff;
  background: ${({ theme }) => theme.color.accentPrimary};
  &:hover:not(:disabled) {
    filter: brightness(1.05);
  }
`;

const SecondaryBtn = styled.button`
  ${ctaBase}
  color: ${({ theme }) => theme.color.textPrimary};
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 1px solid ${({ theme }) => theme.color.line2};
`;

const SecondaryLink = styled(Link)`
  ${ctaBase}
  color: ${({ theme }) => theme.color.textPrimary};
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 1px solid ${({ theme }) => theme.color.line2};
`;

const Status = styled.p`
  font-size: 14px;
  line-height: 1.5;
  color: ${({ theme }) => theme.color.textSecondary};
  overflow-wrap: anywhere;
`;

const Section = styled.section`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  min-width: 0;
`;

const H2 = styled.h2`
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-size: clamp(22px, 3.4vw, 30px);
  letter-spacing: -0.01em;
`;

const H3 = styled.h3`
  font-size: 18px;
`;

const Support = styled.p`
  font-size: 15px;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const Steps = styled.ol`
  margin: 0;
  padding-left: 22px;
  display: grid;
  gap: 8px;
  font-size: 16px;
  line-height: 1.5;
`;

const Panels = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
`;

const Panel = styled.div`
  display: grid;
  align-content: start;
  gap: ${({ theme }) => theme.space[2]}px;
  padding: ${({ theme }) => theme.space[5]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 1px solid ${({ theme }) => theme.color.line};
  > svg {
    color: ${({ theme }) => theme.color.accentPrimaryText};
    flex: none;
  }
  p {
    font-size: 15px;
    line-height: 1.55;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;

const PanelLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  color: ${({ theme }) => theme.color.accentPrimaryText};
  svg {
    flex: none;
  }
`;

const Closing = styled.p`
  font-size: 18px;
  font-weight: 700;
`;

const Disclaimer = styled.p`
  font-size: 13px;
  line-height: 1.5;
  padding-top: ${({ theme }) => theme.space[3]}px;
  border-top: 1px solid ${({ theme }) => theme.color.line};
  color: ${({ theme }) => theme.color.textSecondary};
`;
