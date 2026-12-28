'use client';

/**
 * Upcoming and completed giveaway events, straight from the backend. No placeholder dates: with no
 * events scheduled the section says so. A completed event shows no "given away" figure here — the
 * campaign total on the dashboard is the one public count.
 */
import styled from 'styled-components';
import { CalendarClock, MapPin, Truck } from 'lucide-react';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useCampaignEvents, type CampaignEvent } from '../campaigns.api';
import { EVENT_KIND_LABEL, EVENT_STATUS_LABEL, formatEventWindow } from '../format';

export function CampaignEvents() {
  const { data, isLoading, isError } = useCampaignEvents();
  if (isLoading) return <Skeleton $h="120px" $radius={16} />;
  if (isError || !data) return <Empty role="status">Event dates can’t be loaded right now.</Empty>;

  return (
    <Cols>
      <div>
        <H3>Upcoming</H3>
        {data.upcoming.length ? (
          <List>{data.upcoming.map((e) => <EventRow key={e.id} e={e} />)}</List>
        ) : (
          <Empty>
            No giveaway dates are scheduled yet. Register and we’ll let you know when the first one
            is announced.
          </Empty>
        )}
      </div>
      <div>
        <H3>Completed</H3>
        {data.completed.length ? (
          <List>{data.completed.map((e) => <EventRow key={e.id} e={e} />)}</List>
        ) : (
          <Empty>None yet — the first StreetServes Test Day comes first.</Empty>
        )}
      </div>
    </Cols>
  );
}

function EventRow({ e }: { e: CampaignEvent }) {
  return (
    <Item data-status={e.status}>
      <Top>
        <Kind>{EVENT_KIND_LABEL[e.kind]}</Kind>
        {e.status === 'live' ? <Live>{EVENT_STATUS_LABEL.live}</Live> : null}
      </Top>
      <Title>{e.title}</Title>
      <Meta>
        <span>
          <CalendarClock size={14} aria-hidden /> {formatEventWindow(e.startsAt, e.endsAt)}
        </span>
        <span>
          <MapPin size={14} aria-hidden /> {e.areaLabel}
        </span>
        {e.trucks.length ? (
          <span>
            <Truck size={14} aria-hidden /> {e.trucks.map((t) => t.name).join(', ')}
          </span>
        ) : null}
      </Meta>
      {e.status !== 'completed' && e.remaining != null ? (
        <Note className="tnum">{e.remaining.toLocaleString('en-US')} free ice creams left</Note>
      ) : null}
      {e.eligibility ? <Note>{e.eligibility}</Note> : null}
      {e.sponsors.length ? <Note>Sponsored by {e.sponsors.map((s) => s.name).join(', ')}</Note> : null}
    </Item>
  );
}

const Cols = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[4]}px;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
`;

const H3 = styled.h3`
  font-size: 16px;
  margin-bottom: ${({ theme }) => theme.space[2]}px;
`;

const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
`;

const Item = styled.li`
  display: grid;
  gap: 6px;
  min-width: 0;
  padding: ${({ theme }) => theme.space[3]}px ${({ theme }) => theme.space[4]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 1px solid ${({ theme }) => theme.color.line};
  &[data-status='live'] {
    border-color: ${({ theme }) => theme.color.statusLive};
  }
`;

const Top = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
`;

const Kind = styled.span`
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.accentPrimaryText};
`;

const Live = styled.span`
  font-size: 12px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  color: #fff;
  background: ${({ theme }) => theme.color.statusLive};
`;

const Title = styled.p`
  font-size: 16px;
  font-weight: 700;
  overflow-wrap: anywhere;
`;

const Meta = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  font-size: 13px;
  color: ${({ theme }) => theme.color.textSecondary};
  span {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }
  svg {
    flex: none;
  }
`;

const Note = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const Empty = styled.p`
  font-size: 14px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
