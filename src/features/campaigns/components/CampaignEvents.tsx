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
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { EVENT_KIND_LABEL, EVENT_STATUS_LABEL, eventDay, formatEventWindow } from '../format';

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
  const { month, day } = eventDay(e.startsAt);
  return (
    <Item data-status={e.status}>
      <DateStub aria-hidden>
        <span>{month}</span>
        <b>{day}</b>
      </DateStub>
      <Body>
        <Kind>
          {EVENT_KIND_LABEL[e.kind]}
          {e.status === 'live' ? <Live>{EVENT_STATUS_LABEL.live}</Live> : null}
        </Kind>
        <Title>{e.title}</Title>
        <Meta>
          <span>
            <CalendarClock size={16} aria-hidden /> {formatEventWindow(e.startsAt, e.endsAt)}
          </span>
          <span>
            <MapPin size={16} aria-hidden /> {e.areaLabel}
          </span>
          {e.trucks.length ? (
            <span>
              <Truck size={16} aria-hidden /> {e.trucks.map((t) => t.name).join(', ')}
            </span>
          ) : null}
        </Meta>
        {e.status !== 'completed' && e.remaining != null ? (
          <Left>
            <p className="tnum">{e.remaining.toLocaleString('en-US')} free ice creams left</p>
            {e.capacity ? (
              <span aria-hidden>
                <i style={{ transform: `scaleX(${e.remaining / e.capacity})` }} />
              </span>
            ) : null}
          </Left>
        ) : null}
        {e.eligibility ? <Note>{e.eligibility}</Note> : null}
        {e.sponsors.length ? <Note>Sponsored by {e.sponsors.map((s) => s.name).join(', ')}</Note> : null}
      </Body>
    </Item>
  );
}

const Cols = styled.div`
  display: grid;
  gap: 36px;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
`;

const H3 = styled.h3`
  margin-bottom: 14px;
  font-size: 19px;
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
  grid-template-columns: 84px minmax(0, 1fr);
  min-width: 0;
  overflow: hidden;
  border-radius: 22px;
  background: ${({ theme }) => theme.color.surfaceBase};
  box-shadow: 0 18px 34px -26px rgba(15, 27, 51, 0.6);
`;

const DateStub = styled.div`
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 4px;
  border-right: 2px dashed ${({ theme }) => theme.color.surfaceRaised};
  background: ${paint.navy};
  color: ${paint.white};
  span {
    font-size: 15px;
    font-weight: 700;
  }
  b {
    ${display}
    font-size: 44px;
    line-height: 0.9;
  }
  li[data-status='live'] & {
    background: ${paint.brick};
  }
  li[data-status='completed'] & {
    background: ${paint.navyRaised};
  }
`;

const Body = styled.div`
  display: grid;
  gap: 8px;
  min-width: 0;
  padding: 18px 16px 20px;
`;

const Kind = styled.p`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 700;
  color: ${({ theme }) => theme.color.accentPrimaryText};
`;

const Live = styled.span`
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 13px;
  color: ${paint.white};
  background: ${paint.brick};
`;

const Title = styled.p`
  ${display}
  font-size: 24px;
  line-height: 1.1;
  overflow-wrap: anywhere;
`;

const Meta = styled.div`
  display: grid;
  gap: 6px;
  font-size: 15px;
  line-height: 1.35;
  color: ${({ theme }) => theme.color.textSecondary};
  span {
    display: grid;
    grid-template-columns: 16px minmax(0, 1fr);
    align-items: start;
    gap: 8px;
  }
  svg {
    flex: none;
    margin-top: 2px;
  }
`;

const Left = styled.div`
  display: grid;
  gap: 6px;
  margin-top: 4px;
  font-size: 15px;
  font-weight: 700;
  > span {
    height: 8px;
    overflow: hidden;
    border-radius: 8px;
    background: ${({ theme }) => theme.color.surfaceRaised2};
  }
  i {
    display: block;
    height: 100%;
    border-radius: 8px;
    background: ${paint.brick};
    transform-origin: left;
    transition: transform 500ms ${({ theme }) => theme.motion.easeOut};
  }
`;

const Note = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const Empty = styled.p`
  max-width: 40ch;
  font-size: 17px;
  line-height: 1.45;
  color: ${({ theme }) => theme.color.textSecondary};
`;
