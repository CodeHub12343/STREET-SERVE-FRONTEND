'use client';

/**
 * `/drive/taxi` — the taxi driver's screen. One route whose content follows the driver's state:
 * not registered → link to the operator portal; not yet eligible → the exact reasons; eligible →
 * the shift (a roof light that is on or off), live offers (pickup shown to ~400 m until accepted),
 * the current ride, its receipt, earnings.
 *
 * Position is sent only while on shift and only from the device's real fix. Nothing here invents a
 * location or a distance.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import styled, { keyframes } from 'styled-components';
import { Navigation } from 'lucide-react';
import { Banner } from '@/components/feedback/Banner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { Button } from '@/components/primitives/Button';
import { useConnectPayouts } from '@/features/consignment/hooks/useConsignment';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { browserDeviceId } from '@/features/sharing/content';
import { AppApiError } from '@/lib/api/errors';
import { positionErrorMessage, requestPosition } from '@/lib/geo';
import { formatCents } from '@/lib/money';
import { ELIGIBILITY_REASON, RIDE_STATUS_LABEL, driveCopy, fundCopy } from '../content';
import {
  useDriverImpact,
  useDriverRideAction,
  useEarnings,
  useMyRides,
  useOperatorPortal,
  useRideOffers,
  useRidePosition,
  useShift,
  useUpdateMember,
  type Ride,
} from '../transport.api';
import { Big, bleed, BigButton, Choices, Mid, Page, Paper, RoofLight, Sheet, Stack, Text } from './parts';
import { ReceiptView } from './ReceiptView';
import { TripMap } from './TripMap';

const ACTIVE = new Set(['accepted', 'driver_arriving', 'on_trip']);
const POSITION_EVERY_MS = 10_000;
/** How long an offer stays open (server `offerTtlSec`), for the countdown bar only. */
const OFFER_SEC = 45;

function errorText(err: unknown) {
  return err instanceof AppApiError || err instanceof Error ? err.message : 'Something went wrong. Try again.';
}

export function DriveTaxi() {
  const portal = useOperatorPortal();
  if (portal.isLoading) return <Skeleton $h="320px" $radius={24} />;
  if (portal.isError) return <Banner tone="danger">Your driver details couldn’t load.</Banner>;
  const p = portal.data!;
  if (!p.operator || !p.membership) {
    return (
      <Page>
        <Hero lit={0} title="Drive your own taxi here.">
          <Text>{driveCopy.intro}</Text>
          <HeroLink href="/operator">Register your taxi</HeroLink>
        </Hero>
      </Page>
    );
  }
  if (!p.eligibility.eligible) {
    return (
      <Page>
        <Hero lit={0} title="Almost ready.">
          <Text>Before you can go on shift:</Text>
          <Reasons>
            {p.eligibility.reasons.map((r) => (
              <li key={r}>{ELIGIBILITY_REASON[r] ?? r}</li>
            ))}
          </Reasons>
          <HeroLink href="/operator">Open your registration</HeroLink>
        </Hero>
      </Page>
    );
  }
  return <Ready vehicles={p.vehicles} shift={p.shift} memberId={p.membership.id} voluntaryBps={p.membership.voluntaryBps} />;
}

function Hero({ lit, title, children }: { lit: number; title: string; children: ReactNode }) {
  return (
    <HeroBand>
      <RoofLight lit={lit} />
      <HeroText>
        <Big>{title}</Big>
        {children}
      </HeroText>
    </HeroBand>
  );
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
  const [picked, setVehicleId] = useState('');
  const vehicleId = picked || shift?.vehicleId || vehicles[0]?.id || '';
  const [locErr, setLocErr] = useState<string | null>(null);
  const [followed, setFollowed] = useState<string | null>(null);
  const onShift = Boolean(shift);
  const offers = useRideOffers(onShift);
  const rides = useMyRides('driver', onShift ? 5_000 : false);
  const current = rides.data?.find((r) => ACTIVE.has(r.status)) ?? null;
  const last = !current && followed ? (rides.data?.find((r) => r.id === followed) ?? null) : null;
  const ridePos = useRidePosition();
  const currentId = current?.id ?? null;
  const currentRef = useRef<string | null>(null);
  currentRef.current = currentId;
  useEffect(() => {
    if (currentId) setFollowed(currentId);
  }, [currentId]);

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

  const car = vehicles.find((v) => v.id === (shift?.vehicleId ?? vehicleId));

  return (
    <Page>
      {current ? (
        <CurrentRide ride={current} />
      ) : (
        <Hero lit={onShift ? 1 : 0} title={onShift ? 'You’re on shift' : 'You’re off shift'}>
          {onShift ? (
            <Text>
              {car ? `${car.make} ${car.model}, ${car.plate}. ` : ''}Your light is on: nearby passengers can reach you.
            </Text>
          ) : (
            <>
              {vehicles.length > 1 ? (
                <VehicleRow role="radiogroup" aria-label="Vehicle">
                  {vehicles.map((v) => (
                    <button key={v.id} type="button" role="radio" aria-checked={v.id === vehicleId} onClick={() => setVehicleId(v.id)}>
                      {v.make} {v.model} <b>{v.plate}</b>
                    </button>
                  ))}
                </VehicleRow>
              ) : car ? (
                <Text>
                  {car.make} {car.model}, {car.plate}
                </Text>
              ) : (
                <Text>Add a vehicle in your registration first.</Text>
              )}
              <BigButton type="button" onClick={() => void goOnShift()} disabled={!vehicleId || start.isPending} aria-busy={start.isPending}>
                {start.isPending ? 'Starting…' : 'Go on shift'}
              </BigButton>
              {start.isError ? <Banner tone="warning">{errorText(start.error)}</Banner> : null}
            </>
          )}
        </Hero>
      )}
      {locErr ? <Banner tone="warning">{locErr}</Banner> : null}

      {last?.receipt ? <TripDone ride={last} onClose={() => setFollowed(null)} /> : null}

      {onShift && !current ? (
        <Stack as="section" aria-labelledby="offers-h" aria-live="polite" $gap={16}>
          <Mid id="offers-h">Ride requests</Mid>
          {offers.data?.length ? (
            offers.data.map((o) => <Offer key={o.id} ride={o} />)
          ) : (
            <Text>None right now. New requests near you appear here by themselves.</Text>
          )}
          <Button variant="secondary" fullWidth onClick={() => end.mutate()} loading={end.isPending}>
            End shift
          </Button>
        </Stack>
      ) : null}

      {current ? null : (
        <>
          <Earnings />
          <Contribution memberId={memberId} voluntaryBps={voluntaryBps} />
          <DriverImpactPanel />
        </>
      )}
    </Page>
  );
}

function Offer({ ride }: { ride: Ride }) {
  const act = useDriverRideAction();
  // Joins the countdown where it really is, not from the top.
  const [elapsed] = useState(() => (ride.expiresAt ? Math.min(0, (new Date(ride.expiresAt).getTime() - Date.now()) / 1000 - OFFER_SEC) : null));
  return (
    <OfferSheet>
      {elapsed !== null ? <Countdown aria-hidden style={{ '--at': `${elapsed}s` } as CSSProperties} /> : null}
      <strong>{ride.kind === 'hail' ? 'Wave-down nearby' : 'Ride request'}</strong>
      <Price>{ride.estimateCents ? `about ${formatCents(ride.estimateCents)}` : 'Metered'}</Price>
      <Text>
        {ride.route ? `${(ride.route.distanceM / 1609.344).toFixed(1)} mile trip. ` : ''}
        {ride.wheelchairRequired ? 'Wheelchair-accessible vehicle needed. ' : ''}
        {driveCopy.offerApproximate}
      </Text>
      {ride.fundCovered ? <Text>The community ride fund pays part or all of this fare. {fundCopy.driverPaid}</Text> : null}
      {act.isError ? <Banner tone="warning">{errorText(act.error)}</Banner> : null}
      <BigButton type="button" onClick={() => act.mutate({ id: ride.id, action: 'accept' })} disabled={act.isPending} aria-busy={act.isPending}>
        Accept
      </BigButton>
    </OfferSheet>
  );
}

function CurrentRide({ ride }: { ride: Ride }) {
  const act = useDriverRideAction();
  const [fare, setFare] = useState('');
  const riding = ride.status === 'on_trip';
  const target = riding && ride.dropoff ? ride.dropoff : ride.pickup;
  const maps = `https://www.google.com/maps/dir/?api=1&destination=${target.lat},${target.lng}`;
  const fareCents = fare ? Math.round(Number(fare) * 100) : undefined;
  const go = (action: 'arrived' | 'start' | 'complete' | 'no-show' | 'driver-cancel') => () =>
    act.mutate({ id: ride.id, action, ...(action === 'complete' && fareCents ? { fareCents } : {}) });
  return (
    <Stack as="section" aria-labelledby="cur-h" $gap={20}>
      <TripMap pickup={ride.pickup} dropoff={ride.dropoff} />
      <Lifted>
        <Big id="cur-h">{ride.status === 'accepted' ? 'Go to the pickup' : RIDE_STATUS_LABEL[ride.status]}</Big>
        <Address>
          <small>{riding ? 'Drop-off' : 'Pickup'}</small>
          {riding ? (ride.dropoff?.address ?? 'Metered trip (no destination given)') : (ride.pickup.address ?? 'Pin location')}
        </Address>
        {!riding || ride.dropoff ? (
          <MapsLink href={maps} target="_blank" rel="noreferrer">
            <Navigation size={18} aria-hidden /> Open in maps
          </MapsLink>
        ) : null}
        {act.isError ? <Banner tone="warning">{errorText(act.error)}</Banner> : null}

        {ride.status === 'accepted' ? (
          <>
            <BigButton type="button" onClick={go('arrived')} disabled={act.isPending}>
              I’ve arrived
            </BigButton>
            <Button variant="secondary" fullWidth onClick={go('start')} disabled={act.isPending}>
              Start trip
            </Button>
          </>
        ) : null}
        {ride.status === 'driver_arriving' ? (
          <>
            <BigButton type="button" onClick={go('start')} disabled={act.isPending}>
              Start trip
            </BigButton>
            <Button variant="secondary" fullWidth onClick={go('no-show')} disabled={act.isPending}>
              Passenger didn’t show
            </Button>
          </>
        ) : null}
        {ride.status === 'accepted' || ride.status === 'driver_arriving' ? (
          <Button variant="tertiary" onClick={go('driver-cancel')} disabled={act.isPending}>
            Hand back
          </Button>
        ) : null}
        {riding ? (
          <>
            <Meter>
              <label htmlFor="fare">Metered fare ($)</label>
              <input id="fare" inputMode="decimal" autoComplete="off" placeholder="0.00" value={fare} aria-describedby="fare-help" onChange={(e) => setFare(e.target.value.replace(/[^0-9.]/g, ''))} />
              <span id="fare-help">
                {ride.dropoff ? `${driveCopy.meterHelp} ` : ''}Up to {formatCents(ride.maxFareCents ?? 0)}.
              </span>
            </Meter>
            <BigButton type="button" onClick={go('complete')} disabled={act.isPending || (!ride.dropoff && !fareCents)}>
              Complete trip
            </BigButton>
          </>
        ) : null}
      </Lifted>
    </Stack>
  );
}

function TripDone({ ride, onClose }: { ride: Ride; onClose: () => void }) {
  const net = ride.receipt!.driver.find((l) => l.key === 'driver_net')?.cents;
  return (
    <Stack as="section" aria-labelledby="done-h">
      <Mid id="done-h">{net === undefined ? 'Trip finished' : `You earned ${formatCents(net)}`}</Mid>
      <Paper>
        <ReceiptView lines={ride.receipt!.driver} />
      </Paper>
      {ride.payoutStatus === 'held' ? <PayoutSetup cents={net ?? 0} /> : null}
      <Button variant="tertiary" onClick={onClose}>
        Close receipt
      </Button>
    </Stack>
  );
}

function PayoutSetup({ cents }: { cents: number }) {
  const connect = useConnectPayouts();
  return (
    <Stack>
      <Banner tone="warning">{formatCents(cents)} is waiting for you to finish setting up payouts.</Banner>
      {connect.isError ? <Banner tone="danger">{errorText(connect.error)}</Banner> : null}
      <Button variant="secondary" fullWidth onClick={() => connect.mutate()} loading={connect.isPending}>
        Set up payouts
      </Button>
    </Stack>
  );
}

function Contribution({ memberId, voluntaryBps }: { memberId: string; voluntaryBps: number }) {
  const update = useUpdateMember();
  const shown = update.isPending ? Number(update.variables?.voluntaryBps) : voluntaryBps;
  return (
    <Stack as="section" aria-labelledby="vol-h" $gap={14}>
      <Mid id="vol-h">Give a little extra?</Mid>
      <Text>{driveCopy.voluntaryHelp}</Text>
      <Choices
        label="Extra share of each fare for the ride fund"
        value={shown}
        onChange={(bps) => update.mutate({ id: memberId, voluntaryBps: bps })}
        options={[0, 100, 200, 300, 500, 1000, 1500, 2000].map((b) => ({ value: b, label: b ? `${b / 100}%` : 'None' }))}
      />
      {update.isError ? <Banner tone="warning">{errorText(update.error)}</Banner> : null}
    </Stack>
  );
}

function Earnings() {
  const e = useEarnings();
  const d = e.data?.driver;
  if (!d) return null;
  return (
    <Stack as="section" aria-labelledby="earn-h" $gap={14}>
      <Mid id="earn-h">Your earnings</Mid>
      <Net className="tnum">{formatCents(d.netCents)}</Net>
      <Text>
        From {d.completedRides} {d.completedRides === 1 ? 'ride' : 'rides'}, after every line below.
      </Text>
      <ReceiptView
        lines={[
          { key: 'fare', label: 'Fares', cents: d.fareCents },
          { key: 'connection_fee', label: '7% connection fee, to the ride fund', cents: -d.connectionFeeCents },
          ...(d.voluntaryCents ? [{ key: 'voluntary', label: 'Your voluntary contribution, to the ride fund', cents: -d.voluntaryCents }] : []),
          { key: 'processing', label: 'Card processing', cents: -d.processingCents },
          ...(d.cancellationFeeCents ? [{ key: 'cancellation', label: 'Cancellation and no-show fees (included)', cents: d.cancellationFeeCents }] : []),
          { key: 'driver_net', label: 'You received', cents: d.netCents },
        ]}
      />
      {d.heldCents ? <PayoutSetup cents={d.heldCents} /> : null}
    </Stack>
  );
}

function DriverImpactPanel() {
  const q = useDriverImpact();
  const d = q.data;
  if (!d?.member) return null;
  return (
    <Impact aria-labelledby="impact-h">
      <Mid id="impact-h">{fundCopy.driverImpactTitle}</Mid>
      <Net className="tnum">{formatCents((d.yourFeesToFundCents ?? 0) + (d.yourVoluntaryToFundCents ?? 0))}</Net>
      <Text>
        That is what your rides have put into the community ride fund.
        {d.fundedRidesYouDrove ? ` You drove ${d.fundedRidesYouDrove} ride${d.fundedRidesYouDrove === 1 ? '' : 's'} the fund paid for, and were paid ${formatCents(d.fundPaidYouCents ?? 0)} for them.` : ''}
      </Text>
      <Text>
        Across your city, the shared fund has paid {formatCents(d.cityFundPaidForRidesCents ?? 0)} toward {d.cityFreeRides ?? 0} rides paid in full and {d.cityDiscountedRides ?? 0} part-paid.{' '}
        <Link href="/impact/rides">See the fund</Link>.
      </Text>
    </Impact>
  );
}

const HeroBand = styled.header`
  ${bleed}
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  margin-top: -${({ theme }) => theme.space[4]}px;
  padding-top: 24px;
  overflow: hidden;
  background: ${paint.navy};
  color: ${paint.white};
`;
const HeroText = styled.div`
  ${bleed}
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  padding-block: 26px 32px;
  background: ${paint.navy};
  ${Text} {
    color: ${paint.mist};
  }
`;
const HeroLink = styled(Link)`
  display: grid;
  place-items: center;
  min-height: 60px;
  border-radius: 18px;
  background: ${paint.brick};
  color: ${paint.white};
  font-size: 18px;
  font-weight: 750;
  text-decoration: none;
  box-shadow: 0 6px 0 #7f2806;
`;
const Reasons = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  li {
    padding: 12px 0;
    font-size: 17px;
    font-weight: 650;
    line-height: 1.35;
    border-top: 1px solid ${paint.navyRaised};
  }
`;
const VehicleRow = styled.div`
  display: grid;
  gap: 8px;
  button {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    padding: 0 16px;
    border: 2px solid ${paint.navyRaised};
    border-radius: 16px;
    background: none;
    color: ${paint.white};
    font: inherit;
    cursor: pointer;
  }
  button[aria-checked='true'] {
    background: ${paint.navyRaised};
    border-color: ${paint.sun};
  }
`;
const Lifted = styled(Sheet)`
  margin-top: -84px;
  z-index: 1;
`;
const OfferSheet = styled(Sheet)`
  overflow: hidden;
  gap: 10px;
  padding-top: 26px;
  strong {
    font-size: 17px;
  }
`;
const runOut = keyframes`
  to { transform: scaleX(0); }
`;
const Countdown = styled.i`
  position: absolute;
  inset: 0 0 auto;
  height: 8px;
  background: ${paint.brick};
  transform-origin: 0 50%;
  animation: ${runOut} ${OFFER_SEC}s linear var(--at) both;
`;
const Price = styled.b`
  ${display}
  font-size: clamp(38px, 12vw, 54px);
`;
const Address = styled.p`
  display: grid;
  gap: 4px;
  font-size: 20px;
  font-weight: 700;
  line-height: 1.3;
  overflow-wrap: anywhere;
  small {
    font-size: 14px;
    font-weight: 500;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;
const MapsLink = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  justify-self: start;
  min-height: 44px;
  font-weight: 650;
  color: ${({ theme }) => theme.color.accentSecondary};
`;
const Meter = styled.div`
  display: grid;
  gap: 6px;
  padding: 16px;
  border-radius: 18px;
  background: #1c1206;
  color: #e7c79a;
  font-size: 14px;
  line-height: 1.4;
  input {
    ${display}
    width: 100%;
    border: 0;
    background: none;
    font-size: 60px;
    letter-spacing: 0.02em;
    color: #ffb84a;
    text-shadow: 0 0 18px rgba(255, 150, 30, 0.55);
    &::placeholder {
      color: #6d4a17;
      text-shadow: none;
    }
    &:focus {
      outline: none;
    }
  }
  &:focus-within {
    outline: 3px solid ${paint.sun};
    outline-offset: 2px;
  }
`;
const Net = styled.p`
  ${display}
  font-size: clamp(56px, 18vw, 84px);
  line-height: 0.95;
`;
const Impact = styled.section`
  ${bleed}
  display: grid;
  gap: 12px;
  padding-block: 32px;
  background: #ffcf3f;
  color: ${paint.ink};
  ${Text} {
    color: #3b2f0a;
  }
  a {
    color: inherit;
    font-weight: 700;
  }
`;
