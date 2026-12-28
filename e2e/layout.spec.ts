import { test, expect, type Page } from '@playwright/test';

/**
 * Phase 2 responsive audit (MASTER spec §4.6): 5 widths × 2 themes on the public and core screens.
 *
 * Two things are checked on every combination:
 *  1. No horizontal overflow — the page is never wider than the viewport (the clipped-content and
 *     sideways-scroll complaints). An element sticking out by a pixel or two from sub-pixel
 *     rounding is tolerated; a real overflow is not.
 *  2. Every drawn icon has a real size — an <svg> that collapsed to 0×0 is an icon that "doesn't
 *     show".
 *
 * A full-page screenshot of each combination is attached to the report. Those are the before/after
 * images for James's sign-off; they are evidence for review, not pixel-diff baselines, because the
 * design is still being approved.
 *
 * Runs once (desktop-chrome project) and sets its own viewport and theme; the device projects
 * already cover engine differences in smoke/a11y.
 */
const WIDTHS = [360, 414, 768, 1024, 1440] as const;
const THEMES = ['light', 'dark'] as const;
const SCREENS = [
  { name: 'landing', path: '/' },
  { name: 'sponsor', path: '/sponsor' },
  { name: 'ice-cream-giveaway', path: '/sponsor/ice-cream-giveaway' },
  { name: 'giveaway-campaign', path: '/ice-cream-giveaway' },
  { name: 'future-entrepreneurs', path: '/future-entrepreneurs' },
  { name: 'terms', path: '/terms' },
  { name: 'map', path: '/map' },
  { name: 'nearby-list', path: '/map/list' },
  { name: 'business-profile', path: '/business/biz_taco' },
] as const;

const OVERFLOW_TOLERANCE_PX = 2;

/**
 * The campaign page reads live figures from the backend, which the e2e build does not run. These
 * TEST-ONLY responses give it a filled-in state to lay out: large counts, a live event with a long
 * area name, one milestone done. They exist only inside this spec.
 */
const CAMPAIGN_FIXTURES: Record<string, unknown> = {
  campaign: {
    slug: 'ice-cream-2027', name: 'The Great Ice Cream Giveaway', status: 'active', region: 'Silicon Valley, CA',
    startsAt: null, endsAt: null,
    recordAttempt: { status: 'anticipated', categoryText: null, gwrReference: null, windowStart: null, windowEnd: null },
    milestones: [
      { key: 'test_days', title: 'Free ice cream test days and community giveaways', completedAt: '2027-01-15T00:00:00.000Z', targetLabel: null },
      { key: 'attempt', title: 'Coordinate the proposed Guinness World Records attempt', completedAt: null, targetLabel: 'June 2027' },
    ],
    disclaimer: 'The proposed world record attempt, final event date and qualifying sales requirements are subject to Guinness World Records approval. Complimentary giveaways will be tracked separately from qualifying record-attempt sales.',
    captchaRequired: false,
  },
  stats: {
    complimentary: { kind: 'complimentary', label: 'Free ice creams given away', total: 123456 },
    participatingTrucks: 48, registeredCustomers: 98765, campaignSponsors: 12,
    communitiesServed: { count: 3, names: ['Downtown San José', 'East Palo Alto', 'Willow Glen and the Rose Garden neighbourhood'] },
    events: { upcoming: 1, completed: 0 }, qualifyingSales: null, asOf: '2027-01-20T18:00:00.000Z',
  },
  events: {
    upcoming: [{
      id: 'evt1', title: 'StreetServes Test Day — Downtown San José', kind: 'test_day',
      areaLabel: 'Downtown San José, Plaza de César Chávez and surrounding blocks', location: null,
      startsAt: '2027-01-21T19:00:00.000Z', endsAt: '2027-01-21T23:00:00.000Z', status: 'live',
      capacity: 1000, remaining: 612, eligibility: 'One free ice cream per person while supplies last.',
      trucks: [{ id: 't1', name: 'Sweet Wheels Ice Cream Company' }, { id: 't2', name: 'Frosty Van' }], sponsors: [],
    }],
    completed: [],
  },
};

async function applyTheme(page: Page, theme: (typeof THEMES)[number]) {
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
  // An explicit preference beats the marketing light default, so dark is really dark there too.
  await page.addInitScript((pref) => {
    window.localStorage.setItem(
      'ss-theme',
      JSON.stringify({ state: { preference: pref }, version: 0 }),
    );
  }, theme);
}

test.describe('responsive layout and icon rendering', () => {
  for (const screen of SCREENS) {
    for (const theme of THEMES) {
      for (const width of WIDTHS) {
        test(`${screen.name} @ ${width}px ${theme}`, async ({ page }, info) => {
          test.skip(info.project.name !== 'desktop-chrome', 'runs once and sets its own viewport');
          await applyTheme(page, theme);
          if (screen.path === '/ice-cream-giveaway') {
            await page.route('**/api/v1/campaigns/**', (route) => {
              const path = new URL(route.request().url()).pathname;
              const key = path.endsWith('/stats') ? 'stats' : path.endsWith('/events') ? 'events' : 'campaign';
              return route.fulfill({ json: { data: CAMPAIGN_FIXTURES[key] } });
            });
          }
          await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
          await page.goto(screen.path);
          // Network-idle can be held off by a background poll; cap it rather than hang the matrix.
          await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);

          const resolved = await page.evaluate(() =>
            document.documentElement.getAttribute('data-theme'),
          );
          expect(resolved).toBe(theme);

          const overflow = await page.evaluate((tol) => {
            const vw = document.documentElement.clientWidth;
            const doc = document.documentElement.scrollWidth;
            // The widest offenders, to make a failure actionable.
            const offenders: string[] = [];
            for (const el of Array.from(document.body.querySelectorAll<HTMLElement>('*'))) {
              const r = el.getBoundingClientRect();
              if (r.width === 0 || r.right <= vw + tol) continue;
              // Skip things inside a deliberately scrolling strip.
              let p: HTMLElement | null = el.parentElement;
              let scroller = false;
              while (p) {
                const ox = getComputedStyle(p).overflowX;
                if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') {
                  scroller = true;
                  break;
                }
                p = p.parentElement;
              }
              if (scroller) continue;
              const id = el.id ? `#${el.id}` : '';
              const cls = typeof el.className === 'string' ? `.${el.className.split(' ')[0]}` : '';
              offenders.push(`${el.tagName.toLowerCase()}${id}${cls} right=${Math.round(r.right)}`);
              if (offenders.length >= 5) break;
            }
            return { vw, doc, offenders };
          }, OVERFLOW_TOLERANCE_PX);
          expect(
            overflow.doc,
            `page wider than viewport: ${overflow.offenders.join(', ')}`,
          ).toBeLessThanOrEqual(overflow.vw + OVERFLOW_TOLERANCE_PX);

          const collapsed = await page.evaluate(() =>
            Array.from(document.querySelectorAll('svg'))
              .filter((s) => {
                const cs = getComputedStyle(s);
                if (cs.display === 'none' || cs.visibility === 'hidden') return false;
                // Hidden by an ancestor (closed menus, off-screen sheets) is not a rendering failure.
                if (!(s as unknown as HTMLElement).checkVisibility?.()) return false;
                const r = s.getBoundingClientRect();
                return r.width < 1 || r.height < 1;
              })
              .map((s) => s.outerHTML.slice(0, 80)),
          );
          expect(collapsed, 'icons rendered with no size').toEqual([]);

          // Written to disk (test-results/…) as well as attached, so the set can be handed over for
          // review without opening the HTML report.
          // The map eases its camera after load; wait for a pin so the review shot shows the map in use.
          if (screen.path === '/map') {
            await page.locator('[data-lod]').first().waitFor({ state: 'visible', timeout: 20_000 });
            await page.waitForTimeout(1_000);
          }
          // Sections reveal once as they scroll into view (marketing Reveal). A full-page capture does
          // not scroll, so walk the page first or the review shot shows blank bands a reader never sees.
          await page.evaluate(async () => {
            const step = Math.max(200, Math.floor(window.innerHeight * 0.6));
            for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
              window.scrollTo(0, y);
              await new Promise((r) => setTimeout(r, 60));
            }
            window.scrollTo(0, 0);
          });
          await page.waitForTimeout(400);
          const shot = info.outputPath(`${screen.name}-${width}-${theme}.png`);
          await page.screenshot({ path: shot, fullPage: true });
          await info.attach(`${screen.name}-${width}-${theme}.png`, {
            path: shot,
            contentType: 'image/png',
          });
        });
      }
    }
  }
});
