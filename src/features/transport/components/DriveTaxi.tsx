'use client';

/**
 * `/drive/taxi` — the taxi driver's screen. One route whose content follows the driver's state:
 * not registered → link to the operator portal; not yet eligible → the exact reasons; eligible →
 * shift control, live offers (pickup shown to ~400 m until accepted), the current ride, earnings.
 *
 * Position is sent only while on shift and only from the device's real fix. Nothing here invents a
 * location or a distance.
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styled from 'styled-components';
import { Car, Clock, MapPin } from 'lucide-react';
import { Banner } from '@/components/feedback/Banner';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Skeleton } from '@/components/feedback/Skeleton';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { Select } from '@/components/primitives/Select';
import { browserDeviceId } from '@/features/sharing/content';
import { AppApiError } from '@/lib/api/errors';
import { positionErrorMessage, requestPosition } from '@/lib/geo';
import { formatCents } from '@/lib/money';
import { ELIGIBILITY_REASON, RIDE_STATUS_LABEL, driveCopy, fundCopy } from '../content';
import {
  useDriverRideAction,
  useDriverImpact,
  useEarnings,
  useMyRides,
  useOperatorPortal,
  useRideOffers,
  useRidePosition,
  useShift,
  useUpdateMember,
  type Ride,
} from '../transport.api';
import { ReceiptView } from './ReceiptView';

const ACTIVE = new Set(['accepted', 'driver_arriving', 'on_trip']);
const POSITION_EVERY_MS = 10_000;

function errorText(err: unknown) {
  return err instanceof AppApiError || err instanceof Error ? err.message : 'Something went wrong. Try again.';
}

export function DriveTaxi() {
  const portal = useOperatorPortal();
  const router = useRouter();
  if (portal.isLoading) return <Skeleton $h="200px" $radius={16} />;
  if (portal.isError) return <Banner tone="danger">Your driver details couldn’t load.</Banner>;
  const p = portal.data!;
  if (!p.operator || !p.membership) {
    return (
      <EmptyState
        icon={<Car size={28} />}
        title="Not registered yet"
        description={driveCopy.notRegistered}
        action={<Button onClick={() => router.push('/operator')}>Register your taxi</Button>}
      />
    );
  }
  if (!p.eligibility.eligible) {
    return (
      <Card>
        <H2>Almost ready</H2>
        <ul>
          {p.eligibility.reasons.map((r) => (
            <li key={r}>{ELIGIBILITY_REASON[r] ?? r}</li>
          ))}
        </ul>
        <Button variant="secondary" onClick={() => router.push('/operator')}>
          Open the operator portal
        </Button>
      </Card>
    );
  }
  return <Ready vehicles={p.vehicles} shift={p.shift} memberId={p.membership.id} voluntaryBps={p.membership.voluntaryBps} />;
}

function Ready({
  vehicles,
  shift,
  memberId,
  voluntaryBps,
}: {
  vehicles: { id: string; make: string; model: string; plate: string }[];
  shift: { vehicleId: string } | null;
  memberId: string;
  voluntaryBps: number;
}) {
  const { start, end, position } = useShift();
  const [vehicleId, setVehicleId] = useState(shift?.vehicleId ?? vehicles[0]?.id ?? '');
  const [locErr, setLocErr] = useState<string | null>(null);
  const onShift = Boolean(shift);
  const offers = useRideOffers(onShift);
  const rides = useMyRides('driver', onShift ? 5_000 : false);
  const current = rides.data?.find((r) => ACTIVE.has(r.status)) ?? null;
  const ridePos = useRidePosition();
  const currentRef = useRef<string | null>(null);
  currentRef.current = current?.id ?? null;

  // While on shift: report the device's real position every 10 s (to the ride while on one).
  useEffect(() => {
    if (!onShift) return;
    let stopped = false;
    const tick = async () => {
      try {
        const pos = await requestPosition({ maxCachedAgeMs: 15_000 });
        if (stopped) return;
        const p = { lng: pos.coords.longitude, lat: pos.coords.latitude };
        if (currentRef.current) ridePos.mutate({ id: currentRef.current, ...p });
        else position.mutate(p);
        setLocErr(null);
      } catch (err) {
        setLocErr(positionErrorMessage(err as GeolocationPositionError, 'so passengers can’t be matched to you.'));
      }
    };
    void tick();
    const t = setInterval(() => void tick(), POSITION_EVERY_MS);
    return () => {
      stopped = true;
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the mutations are stable; restart only on shift change
  }, [onShift]);

  const goOnShift = async () => {
    setLocErr(null);
    try {
      const pos = await requestPosition({ maxCachedAgeMs: 30_000 });
      start.mutate({ vehicleId, lng: pos.coords.longitude, lat: pos.coords.latitude, deviceId: browserDeviceId() });
    } catch (err) {
      setLocErr(positionErrorMessage(err as GeolocationPositionError, 'so you can’t go on shift.'));
    }
  };

  return (
    <Page>
      <Card as="section" aria-labelledby="shift-h">
        <H2 id="shift-h">{onShift ? 'On shift' : 'Off shift'}</H2>
        {!onShift ? (
          <>
            <Select
              label="Vehicle"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              options={vehicles.map((v) => ({ value: v.id, label: `${v.make} ${v.model} · ${v.plate}` }))}
            />
            <Button onClick={() => void goOnShift()} loading={start.isPending} disabled={!vehicleId}>
              Go on shift
            </Button>
            {start.isError ? <Banner tone="warning">{errorText(start.error)}</Banner> : null}
          </>
        ) : (
          <Button variant="secondary" onClick={() => end.mutate()} loading={end.isPending} disabled={Boolean(current)}>
            End shift
          </Button>
        )}
        {locErr ? <Banner tone="warning">{locErr}</Banner> : null}
      </Card>

      {current ? <CurrentRide ride={current} /> : null}

      {onShift && !current ? (
        <section aria-labelledby="offers-h" aria-live="polite">
          <H2 id="offers-h">Ride requests</H2>
          {offers.data?.length ? (
            offers.data.map((o) => <Offer key={o.id} ride={o} />)
          ) : (
            <EmptyState icon={<Clock size={28} />} title="No requests right now" description="New requests near you appear here." />
          )}
        </section>
      ) : null}

      <Contribution memberId={memberId} voluntaryBps={voluntaryBps} />
      <Earnings />
      <DriverImpactPanel />
    </Page>
  );
}

function Offer({ ride }: { ride: Ride }) {
  const act = useDriverRideAction();
  return (
    <Card>
      <Head>
        <strong>{ride.kind === 'hail' ? 'Wave-down nearby' : 'Ride request'}</strong>
        {ride.estimateCents ? <b>about {formatCents(ride.estimateCents)}</b> : <b>Metered</b>}
      </Head>
      <Muted>
        <MapPin size={14} aria-hidden /> {driveCopy.offerApproximate}
        {ride.route ? ` · ${(ride.route.distanceM / 1609.344).toFixed(1)} mi trip` : ''}
        {ride.wheelchairRequired ? ' · wheelchair-accessible vehicle needed' : ''}
      </Muted>
      {ride.fundCovered ? <Muted>The community ride fund pays part or all of this fare. {fundCopy.driverPaid}</Muted> : null}
      {act.isError ? <Banner tone="warning">{errorText(act.error)}</Banner> : null}
      <Button onClick={() => act.mutate({ id: ride.id, action: 'accept' })} loading={act.isPending}>
        Accept
      </Button>
    </Card>
  );
}

function CurrentRide({ ride }: { ride: Ride }) {
  const act = useDriverRideAction();
  const [fare, setFare] = useState('');
  const maps = `https://www.google.com/maps/dir/?api=1&destination=${ride.status === 'on_trip' && ride.dropoff ? `${ride.dropoff.lat},${ride.dropoff.lng}` : `${ride.pickup.lat},${ride.pickup.lng}`}`;
  const fareCents = fare ? Math.round(Number(fare) * 100) : undefined;
  return (
    <Card as="section" aria-labelledby="cur-h">
      <Head>
        <H2 id="cur-h">{RIDE_STATUS_LABEL[ride.status]}</H2>
      </Head>
      <p>
        {ride.status === 'on_trip' ? 'Drop-off: ' : 'Pickup: '}
        {ride.status === 'on_trip' ? ride.dropoff?.address ?? 'Metered trip (no destination given)' : ride.pickup.address ?? 'Pin location'}
      </p>
      <a href={maps} target="_blank" rel="noreferrer">
        Open in maps
      </a>
      {act.isError ? <Banner tone="warning">{errorText(act.error)}</Banner> : null}
      {ride.status === 'accepted' ? <Button onClick={() => act.mutate({ id: ride.id, action: 'arrived' })} loading={act.isPending}>I’ve arrived</Button> : null}
      {ride.status === 'accepted' || ride.status === 'driver_arriving' ? (
        <Line>
          <Button onClick={() => act.mutate({ id: ride.id, action: 'start' })} loading={act.isPending}>Start trip</Button>
          {ride.status === 'driver_arriving' ? (
            <Button variant="secondary" onClick={() => act.mutate({ id: ride.id, action: 'no-show' })}>Passenger didn’t show</Button>
          ) : null}
          <Button variant="tertiary" onClick={() => act.mutate({ id: ride.id, action: 'driver-cancel' })}>Hand back</Button>
        </Line>
      ) : null}
      {ride.status === 'on_trip' ? (
        <>
          <Input
            label="Metered fare ($)"
            inputMode="decimal"
            value={fare}
            onChange={(e) => setFare(e.target.value.replace(/[^0-9.]/g, ''))}
            hint={`${driveCopy.meterHelp} Up to ${formatCents(ride.maxFareCents ?? 0)}.`}
          />
          <Button onClick={() => act.mutate({ id: ride.id, action: 'complete', ...(fareCents ? { fareCents } : {}) })} loading={act.isPending}>
            Complete trip
          </Button>
        </>
      ) : null}
      {ride.receipt ? <ReceiptView lines={ride.receipt.driver} /> : null}
    </Card>
  );
}

function Contribution({ memberId, voluntaryBps }: { memberId: string; voluntaryBps: number }) {
  const update = useUpdateMember();
  return (
    <Card as="section" aria-labelledby="vol-h">
      <H2 id="vol-h">Voluntary contribution</H2>
      <Select
        label="Extra share of each fare for the ride fund"
        value={String(voluntaryBps)}
        hint={driveCopy.voluntaryHelp}
        onChange={(e) => update.mutate({ id: memberId, voluntaryBps: Number(e.target.value) })}
        options={[0, 100, 200, 300, 500, 1000, 1500, 2000].map((b) => ({ value: String(b), label: b ? `${b / 100}%` : 'None (0%)' }))}
      />
      {update.isError ? <Banner tone="warning">{errorText(update.error)}</Banner> : null}
    </Card>
  );
}

function Earnings() {
  const e = useEarnings();
  const d = e.data?.driver;
  if (!d) return null;
  return (
    <Card as="section" aria-labelledby="earn-h">
      <H2 id="earn-h">Your earnings</H2>
      <ReceiptView
        lines={[
          { key: 'fare', label: `Fares (${d.completedRides} rides)`, cents: d.fareCents },
          { key: 'connection_fee', label: '7% connection fee → ride fund', cents: -d.connectionFeeCents },
          ...(d.voluntaryCents ? [{ key: 'voluntary', label: 'Your voluntary contribution → ride fund', cents: -d.voluntaryCents }] : []),
          { key: 'processing', label: 'Card processing', cents: -d.processingCents },
          ...(d.cancellationFeeCents ? [{ key: 'cancellation', label: 'Cancellation and no-show fees (included)', cents: d.cancellationFeeCents }] : []),
          { key: 'driver_net', label: 'You received', cents: d.netCents },
        ]}
      />
      {d.heldCents ? <Banner tone="warning">{formatCents(d.heldCents)} is waiting for you to finish setting up payouts.</Banner> : null}
      <Muted>Your rides have put {formatCents(d.toRideFundCents)} into the community ride fund.</Muted>
    </Card>
  );
}

function DriverImpactPanel() {
  const q = useDriverImpact();
  const d = q.data;
  if (!d?.member) return null;
  return (
    <Card as="section" aria-labelledby="impact-h">
      <H2 id="impact-h">{fundCopy.driverImpactTitle}</H2>
      <Muted>
        Your rides have put {formatCents((d.yourFeesToFundCents ?? 0) + (d.yourVoluntaryToFundCents ?? 0))} into the community ride fund.
        {d.fundedRidesYouDrove ? ` You drove ${d.fundedRidesYouDrove} ride${d.fundedRidesYouDrove === 1 ? '' : 's'} the fund paid for, and were paid ${formatCents(d.fundPaidYouCents ?? 0)} for them.` : ''}
      </Muted>
      <Muted>
        Across your city, the shared fund has paid {formatCents(d.cityFundPaidForRidesCents ?? 0)} toward {d.cityFreeRides ?? 0} rides paid in full and{' '}
        {d.cityDiscountedRides ?? 0} part-paid. <Link href="/impact/rides">See the fund</Link>.
      </Muted>
    </Card>
  );
}

const Page = styled.div`
  display: grid;
  gap: 16px;
`;
const H2 = styled.h2`
  margin: 0;
  font-size: 18px;
`;
const Card = styled.div`
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  min-width: 0;
  p,
  ul {
    margin: 0;
  }
`;
const Head = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
`;
const Line = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;
const Muted = styled.p`
  margin: 0;
  font-size: 14px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
