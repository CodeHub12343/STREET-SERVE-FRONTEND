import { describe, expect, it, vi } from 'vitest';
import { renderWithTheme, screen } from '@/test/test-utils';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

import { SponsorReceipt } from './SponsorCheckout';

describe('the sponsorship receipt shown before payment', () => {
  it('lists the frozen quantities, included benefits, cadence and rate-card version', () => {
    renderWithTheme(
      <SponsorReceipt
        d={{
          rateCardVersion: '2026-12-r2',
          tierName: 'Gold',
          committed: { shoutouts: 45, promotionalVideos: 24, postcards: 1_000, spotlightVideos: 1 },
          reportingCadence: 'monthly',
          rateCardCents: 727_500,
          included: ['Featured business profile'],
        }}
      />,
    );
    const box = screen.getByRole('region', { name: 'What this payment includes' });
    expect(box).toHaveTextContent('45 shout-outs');
    expect(box).toHaveTextContent('24 promotional videos');
    expect(box).toHaveTextContent('1,000 printed postcards');
    expect(box).toHaveTextContent('1 sponsor spotlight videos');
    expect(box).toHaveTextContent('Featured business profile');
    expect(box).toHaveTextContent('Monthly reporting');
    expect(box).toHaveTextContent('$7,275');
    expect(box).toHaveTextContent('2026-12-r2');
  });

  it('omits zero counts and the rate-card value on annual packages', () => {
    renderWithTheme(
      <SponsorReceipt
        d={{
          rateCardVersion: '2026-12-r2',
          tierName: 'Silver',
          committed: {
            shoutouts: 120,
            promotionalVideos: 58,
            postcards: 5_000,
            spotlightVideos: 0,
          },
          reportingCadence: 'quarterly',
          rateCardCents: null,
          included: [],
        }}
      />,
    );
    const box = screen.getByRole('region', { name: 'What this payment includes' });
    expect(box).not.toHaveTextContent('spotlight');
    expect(box).not.toHaveTextContent('rate-card value');
    expect(box).toHaveTextContent('Quarterly reporting');
  });
});
