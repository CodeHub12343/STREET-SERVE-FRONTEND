/**
 * Sharing rewards, Franchise Mode, business settings and the live 3D map, start to finish.
 * Needs a freshly started test backend.
 */
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { api, e2e, signIn } from '../support/personas';
import { fitsPhones, watchErrors } from '../support/checks';

test.describe.configure({ mode: 'serial' });
// Swiftshader draws the 3D map where there is no graphics card.
test.use({ launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } });

const root = e2e.api.replace('/api/v1', '');
const HERE = { lng: -121.8863, lat: 37.3382 };
const shop = e2e.personas.vendor.businessId!;

async function stripe(request: APIRequestContext, type: string, id: string) {
  const res = await request.post(`${root}/webhooks/stripe`, {
    headers: { 'stripe-signature': 'test', 'content-type': 'application/json' },
    data: JSON.stringify({ id: `evt_${Date.now()}_${Math.random()}`, type, data: { object: { id } } }),
  });
  expect(res.ok(), await res.text()).toBe(true);
}
async function canBePaid(request: APIRequestContext, who: 'customer' | 'driver') {
  await api(request, who, 'POST', '/payments/connect/onboard');
  const res = await request.post(`${root}/__e2e/enable-payouts/${e2e.personas[who].userId}`);
  expect(res.ok()).toBe(true);
  await stripe(request, 'account.updated', await res.text());
}
const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

/** Fills in and saves a promotion paying $1.50 for each new follower. */
async function createPromotion(page: Page) {
  await page.getByRole('button', { name: 'New promotion' }).click();
  await page.getByRole('radio', { name: 'Going live' }).click();
  await page.getByLabel('Title', { exact: true }).fill('We’re live on First Street');
  await page.getByLabel('Starts').fill(local(new Date(Date.now() - 3_600_000)));
  await page.getByLabel('Ends').fill(local(new Date(Date.now() + 5 * 86_400_000)));
  await page.getByLabel(/Pay when someone new/).selectOption('follow');
  await page.getByLabel(/Reward per new customer/).fill('1.50');
  await page.getByLabel(/Most this promotion can pay/).fill('6');
}

let link = '';

test('a business funds, creates and publishes a sharing promotion', async ({ context, page, request }) => {
  const clean = watchErrors(page);
  await signIn(context, 'vendor');
  await page.goto('/vendor/sharing-rewards');
  await expect(page.getByRole('heading', { name: 'Sharing rewards', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Add funds' }).click();
  await page.getByRole('radio', { name: '$10.00' }).click();
  const topUp = page.waitForResponse((r) => r.url().includes('/ping-budgets/') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Add $10.00' }).click();
  const { data } = (await (await topUp).json()) as { data: { clientSecret: string } };
  await stripe(request, 'payment_intent.succeeded', data.clientSecret.replace(/^cs_/, ''));

  await page.goto('/vendor/sharing-rewards');
  await expect(page.getByText('$10.00')).toBeVisible();
  await createPromotion(page);
  await expect(page.getByText('This budget pays for up to 4 new customers.')).toBeVisible();
  await fitsPhones(page, 'sharing-create');
  await page.getByRole('button', { name: 'Save draft' }).click();
  const card = page.getByRole('article', { name: 'We’re live on First Street' });
  await card.getByRole('button', { name: 'Publish' }).click();
  await expect(page.getByText('Sent for review.')).toBeVisible();

  const admin = await context.browser()!.newContext({ baseURL: 'http://localhost:3100' });
  await signIn(admin, 'admin');
  const desk = await admin.newPage();
  await desk.goto('/admin/share-rewards');
  await desk.getByRole('button', { name: /Approve/ }).first().click();
  await expect(desk.getByText('None waiting.')).toBeVisible();
  await admin.close();

  await page.reload();
  await expect(card.getByRole('button', { name: 'Pause' })).toBeVisible();
  clean();
});

test('a neighbour gets a link and shares it', async ({ context, page, request }) => {
  const clean = watchErrors(page);
  await canBePaid(request, 'customer');
  await signIn(context, 'customer');
  await page.goto('/earn-by-sharing');
  await expect(page.getByRole('heading', { name: 'We’re live on First Street' })).toBeVisible();
  await fitsPhones(page, 'earn');
  await page.getByRole('button', { name: 'Get my link' }).click();
  const dialog = page.getByRole('dialog');
  const go = dialog.getByRole('button', { name: 'Get my link' });
  await expect(go).toBeDisabled();
  for (const box of await dialog.getByRole('checkbox').all()) await box.check();
  await go.click();
  await expect(page.getByTestId('share-text')).toContainText('#ad ');
  link = /\/s\/([0-9A-Z]{8})/.exec((await page.getByTestId('share-text').textContent())!)![1]!;
  await page.screenshot({ path: 'test-results/journeys-shots/share-sheet.png' });
  clean();
});

test('a new person follows through the link, the sharer is paid and the report matches', async ({ browser, context, page, request }) => {
  const clean = watchErrors(page);
  const theirs = await browser.newContext({ baseURL: 'http://localhost:3100' });
  await signIn(theirs, 'friend');
  const phone = await theirs.newPage();
  const arrived = phone.waitForResponse((r) => r.url().includes('/attribute'));
  await phone.goto(`${root}/s/${link}`).catch(() => undefined);
  // The API sends people to the published address; the test copy of the site lives elsewhere.
  if (!phone.url().startsWith('http://localhost:3100/business/')) await phone.goto(`/business/${shop}?ref=${link}`);
  expect((await arrived).ok()).toBe(true);
  await phone.getByRole('button', { name: 'Follow', exact: true }).first().click();
  await expect(phone.getByRole('button', { name: 'Unfollow' }).first()).toBeVisible();
  await theirs.close();

  await signIn(context, 'customer');
  await expect(async () => {
    const mine = await api<{ totals: { paidCents: number } }>(request, 'customer', 'GET', '/share-rewards/mine');
    expect(mine.totals.paidCents).toBe(150);
  }).toPass();
  await page.goto('/earn-by-sharing');
  await expect(page.getByText('Paid to you', { exact: true })).toBeVisible();
  await expect(page.getByText('$1.50').first()).toBeVisible();
  await fitsPhones(page, 'earn-paid');

  await context.clearCookies();
  await signIn(context, 'vendor');
  await page.goto('/vendor/sharing-rewards');
  await expect(page.getByText('$8.50')).toBeVisible();
  await page.getByRole('button', { name: 'Report' }).click();
  await expect(page.getByText(/Matches the ledger/)).toBeVisible();
  await expect(page.getByText(/\$1\.50 booked, \$1\.50 paid out/)).toBeVisible();
  await fitsPhones(page, 'sharing-report');
  const file = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download CSV' }).click();
  expect((await file).suggestedFilename()).toMatch(/\.csv$/);
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'End', exact: true }).click();
  await expect(page.getByText('Ended.')).toBeVisible();
  clean();
});

test('an owner builds a brand, splits sales with a driver, then takes it all down', async ({ browser, context, page, request }) => {
  const clean = watchErrors(page);
  await signIn(context, 'vendor');
  await page.goto('/vendor/franchise');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('One name. More trucks.');
  await fitsPhones(page, 'franchise-off');
  await page.getByRole('button', { name: 'Turn on Franchise Mode' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sweet Wheels');

  await page.getByLabel(/Driver’s email/).fill('driver@e2e.test');
  await page.getByLabel(/Truck name/).fill('North truck');
  await page.getByRole('button', { name: 'Create invite' }).click();
  await expect(page.getByText('Invite ready. Send them the link below.')).toBeVisible();
  const invite = new URL((await page.getByTestId('invite-link').textContent())!);
  await expect(page.getByRole('button', { name: 'Turn off', exact: true })).toBeDisabled();

  const theirs = await browser.newContext({ baseURL: 'http://localhost:3100' });
  await signIn(theirs, 'driver');
  const phone = await theirs.newPage();
  await phone.goto(invite.pathname);
  await phone.getByRole('button', { name: /Accept/ }).click();
  await expect(phone.getByRole('heading', { name: 'You’re in' }).or(phone.getByRole('heading', { name: "You're in" }))).toBeVisible();
  await theirs.close();

  await page.reload();
  await expect(page.getByText('1 truck on the road with you.')).toBeVisible();
  await page.getByRole('radio', { name: /Split every sale/ }).click();
  await page.getByRole('slider').fill('30');
  await expect(page.getByText(/you’d get \$6\.00 and North truck would get \$14\.00/)).toBeVisible();
  await page.getByRole('button', { name: 'Save the split' }).click();
  await expect(page.getByText('Money split saved.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('slider')).toHaveValue('30');
  await fitsPhones(page, 'franchise-on');

  const [brand] = await api<{ brandId: string }[]>(request, 'vendor', 'GET', '/me/brand-memberships');
  const saved = await api<{ policy: { ownerShareBps: number; splits: { shareBps: number }[] } }>(request, 'vendor', 'GET', `/brands/${brand!.brandId}/overview`);
  expect([saved.policy.ownerShareBps, saved.policy.splits[0]!.shareBps]).toEqual([3000, 7000]);

  page.on('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Retire North truck' }).click();
  await expect(page.getByText('Truck retired.')).toBeVisible();
  await page.getByRole('button', { name: 'Turn off', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('One name. More trucks.');
  clean();
});

test('a business changes its settings and they stick', async ({ context, page }) => {
  const clean = watchErrors(page);
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ longitude: HERE.lng, latitude: HERE.lat });
  await signIn(context, 'vendor');
  await page.goto('/vendor/settings');
  const save = page.getByRole('button', { name: 'Save changes' });
  await expect(page.getByLabel(/Business name/)).toHaveValue('Sweet Wheels');
  await expect(save).toBeHidden();
  await page.getByRole('switch', { name: 'Fri' }).click();
  await page.getByRole('switch', { name: 'Sat' }).click();
  await page.getByLabel('Fri opening time').fill('17:00');
  await page.getByLabel('Fri closing time').fill('01:00');
  await expect(page.getByText(/Closing time must be later than opening/)).toBeVisible();
  await expect(save).toBeDisabled();
  await page.getByLabel('Fri closing time').fill('23:30');
  await page.getByRole('button', { name: 'Use Fri’s hours every open day' }).click();
  await page.getByRole('button', { name: /Use my location/ }).click();
  await page.getByRole('radio', { name: /10 km/ }).click();
  await page.getByLabel(/About your business/).fill('Birria tacos and fresh juice, cooked to order from our orange truck.');
  await page.getByLabel(/Home city/).selectOption({ label: 'San José' });
  await fitsPhones(page, 'settings');
  await save.click();
  await expect(page.getByText('Settings saved')).toBeVisible();
  await expect(save).toBeHidden();
  await page.reload();
  await expect(page.getByLabel('Sat closing time')).toHaveValue('23:30');
  await expect(page.getByRole('radio', { name: /10 km/ })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByLabel(/About your business/)).toHaveValue(/Birria tacos/);
  await expect(page.getByLabel(/Home city/)).toHaveValue(/san-jose/);
  clean();
});

test('the map stands trucks and the people in line up in 3D', async ({ context, page, request }) => {
  test.setTimeout(240_000);
  const clean = watchErrors(page);
  const { categoryId } = await api<{ categoryId: string }>(request, 'vendor', 'GET', `/businesses/${shop}`);
  const license = await api<{ id: string }>(request, 'vendor', 'POST', `/businesses/${shop}/license-documents`, {
    categoryId,
    documentUrl: 'https://files.test/permit.pdf',
  });
  await api(request, 'admin', 'POST', `/admin/license-documents/${license.id}/review`, { approve: true });
  await api(request, 'vendor', 'POST', '/agreements/regular_sale/accept', {});
  await api(request, 'vendor', 'POST', '/live-sessions/start', {
    actorType: 'business',
    actorId: shop,
    status: 'parked',
    lng: HERE.lng + 0.0014,
    lat: HERE.lat + 0.001,
  });
  await api(request, 'customer', 'POST', `/queues/business/${shop}/join`, {});
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ longitude: HERE.lng, latitude: HERE.lat, accuracy: 10 });
  await signIn(context, 'friend');
  await page.goto('/map');
  await expect(page.getByRole('button', { name: 'Switch to 2D map' })).toBeVisible({ timeout: 60_000 });
  const pin = page.getByRole('button', { name: /^Sweet Wheels, .*Parked/ });
  await expect(pin).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(6_000);
  await page.screenshot({ path: 'test-results/journeys-shots/map-3d.png', timeout: 60_000 });
  await page.getByRole('button', { name: 'Switch to 2D map' }).dispatchEvent('click');
  await expect(page.getByRole('button', { name: 'Switch to 3D map' })).toBeVisible();
  await page.getByRole('button', { name: 'Switch to 3D map' }).dispatchEvent('click');
  // Without a graphics card the map never sits still long enough for a real tap.
  await pin.dispatchEvent('click');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.waitForTimeout(5_000);
  await page.screenshot({ path: 'test-results/journeys-shots/map-3d-close.png', timeout: 60_000 });
  clean();
});
