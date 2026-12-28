/**
 * StreetServes Rideshare, start to finish, with three people: an admin opens the city, a driver
 * registers and is approved, a passenger books, rides and pays, and the ride fund pays for another.
 * Needs a freshly started test backend. The launch city starts open, so the first story closes it.
 */
import { expect, test, type APIRequestContext, type BrowserContext, type Page } from '@playwright/test';
import { api, e2e, signIn, type Persona } from '../support/personas';
import { fitsPhones, watchErrors } from '../support/checks';

test.describe.configure({ mode: 'serial' });

const root = e2e.api.replace('/api/v1', '');
const CITY = 'modesto-ca';
const PICKUP = { lng: -120.9969, lat: 37.6391 };
const PLACES: Record<string, { place_name: string; center: [number, number] }> = {
  Tenth: { place_name: '1010 Tenth Street, Modesto, California', center: [PICKUP.lng, PICKUP.lat] },
  Vintage: { place_name: 'Vintage Faire Mall, Modesto, California', center: [-121.0536, 37.6897] },
};
const NEXT_YEAR = `${new Date().getFullYear() + 1}-12-01`;

async function stripe(request: APIRequestContext, type: string, id: string) {
  const res = await request.post(`${root}/webhooks/stripe`, {
    headers: { 'stripe-signature': 'test', 'content-type': 'application/json' },
    data: JSON.stringify({ id: `evt_${Date.now()}_${Math.random()}`, type, data: { object: { id } } }),
  });
  expect(res.ok(), await res.text()).toBe(true);
}
/** The passenger's bank allows the hold, on Stripe's side. */
async function bankAllowsHold(request: APIRequestContext, clientSecret: string) {
  const intent = clientSecret.replace(/^cs_/, '');
  expect((await request.post(`${root}/__e2e/hold-card/${intent}`)).status()).toBe(204);
  await stripe(request, 'payment_intent.amount_capturable_updated', intent);
}

/** A phone in Modesto, signed in, with address search and file storage answered locally. */
async function phone(context: BrowserContext, who: Persona, at = PICKUP): Promise<Page> {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ longitude: at.lng, latitude: at.lat });
  await signIn(context, who);
  await context.route('https://api.mapbox.com/geocoding/**', (route) => {
    const q = decodeURIComponent(route.request().url());
    return route.fulfill({ json: { features: Object.entries(PLACES).filter(([k]) => q.includes(k)).map(([, v]) => v) } });
  });
  await context.route('https://r2-private.test/**', (route) =>
    route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'PUT', 'access-control-allow-headers': '*' } }),
  );
  return context.newPage();
}

async function choosePlace(page: Page, label: 'Pickup' | 'Drop-off', q: string) {
  await page.getByLabel(label, { exact: true }).fill(q);
  await page.getByRole('listbox', { name: `${label} suggestions` }).getByRole('option').first().click();
}

async function hold(page: Page, path: '/rides' | '/rides/hail', press: () => Promise<void>) {
  const reply = page.waitForResponse((r) => r.url().endsWith(path) && r.request().method() === 'POST');
  await press();
  const { data } = (await (await reply).json()) as { data: { rides: { clientSecret: string | null }[] } };
  return data.rides[0]!.clientSecret;
}

test('closed until an admin confirms the legal review and opens the city', async ({ context, browser, request }) => {
  await api(request, 'admin', 'PUT', `/admin/transport/cities/${CITY}`, { open: false });
  const rider = await phone(context, 'customer');
  const clean = watchErrors(rider);
  await rider.goto('/ride');
  await expect(rider.getByRole('heading', { name: 'Rides aren’t open here yet.' })).toBeVisible();
  await expect(rider.getByRole('button', { name: 'See fares' })).toHaveCount(0);
  await rider.getByRole('link', { name: 'See what you’ll need to join' }).click();
  await expect(rider.getByText('Registration opens with your city')).toBeVisible();
  await expect(rider.getByRole('button', { name: 'Register' })).toHaveCount(0);

  const adminContext = await browser.newContext();
  const admin = await phone(adminContext, 'admin');
  await admin.goto('/admin/transport');
  await admin.getByRole('button', { name: 'Open rides in Modesto' }).click();
  await expect(admin.getByRole('button', { name: 'Yes, open rides' })).toBeDisabled();
  await admin.getByRole('checkbox', { name: /lawyer has reviewed/ }).check();
  await admin.getByRole('button', { name: 'Yes, open rides' }).click();
  await expect(admin.getByText('Rides are open')).toBeVisible();
  await fitsPhones(admin, 'admin-transport');
  await adminContext.close();

  await rider.goto('/ride');
  await expect(rider.getByRole('heading', { name: 'Where to?' })).toBeVisible();
  await fitsPhones(rider, 'ride-start');
  clean();
});

test('a driver registers, step by step, and sends it for review', async ({ context }) => {
  test.setTimeout(120_000);
  const page = await phone(context, 'driver');
  const clean = watchErrors(page);
  await page.goto('/drive/taxi');
  await fitsPhones(page, 'drive-new');
  await page.getByRole('link', { name: 'Register your taxi' }).click();
  await page.getByLabel(/^Legal business name/).fill('Drew Cabs');
  await page.getByLabel('Name passengers see').fill('Drew');
  await page.getByLabel(/^Business phone/).fill('+12095550100');
  await page.getByLabel(/^Business email/).fill('drew@cabs.test');
  await page.getByLabel('Taxi permit number').fill('MOD-77');
  await page.getByLabel('Issued by (city or county)').fill('Modesto');
  await fitsPhones(page, 'operator-register');
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(page.getByRole('heading', { name: '5 steps to go.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Submit for review' })).toBeDisabled();

  const upload = async (doc: string) => {
    const input = page.getByLabel(`${doc} file (PDF, JPG or PNG)`);
    const form = page.locator('form').filter({ has: input });
    await input.setInputFiles({ name: `${doc}.pdf`, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') });
    await form.getByLabel('Expires').fill(NEXT_YEAR);
    await form.getByRole('button', { name: 'Upload' }).click();
    await expect(input).toHaveCount(0);
  };
  await upload('Taxi operating permit');
  await fitsPhones(page, 'operator-steps');
  await upload('Commercial insurance certificate');

  // Each finished step opens the next one.
  await page.getByLabel('Licence class').fill('C');
  await page.getByLabel('Licence expires').fill(NEXT_YEAR);
  await page.getByRole('button', { name: 'Save details' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();
  await upload('Driver licence');

  await page.getByLabel(/^Make/).fill('Toyota');
  await page.getByLabel(/^Model/).fill('Prius');
  await page.getByLabel(/^Year/).fill('2022');
  await page.getByLabel(/^Plate/).fill('TAXI77');
  await page.getByRole('button', { name: 'Add vehicle' }).click();
  await upload('Vehicle registration');
  await upload('Vehicle inspection');

  await page.getByLabel('Base ($)').fill('3');
  await page.getByLabel('Per mile ($)').fill('2.50');
  await page.getByLabel('Per minute ($)').fill('0.40');
  await page.getByLabel('Minimum fare ($)').fill('8');
  await expect(page.getByText('$21.50')).toBeVisible();
  await page.getByRole('switch', { name: /licensed to charge/ }).click();
  await fitsPhones(page, 'operator-rates');
  await page.getByRole('button', { name: 'Save rates' }).click();

  await page.getByRole('switch', { name: /background check/ }).click();
  await expect(page.getByRole('heading', { name: 'Everything’s here.' })).toBeVisible();
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page.getByRole('heading', { name: 'We’re checking your papers.' })).toBeVisible();
  clean();
});

test('an admin checks the papers and the driver goes on shift', async ({ context, browser }) => {
  const adminContext = await browser.newContext();
  const admin = await phone(adminContext, 'admin');
  await admin.goto('/admin/transport');
  await expect(admin.getByRole('heading', { name: 'Documents (5)' })).toBeVisible();
  for (let left = 4; left >= 0; left--) {
    await admin.getByRole('button', { name: 'Approve', exact: true }).first().click();
    await expect(admin.getByRole('heading', { name: /^Documents/ })).toHaveText(left ? [`Documents (${left})`] : []);
  }
  await admin.getByRole('button', { name: 'Approve operator' }).click();
  await admin.getByRole('button', { name: 'Approve driver' }).click();
  await expect(admin.getByText('Nothing waiting')).toBeVisible();
  await adminContext.close();

  // The driver finishes payout setup on Stripe's own pages.
  const page = await phone(context, 'driver');
  await api(page.request, 'driver', 'POST', '/payments/connect/onboard');
  const done = await page.request.post(`${root}/__e2e/enable-payouts/${e2e.personas.driver.userId}`);
  await stripe(page.request, 'account.updated', await done.text());

  const clean = watchErrors(page);
  await page.goto('/operator');
  await expect(page.getByRole('heading', { name: 'You’re approved.' })).toBeVisible();
  await page.getByRole('link', { name: 'Go to your driver screen' }).click();
  await expect(page.getByRole('heading', { name: 'You’re off shift' })).toBeVisible();
  await fitsPhones(page, 'drive-off');
  await page.getByRole('button', { name: 'Go on shift' }).click();
  await expect(page.getByRole('heading', { name: 'You’re on shift' })).toBeVisible();
  await fitsPhones(page, 'drive-on');
  clean();
});

test('a passenger books, rides and gets a receipt; the driver is paid', async ({ context, browser }) => {
  test.setTimeout(150_000);
  const rider = await phone(context, 'customer');
  const clean = watchErrors(rider);
  const driverContext = await browser.newContext();
  const driver = await phone(driverContext, 'driver');
  await driver.goto('/drive/taxi');

  await rider.goto('/ride');
  await rider.getByRole('button', { name: 'Use my location' }).click();
  await expect(rider.getByLabel('Pickup', { exact: true })).toHaveValue('My location');
  await choosePlace(rider, 'Drop-off', 'Vintage');
  await rider.getByRole('button', { name: /Trip options/ }).click();
  await rider.getByRole('button', { name: 'More passengers' }).click();
  await rider.getByRole('radio', { name: '+$1.00' }).click();
  await fitsPhones(rider, 'ride-options');
  await rider.getByRole('button', { name: /Trip options/ }).click();
  await rider.getByRole('button', { name: 'See fares' }).click();
  await rider.getByText('Drew Cabs').click();
  await fitsPhones(rider, 'ride-fares');

  const secret = await hold(rider, '/rides', () => rider.getByRole('button', { name: /^Request ride/ }).click());
  await expect(rider.getByRole('heading', { name: 'Confirm your card' })).toBeVisible();
  // The ride already exists by now: the card form must outlast the page's own refreshes.
  await rider.waitForTimeout(9_000);
  await rider.getByRole('button', { name: /^Pay \$/ }).click();
  await bankAllowsHold(rider.request, secret!);
  await expect(rider.getByRole('heading', { name: 'Finding a driver' })).toBeVisible();

  await expect(driver.getByText('Ride request', { exact: true })).toBeVisible();
  await fitsPhones(driver, 'drive-offer');
  await driver.getByRole('button', { name: 'Accept' }).click();
  await expect(driver.getByRole('heading', { name: 'Go to the pickup' })).toBeVisible();
  await fitsPhones(driver, 'drive-pickup');

  await expect(rider.getByRole('heading', { name: 'Driver on the way' })).toBeVisible();
  await expect(rider.getByText('TAXI77')).toBeVisible();
  await fitsPhones(rider, 'ride-coming');

  await driver.getByRole('button', { name: 'I’ve arrived' }).click();
  await expect(rider.getByRole('heading', { name: 'Driver at pickup' })).toBeVisible();
  await driver.getByRole('button', { name: 'Start trip' }).click();
  await expect(rider.getByRole('heading', { name: 'On trip' })).toBeVisible();
  await driver.getByLabel('Metered fare ($)').fill('20');
  await fitsPhones(driver, 'drive-meter');
  await driver.getByRole('button', { name: 'Complete trip' }).click();

  // $20.00 fare: 7% to the ride fund is $1.40, and the passenger's $1.00 round-up is on top.
  await expect(rider.getByRole('heading', { name: 'You’ve arrived.' })).toBeVisible();
  await expect(rider.locator('[data-line=total]')).toContainText('$21.00');
  await fitsPhones(rider, 'ride-receipt');
  await expect(driver.getByRole('heading', { name: /^You earned \$17\.\d\d$/ })).toBeVisible();
  await expect(driver.locator('[data-line=connection_fee]').first()).toContainText('−$1.40');
  await expect(driver.getByText('Set up payouts')).toHaveCount(0);
  await fitsPhones(driver, 'drive-earned');

  await rider.getByRole('button', { name: 'Book another ride' }).click();
  await rider.getByRole('button', { name: 'Receipt' }).click();
  await expect(rider.getByText('Your round-up to the ride fund')).toBeVisible();
  await driverContext.close();

  const fund = await api<{ connectionFeesCents: number; completedRides: number }>(rider.request, null, 'GET', `/impact/rides?city=${CITY}`);
  expect(fund).toMatchObject({ connectionFeesCents: 140, completedRides: 1 });
  clean();
});

test('a gift fills the fund, and ride credit then pays for a whole ride', async ({ context, browser }) => {
  test.setTimeout(120_000);
  const giver = await phone(context, 'vendor');
  await giver.goto('/ride');
  await giver.getByRole('radio', { name: '$50.00' }).click();
  const reply = giver.waitForResponse((r) => r.url().endsWith('/ride-fund/contributions'));
  await giver.getByRole('button', { name: 'Give $50.00 to the ride fund' }).click();
  const { data } = (await (await reply).json()) as { data: { clientSecret: string } };
  await giver.getByRole('button', { name: 'Pay $50.00' }).click();
  await expect(giver.getByText(/Your gift is added to the fund/)).toBeVisible();
  await stripe(giver.request, 'payment_intent.succeeded', data.clientSecret.replace(/^cs_/, ''));

  const riderContext = await browser.newContext();
  const rider = await phone(riderContext, 'customer');
  const clean = watchErrors(rider);
  await rider.goto('/ride');
  await rider.getByLabel('What applies to you').selectOption('medical_appointment');
  await rider.getByRole('button', { name: /^Claim \$40\.00/ }).click();
  await expect(rider.getByText(/You have claimed this month/)).toBeVisible();
  await choosePlace(rider, 'Pickup', 'Tenth');
  await choosePlace(rider, 'Drop-off', 'Vintage');
  await rider.getByRole('button', { name: 'See fares' }).click();
  await rider.getByRole('switch', { name: 'Use my ride credit' }).click();
  await fitsPhones(rider, 'ride-credit');
  const secret = await hold(rider, '/rides', () => rider.getByRole('button', { name: /^Request ride/ }).click());
  expect(secret).toBeNull();
  await expect(rider.getByText('The ride fund covers this whole ride. No card is needed.')).toBeVisible();

  const driverContext = await browser.newContext();
  const driver = await phone(driverContext, 'driver');
  await driver.goto('/drive/taxi');
  await expect(driver.getByText(/ride fund pays part or all/)).toBeVisible();
  await driver.getByRole('button', { name: 'Accept' }).click();
  await driver.getByRole('button', { name: 'I’ve arrived' }).click();
  await driver.getByRole('button', { name: 'Start trip' }).click();
  await driver.getByLabel('Metered fare ($)').fill('20');
  await driver.getByRole('button', { name: 'Complete trip' }).click();
  // No card was charged, so no processing: $20.00 less 7%.
  await expect(driver.getByRole('heading', { name: 'You earned $18.60' })).toBeVisible();
  await expect(rider.getByRole('heading', { name: 'You’ve arrived.' })).toBeVisible();
  await expect(rider.locator('[data-line=total]')).toContainText('$0.00');
  const fund = await api<{ freeRides: number; fundPaidForRidesCents: number }>(rider.request, null, 'GET', `/impact/rides?city=${CITY}`);
  expect(fund).toMatchObject({ freeRides: 1, fundPaidForRidesCents: 2_000 });
  clean();
  await riderContext.close();
  await driverContext.close();
});

test('a wave-down is metered; a scheduled ride can be cancelled; closing the city stops booking', async ({ context, browser }) => {
  test.setTimeout(150_000);
  const rider = await phone(context, 'vendor2', { lng: PICKUP.lng + 0.001, lat: PICKUP.lat + 0.001 });
  const clean = watchErrors(rider);
  const driverContext = await browser.newContext();
  const driver = await phone(driverContext, 'driver');
  await driver.goto('/drive/taxi');
  await expect(driver.getByRole('heading', { name: 'You’re on shift' })).toBeVisible();

  await rider.goto('/ride');
  // No pickup chosen: waving finds where you are by itself.
  const secret = await hold(rider, '/rides/hail', () => rider.getByRole('button', { name: 'Wave down a taxi' }).click());
  await rider.getByRole('button', { name: 'Pay $60.00' }).click();
  await bankAllowsHold(rider.request, secret!);
  await expect(driver.getByText('Wave-down nearby')).toBeVisible();
  await driver.getByRole('button', { name: 'Accept' }).click();
  await driver.getByRole('button', { name: 'Start trip' }).click();
  // Nobody knows the route, so the meter is the only fare.
  await expect(driver.getByRole('button', { name: 'Complete trip' })).toBeDisabled();
  await driver.getByLabel('Metered fare ($)').fill('12.50');
  await driver.getByRole('button', { name: 'Complete trip' }).click();
  await expect(rider.locator('[data-line=total]')).toContainText('$12.50');

  await rider.getByRole('button', { name: 'Book another ride' }).click();
  await choosePlace(rider, 'Pickup', 'Tenth');
  await choosePlace(rider, 'Drop-off', 'Vintage');
  await rider.getByRole('button', { name: /Trip options/ }).click();
  const later = new Date(Date.now() + 26 * 3_600_000);
  await rider.getByLabel('Schedule (optional)').fill(new Date(later.getTime() - later.getTimezoneOffset() * 60_000).toISOString().slice(0, 16));
  await rider.getByRole('button', { name: 'See fares' }).click();
  const second = await hold(rider, '/rides', () => rider.getByRole('button', { name: /^Schedule ride/ }).click());
  await rider.getByRole('button', { name: /^Pay \$/ }).click();
  await bankAllowsHold(rider.request, second!);
  await expect(rider.getByRole('heading', { name: 'Scheduled' })).toBeVisible();
  await fitsPhones(rider, 'ride-scheduled');
  await rider.getByRole('button', { name: 'Cancel this booking' }).click();
  await expect(rider.getByRole('heading', { name: 'Scheduled' })).toHaveCount(0);

  await driver.getByRole('button', { name: 'End shift' }).click();
  await expect(driver.getByRole('heading', { name: 'You’re off shift' })).toBeVisible();
  await driverContext.close();

  const adminContext = await browser.newContext();
  const admin = await phone(adminContext, 'admin');
  await admin.goto('/admin/transport');
  await admin.getByRole('button', { name: 'Close rides in Modesto' }).click();
  await admin.getByRole('button', { name: 'Yes, close rides' }).click();
  await expect(admin.getByText('Rides are closed')).toBeVisible();
  await adminContext.close();
  await rider.goto('/ride');
  await expect(rider.getByRole('heading', { name: 'Rides aren’t open here yet.' })).toBeVisible();
  clean();
});
