/**
 * Phase 5 — the Great Ice Cream Giveaway screens.
 *
 * What these pin:
 *   • the public dashboard starts at a true zero and says what happens next, not a bare "0";
 *   • free ice creams and qualifying sales are separate figures, and no campaign code adds them;
 *   • the record-attempt line stays "anticipated" until an admin records otherwise;
 *   • registration sends what the person typed (and the honeypot only when filled), shows the pass
 *     for a new sign-up, and never shows a pass for a repeat sign-up;
 *   • the truck tool retries a failed tap with the SAME tap id, so a flaky connection counts once.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, renderWithTheme, screen, waitFor } from '@/test/test-utils';
import type { CampaignStats, MyCampaignEvent, RecordAttempt } from './campaigns.api';
import { recordAttemptLine } from './content';

vi.mock('qrcode', () => ({ default: { toCanvas: vi.fn(async () => undefined) } }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/ice-cream-giveaway',
}));

function withQuery(ui: ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithTheme(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

type Handler = (url: URL, init: RequestInit) => Response | Promise<Response>;
let handler: Handler;
const calls: Array<{ url: URL; body: unknown }> = [];
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(status < 400 ? { data } : data), { status, headers: { 'Content-Type': 'application/json' } });

beforeEach(() => {
  calls.length = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init: RequestInit = {}) => {
      const url = new URL(input);
      calls.push({ url, body: init.body ? JSON.parse(String(init.body)) : undefined });
      return handler(url, init);
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

const ZERO: CampaignStats = {
  complimentary: { kind: 'complimentary', label: 'Free ice creams given away', total: 0 },
  participatingTrucks: 0,
  registeredCustomers: 0,
  campaignSponsors: 0,
  communitiesServed: { count: 0, names: [] },
  events: { upcoming: 0, completed: 0 },
  qualifyingSales: null,
  asOf: '2026-12-23T12:00:00.000Z',
};

describe('public dashboard', () => {
  it('starts every figure at zero with what happens next, and shows no qualifying panel', async () => {
    handler = () => json(ZERO);
    const { CampaignDashboard } = await import('./components/CampaignDashboard');
    withQuery(<CampaignDashboard />);
    const free = await screen.findByTestId('campaign-tile-complimentary');
    expect(free).toHaveTextContent('0');
    expect(free).toHaveTextContent('First giveaway coming soon');
    expect(screen.getByTestId('campaign-tile-trucks')).toHaveTextContent('Truck sign-ups are open');
    expect(screen.queryByTestId('campaign-qualifying')).toBeNull();
  });

  it('shows qualifying sales as their own panel and never adds them to the free total', async () => {
    handler = () =>
      json({
        ...ZERO,
        complimentary: { ...ZERO.complimentary, total: 1200 },
        qualifyingSales: { kind: 'qualifying_sale', label: 'Qualifying sales (pending verification)', pendingVerification: 40, verified: 300 },
      });
    const { CampaignDashboard } = await import('./components/CampaignDashboard');
    withQuery(<CampaignDashboard />);
    const free = await screen.findByTestId('campaign-tile-complimentary');
    expect(free).toHaveTextContent('1,200');
    expect(free).not.toHaveTextContent('1,540');
    expect(free).not.toHaveTextContent('1,500');
    const q = screen.getByTestId('campaign-qualifying');
    expect(q).toHaveTextContent('300');
    expect(q).toHaveTextContent('never included');
  });

  it('says the figures are unavailable rather than showing an estimate', async () => {
    handler = () => json({ error: { code: 'X', message: 'down' } }, 503);
    const { CampaignDashboard } = await import('./components/CampaignDashboard');
    withQuery(<CampaignDashboard />);
    expect(await screen.findByRole('status')).toHaveTextContent(/can’t be loaded/);
  });

  it('no campaign source adds the complimentary and qualifying figures together', () => {
    const files: string[] = [];
    const walk = (d: string) => {
      for (const n of readdirSync(d)) {
        const p = join(d, n);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx?$/.test(n) && !/\.test\./.test(n)) files.push(p);
      }
    };
    walk(__dirname);
    const summing = /(complimentary[\w.?]*\s*\+\s*[\w.?]*(qualifying|verified|pendingVerification))|((qualifying|verified|pendingVerification)[\w.?]*\s*\+\s*[\w.?]*complimentary)/;
    expect(files.filter((f) => summing.test(readFileSync(f, 'utf8')))).toEqual([]);
  });
});

describe('record attempt status line', () => {
  const ra = (status: RecordAttempt['status']): RecordAttempt => ({
    status, categoryText: 'Most ice creams sold through one platform', gwrReference: 'REF-1', windowStart: null, windowEnd: null,
  });
  it('is anticipated until an admin records an application', () => {
    expect(recordAttemptLine(ra('anticipated'))).toMatch(/anticipated/i);
    expect(recordAttemptLine(ra('anticipated'))).toMatch(/subject to Guinness World Records approval/);
    expect(recordAttemptLine(ra('application_submitted'))).toMatch(/remains anticipated/);
  });
  it('never claims approval or endorsement in any state', () => {
    for (const s of ['anticipated', 'application_submitted', 'approved', 'withdrawn'] as const) {
      expect(recordAttemptLine(ra(s))).not.toMatch(/(approved|endorsed|sanctioned|certified)\s+by\s+guinness|official\s+world\s+record/i);
    }
    expect(recordAttemptLine(ra('approved'))).toContain('REF-1');
  });
});

async function fillForm() {
  fireEvent.change(screen.getByLabelText(/Your name/), { target: { value: 'Ana Lopez' } });
  fireEvent.change(screen.getByLabelText(/ZIP code/), { target: { value: '95112' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ana@example.test' } });
}

describe('registration form', () => {
  it('needs a contact and a valid ZIP before sending anything', async () => {
    handler = () => json({});
    const { RegistrationForm } = await import('./components/RegistrationForm');
    withQuery(<RegistrationForm captchaRequired={false} />);
    fireEvent.change(screen.getByLabelText(/Your name/), { target: { value: 'Ana' } });
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    expect(await screen.findByText('Enter a 5-digit ZIP code.')).toBeInTheDocument();
    expect(screen.getByText('Enter an email address or a mobile number.')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('sends the sign-up and shows the new pass', async () => {
    handler = () => json({ status: 'registered', passCode: 'ABCDE12345', passQr: 'ssgp1.ABCDE12345', passUrl: 'https://streetserves.com/ice-cream-giveaway/pass/ABCDE12345' }, 201);
    const { RegistrationForm } = await import('./components/RegistrationForm');
    withQuery(<RegistrationForm captchaRequired={false} recordChallenge source="test" />);
    await fillForm();
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    expect(await screen.findByRole('heading', { name: 'You’re registered' })).toBeInTheDocument();
    expect(screen.getByText('ABCDE-12345')).toBeInTheDocument();
    const post = calls.find((c) => c.url.pathname.endsWith('/campaigns/ice-cream-2027/registrations'));
    expect(post?.body).toEqual({
      name: 'Ana Lopez',
      email: 'ana@example.test',
      zip: '95112',
      consentEmail: false,
      consentSms: false,
      interests: ['free_ice_cream', 'record_challenge'],
      recordRoles: [],
      source: 'test',
    });
  });

  it('never shows a pass to a repeat sign-up', async () => {
    handler = () => json({ status: 'already_registered' }, 201);
    const { RegistrationForm } = await import('./components/RegistrationForm');
    withQuery(<RegistrationForm captchaRequired={false} />);
    await fillForm();
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    expect(await screen.findByRole('heading', { name: 'You’re already registered' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /QR code/ })).toBeNull();
  });

  it('says a copy was sent only when the backend can send one', async () => {
    const { RegistrationForm } = await import('./components/RegistrationForm');
    for (const canSendPass of [false, true]) {
      localStorage.clear();
      handler = () => json({ status: 'already_registered' }, 201);
      const { unmount } = withQuery(<RegistrationForm captchaRequired={false} canSendPass={canSendPass} />);
      await fillForm();
      fireEvent.click(screen.getByRole('button', { name: 'Register' }));
      await screen.findByRole('heading', { name: 'You’re already registered' });
      expect(Boolean(screen.queryByText(/re-sent your existing pass/))).toBe(canSendPass);
      expect(Boolean(screen.queryByText(/can’t email or text passes yet/))).toBe(!canSendPass);
      unmount();
    }
  });
});

describe('campaign page', () => {
  it('has the four calls to action, the disclaimer, and no invented numbers', async () => {
    handler = (url) => {
      if (url.pathname.endsWith('/stats')) return json(ZERO);
      if (url.pathname.endsWith('/events')) return json({ upcoming: [], completed: [] });
      return json({
        slug: 'ice-cream-2027', name: 'The Great Ice Cream Giveaway', status: 'active', region: 'Silicon Valley, CA',
        startsAt: null, endsAt: null,
        recordAttempt: { status: 'anticipated', categoryText: null, gwrReference: null, windowStart: null, windowEnd: null },
        milestones: [{ key: 'test_day', title: 'Free ice cream test days', completedAt: null, targetLabel: null }],
        disclaimer: 'The proposed world record attempt … subject to Guinness World Records approval.',
        captchaRequired: false,
      });
    };
    const { GiveawayCampaignPage } = await import('./components/GiveawayCampaignPage');
    withQuery(<GiveawayCampaignPage />);
    expect(await screen.findByRole('button', { name: /Register for Free Ice Cream/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Join the World Record Challenge/ })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Become a Campaign Sponsor/ })[0]).toHaveAttribute('href', '/sponsor/ice-cream-giveaway');
    expect(screen.getAllByRole('link', { name: /Register Your Ice Cream Truck/ })[0]).toHaveAttribute('href', '/vendor/ice-cream-giveaway');
    expect(await screen.findByTestId('record-attempt-status')).toHaveTextContent(/anticipated/i);
    expect(await screen.findByText(/No giveaway dates are scheduled yet/)).toBeInTheDocument();
    expect(screen.getByText('Planned')).toBeInTheDocument();
    expect(screen.getByTestId('campaign-disclaimer')).toHaveTextContent(/subject to Guinness World Records approval/);
  });
});

describe('truck giveaway tool', () => {
  const event: MyCampaignEvent = {
    id: 'e'.repeat(24), title: 'Test Day', kind: 'test_day', areaLabel: 'Downtown San José', location: null,
    startsAt: '2026-12-23T18:00:00.000Z', endsAt: '2026-12-23T21:00:00.000Z', status: 'live',
    capacity: 100, remaining: 100, eligibility: null, trucks: [], sponsors: [], myTruckIds: ['t'.repeat(24)],
  };

  it('retries a failed tap with the same tap id, so it is counted once', async () => {
    let redeemAttempts = 0;
    handler = (url, init) => {
      if (url.pathname.endsWith('/redemptions/mine')) return json({ recent: [], truckTotal: 0 });
      if (init.method === 'POST' && url.pathname.endsWith('/redemptions')) {
        redeemAttempts += 1;
        if (redeemAttempts === 1) throw new TypeError('Failed to fetch');
        return json({ redemption: { id: 'r1', eventId: event.id, truckId: 't'.repeat(24), kind: 'complimentary', withPass: false, quantity: 1, method: 'walk_up', recordedAt: new Date().toISOString(), voided: false }, replayed: false }, 201);
      }
      return json({});
    };
    const { TruckEventTool } = await import('./components/TruckEventTool');
    withQuery(<TruckEventTool event={event} truckId={'t'.repeat(24)} truckName="Sweet Wheels" onClose={() => undefined} />);
    fireEvent.click(await screen.findByTestId('plus-one'));
    fireEvent.click(await screen.findByRole('button', { name: 'Retry the last tap' }));
    expect(await screen.findByText('Counted 1 free ice cream.')).toBeInTheDocument();
    const taps = calls.filter((c) => c.url.pathname.endsWith(`/campaign-events/${event.id}/redemptions`));
    expect(taps).toHaveLength(2);
    const [first, second] = taps.map((t) => (t.body as { tapId: string }).tapId);
    expect(first).toMatch(/^tap_[0-9a-f]{24}$/);
    expect(second).toBe(first);
  });

  it('a refused pass is explained and not retried', async () => {
    handler = (url, init) => {
      if (url.pathname.endsWith('/redemptions/mine')) return json({ recent: [], truckTotal: 3 });
      if (init.method === 'POST') return json({ error: { code: 'CONFLICT', message: 'used' } }, 409);
      return json({});
    };
    const { TruckEventTool } = await import('./components/TruckEventTool');
    withQuery(<TruckEventTool event={event} truckId={'t'.repeat(24)} truckName="Sweet Wheels" onClose={() => undefined} />);
    await waitFor(() => expect(screen.getByTestId('truck-tally')).toHaveTextContent('3'));
    fireEvent.click(screen.getByRole('button', { name: 'Type pass code' }));
    fireEvent.change(screen.getByLabelText('Pass code'), { target: { value: 'ABCDE12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Accept pass' }));
    expect(await screen.findByText('This pass has already been used at this event.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry the last tap' })).toBeNull();
  });
});
