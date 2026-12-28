'use client';

/**
 * The live campaign dashboard (master spec §8.4).
 *
 * Every figure comes from the backend and starts at a true zero; nothing here is seeded, rounded
 * up, or animated from a made-up number. The free ice cream total leads; the rest read as a ledger. While a count is zero the tile says what happens next
 * instead of showing a bare "0" that reads like a failure.
 *
 * Free ice creams and qualifying sales are separate tiles from separate keys. The qualifying-sales
 * panel only exists once an APPROVED record-attempt window has opened (the backend sends null until
 * then), and it is never added to the free total.
 */
import styled from 'styled-components';
import { Building2, CalendarCheck, CalendarClock, IceCream2, MapPin, Truck, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useCampaignStats, type CampaignStats } from '../campaigns.api';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { count } from '../format';

interface Tile {
  key: string;
  icon: ReactNode;
  label: string;
  value: number;
  zero: string;
  detail?: string;
}

export function tilesFor(s: CampaignStats): Tile[] {
  return [
    {
      key: 'complimentary',
      icon: <IceCream2 size={20} aria-hidden />,
      label: s.complimentary.label,
      value: s.complimentary.total,
      zero: 'First giveaway coming soon',
    },
    {
      key: 'trucks',
      icon: <Truck size={20} aria-hidden />,
      label: 'Participating ice cream trucks',
      value: s.participatingTrucks,
      zero: 'Truck sign-ups are open',
    },
    {
      key: 'registered',
      icon: <Users size={20} aria-hidden />,
      label: 'People registered',
      value: s.registeredCustomers,
      zero: 'Be the first to register',
    },
    {
      key: 'sponsors',
      icon: <Building2 size={20} aria-hidden />,
      label: 'Campaign sponsors',
      value: s.campaignSponsors,
      zero: 'Sponsorships are open',
    },
    {
      key: 'communities',
      icon: <MapPin size={20} aria-hidden />,
      label: 'Communities served',
      value: s.communitiesServed.count,
      zero: 'Counted after the first giveaway',
      detail: s.communitiesServed.names.length ? s.communitiesServed.names.join(' · ') : undefined,
    },
    {
      key: 'upcoming',
      icon: <CalendarClock size={20} aria-hidden />,
      label: 'Upcoming giveaways',
      value: s.events.upcoming,
      zero: 'Dates announced soon',
    },
    {
      key: 'completed',
      icon: <CalendarCheck size={20} aria-hidden />,
      label: 'Completed giveaways',
      value: s.events.completed,
      zero: 'None yet',
    },
  ];
}

export function CampaignDashboard() {
  const { data, isLoading, isError } = useCampaignStats();

  if (isLoading) return <Skeleton $h="520px" $radius={24} />;
  if (isError || !data) {
    return (
      <Unavailable role="status">
        The live figures can’t be loaded right now. Nothing is shown rather than an estimate.
      </Unavailable>
    );
  }

  const [lead, ...rest] = tilesFor(data);
  return (
    <div>
      <Board>
        <Lead data-testid={`campaign-tile-${lead!.key}`}>
          <p>{lead!.label}</p>
          <LeadValue className="tnum" $long={count(lead!.value).length > 5}>
            {count(lead!.value)}
          </LeadValue>
          {lead!.value === 0 ? <p>{lead!.zero}</p> : null}
        </Lead>
        <Ledger>
          {rest.map((t) => (
            <Line key={t.key} data-testid={`campaign-tile-${t.key}`}>
              {t.icon}
              <div>
                <Label>{t.label}</Label>
                {t.value === 0 ? <Zero>{t.zero}</Zero> : t.detail ? <Zero>{t.detail}</Zero> : null}
              </div>
              <Value className="tnum">{count(t.value)}</Value>
            </Line>
          ))}
        </Ledger>
      </Board>

      {data.qualifyingSales ? (
        <Qualifying data-testid="campaign-qualifying" aria-label="Record attempt qualifying sales">
          <h3>{data.qualifyingSales.label}</h3>
          <p>
            <strong className="tnum">{count(data.qualifyingSales.verified)}</strong> verified ·{' '}
            <span className="tnum">{count(data.qualifyingSales.pendingVerification)}</span> awaiting
            verification
          </p>
          <small>
            Paid sales during the approved attempt window only. Free ice creams are counted
            separately above and are never included in this figure.
          </small>
        </Qualifying>
      ) : null}

      <AsOf>
        Updated{' '}
        {new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(data.asOf))}
        . Refreshes every 30 seconds.
      </AsOf>
    </div>
  );
}

const Board = styled.div`
  display: grid;
  gap: 12px;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
    gap: 48px;
  }
`;

const Lead = styled.div`
  display: grid;
  align-content: space-between;
  gap: 20px;
  min-height: 260px;
  padding: 24px;
  border-radius: 28px;
  background: ${paint.sun};
  color: ${paint.ink};
  font-size: 17px;
  font-weight: 700;
`;

const LeadValue = styled.p<{ $long: boolean }>`
  ${display}
  font-size: ${({ $long }) => ($long ? 'clamp(64px, 20vw, 128px)' : 'clamp(120px, 40vw, 208px)')};
  line-height: 0.8;
  letter-spacing: -0.05em;
`;

const Ledger = styled.div`
  display: grid;
  align-content: center;
`;

const Line = styled.div`
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
  min-height: 72px;
  padding: 12px 0;
  border-bottom: 1px solid ${({ theme }) => theme.color.line2};
  &:last-child {
    border-bottom: 0;
  }
  > svg {
    flex: none;
    color: ${({ theme }) => theme.color.accentPrimaryText};
  }
`;

const Value = styled.p`
  ${display}
  font-size: 34px;
  color: ${({ theme }) => theme.color.textPrimary};
`;

const Label = styled.p`
  font-size: 16px;
  line-height: 1.3;
  font-weight: 700;
  color: ${({ theme }) => theme.color.textPrimary};
`;

const Zero = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.color.textSecondary};
  overflow-wrap: anywhere;
`;

const Qualifying = styled.section`
  margin-top: ${({ theme }) => theme.space[3]}px;
  display: grid;
  gap: 6px;
  padding: ${({ theme }) => theme.space[4]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  border: 1px dashed ${({ theme }) => theme.color.line2};
  h3 {
    font-size: 15px;
  }
  small {
    font-size: 13px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;

const AsOf = styled.p`
  margin-top: ${({ theme }) => theme.space[2]}px;
  font-size: 12px;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const Unavailable = styled.p`
  padding: ${({ theme }) => theme.space[4]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  color: ${({ theme }) => theme.color.textSecondary};
`;
