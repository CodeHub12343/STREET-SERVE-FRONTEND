/**
 * The public pages around the product, start to finish: buying both kinds of sponsorship, the
 * inquiry form, the youth program's interest list, the ride fund's figures, Help and the policies.
 * Needs a freshly started test backend: the ride fund is expected to start empty.
 */
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { api, e2e, signIn } from '../support/personas';
import { fitsPhones, watchErrors } from '../support/checks';

const CITY = 'modesto-ca';
const root = e2e.api.replace('/api/v1', '');

/** What Stripe does after a card is charged. */
async function stripeConfirms(request: APIRequestContext, clientSecret: string) {
  const res = await request.post(`${root}/webhooks/stripe`, {
    headers: { 'stripe-signature': 'test', 'content-type': 'application/json' },
    data: JSON.stringify({
      id: `evt_${Date.now()}`,
      type: 'payment_intent.succeeded',
      data: { object: { id: clientSecret.replace(/^cs_/, '') } },
    }),
  });
  expect(res.ok(), await res.text()).toBe(true);
}

/** Choose, sign and pay on a sponsor page; the money then arrives by webhook. */
async function buy(
  page: Page,
  o: { path: string; block: RegExp; choose: string; org: string; price: string },
) {
  await page.goto(o.path);
  await page.getByRole('tab', { name: o.block }).click();
  await page.getByRole('link', { name: o.choose, exact: true }).click();
  await expect(page.locator('#checkout')).toBeInViewport();
  await expect(page.getByRole('radio', { name: new RegExp(o.choose.replace('Choose ', '')) })).toBeChecked();
  await page.getByLabel('Your organisation', { exact: true }).fill(o.org);
  await page.getByLabel('Contact email').fill('owner@acme.test');

  const button = page.getByRole('button', { name: 'Sign the agreement to continue' });
  await expect(button).toBeDisabled();
  await expect(page.getByRole('region', { name: 'Agreement text' })).not.toBeEmpty();
  await page.getByLabel(/I have read this agreement/).check();
  await page.getByLabel(/to sign/).fill(o.org);
  const reply = page.waitForResponse((r) => r.url().endsWith('/sponsors/purchase'));
  await page.getByRole('button', { name: `Continue — ${o.price}` }).click();
  const { data } = (await (await reply).json()) as { data: { clientSecret: string } };

  await expect(page.getByRole('region', { name: 'What this payment includes' })).toBeVisible();
  await page.getByRole('button', { name: `Pay ${o.price}` }).click();
  await expect(page.getByText(`Payment received. Thank you, ${o.org}.`)).toBeVisible();
  await stripeConfirms(page.request, data.clientSecret);
}

async function approve(page: Page, org: string) {
  await page.goto('/admin/sponsors');
  await expect(page.getByText('waiting for you')).toBeVisible();
  await expect(page.getByText(org, { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByText(new RegExp(`${org} is live until`))).toBeVisible();
}

test('an annual sponsorship: choose, sign, pay, review, live', async ({ page, context, browser }) => {
  const clean = watchErrors(page);
  await signIn(context, 'customer');
  await page.goto('/sponsor');
  await expect(page.getByRole('tab')).toHaveCount(5);
  await fitsPhones(page, 'sponsor');
  await buy(page, {
    path: '/sponsor',
    block: /^Gold/,
    choose: 'Choose Gold',
    org: 'Acme Hardware',
    price: '$50,000.00',
  });
  clean();

  const admin = await browser.newContext();
  await signIn(admin, 'admin');
  await approve(await admin.newPage(), 'Acme Hardware');
  await admin.close();
  const live = await api<{ name: string }[]>(page.request, null, 'GET', '/sponsors?program=platform');
  expect(live.map((s) => s.name)).toContain('Acme Hardware');
});

test('a giveaway sponsorship ends up on the public roster', async ({ page, context, browser }) => {
  const clean = watchErrors(page);
  await signIn(context, 'friend');
  await page.goto('/sponsor/ice-cream-giveaway');
  await expect(page.getByRole('heading', { name: '4 ways to back the giveaway.' })).toBeVisible();
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(13);
  await expect(page.getByText('The first sponsor logos are open.')).toBeVisible();
  await fitsPhones(page, 'sponsor-giveaway');
  await buy(page, {
    path: '/sponsor/ice-cream-giveaway',
    block: /^Silver/,
    choose: 'Choose Silver',
    org: 'Corner Books',
    price: '$3,000.00',
  });

  const admin = await browser.newContext();
  await signIn(admin, 'admin');
  await approve(await admin.newPage(), 'Corner Books');
  await admin.close();
  await page.reload();
  await expect(page.locator('#roster').getByText('Corner Books')).toBeVisible();
  clean();
});

test('a signed-out visitor is taken to sign-up, never charged', async ({ page }) => {
  await page.goto('/sponsor');
  await page.getByRole('link', { name: 'Choose Silver', exact: true }).click();
  await page.getByRole('button', { name: /Sign up to continue/ }).click();
  await expect(page).toHaveURL(/sign-up\?redirect_url=%2Fsponsor/);
});

test('an inquiry about a contact-only package reaches the admin', async ({ page, browser }) => {
  await page.goto('/sponsor/ice-cream-giveaway');
  await page.getByRole('link', { name: 'Contact us about Diamond' }).click();
  await expect(page).toHaveURL(/tier=diamond#inquiry/);
  const form = page.locator('#inquiry');
  await expect(form.getByLabel('Package')).toHaveValue('diamond');
  await form.getByRole('button').last().click();
  await expect(form.getByText('Enter your name.')).toBeVisible();
  await form.getByLabel('Your name').fill('Dana Diaz');
  await form.getByLabel(/Email/).fill('dana@bigco.test');
  await form.getByLabel('Company').fill('BigCo');
  await form.locator('textarea').fill('We would like to sponsor every giveaway in June.');
  await form.getByRole('button').last().click();
  await expect(page.getByText('Thanks — we have your inquiry')).toBeVisible();

  const admin = await browser.newContext();
  await signIn(admin, 'admin');
  const desk = await admin.newPage();
  await desk.goto('/admin/sponsors');
  await expect(desk.getByText('BigCo — Dana Diaz')).toBeVisible();
  await desk.getByRole('button', { name: 'Mark contacted' }).click();
  await expect(desk.getByRole('button', { name: 'Mark contacted' })).toHaveCount(0);
  await admin.close();
});

test('Future Entrepreneurs: the sums, and an adult joins the list', async ({ page, browser }) => {
  const clean = watchErrors(page);
  await page.goto('/future-entrepreneurs');
  await expect(page.getByTestId('youth-not-open')).toContainText('Not open for enrolment');
  await expect(page.getByTestId('calc-total')).toHaveText('$1,180.00');
  await page.getByLabel('Products sold').fill('1');
  await page.getByLabel(/Average voluntary contribution/).fill('5');
  await expect(page.getByTestId('calc-total')).toHaveText('$16.80');
  await page.getByLabel(/Supplier consignment cost/).fill('30');
  await expect(page.getByText('can’t be more than the retail price')).toBeVisible();
  await page.getByLabel(/Supplier consignment cost/).fill('8');
  await fitsPhones(page, 'future-entrepreneurs');

  await page.getByRole('link', { name: 'Join an interest list (adults)' }).click();
  await page.getByLabel(/Your name/).fill('Pat Lee');
  await page.getByLabel(/Your email/).fill('pat@tees.test');
  await page.getByLabel(/may email me/).check();
  await page.getByRole('button', { name: 'Join the interest list' }).click();
  await expect(page.getByText('This list is for adults (18 or older) only.')).toBeVisible();
  await page.getByLabel('I’m 18 or older.').check();
  await page.getByRole('button', { name: 'Join the interest list' }).click();
  await expect(page.getByText('You’re on the list')).toBeVisible();
  clean();

  const admin = await browser.newContext();
  await signIn(admin, 'admin');
  const desk = await admin.newPage();
  await desk.goto('/admin/youth-interest');
  await expect(desk.getByText('pat@tees.test')).toBeVisible();
  await admin.close();
});

test('the ride fund: closed and empty, then a real gift shows up', async ({ page }) => {
  const clean = watchErrors(page);
  await page.goto('/impact/rides');
  await expect(page.getByText('is not open in this city yet')).toBeVisible();
  await expect(page.getByText('No rides have been paid for by the fund yet.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sponsor a ride' })).toHaveCount(0);
  await fitsPhones(page, 'ride-fund-closed');

  await api(page.request, 'admin', 'PUT', `/admin/transport/cities/${CITY}`, { open: true, legalReviewConfirmed: true });
  const gift = await api<{ clientSecret: string }>(page.request, 'customer', 'POST', '/ride-fund/contributions', {
    city: CITY,
    amountCents: 5_000,
    kind: 'individual',
  });
  await stripeConfirms(page.request, gift.clientSecret);
  await page.reload();
  const fund = page.getByLabel('The fund');
  await expect(fund.getByText('$50.00').first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sponsor a ride' })).toHaveAttribute('href', '/ride#sponsor');
  await fitsPhones(page, 'ride-fund-open');
  clean();
});

test('Help: answers open, and both ways to reach us are real', async ({ page }) => {
  const clean = watchErrors(page);
  await page.goto('/help');
  const second = page.locator('details').nth(1);
  await expect(second.locator('p')).toBeHidden();
  await second.locator('summary').click();
  await expect(second.locator('p')).toBeVisible();
  await expect(page.getByRole('link', { name: /Email us/ })).toHaveAttribute('href', /^mailto:.+@.+subject=/);
  await expect(page.getByRole('link', { name: /Open a dispute/ })).toHaveAttribute('href', '/disputes/new');
  await fitsPhones(page, 'help');
  clean();
});

for (const [path, heading] of [
  ['/terms', 'Orders and payments'],
  ['/privacy', 'Children'],
] as const) {
  test(`${path}: draft notice, and the menu jumps to a section`, async ({ page }) => {
    const clean = watchErrors(page);
    await page.goto(path);
    await expect(page.getByTestId('legal-draft-notice')).toHaveCount(0);
    await page.locator('summary').click();
    await page.getByRole('navigation', { name: 'On this page' }).getByText(heading).click();
    await expect(page.getByRole('heading', { name: heading })).toBeInViewport();
    await expect(page.getByRole('navigation', { name: 'On this page' })).toBeHidden();
    await fitsPhones(page, path.slice(1));
    clean();
  });
}
