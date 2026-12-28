'use client';

/**
 * `/ride` — the passenger side of StreetServes Rideshare (spec §6.4):
 * pickup + drop-off → fare estimates from each participating operator (their own rates) → request
 * (card hold) → live status, driver, tracking only from real positions → receipt with every line.
 * Plus "wave down a taxi" (no destination) and scheduling, group and wheelchair options.
 */
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import styled, { keyframes } from 'styled-components';
import { ChevronDown, Hand, LocateFixed } from 'lucide-react';
import { Banner } from '@/components/feedback/Banner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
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
  useRideImpact,
  type Estimate,
  type RequestResult,
  type Ride,
} from '../transport.api';
import { Big, bleed, BigButton, Choices, Mid, NavyBand, Page, Paper, Plate, Sheet, Small, Stack, Stepper, Text, ToggleRow } from './parts';
import { PlaceSearch, type Place } from './PlaceSearch';
import { PartnerIssuePanel, RideCreditsPanel, SponsorRideSheet } from './RideCredits';
import { ReceiptView } from './ReceiptView';
import { TripMap } from './TripMap';

const ACTIVE = new Set(['requested', 'offered', 'accepted', 'driver_arriving', 'on_trip']);
const ROUNDUPS = [0, 50, 100, 200, 500];
/** The steps a passenger waits through, in order. */
const TRIP_STEPS = ['offered', 'accepted', 'driver_arriving', 'on_trip'] as const;

interface Hold {
  clientSecret: string;
  holdCents: number;
}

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
/** Booked for later and not yet sent to drivers. Once a driver has it, it is the current ride. */
const isWaiting = (r: Ride) => r.status === 'requested' && Boolean(r.scheduledFor);

export function RideScreen() {
  const mine = useMyRides('passenger', 8_000);
  const market = useRideImpact(env.defaultCity);
  // The card forms still to complete. Held here, above the booking form, because the ride exists
  // (and the form is replaced by its status) before the card is confirmed.
  const [holds, setHolds] = useState<Hold[]>([]);
  const [followed, setFollowed] = useState<string | null>(null);
  // More than one when a group booked several vehicles.
  const actives = mine.data?.filter((r) => ACTIVE.has(r.status) && !isWaiting(r)) ?? [];
  const activeId = actives[0]?.id ?? null;
  useEffect(() => {
    if (activeId) setFollowed(activeId);
  }, [activeId]);

  const showing = actives.length ? actives.map((r) => r.id) : followed ? [followed] : [];
  const scheduled = mine.data?.filter(isWaiting) ?? [];
  const past = mine.data?.filter((r) => !ACTIVE.has(r.status) && !showing.includes(r.id)).slice(0, 5) ?? [];
  const closed = market.data?.open === false;

  const booked = (r: RequestResult) =>
    setHolds(r.rides.flatMap((x) => (x.clientSecret ? [{ clientSecret: x.clientSecret, holdCents: x.holdCents }] : [])));

  return (
    <Page>
      {mine.isLoading ? (
        <Skeleton $h="320px" $radius={24} />
      ) : holds.length ? (
        <ConfirmCard
          holds={holds}
          onPaid={() => {
            setHolds((q) => q.slice(1));
            void mine.refetch();
          }}
        />
      ) : showing.length ? (
        showing.map((id) => <CurrentRide key={id} id={id} onDone={() => setFollowed(null)} />)
      ) : closed ? (
        <Closed />
      ) : (
        <Booking onBooked={booked} />
      )}

      {scheduled.length ? (
        <Stack as="section" aria-labelledby="sched-h">
          <Mid id="sched-h">Scheduled</Mid>
          {scheduled.map((r) => (
            <ScheduledRide key={r.id} ride={r} />
          ))}
        </Stack>
      ) : null}
      {past.length ? (
        <Stack as="section" aria-labelledby="past-h" $gap={0}>
          <Mid id="past-h">Recent rides</Mid>
          {past.map((r) => (
            <PastRide key={r.id} ride={r} />
          ))}
        </Stack>
      ) : null}
      <PartnerIssuePanel />
      {closed ? null : <SponsorRideSheet city={env.defaultCity} />}
      <Small>
        {rideCopy.feeLine} <Link href="/impact/rides">See what the ride fund has paid for</Link>.
      </Small>
    </Page>
  );
}

function Closed() {
  return (
    <Stack $gap={20}>
      <TripMap />
      <Big>Rides aren’t open here yet.</Big>
      <Text>{rideCopy.closed}</Text>
      <Text>
        Drive a licensed taxi? <Link href="/operator">See what you’ll need to join</Link>.
      </Text>
    </Stack>
  );
}

function ConfirmCard({ holds, onPaid }: { holds: Hold[]; onPaid: () => void }) {
  const [current] = holds;
  return (
    <Stack as="section" aria-labelledby="card-h" $gap={16}>
      <Big id="card-h">Confirm your card</Big>
      <Text>{rideCopy.holdLine(formatCents(current!.holdCents))}</Text>
      {holds.length > 1 ? <Text>{holds.length} vehicles: one hold each.</Text> : null}
      <Sheet>
        <PaymentSheet key={current!.clientSecret} clientSecret={current!.clientSecret} amountCents={current!.holdCents} onSuccess={onPaid} />
      </Sheet>
    </Stack>
  );
}

function ScheduledRide({ ride }: { ride: Ride }) {
  const cancel = useCancelRide();
  const at = new Date(ride.scheduledFor!);
  return (
    <Ticket>
      <When>
        <span>{at.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
        <strong>{at.toLocaleTimeString('en-US', { timeStyle: 'short' })}</strong>
      </When>
      <Text>To {ride.dropoff?.address ?? 'your destination'}</Text>
      {cancel.isError ? <Banner tone="warning">{errorText(cancel.error)}</Banner> : null}
      <Button variant="tertiary" size="compact" loading={cancel.isPending} onClick={() => cancel.mutate({ id: ride.id })}>
        Cancel this booking
      </Button>
    </Ticket>
  );
}

function PastRide({ ride }: { ride: Ride }) {
  const [open, setOpen] = useState(false);
  return (
    <PastRow>
      <div>
        <strong>{ride.dropoff?.address ?? (ride.kind === 'hail' ? 'Waved-down taxi' : 'Ride')}</strong>
        <Small>
          {RIDE_STATUS_LABEL[ride.status]} · {new Date(ride.requestedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </Small>
        <Small>{ride.receipt ? `Total ${formatCents(ride.receipt.passengerTotalCents)}` : 'Not charged.'}</Small>
      </div>
      {ride.receipt ? (
        <Button variant="tertiary" size="compact" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? 'Hide receipt' : 'Receipt'}
        </Button>
      ) : null}
      {open && ride.receipt ? (
        <Paper>
          <ReceiptView lines={ride.receipt.passenger} totalCents={ride.receipt.passengerTotalCents} totalLabel="You paid" />
        </Paper>
      ) : null}
    </PastRow>
  );
}

function Booking({ onBooked }: { onBooked: (r: RequestResult) => void }) {
  const [pickup, setPickup] = useState<Place | null>(null);
  const [dropoff, setDropoff] = useState<Place | null>(null);
  const [locError, setLocError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [options, setOptions] = useState(false);
  const [wheelchair, setWheelchair] = useState(false);
  const [seats, setSeats] = useState(1);
  const [vehicles, setVehicles] = useState(1);
  const [when, setWhen] = useState('');
  const [roundup, setRoundup] = useState(0);
  const [operatorId, setOperatorId] = useState<string>('');
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [useCredit, setUseCredit] = useState(false);
  const est = useEstimate();
  const req = useRequestRide();
  const hail = useHail();
  const city = env.defaultCity;

  const locate = async (): Promise<Place | null> => {
    setLocating(true);
    setLocError(null);
    try {
      const pos = await requestPosition({ maxCachedAgeMs: 60_000 });
      const here = { lng: pos.coords.longitude, lat: pos.coords.latitude, label: 'My location' };
      setPickup(here);
      return here;
    } catch (err) {
      setLocError(positionErrorMessage(err as GeolocationPositionError, 'so we can’t set your pickup.'));
      return null;
    } finally {
      setLocating(false);
    }
  };

  const base = useMemo(
    () => (pickup && dropoff ? { city, pickup: { lng: pickup.lng, lat: pickup.lat }, dropoff: { lng: dropoff.lng, lat: dropoff.lat }, wheelchairRequired: wheelchair, seats } : null),
    [pickup, dropoff, city, wheelchair, seats],
  );
  // Fares are for one exact trip: change the trip and the old prices go.
  useEffect(() => {
    setEstimate(null);
    setOperatorId('');
  }, [base]);

  const getFares = () => {
    if (base) est.mutate(base, { onSuccess: setEstimate });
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
        ...(vehicles > 1 ? { vehicles } : {}),
        ...(useCredit && vehicles === 1 ? { useCredit: true } : {}),
        deviceId: browserDeviceId(),
      },
      { onSuccess: onBooked },
    );
  };

  const doHail = async () => {
    const at = pickup ?? (await locate());
    if (!at) return;
    hail.mutate({ city, lng: at.lng, lat: at.lat, wheelchairRequired: wheelchair, ...(roundup ? { roundupCents: roundup } : {}) }, { onSuccess: onBooked });
  };

  const selected = estimate?.operators.find((o) => o.operatorId === operatorId);
  const maxEstimate = estimate?.operators.length ? Math.max(...estimate.operators.map((o) => o.estimateCents)) : null;
  // The same ceiling the server holds: the chosen operator's estimate (or the highest) + 20%.
  const ceiling = selected ? Math.ceil(selected.estimateCents * 1.2) : maxEstimate !== null ? Math.ceil(maxEstimate * 1.2) : null;
  const chosen = [
    `${seats} passenger${seats > 1 ? 's' : ''}`,
    vehicles > 1 ? `${vehicles} vehicles` : null,
    wheelchair ? 'wheelchair-accessible' : null,
    when ? 'scheduled' : null,
    roundup ? `+${formatCents(roundup)} round-up` : null,
  ].filter(Boolean);

  return (
    <>
      <Stack as="section" aria-labelledby="book-h" $gap={20}>
        <TripMap pickup={pickup} dropoff={dropoff} />
        <Lifted>
          <Big id="book-h">Where to?</Big>
          <Route>
            <Rail aria-hidden />
            <Stack $gap={14}>
              <PlaceSearch label="Pickup" value={pickup} onChange={setPickup} near={pickup ?? dropoff} />
              <LocateButton type="button" onClick={() => void locate()} disabled={locating}>
                <LocateFixed size={18} aria-hidden /> {locating ? 'Finding you…' : 'Use my location'}
              </LocateButton>
              <PlaceSearch label="Drop-off" value={dropoff} onChange={setDropoff} near={pickup} />
            </Stack>
          </Route>
          {locError ? <Banner tone="warning">{locError}</Banner> : null}

          <OptionsButton type="button" aria-expanded={options} aria-controls="trip-options" onClick={() => setOptions((v) => !v)}>
            <span>
              <strong>Trip options</strong>
              <small>{chosen.join(', ')}</small>
            </span>
            <ChevronDown size={22} aria-hidden />
          </OptionsButton>
          <Stack id="trip-options" hidden={!options} $gap={16} style={options ? undefined : { display: 'none' }}>
            <Stepper label="Passengers" value={seats} min={1} max={7} onChange={setSeats} />
            <Stepper label="Vehicles" value={vehicles} min={1} max={4} onChange={setVehicles} />
            <ToggleRow label="Wheelchair-accessible vehicle" checked={wheelchair} onChange={setWheelchair} />
            <Input label="Schedule (optional)" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} hint="Up to 6 days ahead." />
            <Stack $gap={8}>
              <strong>Round up for the ride fund</strong>
              <Choices label="Round up for the ride fund" value={roundup} onChange={setRoundup} options={ROUNDUPS.map((c) => ({ value: c, label: c ? `+${formatCents(c)}` : 'None' }))} />
              <Small>{rideCopy.roundupHelp}</Small>
            </Stack>
          </Stack>

          {estimate ? null : (
            <BigButton type="button" onClick={getFares} disabled={!base || est.isPending} aria-busy={est.isPending}>
              {est.isPending ? 'Checking fares…' : 'See fares'}
            </BigButton>
          )}
          {est.isError ? <Banner tone="warning">{errorText(est.error)}</Banner> : null}
        </Lifted>
      </Stack>

      {estimate ? (
        <Stack as="section" aria-label="Fares" $gap={14}>
          <Mid>{estimate.operators.length ? 'Pick your taxi' : 'No taxis available'}</Mid>
          <Text>
            {miles(estimate.route.distanceM)}, about {minutes(estimate.route.durationS)}.{estimate.route.approximate ? ` ${rideCopy.approximate}` : ''}
          </Text>
          {estimate.operators.length === 0 ? (
            <Text>{rideCopy.noOperators}</Text>
          ) : (
            <>
              <Fares role="radiogroup" aria-label="Choose a taxi">
                <Fare $on={operatorId === ''}>
                  <input type="radio" name="op" checked={operatorId === ''} onChange={() => setOperatorId('')} />
                  <span>
                    <strong>First available</strong>
                    <small>Any participating taxi. Your hold covers the highest fare below.</small>
                  </span>
                  <b>
                    <small>up to</small> {formatCents(maxEstimate!)}
                  </b>
                </Fare>
                {estimate.operators.map((o) => (
                  <Fare key={o.operatorId} $on={operatorId === o.operatorId}>
                    <input type="radio" name="op" checked={operatorId === o.operatorId} onChange={() => setOperatorId(o.operatorId)} />
                    <span>
                      <strong>{o.operatorName}</strong>
                      <small>
                        {o.kind === 'company' ? 'Taxi company' : 'Independent driver'},{' '}
                        {o.driversOnShiftNearby ? `${o.driversOnShiftNearby} on shift nearby` : 'no driver on shift nearby right now'}
                      </small>
                    </span>
                    <b>{formatCents(o.estimateCents)}</b>
                  </Fare>
                ))}
              </Fares>
              <Small>Estimates use each operator’s own posted rates. The final fare is the operator’s.</Small>
            </>
          )}
        </Stack>
      ) : null}

      <RideCreditsPanel city={city} useCredit={useCredit} onUseCredit={setUseCredit} ceilingCents={ceiling} groupBooking={vehicles > 1} />

      {estimate?.operators.length ? (
        <Stack>
          {req.isError ? <Banner tone="warning">{errorText(req.error)}</Banner> : null}
          <BigButton type="button" onClick={request} disabled={req.isPending} aria-busy={req.isPending}>
            {req.isPending ? 'Sending…' : `${when ? 'Schedule ride' : 'Request ride'}${selected ? `, ${formatCents(selected.estimateCents)}` : ''}`}
          </BigButton>
        </Stack>
      ) : null}

      <NavyBand aria-labelledby="hail-h">
        <Waves aria-hidden>
          <i />
          <i />
          <Hand size={34} />
        </Waves>
        <Mid id="hail-h">See a taxi? Wave from your phone.</Mid>
        <Text>
          {rideCopy.hailIntro} {rideCopy.hailHold('$60.00')}
        </Text>
        {hail.isError ? <Banner tone="warning">{errorText(hail.error)}</Banner> : null}
        <WaveButton type="button" onClick={() => void doHail()} disabled={hail.isPending || locating} aria-busy={hail.isPending}>
          {hail.isPending ? 'Waving…' : 'Wave down a taxi'}
        </WaveButton>
      </NavyBand>
    </>
  );
}

/** The ride being followed, from "finding a driver" to the receipt. */
function CurrentRide({ id, onDone }: { id: string; onDone: () => void }) {
  const ride = useRide(id);
  const cancel = useCancelRide();
  const r = ride.data;
  if (!r) return <Skeleton $h="320px" $radius={24} />;
  if (!ACTIVE.has(r.status)) return <Finished ride={r} onDone={onDone} />;

  const afterGrace = r.acceptedAt ? Date.now() - new Date(r.acceptedAt).getTime() > 120_000 : false;
  const cancellable = ['requested', 'offered', 'accepted', 'driver_arriving'].includes(r.status);
  const step = TRIP_STEPS.indexOf(r.status as (typeof TRIP_STEPS)[number]);
  const taxi = r.tracking?.available ? r.tracking : null;

  return (
    <Stack as="section" aria-live="polite" aria-labelledby="ride-h" $gap={20}>
      <TripMap pickup={r.pickup} dropoff={r.dropoff} taxi={taxi} />
      <Lifted>
        <Progress aria-hidden>
          {TRIP_STEPS.map((s, i) => (
            <i key={s} data-state={i < step ? 'done' : i === step ? 'now' : 'next'} />
          ))}
        </Progress>
        <Big id="ride-h">{RIDE_STATUS_LABEL[r.status]}</Big>
        {r.status === 'requested' ? <Text>Waiting for your bank to confirm the hold. If you closed the card form, cancel this ride and book again.</Text> : null}
        {r.driver ? (
          <Stack $gap={14}>
            <Who>
              <strong>{r.driver.name}</strong>
              {r.driver.operatorName ? <span>{r.driver.operatorName}</span> : null}
            </Who>
            {r.driver.vehicle ? (
              <>
                <Plate>{r.driver.vehicle.plate}</Plate>
                <Text>
                  Look for the {r.driver.vehicle.make} {r.driver.vehicle.model} with this plate.
                </Text>
              </>
            ) : null}
          </Stack>
        ) : r.status === 'offered' ? (
          <Text>Asking participating drivers near your pickup.</Text>
        ) : null}
        {taxi ? (
          <Small>Driver last reported {Math.max(0, Math.round((Date.now() - new Date(taxi.at).getTime()) / 1000))} s ago.</Small>
        ) : r.tracking ? (
          <Small>{rideCopy.trackingUnavailable}</Small>
        ) : null}
        {r.fundReservedCents ? <Small>{r.holdCents ? fundCopy.fundedLine(formatCents(r.fundReservedCents)) : fundCopy.fullyCovered}</Small> : null}
        {typeof r.holdCents === 'number' && r.holdCents > 0 ? <Small>{rideCopy.holdLine(formatCents(r.holdCents))}</Small> : null}
        {cancellable ? (
          <Stack>
            <Small>{r.acceptedAt && afterGrace ? rideCopy.cancelFee('$5.00') : rideCopy.cancelFree}</Small>
            {cancel.isError ? <Banner tone="warning">{errorText(cancel.error)}</Banner> : null}
            <Button variant="secondary" fullWidth onClick={() => cancel.mutate({ id: r.id })} loading={cancel.isPending}>
              Cancel ride
            </Button>
          </Stack>
        ) : null}
      </Lifted>
    </Stack>
  );
}

const ENDED: Partial<Record<Ride['status'], { title: string; text: string }>> = {
  completed: { title: 'You’ve arrived.', text: 'Here is exactly what you paid and where it went.' },
  expired: { title: 'No taxi this time.', text: 'No driver could take this ride. Your card was not charged.' },
  cancelled_by_passenger: { title: 'Ride cancelled.', text: 'Your card was not charged.' },
  cancelled_by_driver: { title: 'The driver had to cancel.', text: 'Your card was not charged. You can book again now.' },
  no_show: { title: 'Marked as a no-show.', text: 'The driver waited at the pickup and couldn’t find you.' },
};

function Finished({ ride, onDone }: { ride: Ride; onDone: () => void }) {
  const end = ENDED[ride.status] ?? { title: RIDE_STATUS_LABEL[ride.status], text: '' };
  return (
    <Stack as="section" aria-live="polite" aria-labelledby="done-h" $gap={20}>
      <TripMap pickup={ride.pickup} dropoff={ride.dropoff} />
      <Lifted>
        <Big id="done-h">{end.title}</Big>
        <Text>{ride.receipt && ride.status !== 'completed' ? 'This is what you were charged.' : end.text}</Text>
        {ride.receipt ? (
          <Paper>
            <ReceiptView lines={ride.receipt.passenger} totalCents={ride.receipt.passengerTotalCents} totalLabel="You paid" />
          </Paper>
        ) : null}
        <BigButton type="button" onClick={onDone}>
          Book another ride
        </BigButton>
      </Lifted>
    </Stack>
  );
}

/** Rides up over the foot of the map. */
const Lifted = styled(Sheet)`
  margin-top: -84px;
  z-index: 1;
`;
const Route = styled.div`
  display: grid;
  grid-template-columns: 14px minmax(0, 1fr);
  gap: 14px;
`;
const Rail = styled.span`
  position: relative;
  margin: 40px 0 18px;
  background: radial-gradient(circle, ${({ theme }) => theme.color.textTertiary} 1.5px, transparent 2px) center / 14px 10px repeat-y;
  &::before,
  &::after {
    content: '';
    position: absolute;
    left: 0;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: ${paint.brick};
  }
  &::before {
    top: -7px;
  }
  &::after {
    bottom: -3px;
    border-radius: 3px;
    background: ${paint.blue};
  }
`;
const LocateButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  justify-self: start;
  min-height: 44px;
  padding: 0;
  border: 0;
  background: none;
  color: ${({ theme }) => theme.color.accentSecondary};
  font: inherit;
  font-size: 15px;
  font-weight: 650;
  cursor: pointer;
`;
const OptionsButton = styled.button`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  min-height: 56px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  span {
    display: grid;
    gap: 2px;
  }
  small {
    font-size: 14px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  svg {
    transition: transform 200ms;
  }
  &[aria-expanded='true'] svg {
    transform: rotate(180deg);
  }
`;
const Fares = styled.div`
  display: grid;
  gap: 10px;
  perspective: 900px;
`;
/** The chosen fare tips toward you; the others lie back. */
const Fare = styled.label<{ $on: boolean }>`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 14px;
  align-items: center;
  min-height: 84px;
  padding: 14px 18px;
  border-radius: 20px;
  cursor: pointer;
  background: ${({ theme, $on }) => ($on ? paint.navy : theme.color.surfaceRaised)};
  color: ${({ theme, $on }) => ($on ? paint.white : theme.color.textPrimary)};
  box-shadow: ${({ theme, $on }) => ($on ? `0 7px 0 #060d1c, 0 0 0 2px ${paint.ember}` : `inset 0 0 0 1.5px ${theme.color.line2}`)};
  transform: ${({ $on }) => ($on ? 'translateY(-4px) translateZ(24px)' : 'rotateX(8deg)')};
  transition:
    transform 260ms ${({ theme }) => theme.motion.easeOut},
    background 200ms;
  input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }
  &:focus-within {
    outline: 3px solid ${({ theme }) => theme.color.accentSecondary};
    outline-offset: 3px;
  }
  span {
    display: grid;
    gap: 4px;
    min-width: 0;
  }
  strong {
    font-size: 18px;
    overflow-wrap: anywhere;
  }
  small {
    font-size: 14px;
    font-weight: 500;
    letter-spacing: 0;
    line-height: 1.35;
    color: ${({ theme, $on }) => ($on ? paint.mist : theme.color.textSecondary)};
  }
  b {
    ${display}
    display: grid;
    justify-items: end;
    font-size: 30px;
  }
  @media (prefers-reduced-motion: reduce) {
    transform: none;
    transition: none;
  }
`;
const ripple = keyframes`
  from { transform: scale(0.5); opacity: 0.9; }
  to { transform: scale(1.7); opacity: 0; }
`;
const Waves = styled.div`
  position: relative;
  display: grid;
  place-items: center;
  width: 76px;
  height: 76px;
  border-radius: 50%;
  background: ${paint.navyRaised};
  color: ${paint.ember};
  i {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 2px solid ${paint.ember};
    opacity: 0;
    animation: ${ripple} 2.6s ease-out infinite;
  }
  i + i {
    animation-delay: 1.3s;
  }
  @media (prefers-reduced-motion: reduce) {
    i {
      animation: none;
    }
  }
`;
const WaveButton = styled(BigButton)`
  background: ${paint.white};
  color: ${paint.navy};
  box-shadow: 0 6px 0 #8b98b3;
  &:active:not(:disabled) {
    box-shadow: 0 1px 0 #8b98b3;
  }
  &:disabled {
    background: ${paint.navyRaised};
    color: ${paint.mist};
    box-shadow: none;
  }
`;
const Progress = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  i {
    height: 8px;
    border-radius: 999px;
    background: ${({ theme }) => theme.color.line2};
  }
  i[data-state='done'],
  i[data-state='now'] {
    background: ${paint.brick};
  }
  i[data-state='now'] {
    height: 14px;
    margin-top: -3px;
  }
`;
const Who = styled.p`
  display: grid;
  gap: 2px;
  strong {
    ${display}
    font-size: 26px;
  }
  span {
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;
/** A booking for later, notched like a ticket stub. */
const Ticket = styled.div`
  display: grid;
  gap: 10px;
  padding: 18px 26px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  border-radius: 18px;
  mask: radial-gradient(circle 11px at 0 50%, transparent 98%, #000) left / 51% 100% no-repeat,
    radial-gradient(circle 11px at 100% 50%, transparent 98%, #000) right / 51% 100% no-repeat;
`;
const When = styled.p`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  strong {
    ${display}
    font-size: 30px;
  }
`;
const PastRow = styled.div`
  ${bleed}
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding-block: 16px;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
  strong {
    overflow-wrap: anywhere;
  }
  ${Paper} {
    grid-column: 1 / -1;
  }
`;
