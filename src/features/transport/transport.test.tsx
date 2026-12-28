/**
 * Phase 3 — StreetServes Rideshare (frontend).
 *
 * Pinned here:
 *   • no "retail commission" comparison, no donation / tax-deductible / employment wording (D-R4, ADR-002);
 *   • a receipt shows every line the server sent, separately, with deductions signed;
 *   • the passenger sees each operator's own estimate and "approximate" when the route is straight-line;
 *   • a driver is told exactly why they can't go on shift, and offers show the pickup as approximate;
 *   • tracking says "unavailable" instead of inventing a position;
 *   • the operator portal starts at registration when nothing is registered.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, renderWithTheme, screen, waitFor } from '@/test/test-utils';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { ELIGIBILITY_REASON, RIDE_STATUS_LABEL, driveCopy, fundCopy, operatorCopy, rideCopy } from './content';
import { coverageBlocker, RideCreditsPanel, SponsorRideSheet } from './components/RideCredits';
import { RideImpactPage } from './components/RideImpactPage';
import { ReceiptView } from './components/ReceiptView';
import { RideScreen } from './components/RideScreen';
import { DriveTaxi } from './components/DriveTaxi';
import { OperatorPortal } from './components/OperatorPortal';
import { AdminTransport } from './components/AdminTransport';
import { frame, place } from './components/TripMap';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), useParams: () => ({}) }));

function withQuery(ui: ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithTheme(
    <QueryClientProvider client={qc}>
      <ToastProvider>{ui}</ToastProvider>
    </QueryClientProvider>,
  );
}

let routes: Record<string, unknown> = {};
const calls: Array<{ url: string; method: string; body: unknown }> = [];
beforeEach(() => {
  calls.length = 0;
  routes = {};
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      calls.push({ url, method: init.method ?? 'GET', body: init.body ? JSON.parse(String(init.body)) : undefined });
      const key = Object.keys(routes).find((k) => url.includes(k));
      const data = key ? routes[key] : {};
      return new Response(JSON.stringify({ data }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

const ROOT = join(__dirname);
function sources(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    const full = join(dir, e);
    if (statSync(full).isDirectory()) sources(full, out);
    else if (/\.(ts|tsx)$/.test(e) && !/\.test\.tsx?$/.test(e)) out.push(full);
  }
  return out;
}

describe('rideshare copy rules', () => {
  const code = sources(ROOT)
    .map((f) => readFileSync(f, 'utf8'))
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

  it('never compares against a "retail" commission (D-R4)', () => {
    expect(code).not.toMatch(/retail/i);
  });

  it('never calls a contribution a donation or tax-deductible, and never says drivers are employed', () => {
    expect(code).not.toMatch(/donat/i);
    expect(code).not.toMatch(/tax[- ]deductible/i);
    expect(code).not.toMatch(/\b(our drivers|employ(ee|ed|s)?)\b/i);
  });

  it('states the fee as 7% to the ride fund, and contributions as voluntary and dispatch-neutral', () => {
    expect(rideCopy.feeLine).toMatch(/7%.*ride fund/);
    expect(driveCopy.voluntaryHelp).toMatch(/never affects which rides/i);
    expect(rideCopy.roundupHelp).toMatch(/never changes which driver/i);
    expect(operatorCopy.attest).toMatch(/background check/i);
  });

  it('has a label for every ride status and a sentence for every eligibility reason the server sends', () => {
    expect(Object.keys(RIDE_STATUS_LABEL)).toHaveLength(10);
    for (const r of ['operator_pending', 'driver_expired', 'operator_documents', 'no_tariff', 'city_closed']) {
      expect(ELIGIBILITY_REASON[r]).toBeTruthy();
    }
  });
});

describe('ReceiptView', () => {
  it('renders each server line separately, deductions with a minus sign', () => {
    renderWithTheme(
      <ReceiptView
        lines={[
          { key: 'fare', label: 'Fare', cents: 5_000 },
          { key: 'connection_fee', label: 'StreetServes connection fee (7%) → ride fund', cents: -350 },
          { key: 'processing', label: 'Card processing', cents: -175 },
          { key: 'driver_net', label: 'You receive', cents: 4_475 },
        ]}
      />,
    );
    expect(screen.getByText('$50.00')).toBeInTheDocument();
    expect(screen.getByText('−$3.50')).toBeInTheDocument();
    expect(screen.getByText('−$1.75')).toBeInTheDocument();
    expect(screen.getByText('$44.75')).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(4);
  });
});

const completed = {
  id: 'r1',
  kind: 'request',
  status: 'completed',
  city: 'modesto-ca',
  groupId: null,
  pickup: { lng: -121, lat: 37, address: 'A' },
  dropoff: { lng: -121.1, lat: 37.1, address: 'B' },
  scheduledFor: null,
  wheelchairRequired: false,
  seats: 1,
  route: null,
  estimateCents: 2_150,
  receipt: {
    passenger: [
      { key: 'fare', label: 'Fare (set by the operator)', cents: 2_150 },
      { key: 'roundup', label: 'Your round-up to the ride fund', cents: 100 },
    ],
    passengerTotalCents: 2_250,
    driver: [],
  },
  requestedAt: '2026-12-22T10:00:00.000Z',
  acceptedAt: '2026-12-22T10:01:00.000Z',
  completedAt: '2026-12-22T10:20:00.000Z',
  cancelledAt: null,
  cancelReason: null,
};

describe('RideScreen', () => {
  it('shows past rides with the receipt total and each line', async () => {
    routes = { '/rides/mine': [completed] };
    withQuery(<RideScreen />);
    expect(await screen.findByText('Total $22.50')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Receipt' }));
    expect(screen.getByText('Your round-up to the ride fund')).toBeInTheDocument();
    expect(screen.getByText('$1.00')).toBeInTheDocument();
  });

  it('says tracking is unavailable rather than inventing a position', async () => {
    const active = { ...completed, id: 'r2', status: 'accepted', receipt: null, holdCents: 2_680, tracking: { available: false }, driver: { name: 'Sam', operatorName: 'Valley Cab', vehicle: { make: 'Toyota', model: 'Prius', plate: 'TX1', wheelchairAccessible: false } } };
    routes = { '/rides/r2': active, '/rides/mine': [active] };
    withQuery(<RideScreen />);
    expect(await screen.findByText(rideCopy.trackingUnavailable)).toBeInTheDocument();
    expect(screen.getByText('Sam')).toBeInTheDocument();
    expect(screen.getByText(/authorised for up to \$26\.80/)).toBeInTheDocument();
  });
});

describe('Ride page state', () => {
  const requested = { ...completed, id: 'r9', status: 'requested', receipt: null, holdCents: 6_000 };

  it('keeps the card form on screen after the ride exists, until the card is confirmed', async () => {
    routes = { '/rides/hail': { groupId: null, rides: [{ rideId: 'r9', clientSecret: 'demo', holdCents: 6_000, estimateCents: null }] }, '/rides/r9': requested, '/rides/mine': [], '/ride-credits/mine': CREDITS };
    vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition: (ok: (p: unknown) => void) => ok({ coords: { longitude: -121, latitude: 37 } }) } });
    withQuery(<RideScreen />);
    const wave = await screen.findByRole('button', { name: 'Wave down a taxi' });
    routes['/rides/mine'] = [requested];
    fireEvent.click(wave);
    expect(await screen.findByText('Confirm your card')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Pay $60.00' }));
    expect(await screen.findByRole('heading', { name: RIDE_STATUS_LABEL.requested }, { timeout: 3_000 })).toBeInTheDocument();
    expect(screen.queryByText('Confirm your card')).toBeNull();
  });

  it('says up front when rides are closed in the city, and offers nothing to book', async () => {
    routes = { '/rides/mine': [], '/impact/rides': { open: false } };
    withQuery(<RideScreen />);
    expect(await screen.findByText(rideCopy.closed)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'See fares' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Give \$/ })).toBeNull();
  });

  it('keeps both trip ends inside the visible middle of the map, on the right sides', () => {
    const west = { lng: -121.0, lat: 37.6 };
    const east = { lng: -120.9, lat: 37.68 };
    const view = frame([west, east]);
    const a = place(west, view);
    const b = place(east, view);
    for (const n of [a.left, a.top, b.left, b.top]) {
      expect(n).toBeGreaterThan(30);
      expect(n).toBeLessThan(70);
    }
    expect(a.left).toBeLessThan(b.left);
    expect(a.top).toBeGreaterThan(b.top);
  });
});

describe('AdminTransport cities', () => {
  const queue = { documents: [], operators: [], drivers: [], wheelchairVehicles: [] };

  it('opens a city only after the legal-review statement is ticked', async () => {
    routes = { '/admin/transport/queue': queue, '/admin/transport/cities': [{ slug: 'modesto-ca', name: 'Modesto', state: 'CA', live: true, ridesOpen: false }] };
    withQuery(<AdminTransport />);
    fireEvent.click(await screen.findByRole('button', { name: 'Open rides in Modesto' }));
    const yes = screen.getByRole('button', { name: 'Yes, open rides' });
    expect(yes).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: /lawyer has reviewed/ }));
    fireEvent.click(yes);
    await waitFor(() => expect(calls.find((c) => c.method === 'PUT')).toMatchObject({ url: expect.stringContaining('/admin/transport/cities/modesto-ca'), body: { open: true, legalReviewConfirmed: true } }));
  });
});

const portalBase = {
  eligibility: { eligible: false, reasons: ['operator_pending', 'driver_documents'] },
  shift: null,
  operator: { id: 'op1', kind: 'individual', legalName: 'Sam Cabs', dba: null, einLast4: null, contactPhone: '1', contactEmail: 'a@b.c', city: 'modesto-ca', status: 'pending', statusReason: null, payoutPolicy: 'driver', description: null, permitNumber: null, permitJurisdiction: null, currentTariffVersion: 1, backgroundCheckAttestedAt: '2026-12-22T00:00:00.000Z' },
  membership: { id: 'm1', userId: 'u1', role: 'owner', status: 'active', inviteEmail: null, displayName: 'Sam', licenceClass: 'C', licenceExpiresAt: null, permitMedallion: null, yearsLicensed: null, driverStatus: 'pending', driverStatusReason: null, voluntaryBps: 0, isOwner: true },
  members: [],
  vehicles: [{ id: 'v1', make: 'Toyota', model: 'Prius', year: 2022, plate: 'TX1', plateState: 'CA', seats: 4, wheelchairAccessible: false, wheelchairVerified: false, inspectionExpiresAt: null, active: true }],
  documents: [],
  tariff: null,
};

describe('DriveTaxi', () => {
  it('lists exactly why a driver cannot go on shift yet', async () => {
    routes = { '/transport/operators/mine': portalBase };
    withQuery(<DriveTaxi />);
    expect(await screen.findByText(ELIGIBILITY_REASON.operator_pending!)).toBeInTheDocument();
    expect(screen.getByText(ELIGIBILITY_REASON.driver_documents!)).toBeInTheDocument();
  });

  it('shows offers with an approximate pickup once on shift', async () => {
    const offer = { ...completed, id: 'r3', status: 'offered', receipt: null, pickup: { lng: -121, lat: 37, address: null, approximate: true }, route: { distanceM: 8_047, durationS: 900, approximate: false } };
    routes = {
      '/transport/operators/mine': { ...portalBase, eligibility: { eligible: true, reasons: [] }, shift: { vehicleId: 'v1', startedAt: '2026-12-22T00:00:00.000Z' } },
      '/rides/offers': [offer],
      '/rides/mine': [],
      '/transport/earnings': { driver: null, operator: null },
    };
    vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition: (_ok: unknown, fail: (e: { code: number }) => void) => fail({ code: 1 }) } });
    withQuery(<DriveTaxi />);
    expect(await screen.findByText('Ride request')).toBeInTheDocument();
    expect(screen.getByText(new RegExp(driveCopy.offerApproximate))).toBeInTheDocument();
    expect(screen.getByText('about $21.50')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Accept' }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/rides/r3/accept') && c.method === 'POST')).toBe(true));
  });
});

describe('OperatorPortal', () => {
  it('starts at registration, and registers in the configured city', async () => {
    routes = { '/transport/operators/mine': { ...portalBase, operator: null, membership: null, vehicles: [] } };
    withQuery(<OperatorPortal />);
    fireEvent.change(await screen.findByLabelText(/Legal business name/), { target: { value: 'Sam Cabs' } });
    fireEvent.change(screen.getByLabelText(/Business phone/), { target: { value: '+14085550100' } });
    fireEvent.change(screen.getByLabelText(/Business email/), { target: { value: 'sam@cabs.test' } });
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.url.endsWith('/transport/operators'))).toBe(true));
    const reg = calls.find((c) => c.method === 'POST' && c.url.endsWith('/transport/operators'))!;
    expect(reg.body).toMatchObject({ kind: 'individual', legalName: 'Sam Cabs', contactEmail: 'sam@cabs.test' });
    expect((reg.body as { city: string }).city).toBeTruthy();
  });

  it('shows the review status from the server and the documents still needed', async () => {
    routes = { '/transport/operators/mine': portalBase };
    withQuery(<OperatorPortal />);
    expect(await screen.findAllByText('Under review')).not.toHaveLength(0);
    expect(screen.getByText('Taxi operating permit')).toBeInTheDocument();
    expect(screen.getByText('Commercial insurance certificate')).toBeInTheDocument();
    expect(screen.getAllByText('Not uploaded').length).toBeGreaterThanOrEqual(4);
    // What an owner agrees to is written on the page, not only read out by a screen reader.
    expect(screen.getByText(operatorCopy.attest)).toBeInTheDocument();
    expect(screen.getByText(operatorCopy.tariffAttest)).toBeInTheDocument();
  });
});

// ═══ Phase 4 — Pay It Forward transportation ═══════════════════════════════════════════════
const CREDITS = {
  city: 'modesto-ca',
  coverage: { creditCents: 4_000, fundAvailableCents: 50_000, monthLeftCents: 12_000, usedToday: false, newAccountHold: false, maxCoverCents: 4_000 },
  canAttestThisMonth: false,
  selfAttestMonthlyCents: 4_000,
  rules: { perRideCapCents: 4_000, monthlyCapCents: 12_000, creditExpiryDays: 365, newAccountDays: 7 },
  grants: [{ id: 'g1', source: 'partner', reason: null, partnerName: 'Eastside Clinic', amountCents: 4_000, remainingCents: 4_000, expiresAt: '2027-12-01T00:00:00Z', expired: false, createdAt: null }],
  fundedRides: [],
};

describe('Phase 4 — ride credit', () => {
  it('explains exactly why credit can’t be used, in the server’s order', () => {
    const c = CREDITS.coverage;
    expect(coverageBlocker({ ...c, maxCoverCents: 0, newAccountHold: true }, 7)).toBe(fundCopy.coverNone.newAccount(7));
    expect(coverageBlocker({ ...c, maxCoverCents: 0, usedToday: true }, 7)).toBe(fundCopy.coverNone.usedToday);
    expect(coverageBlocker({ ...c, maxCoverCents: 0, creditCents: 0 }, 7)).toBe(fundCopy.coverNone.noCredit);
    expect(coverageBlocker({ ...c, maxCoverCents: 0, fundAvailableCents: 0 }, 7)).toBe(fundCopy.coverNone.fundEmpty);
    expect(coverageBlocker(c, 7)).toBeNull();
  });

  it('shows partner credit and the switch, and promises only what the fund covers', async () => {
    routes = { '/ride-credits/mine': CREDITS };
    const onUse = vi.fn();
    withQuery(<RideCreditsPanel city="modesto-ca" useCredit={false} onUseCredit={onUse} ceilingCents={2_580} groupBooking={false} />);
    expect(await screen.findByText(/from Eastside Clinic/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(fundCopy.useCredit));
    expect(onUse).toHaveBeenCalledWith(true);
    expect(document.body.textContent).not.toMatch(/guarantee|free ride for everyone/i);
  });

  it('a group booking cannot use credit', async () => {
    routes = { '/ride-credits/mine': CREDITS };
    withQuery(<RideCreditsPanel city="modesto-ca" useCredit={false} onUseCredit={vi.fn()} ceilingCents={null} groupBooking />);
    expect(await screen.findByText(/covers one vehicle/)).toBeInTheDocument();
    expect(screen.queryByLabelText(fundCopy.useCredit)).toBeNull();
  });

  it('sponsor a ride posts the chosen amount and waits for the card before thanking', async () => {
    routes = { '/ride-fund/contributions': { contributionId: 'c1', clientSecret: 'demo', amountCents: 5_000 } };
    withQuery(<SponsorRideSheet city="modesto-ca" />);
    fireEvent.click(screen.getByRole('radio', { name: '$50.00' }));
    fireEvent.click(screen.getByRole('button', { name: /Give \$50\.00/ }));
    await waitFor(() => expect(calls.some((c) => c.url.includes('/ride-fund/contributions'))).toBe(true));
    const sent = calls.find((c) => c.url.includes('/ride-fund/contributions'))!.body as Record<string, unknown>;
    expect(sent).toEqual({ city: 'modesto-ca', amountCents: 5_000, kind: 'individual' });
    expect(await screen.findByText('Confirm your card')).toBeInTheDocument();
    expect(screen.queryByText(fundCopy.sponsorThanks)).toBeNull();
  });
});

describe('Phase 4 — public impact page', () => {
  const IMPACT = {
    city: 'modesto-ca', open: false, asOf: '2026-12-23T10:00:00Z', completedRides: 0, participatingCompanies: 0, participatingIndependentDrivers: 0,
    participatingDrivers: 0, connectionFeesCents: 0, voluntaryCents: 0, individualContributionsCents: 0, businessSponsorshipCents: 0,
    fundPaidForRidesCents: 0, freeRides: 0, discountedRides: 0, balanceCents: 0, reservedCents: 0, availableCents: 0, recentFundedRides: [],
  };

  it('says the service is closed and shows zeros honestly, with no projections', async () => {
    routes = { '/impact/rides': IMPACT };
    withQuery(<RideImpactPage city="modesto-ca" />);
    expect(await screen.findByText(fundCopy.impactClosed)).toBeInTheDocument();
    expect(screen.getByText(fundCopy.impactEmpty)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/projected|potential|forecast|could fund|per year/i);
    expect(screen.queryByRole('link', { name: 'Sponsor a ride' })).toBeNull();
  });

  it('lists funded rides by day and amount only — never who', async () => {
    routes = {
      '/impact/rides': {
        ...IMPACT,
        open: true,
        fundPaidForRidesCents: 2_500,
        freeRides: 1,
        recentFundedRides: [{ date: '2026-12-22', coveredCents: 2_500, fareCents: 2_500, creditSource: 'self_attested' }],
      },
    };
    withQuery(<RideImpactPage city="modesto-ca" />);
    const table = await screen.findByRole('table');
    expect(table.textContent).toContain('2026-12-22');
    expect(table.textContent).toContain('Monthly credit');
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Date', 'Fare', 'Fund paid', 'Credit']);
    expect(screen.getByRole('link', { name: 'Sponsor a ride' })).toHaveAttribute('href', '/ride#sponsor');
  });
});
