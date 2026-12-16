import { choose } from '../choose';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';
import { site } from '@/grantha.config';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const ready = (page: Page) => page.locator('.playground:not([inert])').waitFor();
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

test('moves the live endpoint across versions and languages with a fresh draft and accurate cURL', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/reference/list-users');
  await ready(page);
  const version = page.getByRole('combobox', { name: 'API version' });
  await expect(version).toHaveText('v1.0');
  const limit = page.locator('.request').getByLabel('limit');
  await limit.fill('7');
  await choose(version, /^v2\.0/);
  await expect(page).toHaveURL(/\/en\/v2\/reference\/list-users$/);
  await ready(page);
  await expect(limit).toHaveValue('2');
  await expect(page.locator('.versionNotice')).toContainText('preview');
  await expect(page.locator('.manual a[href="/en/v2/guides/changelog"]')).toBeVisible();
  await choose(page.getByRole('combobox', { name: 'Language' }), /^हि/);
  await expect(page).toHaveURL(/\/hi\/v2\/reference\/list-users$/);
  await ready(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await expect(page.locator('h1')).toHaveText('उपयोगकर्ताओं की सूची');
  await expect(page.locator('.top .download')).toHaveAttribute('href', '/hi/v2/openapi.json');
  await expect(page.locator('.sidebar a[aria-current]')).toHaveAttribute(
    'href',
    '/hi/v2/reference/list-users'
  );
  await button(page, 'cURL कॉपी करें').click();
  expect(await clipboard(page)).toContain('/sandbox/v2/users?limit=2');
  const response = page.waitForResponse('**/sandbox/v2/users?limit=2');
  await button(page, 'अनुरोध भेजें').click();
  expect((await response).status()).toBe(200);
  await expect(page.locator('.resultStats .status')).toHaveText('200 OK');
  const result = JSON.parse(await page.locator('.response pre').innerText());
  expect(result.total).toBe(12);
  expect(result.data).toHaveLength(2);
  await button(page, 'पेज कॉपी करें (Markdown)').click();
  expect(await clipboard(page)).toContain('## क्वेरी पैरामीटर');
  await page.locator('.versionNotice a').click();
  await expect(page).toHaveURL(/\/hi\/v1\/reference\/list-users$/);
  await expect(page.locator('.versionNotice')).toHaveCount(0);
  await expect(page.locator('.response .example')).toBeVisible();
  await expect(page.locator('.resultStats').getByRole('button')).toHaveCount(0);
  await expect(page.locator('.response pre')).not.toContainText('"total"');
});

test('keeps local credentials out of other versions and languages', async ({ page }) => {
  await page.goto('/reference/list-webhooks');
  await ready(page);
  await button(page, 'Authorize').click();
  await page.getByRole('dialog').getByLabel('bearerAuth', { exact: true }).fill('grantha_demo');
  await button(page, 'Apply').click();
  const key = page.locator('.request').getByLabel('bearerAuth', { exact: true });
  await expect(key).toHaveValue('grantha_demo');
  await choose(page.getByRole('combobox', { name: 'API version' }), /^v2\.0/);
  await expect(page).toHaveURL(/\/en\/v2\/reference\/list-webhooks$/);
  await ready(page);
  await expect(key).toHaveValue('');
  await key.fill('draft');
  await choose(page.getByRole('combobox', { name: 'Language' }), /^हि/);
  await expect(page).toHaveURL(/\/hi\/v2\/reference\/list-webhooks$/);
  await ready(page);
  await expect(key).toHaveValue('');
  await expect(page.locator('.sharedAuth')).toHaveCount(0);
});

test('scopes MDX and search, preserves sidebar icons, and falls back for missing pages', async ({
  page,
}) => {
  await page.goto('/hi/v2/guides/introduction');
  await ready(page);
  await expect(page.locator('.sidebar a[aria-current] .lucide-book-open')).toBeVisible();
  await expect(page.locator('.sidebar a[href^="/hi/v2/guides/"]')).toHaveText([
    'परिचय',
    'उपयोग गाइड',
  ]);
  await expect(page.locator('.guide .pager a[rel="next"]')).toHaveAttribute(
    'href',
    '/hi/v2/guides/quickstart'
  );
  await expect(page.locator('.sidebar .group .lucide-users')).toBeVisible();
  await expect(page.locator('.guide .prose a[href="/hi/v2/openapi.json"]')).toBeVisible();
  await expect(page.locator('.guide .embedded a')).toHaveAttribute(
    'href',
    '/hi/v2/reference/list-users'
  );
  const response = page.waitForResponse('**/hi/v2/search.json');
  await page.keyboard.press('Control+k');
  expect((await response).ok()).toBe(true);
  await page.getByRole('searchbox').fill('कार्यक्षेत्र का उपयोग');
  await page.locator('.results a[href="/hi/v2/reference/get-usage"]').click();
  await expect(page.locator('h1')).toHaveText('कार्यक्षेत्र का उपयोग देखें');
  await choose(page.getByRole('combobox', { name: 'API संस्करण' }), /^v1\.0/);
  await expect(page).toHaveURL(/\/hi\/v1\/reference$/);
  await expect(page.locator('.indexRow')).toHaveCount(13);
  await page.goto('/en/v2/guides/changelog');
  await ready(page);
  await choose(page.getByRole('combobox', { name: 'API version' }), /^v1\.0/);
  await expect(page).toHaveURL(/\/en\/v1\/guides$/);
  await expect(page.locator('.guide h1')).toHaveText('Introduction');
  await expect(page.locator('a[href$="/guides/changelog"]')).toHaveCount(0);
});

test('scopes published specs, metadata, search results, 404s and social cards', async ({
  request,
}) => {
  const data = await (await request.get('/hi/v2/openapi.json')).json();
  expect(data.info.version).toBe('2.0.0-beta');
  expect(data.paths['/v2/users'].get.summary).toBe('उपयोगकर्ताओं की सूची');
  expect(data.paths['/v2/users'].get.operationId).toBe('listUsers');
  expect(data.paths['/v2/users'].get.parameters[0].description).toContain('पेज');
  expect(data.paths['/v1/users']).toBeUndefined();
  const index = await (await request.get('/hi/v2/search.json')).json();
  expect(Object.keys(index).every((url) => url.startsWith('/hi/v2/'))).toBe(true);
  expect(index['/hi/v2/reference/list-users']).toContain('कुल');
  expect(index['/hi/v2/guides/localization']).toContain('भाषा');
  expect(index['/hi/v2/guides/hi/introduction']).toBeUndefined();
  for (const path of [
    '/xx/v2/reference',
    '/hi/v3/guides',
    '/hi/v3/openapi.json',
    '/hi/v1/guides/changelog',
    '/hi/v2/reference/list-teams',
    '/hi/v1/examples',
  ])
    expect((await request.get(path)).status(), path).toBe(404);
  const map = await (await request.get('/sitemap.xml')).text();
  expect(map).toContain('/hi/v2/guides/changelog');
  expect(map).not.toContain('/hi/v1/guides/changelog');
  expect(map).not.toContain('/en/v1/reference/list-users');
  const html = await (await request.get('/hi/v2/reference/list-users')).text();
  expect(html).toContain('rel="canonical" href="' + site.origin + '/hi/v2/reference/list-users"');
  expect(html).toContain('hrefLang="en" href="' + site.origin + '/en/v2/reference/list-users"');
  expect(html).toContain('property="og:image" content="' + site.origin + '/opengraph-image"');
  expect(html).not.toContain('examples/grantha-v2.yaml');
  const image = await request.get('/opengraph-image');
  expect(image.ok()).toBe(true);
  expect(image.headers()['content-type']).toContain('image/png');
});

test('supports keyboard and mobile switching, translated validation and accessible controls', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/reference/create-user');
  await ready(page);
  await button(page, 'Open navigation').click();
  const drawer = page.getByRole('dialog');
  const locale = drawer.getByRole('combobox', { name: 'Language' });
  await locale.focus();
  await locale.press('ArrowDown');
  await expect(drawer.getByRole('listbox')).toBeVisible();
  await locale.press('Enter');
  await expect(page).toHaveURL(/\/hi\/v1\/reference\/create-user$/);
  await ready(page);
  await button(page, 'मेनू खोलें').click();
  await choose(drawer.getByRole('combobox', { name: 'API संस्करण' }), /^v2\.0/);
  await expect(page).toHaveURL(/\/hi\/v2\/reference\/create-user$/);
  await ready(page);
  await page.getByLabel('अनुरोध की बॉडी', { exact: true }).fill('{\n  "name":\n}');
  await expect(page.locator('.payloadState')).toContainText('पंक्ति 3');
  await expect(button(page, 'cURL कॉपी करें')).toBeDisabled();
  await button(page, 'थीम बदलें').click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  for (const width of [320, 390, 800, 1041, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.goto('/hi/v2/guides/localization');
  await expect(page.locator('h1')).toHaveText('भाषाएँ');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
