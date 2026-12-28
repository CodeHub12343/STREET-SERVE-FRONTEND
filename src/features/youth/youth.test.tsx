/**
 * Phase 8A — Future Entrepreneurs information page.
 *
 * "Done when: live, with zero enrollment paths." Pinned here:
 *   • the calculator reproduces the brief's own figures exactly, in whole cents;
 *   • the page states the program is not open, and offers no sign-up, apply or account path for a
 *     young person — the only form is the adult interest list;
 *   • no field on the page asks about a child;
 *   • the interest list sends only adult contact details, and requires the 18+ confirmation.
 */
import type { ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, renderWithTheme, screen } from '@/test/test-utils';
import { calculate, EXAMPLE_INPUT, parseDollars, parseUnits, validate } from './calculator';

function withQuery(ui: ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithTheme(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

const calls: Array<{ url: string; body: unknown }> = [];
beforeEach(() => {
  calls.length = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      calls.push({ url, body: init.body ? JSON.parse(String(init.body)) : undefined });
      const data = url.endsWith('/youth/program')
        ? { name: 'StreetServes Future Entrepreneurs', stage: 'interest_only', enrollmentOpen: false, proposedCommissionBps: 100, captchaRequired: false }
        : { status: 'received' };
      return new Response(JSON.stringify({ data }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

describe('illustrative calculator maths', () => {
  it('reproduces the brief: $20 retail, $8 cost, 100 sold → $1,180.00', () => {
    expect(calculate(EXAMPLE_INPUT)).toEqual({
      revenueCents: 200_000,
      supplierCents: 80_000,
      commissionCents: 2_000,
      proceedsCents: 118_000,
      contributionsCents: 0,
      totalRaisedCents: 118_000,
    });
  });

  it('reproduces the single-item example: $11.80 proceeds, $16.80 with a $5 contribution', () => {
    const r = calculate({ retailCents: 2_000, costCents: 800, units: 1, avgContributionCents: 500 });
    expect(r.commissionCents).toBe(20);
    expect(r.proceedsCents).toBe(1_180);
    expect(r.totalRaisedCents).toBe(1_680);
  });

  it('rounds the 1% half-up in whole cents and always adds up', () => {
    const r = calculate({ retailCents: 1_250, costCents: 333, units: 3, avgContributionCents: 125 });
    expect(r.commissionCents).toBe(38); // 1% of $37.50 = 37.5¢ → 38¢
    expect(r.supplierCents + r.commissionCents + r.proceedsCents).toBe(r.revenueCents);
    expect(r.totalRaisedCents).toBe(r.proceedsCents + r.contributionsCents);
  });

  it('parses and validates input', () => {
    expect(parseDollars('$1,234.5')).toBe(123_450);
    expect(parseDollars('12.345')).toBeNull();
    expect(parseDollars('abc')).toBeNull();
    expect(parseUnits('1.5')).toBeNull();
    expect(validate({ retailCents: 800, costCents: 2_000, units: 1, avgContributionCents: 0 })).toBe('cost_above_retail');
    expect(validate({ retailCents: 2_000, costCents: 800, units: 10_001, avgContributionCents: 0 })).toBe('out_of_range');
  });
});

describe('the page', () => {
  async function renderPage() {
    const { FutureEntrepreneursPage } = await import('./components/FutureEntrepreneursPage');
    return withQuery(<FutureEntrepreneursPage />);
  }

  it('says it is a proposed program that is not open, and shows the calculator result as illustrative', async () => {
    await renderPage();
    expect(screen.getByTestId('youth-not-open')).toHaveTextContent(/Not open for enrolment/);
    expect(screen.getByTestId('youth-not-open')).toHaveTextContent(/legal review is done.*still being built/);
    expect(screen.getByTestId('calc-total')).toHaveTextContent('$1,180.00');
    expect(screen.getByText(/Illustrative only — for a program that is not open/)).toBeInTheDocument();
  });

  it('has zero enrolment paths: no sign-up, apply or app link, and one form only', async () => {
    const { container } = await renderPage();
    const actionText = [...container.querySelectorAll('a, button')].map((el) => el.textContent ?? '').join(' | ');
    expect(actionText).not.toMatch(/\b(enrol|enroll|apply|sign up|sign-up|get started|start selling|create (an )?account|register)\b/i);
    for (const a of container.querySelectorAll('a[href]')) {
      expect(a.getAttribute('href')).toMatch(/^(#interest|\/privacy)$/);
    }
    expect(container.querySelectorAll('form')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Join the interest list' })).toBeInTheDocument();
  });

  it('asks nothing about a child', async () => {
    const { container } = await renderPage();
    const labels = [...container.querySelectorAll('label, legend')].map((l) => l.textContent ?? '').join(' | ');
    expect(labels).not.toMatch(/child'?s? (name|age)|age of|date of birth|birth ?year|grade|which school|home address/i);
    for (const input of container.querySelectorAll('input[type="date"]')) {
      throw new Error(`unexpected date input ${input.outerHTML}`);
    }
  });

  it('never describes contributions as tax-deductible', async () => {
    const { container } = await renderPage();
    expect(container.textContent).not.toMatch(/tax[\s-]deductible/i);
    expect(container.textContent).not.toMatch(/nation\s*wide/i);
  });
});

describe('adult interest list', () => {
  async function renderForm() {
    const { InterestForm } = await import('./components/InterestForm');
    return withQuery(<InterestForm />);
  }

  it('will not send without the 18+ confirmation and contact consent', async () => {
    await renderForm();
    fireEvent.change(screen.getByLabelText(/Your name/), { target: { value: 'Maria Garcia' } });
    fireEvent.change(screen.getByLabelText(/Your email/), { target: { value: 'maria@example.test' } });
    fireEvent.click(screen.getByRole('button', { name: 'Join the interest list' }));
    expect(await screen.findByText('This list is for adults (18 or older) only.')).toBeInTheDocument();
    expect(calls.filter((c) => c.url.endsWith('/youth/interest'))).toHaveLength(0);
  });

  it('sends only the adult’s own details for a supplier', async () => {
    await renderForm();
    fireEvent.click(screen.getByLabelText(/Product supplier/));
    fireEvent.change(screen.getByLabelText(/Your name/), { target: { value: 'Pat Lee' } });
    fireEvent.change(screen.getByLabelText(/Your email/), { target: { value: 'pat@morph.test' } });
    fireEvent.change(screen.getByLabelText(/^Business name/), { target: { value: 'Morph Tees' } });
    fireEvent.click(screen.getByLabelText('Clothing and apparel'));
    fireEvent.click(screen.getByLabelText('I’m 18 or older.'));
    fireEvent.click(screen.getByLabelText(/may email me/));
    fireEvent.click(screen.getByRole('button', { name: 'Join the interest list' }));
    expect(await screen.findByText('You’re on the list')).toBeInTheDocument();
    const post = calls.find((c) => c.url.endsWith('/youth/interest'));
    expect(post?.body).toEqual({
      role: 'supplier',
      name: 'Pat Lee',
      email: 'pat@morph.test',
      organisationName: 'Morph Tees',
      productCategories: ['apparel'],
      adultConfirmed: true,
      contactConsent: true,
      source: 'future-entrepreneurs',
    });
  });
});
