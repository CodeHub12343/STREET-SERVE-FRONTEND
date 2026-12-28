'use client';

/**
 * The live campaign dashboard (master spec §8.4).
 *
 * Every figure comes from the backend and starts at a true zero; nothing here is seeded, rounded
 * up, or animated from a made-up number. While a count is zero the tile says what happens next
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

  if (isLoading) {
    return (
      <Grid aria-busy="true">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} $h="112px" $radius={16} />
        ))}
      </Grid>
    );
  }
  if (isError || !data) {
    return (
      <Unavailable role="status">
        The live figures can’t be loaded right now. Nothing is shown rather than an estimate.
      </Unavailable>
    );
  }

  return (
    <div>
      <Grid>
        {tilesFor(data).map((t) => (
          <TileCard key={t.key} data-testid={`campaign-tile-${t.key}`}>
            <TileIcon>{t.icon}</TileIcon>
            <Value className="tnum">{count(t.value)}</Value>
            <Label>{t.label}</Label>
            {t.value === 0 ? <Zero>{t.zero}</Zero> : t.detail ? <Zero>{t.detail}</Zero> : null}
          </TileCard>
        ))}
      </Grid>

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

const Grid = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  ${({ theme }) => theme.media.md} {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
`;

const TileCard = styled.div`
  display: grid;
  align-content: start;
  gap: 4px;
  min-width: 0;
  padding: ${({ theme }) => theme.space[4]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 1px solid ${({ theme }) => theme.color.line};
`;

const TileIcon = styled.span`
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  color: ${({ theme }) => theme.color.accentPrimaryText};
  background: ${({ theme }) => theme.color.surfaceRaised2};
  > svg {
    flex: none;
  }
`;

const Value = styled.p`
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-size: 30px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: ${({ theme }) => theme.color.textPrimary};
`;

const Label = styled.p`
  font-size: 13px;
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
