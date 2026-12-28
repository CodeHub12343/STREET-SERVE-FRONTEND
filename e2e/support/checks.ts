import { expect, type Page } from '@playwright/test';

/**
 * The page fits phones of 360 and 390 px with nothing hanging off the side, in light and dark, and
 * a screenshot of each is kept for a person to look at (test-results/journeys-shots).
 */
export async function fitsPhones(page: Page, name: string) {
  const before = page.viewportSize()!;
  for (const scheme of ['light', 'dark'] as const) {
    // The header, and the switch in it, tucks away while a reader scrolls down.
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    // The site's own switch, not the device setting: public pages open light whatever the device says.
    // Pressed again if the page had not finished waking up the first time.
    await expect(async () => {
      await page
        .getByRole('button', { name: new RegExp(`Switch to ${scheme}`, 'i') })
        .first()
        .click({ timeout: 1_000 })
        .catch(() => undefined);
      await expect(page.locator('html')).toHaveAttribute('data-theme', scheme, { timeout: 1_000 });
    }).toPass();
    for (const width of [360, 390]) {
      await page.setViewportSize({ width, height: 800 });
      const wide = await page.evaluate(() => {
        const limit = document.documentElement.clientWidth;
        const clipped = (el: Element | null): boolean =>
          !!el &&
          el !== document.body &&
          (/(hidden|clip|auto|scroll)/.test(getComputedStyle(el).overflowX) ||
            clipped(el.parentElement));
        return Array.from(document.querySelectorAll('main *'))
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.width > 1 && r.right > limit + 1 && r.left > -5000 && !clipped(el.parentElement)
            );
          })
          .slice(0, 5)
          .map((el) => `${el.tagName}.${el.className} ${el.textContent?.slice(0, 40)}`);
      });
      expect(wide, `${name} at ${width}px ${scheme}`).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
        `${name} scrolls sideways at ${width}px`,
      ).toBe(true);
    }
    await page.screenshot({
      path: `test-results/journeys-shots/${name}-${scheme}.png`,
      fullPage: true,
    });
  }
  await page.setViewportSize(before);
}

/** Collects uncaught page errors; call the result at the end of a story. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return () => expect(errors).toEqual([]);
}
