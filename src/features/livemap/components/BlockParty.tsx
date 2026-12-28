'use client';

/**
 * C-17 Block Party cluster view (docs/12 §2, FR-4.2) — a multi-vendor cluster surfaced from a
 * Block Party alert (≥2 vendors in a radius+time window). Lists the vendors at the event.
 *
 * The backend DETECTS block parties and notifies nearby customers (growth/blockparty.service), but
 * there is no endpoint yet that serves one event's vendor list to this page — the notification
 * routes to the map instead. Until there is, a production build says what a Block Party is and
 * sends people to the map; it does not invent one. This page used to render a fixed "Graceada Park
 * Block Party" built from the demo fixtures in every build, which put four sample businesses in
 * front of real users as if they were parked together right now.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styled from 'styled-components';
import { PartyPopper } from 'lucide-react';
import { TabPage } from '@/components/layout/TabPage';
import { Avatar } from '@/components/primitives/Avatar';
import { StatusChip, type StatusVariant } from '@/components/primitives/StatusChip';
import { EmptyState } from '@/components/feedback/EmptyState';
import { isMapDemo } from '@/lib/env';
import { demoBusinesses } from '@/lib/demo';

export function BlockParty() {
  return (
    <TabPage title="Block Party" backHref="/map" backLabel="Back to the map">
      {isMapDemo ? <DemoBlockParty /> : <NoLiveBlockParty />}
    </TabPage>
  );
}

function NoLiveBlockParty() {
  return (
    <EmptyState
      icon={<PartyPopper size={28} strokeWidth={1.75} />}
      title="No Block Party to show here"
      description="A Block Party happens when two or more businesses park together. When one starts near you, you’ll get a notification — open the live map to see who’s there."
      action={<MapLink href="/map">Open the live map</MapLink>}
    />
  );
}

function DemoBlockParty() {
  const router = useRouter();
  const vendors = demoBusinesses()
    .filter((b) => b.status !== 'away')
    .slice(0, 4);
  return (
    <>
      <Hero>
        <PartyPopper size={28} aria-hidden />
        <div>
          <h2>Sample Block Party</h2>
          <p>{vendors.length} vendors gathered nearby — grab something while they’re all out.</p>
        </div>
      </Hero>
      <List>
        {vendors.map((v) => (
          <Row key={v.id} onClick={() => router.push(`/business/${v.id}`)}>
            <Avatar name={v.name} src={v.logoUrl} size={44} />
            <Info>
              <Name>{v.name}</Name>
              <Cat>{v.category}</Cat>
            </Info>
            <StatusChip status={v.status as StatusVariant} size="sm" />
          </Row>
        ))}
      </List>
    </>
  );
}

const MapLink = styled(Link)`
  display: inline-block;
  padding: 10px 18px;
  border-radius: ${({ theme }) => theme.radius.control}px;
  background: ${({ theme }) => theme.color.accentPrimary};
  color: #fff;
  font-weight: 700;
  font-size: 14px;
`;

const Hero = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[4]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => `color-mix(in srgb, ${theme.color.accentPrimary} 12%, transparent)`};
  color: ${({ theme }) => theme.color.accentPrimaryText};
  margin-bottom: ${({ theme }) => theme.space[4]}px;
  h2 {
    font-size: 18px;
    color: ${({ theme }) => theme.color.textPrimary};
  }
  p {
    font-size: 13px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;
const List = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
`;
const Row = styled.button`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[3]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 1px solid ${({ theme }) => theme.color.line};
  text-align: left;
  cursor: pointer;
`;
const Info = styled.div`
  flex: 1;
`;
const Name = styled.p`
  font-weight: 700;
  font-size: 15px;
`;
const Cat = styled.p`
  font-size: 12px;
  color: ${({ theme }) => theme.color.textSecondary};
  text-transform: capitalize;
`;
