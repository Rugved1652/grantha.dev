import { choose } from '../choose';
import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { site, productPages } from '../../grantha.config';
import { openInbox } from '../../website/inbox/database';

const api = '/api/requests';
const database = process.env.GRANTHA_TEST_DATABASE_URL;
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const submit = async (page: Page, label: string) => {
  const pending = page.waitForResponse((response) => new URL(response.url()).pathname === api);
  await button(page, label).click();
  const response = await pending;
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ ok: true });
};
const uniqueAddress = () => 'grantha-' + randomUUID() + '@example.com';

test('publishes working pricing, services, feedback, privacy and docs links', async ({
  page,
  request,
}) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await nav.getByRole('link', { name: 'Pricing' }).click();
  await expect(page).toHaveURL(/\/pricing$/);
  await expect(nav.getByRole('link', { name: 'Pricing' })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.planCard strong')).toHaveText(['$0', '$19', '$49']);
  await expect(page.locator('.planFootnote')).toContainText('proposed');
  await button(page, 'Can I use Grantha for commercial projects?').click();
  await expect(page.locator('.planQuestions')).toContainText('MIT license');
  await page.getByRole('link', { name: 'Get started free' }).click();
  await expect(page).toHaveURL(/\/guides\/quickstart$/);
  await page.getByRole('link', { name: 'Give feedback' }).click();
  await expect(page).toHaveURL(/\/feedback$/);
  if (site.repository) {
    await expect(page.getByRole('link', { name: 'Open a public issue on GitHub' })).toHaveAttribute(
      'href',
      site.repository + '/issues/new/choose'
    );
  }
  await page.getByRole('link', { name: /Need help migrating/ }).click();
  await expect(page.locator('#services')).toBeInViewport();
  await page.locator('footer').getByRole('link', { name: 'Privacy' }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await page.getByRole('link', { name: 'How it works' }).click();
  await expect(page.locator('#how-it-works')).toBeInViewport();
  await page.getByRole('link', { name: 'join the Cloud waitlist' }).click();
  await expect(button(page, 'Join Cloud waitlist')).toBeInViewport();
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const path of Object.values(productPages)) {
    expect(sitemap).toContain(site.origin + path);
    const html = await (await request.get(path)).text();
    expect(html).toContain('rel="canonical" href="' + site.origin + path + '"');
    expect(html).not.toContain('GRANTHA_DATABASE_URL');
  }
  expect(sitemap).not.toContain(api);
});

test('keeps the pricing grid, services and FAQ distinct at phone and desktop widths', async ({
  page,
}) => {
  await page.goto('/pricing');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1440, 1101, 1024, 941, 921, 800, 540, 390, 320]) {
    await page.setViewportSize({ width, height: 760 });
    const layout = await page.evaluate(() => {
      const rows = Array.from(
        document.querySelectorAll('.pricingIntro, .services, .planFaq, footer')
      ).map((element) => element.getBoundingClientRect());
      return {
        distinct:
          rows.length === 4 && rows.every((row, i) => !i || row.top >= rows[i - 1].bottom - 1),
        overflow: Array.from(
          document.querySelectorAll('html, .product, .planCard, header>div, .serviceRows')
        )
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => el.className),
      };
    });
    expect(layout, 'Check the layout at ' + width + 'px').toEqual({ distinct: true, overflow: [] });
  }
  await button(page, 'Switch theme').click();
  const enterprise = button(page, 'Contact us');
  await enterprise.click();
  await expect(page.getByLabel('Service', { exact: true })).toHaveText(/^Enterprise/);
  await expect(page.getByRole('dialog')).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(enterprise).toBeFocused();
  await page.getByRole('link', { name: 'Back to top' }).click();
  await button(page, 'Main menu').click();
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Pricing' })
  ).toBeVisible();
});

test('keeps forms accessible in both themes and shows field errors before sending', async ({
  page,
}) => {
  await page.goto('/pricing');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await button(page, 'Join Cloud waitlist').click();
  await button(page, 'Join the waitlist').click();
  await expect(page.locator('.interestForm').getByRole('alert')).toHaveText(
    'Enter a valid email address.'
  );
  await expect(page.getByLabel('Email address')).toBeFocused();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');
  await button(page, 'Switch theme').click();
  await page.setViewportSize({ width: 360, height: 740 });
  await page.getByRole('button', { name: 'Get a quote' }).first().click();
  await button(page, 'Request a quote').click();
  await expect(page.locator('.interestForm').getByRole('alert')).toHaveCount(2);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');
  await page.goto('/feedback');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.goto('/privacy');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('protects the inbox against reads and unwanted posts', async ({ request, baseURL }) => {
  expect((await request.get(api)).status()).toBe(405);
  const data = { kind: 'waitlist', topic: 'cloud', email: uniqueAddress(), message: '' };
  for (const origin of ['null', 'https://unrelated.example.com']) {
    expect((await request.post(api, { headers: { origin }, data })).status()).toBe(403);
  }
  const headers = { origin: baseURL! };
  expect((await request.post(api, { headers, data: { ...data, website: 'spam' } })).status()).toBe(
    400
  );
  expect((await request.post(api, { headers, data: { ...data, email: 'bad' } })).status()).toBe(
    400
  );
  expect(
    (await request.post(api, { headers, data: { ...data, message: 'z'.repeat(13000) } })).status()
  ).toBe(413);
  if (!database) expect((await request.post(api, { headers, data })).status()).toBe(503);
  for (const path of [
    '/PUBLISHING.md',
    '/.grantha/inbox.sqlite',
    '/.env.local',
    '/grantha-starter.zip',
  ]) {
    expect((await request.get(path)).status()).toBe(404);
  }
});

test('preserves entries on failure and never treats an unavailable inbox as success', async ({
  page,
}) => {
  await page.goto('/pricing');
  await button(page, 'Join Pro waitlist').click();
  const email = page.getByLabel('Email address');
  await email.fill('private@example.com');
  for (const [status, message] of [
    [503, 'unavailable'],
    [429, '10 minutes'],
    [200, 'confirm'],
  ] as const) {
    await page.route(api, (route) => route.fulfill({ status, json: { ok: false } }), { times: 1 });
    await button(page, 'Join the waitlist').click();
    await expect(page.locator('.interestForm').getByRole('alert')).toContainText(message);
    await expect(email).toHaveValue('private@example.com');
    await expect(page.getByRole('dialog').getByRole('status')).toHaveCount(0);
  }
  await page.keyboard.press('Escape');
  await button(page, 'Join Pro waitlist').click();
  await expect(email).toHaveValue('');
});

test('completes opt-in, services, anonymous feedback and removal requests', async ({ page }) => {
  // The release workflow supplies an isolated PostgreSQL service. A checkout
  // without PostgreSQL still exercises the UI and tests the default 503 above.
  if (!database) await page.route(api, (route) => route.fulfill({ json: { ok: true } }));
  const email = uniqueAddress();
  const note = 'Demo migration ' + randomUUID();
  await page.goto('/pricing');
  for (const plan of ['Cloud', 'Cloud', 'Pro']) {
    await button(page, 'Join ' + plan + ' waitlist').click();
    await page.getByLabel('Email address').fill(email);
    await submit(page, 'Join the waitlist');
    await expect(page.getByRole('status')).toContainText('You’re on the waitlist.');
    await page.keyboard.press('Escape');
  }
  await page.getByRole('button', { name: 'Get a quote' }).nth(1).click();
  await expect(page.getByLabel('Service', { exact: true })).toHaveText(/^Docs migration/);
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Tell us about your project').fill(note);
  await submit(page, 'Request a quote');
  await expect(page.getByRole('status')).toContainText('Request received.');
  await page.keyboard.press('Escape');
  await page.goto('/feedback');
  await choose(page.getByLabel('Topic'), 'Feature idea');
  await page.getByLabel('Message', { exact: true }).fill(note);
  await submit(page, 'Send feedback');
  await expect(page.getByRole('status')).toContainText('Thanks for helping');
  await page.goto('/privacy');
  await button(page, 'Request removal').click();
  await expect(page.getByLabel('Topic')).toHaveText('Remove my data or leave the waitlist');
  await page.getByLabel('Message', { exact: true }).fill('Please remove me.');
  await button(page, 'Send data request').click();
  await expect(page.locator('.interestForm').getByRole('alert')).toContainText('address');
  await page.getByLabel('Email address').fill(email);
  await submit(page, 'Send data request');
  await expect(page.getByRole('status')).toContainText('Data request received.');
  if (database) {
    const db = await openInbox({ NODE_ENV: 'test', GRANTHA_DATABASE_URL: database });
    try {
      const rows = await db.sql`SELECT topic,email FROM grantha_inbox
        WHERE email = ${email} OR message = ${note} ORDER BY topic`;
      expect(rows.map(({ topic, email }) => [topic, email])).toEqual([
        ['cloud', email],
        ['idea', ''],
        ['migration', email],
        ['privacy', email],
        ['pro', email],
      ]);
    } finally {
      await db.close();
    }
  }
});
