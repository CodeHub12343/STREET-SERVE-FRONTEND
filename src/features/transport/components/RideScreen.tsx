'use client';

/**
 * `/ride` — the passenger side of StreetServes Rideshare (spec §6.4):
 * pickup + drop-off → fare estimates from each participating operator (their own rates) → request
 * (card hold) → live status, driver, tracking only from real positions → receipt with every line.
 * Plus "wave down a taxi" (no destination) and scheduling, group and wheelchair options.
 */
import Link from 'next/link';
import { useMemo, useState } from 'react';
import styled from 'styled-components';
import { Accessibility, Car, Hand, LocateFixed, Navigation } from 'lucide-react';
import { Banner } from '@/components/feedback/Banner';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Skeleton } from '@/components/feedback/Skeleton';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { Select } from '@/components/primitives/Select';
import { Switch } from '@/components/primitives/Switch';
import { PaymentSheet } from '@/features/payments';
import { browserDeviceId } from '@/features/sharing/content';
import { AppApiError } from '@/lib/api/errors';
import { env } from '@/lib/env';
import { positionErrorMessage, requestPosition } from '@/lib/geo';
import { formatCents } from '@/lib/money';
import { fundCopy, RIDE_STATUS_LABEL, rideCopy } from '../content';
import {
  useCancelRide,
  useEstimate,
  useHail,
  useMyRides,
  useRequestRide,
  useRide,
  type Estimate,
  type Ride,
} from '../transport.api';
import { PlaceSearch, type Place } from './PlaceSearch';
import { PartnerIssuePanel, RideCreditsPanel, SponsorRideSheet } from './RideCredits';
import { ReceiptView } from './ReceiptView';

const ACTIVE = new Set(['requested', 'offered', 'accepted', 'driver_arriving', 'on_trip']);
const ROUNDUPS = [0, 50, 100, 200, 500];

function errorText(err: unknown): string {
  if (err instanceof AppApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong. Try again.';
}

function minutes(s: number) {
  return `${Math.max(1, Math.round(s / 60))} min`;
}
function miles(m: number) {
  return `${(m / 1609.344).toFixed(1)} mi`;
}

export function RideScreen() {
  const mine = useMyRides('passenger', 8_000);
  const active = mine.data?.find((r) => ACTIVE.has(r.status) && !r.scheduledFor) ?? null;
  const scheduled = mine.data?.filter((r) => ACTIVE.has(r.status) && r.scheduledFor) ?? [];
  const past = mine.data?.filter((r) => !ACTIVE.has(r.status)).slice(0, 5) ?? [];

  return (
    <Page>
      <Intro>{rideCopy.intro}</Intro>
      {mine.isLoading ? (
        <Skeleton $h="220px" $radius={16} />
      ) : active ? (
        <ActiveRide id={active.id} />
      ) : (
        <Booking />
      )}
      {scheduled.length ? (
        <section aria-labelledby="sched-h">
          <H2 id="sched-h">Scheduled</H2>
          {scheduled.map((r) => (
            <Row key={r.id}>
              <span>{new Date(r.scheduledFor!).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</span>
              <span>{r.dropoff?.address ?? 'Destination set'}</span>
            </Row>
          ))}
        </section>
      ) : null}
      {past.length ? (
        <section aria-labelledby="past-h">
          <H2 id="past-h">Recent rides</H2>
          {past.map((r) => (
            <PastRide key={r.id} ride={r} />
          ))}
        </section>
      ) : null}
      <PartnerIssuePanel />
      <SponsorRideSheet city={env.defaultCity} />
      <Fine>
        {rideCopy.feeLine} <Link href="/impact/rides">See what the ride fund has paid for</Link>.
      </Fine>
    </Page>
  );
}

function PastRide({ ride }: { ride: Ride }) {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <Head>
        <strong>{RIDE_STATUS_LABEL[ride.status]}</strong>
        <span>{new Date(ride.requestedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
      </Head>
      {ride.receipt ? (
        <>
          <p>Total {formatCents(ride.receipt.passengerTotalCents)}</p>
          <Button variant="tertiary" size="compact" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
            {open ? 'Hide receipt' : 'Receipt'}
          </Button>
          {open ? <ReceiptView lines={ride.receipt.passenger} totalCents={ride.receipt.passengerTotalCents} totalLabel="You paid" /> : null}
        </>
      ) : (
        <Muted>Not charged.</Muted>
      )}
    </Card>
  );
}

function Booking() {
  const [pickup, setPickup] = useState<Place | null>(null);
  const [dropoff, setDropoff] = useState<Place | null>(null);
  const [locError, setLocError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [wheelchair, setWheelchair] = useState(false);
  const [seats, setSeats] = useState('1');
  const [vehicles, setVehicles] = useState('1');
  const [when, setWhen] = useState('');
  const [roundup, setRoundup] = useState(0);
  const [operatorId, setOperatorId] = useState<string>('');
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [toPay, setToPay] = useState<{ clientSecret: string; holdCents: number }[]>([]);
  const [useCredit, setUseCredit] = useState(false);
  const est = useEstimate();
  const req = useRequestRide();
  const hail = useHail();
  const city = env.defaultCity;

  const locate = async () => {
    setLocating(true);
    setLocError(null);
    try {
      const pos = await requestPosition({ maxCachedAgeMs: 60_000 });
      setPickup({ lng: pos.coords.longitude, lat: pos.coords.latitude, label: 'My location' });
    } catch (err) {
      setLocError(positionErrorMessage(err as GeolocationPositionError, 'so we can’t set your pickup.'));
    } finally {
      setLocating(false);
    }
  };

  const base = useMemo(
    () => (pickup && dropoff ? { city, pickup: { lng: pickup.lng, lat: pickup.lat }, dropoff: { lng: dropoff.lng, lat: dropoff.lat }, wheelchairRequired: wheelchair, seats: Number(seats) } : null),
    [pickup, dropoff, city, wheelchair, seats],
  );

  const getFares = () => {
    if (!base) return;
    setEstimate(null);
    est.mutate(base, { onSuccess: (e) => { setEstimate(e); setOperatorId(''); } });
  };

  const request = () => {
    if (!base) return;
    req.mutate(
      {
        ...base,
        pickupAddress: pickup?.label === 'My location' ? undefined : pickup?.label,
        dropoffAddress: dropoff?.label,
        ...(operatorId ? { operatorId } : {}),
        ...(when ? { scheduledFor: new Date(when).toISOString() } : {}),
        ...(roundup ? { roundupCents: roundup } : {}),
        ...(Number(vehicles) > 1 ? { vehicles: Number(vehicles) } : {}),
        ...(useCredit && Number(vehicles) === 1 ? { useCredit: true } : {}),
        deviceId: browserDeviceId(),
      },
      { onSuccess: (r) => setToPay(r.rides.filter((x) => x.clientSecret).map((x) => ({ clientSecret: x.clientSecret!, holdCents: x.holdCents }))) },
    );
  };

  const doHail = () => {
    if (!pickup) return;
    hail.mutate(
      { city, lng: pickup.lng, lat: pickup.lat, wheelchairRequired: wheelchair, ...(roundup ? { roundupCents: roundup } : {}) },
      { onSuccess: (r) => setToPay(r.rides.filter((x) => x.clientSecret).map((x) => ({ clientSecret: x.clientSecret!, holdCents: x.holdCents }))) },
    );
  };

  if (toPay.length) {
    const [current] = toPay;
    return (
      <Card>
        <H2>Confirm your card</H2>
        <p>{rideCopy.holdLine(formatCents(current!.holdCents))}</p>
        {toPay.length > 1 ? <Muted>{toPay.length} vehicles: one hold each.</Muted> : null}
        <PaymentSheet clientSecret={current!.clientSecret} amountCents={current!.holdCents} onSuccess={() => setToPay((q) => q.slice(1))} />
      </Card>
    );
  }

  const selected = estimate?.operators.find((o) => o.operatorId === operatorId);
  const maxEstimate = estimate?.operators.length ? Math.max(...estimate.operators.map((o) => o.estimateCents)) : null;
  // The same ceiling the server holds: the chosen operator's estimate (or the highest) + 20%.
  const ceiling = selected ? Math.ceil(selected.estimateCents * 1.2) : maxEstimate !== null ? Math.ceil(maxEstimate * 1.2) : null;

  return (
    <Card as="section" aria-labelledby="book-h">
      <H2 id="book-h">Where to?</H2>
      <Line>
        <Button variant="secondary" size="compact" onClick={() => void locate()} loading={locating}>
          <LocateFixed size={16} aria-hidden /> Use my location
        </Button>
        {pickup?.label === 'My location' ? <Muted>Pickup set to where you are.</Muted> : null}
      </Line>
      {locError ? <Banner tone="warning">{locError}</Banner> : null}
      <PlaceSearch label="Pickup" value={pickup} onChange={setPickup} near={pickup ?? dropoff} />
      <PlaceSearch label="Drop-off" value={dropoff} onChange={setDropoff} near={pickup} />

      <Options>
        <Switch checked={wheelchair} onChange={setWheelchair} label="Wheelchair-accessible vehicle" />
        <Select label="Passengers" value={seats} onChange={(e) => setSeats(e.target.value)} options={[1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: String(n), label: String(n) }))} />
        <Select label="Vehicles (group)" value={vehicles} onChange={(e) => setVehicles(e.target.value)} options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: String(n) }))} />
        <Input label="Schedule (optional)" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} hint="Up to 6 days ahead." />
        <Select
          label="Round up for the ride fund"
          value={String(roundup)}
          onChange={(e) => setRoundup(Number(e.target.value))}
          hint={rideCopy.roundupHelp}
          options={ROUNDUPS.map((c) => ({ value: String(c), label: c ? `+${formatCents(c)}` : 'No round-up' }))}
        />
      </Options>

      <RideCreditsPanel city={city} useCredit={useCredit} onUseCredit={setUseCredit} ceilingCents={ceiling} groupBooking={Number(vehicles) > 1} />

      <Line>
        <Button onClick={getFares} disabled={!base} loading={est.isPending}>
          <Navigation size={16} aria-hidden /> See fares
        </Button>
        <Button variant="secondary" onClick={doHail} disabled={!pickup} loading={hail.isPending}>
          <Hand size={16} aria-hidden /> Wave down a taxi
        </Button>
      </Line>
      <Muted>{rideCopy.hailIntro}</Muted>
      {est.isError ? <Banner tone="warning">{errorText(est.error)}</Banner> : null}
      {hail.isError ? <Banner tone="warning">{errorText(hail.error)}</Banner> : null}

      {estimate ? (
        <div>
          <Muted>
            {miles(estimate.route.distanceM)} · about {minutes(estimate.route.durationS)}
            {estimate.route.approximate ? ` · ${rideCopy.approximate}` : ''}
          </Muted>
          {estimate.operators.length === 0 ? (
            <EmptyState icon={<Car size={28} />} title="No taxis available" description={rideCopy.noOperators} />
          ) : (
            <Fares role="radiogroup" aria-label="Choose a taxi">
              <Fare $on={operatorId === ''}>
                <label>
                  <input type="radio" name="op" checked={operatorId === ''} onChange={() => setOperatorId('')} />
                  <span>
                    <strong>First available</strong>
                    <small>Any participating taxi. Your hold covers the highest fare below.</small>
                  </span>
                  <b>up to {formatCents(maxEstimate!)}</b>
                </label>
              </Fare>
              {estimate.operators.map((o) => (
                <Fare key={o.operatorId} $on={operatorId === o.operatorId}>
                  <label>
                    <input type="radio" name="op" checked={operatorId === o.operatorId} onChange={() => setOperatorId(o.operatorId)} />
                    <span>
                      <strong>{o.operatorName}</strong>
                      <small>
                        {o.kind === 'company' ? 'Taxi company' : 'Independent driver'} ·{' '}
                        {o.driversOnShiftNearby ? `${o.driversOnShiftNearby} on shift nearby` : 'no driver on shift nearby right now'}
                      </small>
                    </span>
                    <b>{formatCents(o.estimateCents)}</b>
                  </label>
                </Fare>
              ))}
            </Fares>
          )}
          {estimate.operators.length ? (
            <>
              <Muted>Estimates use each operator’s own posted rates. The final fare is the operator’s.</Muted>
              {useCredit && Number(vehicles) === 1 ? <Muted>{fundCopy.driverPaid}</Muted> : null}
              {req.isError ? <Banner tone="warning">{errorText(req.error)}</Banner> : null}
              <Button fullWidth onClick={request} loading={req.isPending}>
                {wheelchair ? <Accessibility size={16} aria-hidden /> : <Car size={16} aria-hidden />}{' '}
                {when ? 'Schedule ride' : 'Request ride'}
                {selected ? ` · ${formatCents(selected.estimateCents)}` : ''}
              </Button>
            </>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

function ActiveRide({ id }: { id: string }) {
  const ride = useRide(id);
  const cancel = useCancelRide();
  const r = ride.data;
  if (!r) return <Skeleton $h="220px" $radius={16} />;
  const afterGrace = r.acceptedAt ? Date.now() - new Date(r.acceptedAt).getTime() > 120_000 : false;
  const cancellable = ['requested', 'offered', 'accepted', 'driver_arriving'].includes(r.status);

  return (
    <Card as="section" aria-live="polite" aria-labelledby="ride-h">
      <Head>
        <H2 id="ride-h">{RIDE_STATUS_LABEL[r.status]}</H2>
        {r.kind === 'hail' ? <Badge>Wave-down</Badge> : null}
      </Head>
      {r.driver ? (
        <Driver>
          <strong>{r.driver.name}</strong>
          {r.driver.operatorName ? <span>{r.driver.operatorName}</span> : null}
          {r.driver.vehicle ? (
            <span>
              {r.driver.vehicle.make} {r.driver.vehicle.model} · <Plate>{r.driver.vehicle.plate}</Plate>
            </span>
          ) : null}
        </Driver>
      ) : r.status === 'offered' ? (
        <Muted>Asking participating drivers near your pickup…</Muted>
      ) : null}
      {r.tracking ? (
        r.tracking.available ? (
          <Muted>
            Driver last reported {Math.max(0, Math.round((Date.now() - new Date(r.tracking.at).getTime()) / 1000))} s ago.
          </Muted>
        ) : (
          <Muted>{rideCopy.trackingUnavailable}</Muted>
        )
      ) : null}
      {r.fundReservedCents ? (
        <Muted>{r.holdCents ? fundCopy.fundedLine(formatCents(r.fundReservedCents)) : fundCopy.fullyCovered}</Muted>
      ) : null}
      {typeof r.holdCents === 'number' && r.holdCents > 0 ? <Muted>{rideCopy.holdLine(formatCents(r.holdCents))}</Muted> : null}
      {cancellable ? (
        <>
          <Muted>{r.acceptedAt && afterGrace ? rideCopy.cancelFee('$5.00') : rideCopy.cancelFree}</Muted>
          {cancel.isError ? <Banner tone="warning">{errorText(cancel.error)}</Banner> : null}
          <Button variant="destructive" onClick={() => cancel.mutate({ id: r.id })} loading={cancel.isPending}>
            Cancel ride
          </Button>
        </>
      ) : null}
    </Card>
  );
}

const Page = styled.div`
  display: grid;
  gap: 16px;
`;
const Intro = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.textSecondary};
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
  p {
    margin: 0;
  }
`;
const Head = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
`;
const Line = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
`;
const Options = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  align-items: end;
`;
const Fares = styled.div`
  display: grid;
  gap: 8px;
  margin: 12px 0;
`;
const Fare = styled.div<{ $on: boolean }>`
  border: 1px solid ${({ theme, $on }) => ($on ? theme.color.accentPrimary : theme.color.line)};
  border-radius: ${({ theme }) => theme.radius.card}px;
  label {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 10px;
    align-items: center;
    padding: 12px;
    cursor: pointer;
    min-height: 44px;
  }
  span {
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  small {
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;
const Driver = styled.div`
  display: grid;
  gap: 2px;
  span {
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;
const Plate = styled.code`
  font-weight: 700;
`;
const Badge = styled.span`
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid ${({ theme }) => theme.color.line};
`;
const Row = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
`;
const Muted = styled.p`
  margin: 0;
  font-size: 14px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const Fine = styled.p`
  margin: 0;
  font-size: 13px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
