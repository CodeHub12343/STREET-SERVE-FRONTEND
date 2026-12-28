import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { fireEvent, renderWithTheme, screen, waitFor } from '@/test/test-utils';
import { ToastProvider } from '@/components/feedback/ToastProvider';

const push = vi.fn();
const auth = { isLoaded: true, isSignedIn: true };
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/lib/auth/useAuthCompat', () => ({ useAuthCompat: () => auth }));
vi.mock('@/lib/env', async (orig) => ({
  ...(await orig<typeof import('@/lib/env')>()),
  isAuthConfigured: true,
  isMapDemo: false,
}));

import { reflow, SponsorCheckout } from './SponsorCheckout';

const CARD = {
  program: 'platform',
  priceMode: 'one_time',
  termMonths: [12],
  tiers: [
    { slug: 'silver', name: 'Silver', priceCents: 1_000_000, selfServe: true, blurb: 'For locals' },
  ],
};
const AGREEMENT = {
  type: 'sponsorship',
  version: '2.1',
  title: 'StreetServes Sponsorship Agreement',
  body: 'The Sponsor pays once for one term.',
  contentHash: 'abc123',
};
const calls: { path: string; body: unknown }[] = [];

function mount(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithTheme(
    <QueryClientProvider client={client}>
      <ToastProvider>{ui}</ToastProvider>
    </QueryClientProvider>,
  );
}

/**
 * The agreement once had state and rules but nothing on screen, so the button asked for a signature
 * nobody could give and no sponsorship could be bought.
 */
describe('showing the agreement on a phone', () => {
  it('joins wrapped lines without touching the words, paragraphs or numbering', () => {
    expect(reflow('A line\n   that wraps.\n\n1. First\n   item.\n2. Second.')).toBe(
      'A line that wraps.\n\n1. First item.\n2. Second.',
    );
  });
});

describe('buying a sponsorship', () => {
  beforeEach(() => {
    calls.length = 0;
    push.mockClear();
    auth.isSignedIn = true;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const path = String(input instanceof Request ? input.url : input);
        if (init?.method === 'POST') calls.push({ path, body: JSON.parse(String(init.body)) });
        const data = path.includes('/sponsors/tiers')
          ? CARD
          : path.endsWith('/agreements/sponsorship')
            ? AGREEMENT
            : path.includes('/sponsors/purchase')
              ? {
                  id: 's1',
                  name: 'Acme',
                  amountCents: 1_000_000,
                  termMonths: 12,
                  clientSecret: 'demo',
                  status: 'pending_payment',
                }
              : {};
        return new Response(JSON.stringify({ data }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('shows the agreement, takes the signature, then records it before the purchase', async () => {
    mount(<SponsorCheckout />);
    fireEvent.click(await screen.findByRole('radio', { name: /Silver/ }));
    fireEvent.change(screen.getByLabelText('Your organisation'), { target: { value: 'Acme' } });
    fireEvent.change(screen.getByLabelText('Contact email'), { target: { value: 'a@acme.test' } });
    expect(await screen.findByText(AGREEMENT.body)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign the agreement to continue' })).toBeDisabled();

    fireEvent.click(screen.getByLabelText(/I have read this agreement/));
    const sign = screen.getByLabelText(/to sign/);
    fireEvent.change(sign, { target: { value: 'Someone else' } });
    expect(screen.getByText(/needs to match the organisation name/)).toBeInTheDocument();
    fireEvent.change(sign, { target: { value: 'acme' } });

    fireEvent.click(screen.getByRole('button', { name: /Continue — \$10,000\.00/ }));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[0]!.path).toMatch(/agreements\/sponsorship\/accept$/);
    expect(calls[0]!.body).toEqual({ version: '2.1', contentHash: 'abc123' });
    expect(calls[1]!.path).toMatch(/sponsors\/purchase$/);
    expect(await screen.findByRole('heading', { name: 'Pay $10,000.00' })).toBeInTheDocument();
  });

  it('lets a signed-out visitor go to sign-up once a package is chosen', async () => {
    auth.isSignedIn = false;
    mount(<SponsorCheckout returnTo="/sponsor" />);
    fireEvent.click(await screen.findByRole('radio', { name: /Silver/ }));
    fireEvent.click(screen.getByRole('button', { name: /Sign up to continue/ }));
    expect(push).toHaveBeenCalledWith('/sign-up?redirect_url=%2Fsponsor');
    expect(calls).toHaveLength(0);
  });
});
