import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';
import { choose } from '../choose';

const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const ready = (page: Page) => page.locator('.playground:not([inert])').first().waitFor();

test('follows operation and schema pointers in the explorer, filters and copies intact definitions', async ({
  page,
  context,
  request,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/reference/list-users');
  await ready(page);
  await page.getByRole('link', { name: 'View in OpenAPI' }).click();
  await expect(page.locator('.definition h2')).toHaveText('/v1/users');
  await page.locator('.relatedDefinitions a').filter({ hasText: '/schemas/User' }).click();
  await expect(page.locator('.definition h2')).toHaveText('User');
  await expect(page.locator('.definition h2')).toBeInViewport();
  const selected = page.locator('.specList [aria-current]');
  await expect(selected).toHaveText('User');
  await expect(selected).toBeInViewport({ ratio: 1 });
  await button(page, 'Copy JSON Pointer').click();
  await expect.poll(() => clipboard(page)).toBe('#/components/schemas/User');
  const source = await (await request.get('/openapi.json')).json();
  await button(page, 'Copy JSON').click();
  await expect
    .poll(() => clipboard(page))
    .toBe(JSON.stringify(source.components.schemas.User, null, 2));
  await page.reload();
  await expect(page.locator('.definition h2')).toHaveText('User');
  await expect(selected).toBeInViewport({ ratio: 1 });
  await choose(page.getByLabel('Specification section'), 'components.schemas');
  const search = page.getByRole('searchbox', { name: 'Search specification' });
  await search.fill('invited');
  await expect(page.locator('.specList .specGroup a').filter({ hasText: 'Status' })).toBeVisible();
  await search.fill('unknown-keyword');
  await expect(page.getByText('No definitions found.')).toBeVisible();
  await button(page, 'Clear filters').click();
  await page.getByRole('link', { name: 'Full document' }).click();
  await expect(page.locator('.definition h2')).toHaveText('Full document');
  await button(page, 'Copy JSON').click();
  await expect.poll(() => clipboard(page)).toBe(JSON.stringify(source, null, 2));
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
  for (const resource of ['mcp', 'sdks', 'specification', 'websockets']) {
    await expect(page.locator('.resourceLinks a[href="/hi/v2/' + resource + '"]')).toHaveCount(1);
    expect((await request.get('/en/v2/' + resource)).status()).toBe(200);
  }
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/hi/v1/sdks');
  expect(sitemap).toContain('/en/v2/mcp');
  expect(sitemap).toContain('/hi/v2/websockets');
  const index = await (await request.get('/hi/v1/search.json')).json();
  expect(index['/hi/v1/sdks']).toContain('openapi-fetch');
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
