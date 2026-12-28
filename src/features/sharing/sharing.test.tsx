/**
 * Phase 7 — social-sharing rewards (frontend).
 *
 * Pinned here:
 *   • "verified" never appears for an intent-only share — in the copy, the stage labels, or any
 *     rendered screen ("Shared (unverified)" is the only form allowed);
 *   • a participant can't get a link without confirming they're 18+ and accepting the disclosure,
 *     and the share text starts with "#ad";
 *   • tapping a share button records intent only and says so;
 *   • the dollars→cents parser used by the vendor form is exact;
 *   • a `?ref=` code is remembered first-touch for 24 hours, then forgotten.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, renderWithTheme, screen, waitFor } from '@/test/test-utils';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { STAGE_HELP, STAGE_LABELS, sharingCopy } from './content';
import { EarnBySharing } from './components/EarnBySharing';
import { ShareSheet } from './components/ShareSheet';
import { readStoredRef, storeRef } from './components/ShareRefCapture';
import { dollarsToCents } from './components/VendorSharingRewards';

function withQuery(ui: ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithTheme(
    <QueryClientProvider client={qc}>
      <ToastProvider>{ui}</ToastProvider>
    </QueryClientProvider>,
  );
}

const promo = {
  id: '64b000000000000000000001',
  businessId: '64b0000000000000000000aa',
  businessName: 'Taco Loco',
  type: 'going_live',
  title: 'Live on Main St tonight',
  description: '',
  media: [],
  startsAt: '2026-12-20T00:00:00.000Z',
  endsAt: '2026-12-30T00:00:00.000Z',
  rewardPerConversionCents: 150,
  budgetCapCents: 5_000,
  committedCents: 0,
  remainingCents: 5_000,
  qualifyingAction: 'follow',
  maxRewardsPerSharer: 5,
  reviewThresholdCents: 500,
  allowedPlatforms: ['copy', 'whatsapp', 'sms'],
  status: 'live',
  rulesVersion: 1,
  reviewNote: null,
  publishedAt: '2026-12-20T00:00:00.000Z',
  joined: false,
  shareUrl: null,
};
const joinResult = {
  code: 'ABCDEFGH',
  url: 'https://streetserves.com/s/ABCDEFGH',
  shareText: '#ad Paid partner of Taco Loco: Live on Main St tonight https://streetserves.com/s/ABCDEFGH',
  disclosure: 'x',
  allowedPlatforms: ['copy', 'whatsapp', 'sms'],
};
const mine = {
  totals: { earnedCents: 150, paidCents: 150, heldCents: 0, pendingCents: 0 },
  links: [
    {
      code: 'ABCDEFGH',
      url: joinResult.url,
      campaignId: promo.id,
      campaignTitle: promo.title,
      campaignStatus: 'live',
      businessName: 'Taco Loco',
      rewardPerConversionCents: 150,
      qualifyingAction: 'follow',
      sharedUnverified: 3,
      linkClicked: 2,
      arrivals: 2,
      qualified: 1,
      rejected: [{ reason: 'recipient_already_active', message: 'This person already had an account before your link reached them.' }],
    },
  ],
  rewards: [{ id: 'r1', campaignId: promo.id, campaignTitle: promo.title, amountCents: 150, status: 'paid', rejectionReason: null, createdAt: '2026-12-21T00:00:00.000Z', paidAt: '2026-12-21T00:00:00.000Z' }],
};

const calls: Array<{ url: string; method: string; body: unknown }> = [];
beforeEach(() => {
  calls.length = 0;
  window.localStorage.clear();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      calls.push({ url, method: init.method ?? 'GET', body: init.body ? JSON.parse(String(init.body)) : undefined });
      let data: unknown = {};
      if (url.includes('/promotions/feed')) data = [promo];
      else if (url.endsWith('/share-rewards/mine')) data = mine;
      else if (url.endsWith('/join')) data = joinResult;
      else if (url.includes('/share-links/')) data = { status: 'intent' };
      return new Response(JSON.stringify({ data }), { status: url.endsWith('/join') ? 201 : 200, headers: { 'Content-Type': 'application/json' } });
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

describe('copy: intent-only shares are never "verified"', () => {
  it('labels intent "Shared (unverified)", using the spec vocabulary', () => {
    expect(STAGE_LABELS).toEqual({
      intent: 'Shared (unverified)',
      click: 'Link clicked',
      qualified: 'Qualified',
      approved: 'Approved',
      rejected: 'Rejected',
    });
  });

  it('no string in the sharing feature says verified (other than "unverified")', () => {
    const dir = join(__dirname);
    const files: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const full = join(d, f);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.tsx?$/.test(f) && !f.endsWith('.test.tsx')) files.push(full);
      }
    };
    walk(dir);
    expect(files.length).toBeGreaterThan(4);
    for (const file of files) {
      const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      const literals = code.match(/'[^'\n]*'|`[^`]*`|"[^"\n]*"|>[^<>{}]+</g) ?? [];
      for (const lit of literals) {
        expect(lit.replace(/unverified/gi, ''), `${file}: ${lit}`).not.toMatch(/verified|confirmed post|proof of post/i);
      }
    }
  });

  it('the rendered sharer screen shows no "verified" claim', async () => {
    withQuery(<EarnBySharing />);
    expect((await screen.findAllByText('Live on Main St tonight')).length).toBeGreaterThan(0);
    await screen.findByText('Shared (unverified)');
    const text = document.body.textContent ?? '';
    expect(text.replace(/unverified/gi, '')).not.toMatch(/verified/i);
    // Reward is shown up front.
    expect(screen.getAllByText('$1.50').length).toBeGreaterThan(0);
    expect(screen.getByText(/This person already had an account/)).toBeInTheDocument();
  });
});

describe('joining a promotion', () => {
  it('needs 18+ and the disclosure before a link is issued', async () => {
    withQuery(<EarnBySharing />);
    fireEvent.click(await screen.findByRole('button', { name: 'Get my link' }));
    const submit = (await screen.findAllByRole('button', { name: 'Get my link' })).at(-1)!;
    expect(submit).toBeDisabled();
    fireEvent.click(screen.getByLabelText(sharingCopy.adultLabel));
    expect(submit).toBeDisabled();
    fireEvent.click(screen.getByLabelText(sharingCopy.disclosureLabel));
    expect(submit).not.toBeDisabled();
    fireEvent.click(submit);
    const text = await screen.findByTestId('share-text');
    expect(text.textContent?.startsWith('#ad ')).toBe(true);
    const join = calls.find((c) => c.url.endsWith('/join'));
    expect(join?.body).toMatchObject({ adultConfirmed: true, disclosureAccepted: true });
  });
});

describe('share sheet', () => {
  it('records intent only and says it is unverified', async () => {
    const open = vi.fn();
    vi.stubGlobal('open', open);
    withQuery(<ShareSheet link={joinResult as never} />);
    fireEvent.click(screen.getByRole('button', { name: /WhatsApp/ }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/share-links/ABCDEFGH/events'))).toBe(true));
    expect(calls.find((c) => c.url.endsWith('/events'))?.body).toEqual({ platform: 'whatsapp' });
    expect(open.mock.calls[0]?.[0]).toMatch(/^https:\/\/wa\.me\/\?text=%23ad/);
    const note = screen.getAllByRole('status').find((el) => el.textContent?.includes(STAGE_LABELS.intent));
    expect(note?.textContent).toContain(STAGE_HELP.intent);
  });
});

describe('vendor form money parsing', () => {
  it('parses dollars to exact cents and refuses anything else', () => {
    expect(dollarsToCents('1.50')).toBe(150);
    expect(dollarsToCents('$2')).toBe(200);
    expect(dollarsToCents('0.05')).toBe(5);
    expect(dollarsToCents('19.9')).toBe(1990);
    expect(dollarsToCents('1.234')).toBeNaN();
    expect(dollarsToCents('-1')).toBeNaN();
    expect(dollarsToCents('abc')).toBeNaN();
  });
});

describe('share ref capture', () => {
  it('keeps the first valid code for 24 hours only', () => {
    const t0 = Date.UTC(2026, 11, 23, 12);
    storeRef('ABCDEFGH', t0);
    storeRef('HGFEDCBA', t0 + 1000); // first touch wins
    expect(readStoredRef(t0 + 60_000)).toBe('ABCDEFGH');
    expect(readStoredRef(t0 + 25 * 3_600_000)).toBeNull();
    storeRef('not-a-code', t0);
    expect(readStoredRef(t0)).toBeNull();
  });
});
