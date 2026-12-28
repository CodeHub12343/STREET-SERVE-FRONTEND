'use client';

/**
 * C-12 List view — full functional parity with the map (docs/06 §1, §2.8): the only way
 * screen-reader and low-vision users can use discovery. Sortable by distance or status, same live
 * data as the map (shares useViewportNearby, so demo pins move here too).
 */
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import styled from 'styled-components';
import { BadgeCheck, Compass } from 'lucide-react';
import { TabPage } from '@/components/layout/TabPage';
import { SegmentedControl } from '@/components/primitives/SegmentedControl';
import { StatusChip, type StatusVariant } from '@/components/primitives/StatusChip';
import { Avatar } from '@/components/primitives/Avatar';
import { marketingConfig } from '@/features/marketing/marketing.config';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { distanceMeters, formatMeters } from '@/lib/geo';
import { useUserPosition } from '@/stores/userLocation.store';
import { LocationNotice } from './LocationNotice';
import { CategoryGlyph } from '@/components/primitives/CategoryGlyph';
import { FALLBACK_VISUAL } from '@/lib/map/categoryVisual';
import { resolveActions } from '@/features/business/businessActions';
// Direct paths, not the barrel: the barrel also exports PromoteFlow and AdsDashboard, which drag
// Stripe and the promotion builder onto the map's first load (Phase 2 bundle budget).
import { AdSlot } from '@/features/ads/components/AdSlot';
import { useServedAds } from '@/features/ads/hooks/useAds';
import { useViewportNearby } from '../hooks/useViewportNearby';
import { TrendingRow } from './TrendingRow';
import type { MapPinData } from '../types';

type Sort = 'distance' | 'status';
const STATUS_RANK: Record<MapPinData['status'], number> = { driving: 0, parked: 1, away: 2 };

export function NearbyList() {
  const router = useRouter();
  const { pins, isLoading, isError, refetch, center } = useViewportNearby();
  const [sort, setSort] = useState<Sort>('distance');
  // Real fix only for the number; the viewport centre only orders the list (see DiscoverySheet).
  const user = useUserPosition();
  const origin = user ?? center;

  const sorted = useMemo(() => {
    const withDist = pins.map((p) => ({ ...p, dist: distanceMeters(origin, p.lngLat) }));
    withDist.sort((a, b) =>
      sort === 'distance' ? a.dist - b.dist : STATUS_RANK[a.status] - STATUS_RANK[b.status] || a.dist - b.dist,
    );
    return withDist;
  }, [pins, sort, origin]);

  /**
   * P-18 — paid placement reaches discovery, not just Trending.
   *
   * `feedSize` is the real organic count, which is what makes the server's share-of-feed cap mean
   * something: with 5 results nearby an advertiser gets at most 1 slot, not a fixed number that
   * would swamp a thin list. Requested only once there is an organic list to sit inside, so an
   * empty area never shows an ad and nothing else.
   */
  const { ads } = useServedAds('discovery_card', {
    feedSize: sorted.length,
    lng: center[0],
    lat: center[1],
    enabled: sorted.length > 0,
  });

  return (
    <TabPage
      title="Nearby"
      backHref="/map"
      backLabel="Back to the map"
      actions={
        <SegmentedControl
          ariaLabel="Sort by"
          value={sort}
          onChange={setSort}
          segments={[
            { value: 'distance', label: 'Distance' },
            { value: 'status', label: 'Status' },
          ]}
        />
      }
    >
      {/* Trending (R1b) sits above the list — it answers "who's worth going to right now?" before
          the raw distance-sorted set. Self-hiding when nothing is trending. */}
      <TrendingRow center={center} />
      <LocationNotice />

      {isLoading ? (
        <Rows>
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} $h="64px" $radius={16} />
          ))}
        </Rows>
      ) : isError ? (
        <ErrorState title="Couldn’t load nearby" onRetry={() => void refetch()} />
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={<Compass size={28} strokeWidth={1.75} />}
          title="Nothing nearby yet"
          description={`StreetServes is piloting in ${marketingConfig.coverage}. Businesses appear here the moment they go live — try widening your area from the map.`}
        />
      ) : (
        <Rows>
          {sorted.map((p) => (
            <Row key={p.sessionId} onClick={() => router.push(`/business/${p.businessId}`)}>
              {p.logoUrl ? (
                <Avatar name={p.name} src={p.logoUrl} size={44} />
              ) : (
                <CategoryGlyph visual={p.visual ?? FALLBACK_VISUAL} size={44} />
              )}
              <Info>
                <Name>
                  {p.name}
                  {/* P-19 — the paid Verified Badge, finally rendered where it was sold. */}
                  {p.verified ? <BadgeCheck size={13} aria-label="Verified business" /> : null}
                </Name>
                <Meta>
                  <StatusChip status={p.status as StatusVariant} size="sm" />
                  {/*
                    A running flash sale, where the customer is actually choosing. The discount has
                    always reached the price at checkout; until now nothing on any customer surface
                    said a sale was on, so it pulled nobody in and simply reduced what the people
                    who came anyway paid.
                  */}
                  {p.discountPercent ? <Deal>{p.discountPercent}% off</Deal> : null}
                  {/* Only a real fix gets a number — never a distance from the panned map (§5.4). */}
                  {user ? <span>· {formatMeters(p.dist)}</span> : null}
                  {/* What this business can actually do — served with the pin, not guessed here. */}
                  {resolveActions(p.modules)[0] ? (
                    <Capability>· {resolveActions(p.modules)[0]!.short}</Capability>
                  ) : null}
                </Meta>
              </Info>
              {p.status !== 'away' && p.etaMin != null ? <Eta className="tnum">{p.etaMin} min</Eta> : null}
            </Row>
          ))}
          {/* Paid placement sits BELOW the organic results, labelled. It is additive — it never
              reorders or displaces what the list would have shown. */}
          <AdSlot ads={ads} surface="discovery_card" />
        </Rows>
      )}
    </TabPage>
  );
}


const Rows = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
`;
/** Loud enough to notice in a scanning list, quiet enough not to outrank the business's own name. */
const Deal = styled.span`
  flex: none;
  padding: 1px 6px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  background: ${({ theme }) => theme.color.accentPrimary};
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.01em;
`;

const Row = styled.button`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[3]}px;
  width: 100%;
  padding: ${({ theme }) => theme.space[3]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  border: 1px solid ${({ theme }) => theme.color.line};
  background: ${({ theme }) => theme.color.surfaceRaised};
  text-align: left;
  cursor: pointer;
  &:hover {
    border-color: ${({ theme }) => theme.color.accentSecondary};
  }
`;
const Info = styled.div`
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 4px;
`;
const Name = styled.span`
  display: flex;
  align-items: center;
  gap: 5px;
  font-weight: 700;
  font-size: 15px;
  svg {
    flex: none;
    color: ${({ theme }) => theme.color.accentSecondary};
  }
`;
const Meta = styled.span`
  display: flex;
  align-items: center;
  /* Wrap rather than squeeze: on a 360px phone the chip, distance and capability do not fit on
     one line, and squeezing them is what made the status icon disappear. */
  flex-wrap: wrap;
  gap: 2px 8px;
  min-width: 0;
  font-size: 13px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const Capability = styled.span`
  font-weight: 700;
  color: ${({ theme }) => theme.color.textPrimary};
`;
const Eta = styled.span`
  font-weight: 800;
  font-size: 13px;
`;
