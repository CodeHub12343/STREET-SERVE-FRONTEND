/**
 * The Great Ice Cream Giveaway, start to finish, with three people: a truck owner, an admin and a
 * visitor. Every step goes through the screen that person would use. Needs a freshly started test
 * backend: the first test expects a campaign where nothing has happened yet.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { signIn } from '../support/personas';
import { fitsPhones, watchErrors } from '../support/checks';

test.describe.configure({ mode: 'serial' });

const PUBLIC = '/ice-cream-giveaway';
const tile = (page: Page, key: string) => page.getByTestId(`campaign-tile-${key}`);
const localInput = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
let passCode = '';

async function register(page: Page) {
  await page.getByLabel('Your name').fill('Rosa Alvarez');
  await page.getByLabel('ZIP code').fill('95112');
  await page.getByLabel('Email', { exact: true }).fill('rosa@example.com');
  await page.getByRole('button', { name: 'Register', exact: true }).click();
}

test('the public page starts at a true zero', async ({ page }) => {
  const clean = watchErrors(page);
  await page.goto(PUBLIC);
  await expect(tile(page, 'complimentary')).toContainText('First giveaway coming soon');
  await expect(tile(page, 'trucks')).toContainText('0');
  await expect(page.getByText('No giveaway dates are scheduled yet')).toBeVisible();
  await expect(page.getByTestId('campaign-qualifying')).toHaveCount(0);

  // The sample pass turns over on tap.
  await page.getByRole('button', { name: /Sample pass, front/ }).click();
  await expect(page.getByRole('button', { name: /Sample pass, back/ })).toBeVisible();

  // The phone bar appears once the opening screen is gone, and takes you to the form.
  await page.locator('#dash-title').scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 900);
  const bar = page.locator('[data-show="true"]').getByRole('button', { name: 'Register for Free Ice Cream' });
  await bar.click();
  await expect(page.getByRole('heading', { name: 'Register', exact: true })).toBeInViewport();
  await fitsPhones(page, 'giveaway-zero');
  clean();
});

test('a truck owner applies', async ({ page, context }) => {
  const clean = watchErrors(page);
  await signIn(context, 'vendor');
  await page.goto('/vendor/ice-cream-giveaway');
  const send = page.getByRole('button', { name: 'Send application' });
  await send.click();
  await expect(page.getByText('Both confirmations are required to apply.')).toBeVisible();
  await page.getByLabel(/current health permit/).check();
  await page.getByLabel(/insured for commercial operation/).check();
  await page.getByLabel('Areas you can serve (optional)').fill('Downtown San José, Campbell');
  await fitsPhones(page, 'vendor-apply');
  await send.click();
  await expect(page.getByText('Application under review')).toBeVisible();
  clean();
});

test('an admin approves the truck, schedules an event and opens it', async ({ page, context }) => {
  await signIn(context, 'admin');
  await page.goto('/admin/campaigns');
  await page.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByText('1 approved truck.')).toBeVisible();

  await page.getByLabel('Title').fill('StreetServes Test Day');
  await page.getByLabel(/^Area \(shown publicly/).fill('Downtown San José');
  await page.getByLabel(/^Starts/).fill(localInput(new Date(Date.now() - 3_600_000)));
  await page.getByLabel(/^Ends/).fill(localInput(new Date(Date.now() + 4 * 3_600_000)));
  await page.getByLabel(/^Free ice creams available/).fill('5');
  await page.getByRole('group', { name: /Trucks on the roster/ }).getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Schedule event' }).click();
  await page.getByRole('button', { name: 'Open now' }).click();
  await expect(page.getByRole('button', { name: 'Close event' })).toBeVisible();
});

test('a visitor registers and gets a pass; a second sign-up is not shown it', async ({ page }) => {
  const clean = watchErrors(page);
  await page.goto(PUBLIC);
  await expect(page.getByText('Happening now')).toBeVisible();
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(page.getByText('Enter your name.')).toBeVisible();
  await register(page);
  await expect(page.getByRole('heading', { name: 'You’re registered' })).toBeVisible();
  passCode = (await page.locator('figcaption').innerText()).trim();
  expect(passCode).toMatch(/^[A-Z0-9]{5}-[A-Z0-9]{5}$/);
  await fitsPhones(page, 'giveaway-live');

  // The test backend has no email provider, and the page must not pretend otherwise.
  await expect(page.getByText('We can’t email or text passes yet.')).toBeVisible();

  await page.getByRole('link', { name: 'Open your pass page' }).click();
  await expect(page.getByRole('heading', { name: 'Rosa’s giveaway pass' })).toBeVisible();
  await expect(page.locator('main')).not.toContainText('Alvarez');
  await fitsPhones(page, 'giveaway-pass');

  await page.goto(PUBLIC);
  await register(page);
  await expect(page.getByRole('heading', { name: 'You’re already registered' })).toBeVisible();
  await expect(page.locator('figcaption')).toHaveCount(0);
  await page.getByRole('link', { name: 'Open the pass saved on this phone' }).click();
  await expect(page.getByRole('heading', { name: 'Rosa’s giveaway pass' })).toBeVisible();

  await page.goto(`${PUBLIC}/pass/AAAAABBBBB`);
  await expect(page.getByRole('heading', { name: 'Pass not found' })).toBeVisible();
  clean();
});

test('the truck counts ice creams, and nothing is counted twice', async ({ page, context }) => {
  const clean = watchErrors(page);
  await signIn(context, 'vendor');
  await page.goto('/vendor/ice-cream-giveaway');
  await fitsPhones(page, 'vendor-events');
  await page.getByRole('button', { name: 'Open giveaway tool' }).click();
  const tally = page.getByTestId('truck-tally');
  const left = page.getByTestId('event-left');
  await expect(tally).toHaveText('0');

  await page.getByTestId('plus-one').click();
  await expect(tally).toHaveText('1');
  await expect(left).toHaveText('4');
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByTestId('plus-one').click();
  await expect(tally).toHaveText('3');

  const usePass = async () => {
    await page.getByRole('button', { name: 'Type pass code' }).click();
    await page.getByLabel('Pass code').fill(passCode);
    await page.getByRole('button', { name: 'Accept pass' }).click();
  };
  await usePass();
  await expect(page.getByText('Pass accepted. Enjoy!')).toBeVisible();
  await expect(tally).toHaveText('4');
  await usePass();
  await expect(page.getByText('This pass has already been used at this event.')).toBeVisible();
  await expect(tally).toHaveText('4');

  // The reply is lost after the server counted it: the retry must not count again.
  let lost = false;
  await page.route('**/redemptions', async (route) => {
    if (lost || route.request().method() !== 'POST') return route.fallback();
    lost = true;
    await route.fetch();
    return route.abort();
  });
  await page.getByTestId('plus-one').click();
  await page.getByRole('button', { name: 'Retry the last tap' }).click();
  await expect(page.getByText('Already counted. That tap went through the first time.')).toBeVisible();
  await expect(tally).toHaveText('5');
  await expect(left).toHaveText('0');
  expect(lost).toBe(true);

  // Supply has run out.
  await page.getByTestId('plus-one').click();
  await expect(tally).toHaveText('5');
  await page.getByRole('button', { name: /Undo last/ }).click();
  await expect(tally).toHaveText('4');
  await expect(left).toHaveText('1');
  await fitsPhones(page, 'vendor-tool');
  clean();
});

test('the public figures and the CSV match what the truck gave', async ({ page, context }) => {
  // The public figures are cached for up to 15 seconds.
  await expect(async () => {
    await page.goto(PUBLIC);
    await expect(tile(page, 'complimentary')).toContainText('4', { timeout: 4_000 });
  }).toPass({ timeout: 45_000 });
  await expect(tile(page, 'trucks')).toContainText('1');
  await expect(tile(page, 'registered')).toContainText('1');

  await signIn(context, 'admin');
  await page.goto('/admin/campaigns');
  await expect(page.getByText('Free ice creams given: 4 of 5')).toBeVisible();
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'CSV', exact: true }).click(),
  ]);
  const rows = readFileSync((await file.path())!, 'utf8').trim().split('\n');
  expect(rows.length).toBe(1 + 4); // a header, then one row per accepted tap, the undone one included
  await page.getByRole('button', { name: 'Close event' }).click();
  await expect(page.getByRole('button', { name: 'Close event' })).toHaveCount(0);
});
