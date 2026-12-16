import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';
import { choose } from '../choose';

const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const ready = (page: Page) => page.locator('.playground:not([inert])').first().waitFor();

test('opens operation, tag and schema previews directly from pointers', async ({
  page,
  context,
  request,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/reference/list-users');
  await ready(page);
  await page.getByRole('link', { name: 'View in OpenAPI' }).click();
  const title = page.locator('.previewResult h2');
  await expect(title).toHaveText('List users');
  await expect(page.locator('.specList,.explorerMode,.definition')).toHaveCount(0);
  await page.locator('.previewKinds').getByRole('link', { name: 'Tags' }).click();
  await expect(title).toHaveText('Users');
  await expect(page.locator('.previewRoutes')).toContainText('/v1/users');
  await page.goto('/specification#/components/schemas/User');
  await expect(title).toHaveText('User');
  const source = await (await request.get('/openapi.json')).json();
  await button(page, 'Copy JSON').click();
  await expect
    .poll(() => clipboard(page))
    .toBe(JSON.stringify(source.components.schemas.User, null, 2));
});

test('SDK install, authored examples and generated request snippets are independently copyable', async ({
  page,
  request,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const source = await (await request.get('/openapi.json')).json();
  await page.goto('/sdks');
  await button(page, 'Copy installation command for openapi-fetch').click();
  await expect.poll(() => clipboard(page)).toBe(source['x-sdks'][0].install);
  await page.locator('#sample-list-users a').click();
  await ready(page);
  await page.locator('.request').getByLabel('limit').fill('7');
  await page.getByRole('tab', { name: 'Code', exact: true }).click();
  await choose(page.getByLabel('Code example'), /^TypeScript/);
  await expect(page.locator('.snippet pre')).toContainText('limit: 2');
  await button(page, 'Copy code').click();
  await expect
    .poll(() => clipboard(page))
    .toBe(source.paths['/v1/users'].get['x-codeSamples'][0].source);
  await choose(page.getByLabel('Code example'), 'Current request');
  await expect(page.locator('.snippet pre')).toContainText('limit=7');
  await expect(page.locator('select')).toHaveCount(0);
});

test('finds MCP tools, inspects inputs and links to the mapped operation without contacting the server', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const attempts: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.endsWith('/sandbox/v1/mcp')) attempts.push(request.url());
  });
  await page.goto('/reference');
  await page.keyboard.press('Control+k');
  await page.getByRole('dialog').getByRole('searchbox').fill('summarize-profile');
  await page.locator('.results a[href="/mcp"]').click();
  await expect(page.locator('h1')).toHaveText('MCP reference');
  await button(page, 'Copy server URL').click();
  await expect.poll(() => clipboard(page)).toBe(new URL('/sandbox/v1/mcp', page.url()).href);
  await page.getByText('Input schema', { exact: true }).click();
  await button(page, 'Copy Input schema').click();
  await expect.poll(() => clipboard(page)).toMatch(/"user_id"/);
  await expect(page.locator('#resources')).toContainText('workspace://users');
  await expect(page.locator('#prompts')).toContainText('The member to look up.');
  await page.locator('#tools .docsLink').click();
  await expect(page).toHaveURL(/\/reference\/get-user$/);
  expect(attempts).toEqual([]);
});

test('only exposes declared resources across versions and translates their menus and links', async ({
  page,
  request,
}) => {
  await page.goto('/mcp');
  await choose(page.getByRole('combobox', { name: 'Language' }), /^हि/);
  await expect(page).toHaveURL(/\/hi\/v1\/mcp$/);
  await expect(page.locator('h1')).toHaveText('MCP संदर्भ');
  await expect(page.locator('#tools h3')).toHaveText('उपयोगकर्ता खोजें');
  await expect(page.locator('#tools .docsLink')).toHaveAttribute(
    'href',
    '/hi/v1/reference/get-user'
  );
  await choose(page.getByRole('combobox', { name: 'API संस्करण' }), /^v2\.0/);
  await expect(page).toHaveURL(/\/hi\/v2\/mcp$/);
  await expect(page.locator('#tools .docsLink')).toHaveAttribute(
    'href',
    '/hi/v2/reference/get-user'
  );
  await page.goto('/hi/v2/reference');
  await expect(page.locator('.resourceLinks a')).toHaveText([
    'WebSocket संदर्भ',
    'MCP संदर्भ',
    'SDK संदर्भ',
  ]);
  await expect(page.locator('.referenceIndex .specOrigin')).toHaveAttribute(
    'href',
    '/hi/v2/specification'
  );
  expect((await request.get('/en/v2/specification')).status()).toBe(200);
  for (const resource of ['mcp', 'sdks', 'websockets']) {
    await expect(page.locator('.resourceLinks a[href="/hi/v2/' + resource + '"]')).toHaveCount(1);
    expect((await request.get('/en/v2/' + resource)).status()).toBe(200);
  }
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/hi/v1/sdks');
  expect(sitemap).toContain('/en/v2/mcp');
  expect(sitemap).toContain('/hi/v2/websockets');
  const index = await (await request.get('/hi/v1/search.json')).json();
  expect(index['/hi/v1/sdks']).toContain('openapi-fetch');
  expect(index['/hi/v1/sdks']).toContain('SDKs');
  expect(index['/hi/v1/websockets']).toContain('WebSockets');
  expect(index['/hi/v1/reference/websockets/workspace']).toContain('websockets');
  expect(index['/hi/v1/mcp']).toContain('उपयोगकर्ता खोजें');
  await page.goto('/hi/v1/reference/list-users');
  await expect(page.locator('.operationDocs a[href="/hi/v1/guides/pagination"]')).toHaveText(
    'पेजिनेशन गाइड'
  );
});

test('new resource pages remain accessible on mobile and in dark mode', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 790 });
  await page.goto('/specification');
  await button(page, 'Switch theme').click();
  for (const path of ['/specification', '/sdks', '/hi/v1/mcp', '/hi/v2/websockets']) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(page.locator('select')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      360
    );
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
});
