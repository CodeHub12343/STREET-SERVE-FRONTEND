import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithTheme, screen } from '@/test/test-utils';
import { sectionAnchors } from '../content';
import type { AnnualCatalogue } from '../sponsor/catalogue';
import { deck, rideSplit } from './copy';
import { FeatureDeck } from './FeatureDeck';
import { RideFund } from './RideFund';
import { SponsorSteps } from './SponsorSteps';

const DIR = 'src/features/marketing';
const sources = [join(DIR, 'landing'), join(DIR, 'components/sections')]
  .flatMap((d) =>
    readdirSync(d)
      .filter((f) => f.endsWith('.tsx') && !f.includes('.test.'))
      .map((f) => join(d, f)),
  )
  .filter((f) => !/HowItWorks|FeatureGrid|BenefitsTabs|FinalCta/.test(f))
  .map((f) => readFileSync(f, 'utf8'))
  .join('\n');

describe('rideSplit', () => {
  it('takes 7% for the ride fund and card processing from the driver', () => {
    expect(rideSplit(30)).toEqual({ fare: 3000, fund: 210, processing: 117, driver: 2673 });
  });

  it.each([10, 15, 45, 80])('always adds back up to a $%i fare', (fare) => {
    const s = rideSplit(fare);
    expect(s.driver + s.fund + s.processing).toBe(s.fare);
  });
});

describe('landing sections', () => {
  it('has a section for every in-page nav link', () => {
    expect(sectionAnchors.length).toBeGreaterThan(0);
    for (const a of sectionAnchors) {
      expect(sources, `#${a}`).toContain(`id="${a}"`);
    }
  });

  it('recalculates the split when the fare changes', () => {
    renderWithTheme(<RideFund />);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '50' } });
    expect(screen.getByText('$44.75')).toBeInTheDocument();
    expect(screen.getByText('$3.50')).toBeInTheDocument();
  });
});

describe('FeatureDeck', () => {
  it('lists every feature as text, with a replay button each', () => {
    renderWithTheme(<FeatureDeck />);
    expect(screen.getAllByRole('listitem')).toHaveLength(deck.cards.length);
    for (const c of deck.cards) {
      expect(screen.getByRole('heading', { name: c.title })).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: `Replay the ${c.title} preview` }),
      ).toBeInTheDocument();
    }
    expect(screen.getByText(/Screens show example data/)).toBeInTheDocument();
  });

  it('closes a scene on tap and opens it again', () => {
    vi.useFakeTimers();
    try {
      renderWithTheme(<FeatureDeck />);
      const item = screen.getAllByRole('listitem')[0]!;
      fireEvent.click(screen.getAllByRole('button')[0]!);
      expect(item.style.getPropertyValue('--on')).toBe('0');
      vi.advanceTimersByTime(700);
      expect(item.style.getPropertyValue('--on')).toBe('1');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('SponsorSteps', () => {
  const tier = (slug: string, name: string, priceCents: number, shoutouts: number) => ({
    slug,
    name,
    priceCents,
    summary: name,
    selfServe: true,
    deliverables: { shoutouts, videos: 58, postcards: 5000 },
  });
  const catalogue = {
    tiers: [tier('silver', 'Silver', 1_000_000, 120), tier('gold', 'Gold', 5_000_000, 432)],
  } as unknown as AnnualCatalogue;

  it('shows the backend quantities and moves between packages with the arrow keys', () => {
    renderWithTheme(<SponsorSteps catalogue={catalogue} />);
    expect(screen.getByText('120')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('tab', { name: /Silver/ }), { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: /Gold/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('432')).toBeInTheDocument();
  });

  it('shows no price when the rate card cannot be loaded', () => {
    renderWithTheme(<SponsorSteps catalogue={null} />);
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByText(/\$\d/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Send an inquiry' })).toBeInTheDocument();
  });
});
