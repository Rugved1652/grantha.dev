import { choose } from '../choose';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const send = async (page: Page, status: string) => {
  await button(page, 'Send request').click();
  await expect(page.locator('.resultTabs')).toBeVisible();
  await expect(page.locator('.resultStats .status')).toHaveText(status);
};

test.beforeEach(async ({ request }) => {
  const response = await request.get('/openapi.json');
  expect(response.ok()).toBe(true);
  const spec = await response.json();
  expect(spec.info.title).toBe('Grantha.dev API');
  expect(spec.servers[0].url).toBe('/sandbox');
});

test('shows examples before sending and real body, headers and timing after a request', async ({
  page,
}) => {
  await page.goto('/reference/list-users');
  await expect(page.getByRole('heading', { name: 'List users' })).toBeVisible();
  await expect(page.locator('.example')).toBeVisible();
  await choose(page.getByLabel('Response example'), '400 Bad Request');
  await expect(page.locator('.response pre')).toContainText('Invalid request.');
  await page.locator('.request').getByLabel('limit').fill('1');
  await choose(page.getByRole('combobox', { name: 'status', exact: true }), 'active');
  await send(page, '200 OK');
  await expect(page.locator('.example')).toHaveCount(0);
  await expect(page.locator('.resultStats')).toContainText(/\d+(\.\d+)? (ms|s)/);
  await expect(page.locator('.resultStats')).toContainText(/\d+ B/);
  const body = JSON.parse(await page.locator('.response pre').innerText());
  expect(body.data).toHaveLength(1);
  expect(body.data[0].status).toBe('active');
  await page.getByRole('tab', { name: 'Headers', exact: true }).click();
  await expect(page.locator('.response .headerPairs')).toContainText('application/json');
  await page.locator('.request').getByLabel('cursor').fill(body.next_cursor);
  await send(page, '200 OK');
  expect(JSON.parse(await page.locator('.response pre').innerText()).data[0].id).not.toBe(
    body.data[0].id
  );
  await page.getByRole('tab', { name: 'Timing', exact: true }).click();
  await expect(page.locator('.timings')).toContainText('Average of last 2');
  await expect(page.locator('.timings')).toContainText('Time to headers');
  await button(page, 'Reset request').click();
  await expect(page.locator('.request').getByLabel('limit')).toHaveValue('10');
  await expect(page.locator('.example')).toBeVisible();
});

test('renders response properties and request code and supports clipboard actions', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/reference/list-users');
  const response = page.locator('.responseDoc').first();
  await expect(response).toHaveAttribute('open', '');
  await response.locator('> summary').click();
  await expect(response).not.toHaveAttribute('open', '');
  await response.locator('> summary').click();
  await response.getByText('Properties', { exact: true }).click();
  const nestedField = response.getByRole('button', { name: 'Copy field data.created_at' });
  await expect(nestedField).toBeVisible();
  await response.getByRole('button', { name: 'JSON', exact: true }).click();
  await expect(nestedField).toBeHidden();
  await response.getByRole('button', { name: 'Fields', exact: true }).click();
  await expect(nestedField).toBeVisible();
  await button(page, 'Copy page as Markdown').click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain('## Query parameters');
  await page.locator('.request').getByLabel('limit').fill('4');
  await page.getByRole('tab', { name: 'Code', exact: true }).click();
  await expect(page.locator('.snippet pre')).toContainText('/sandbox/v1/users?limit=4');
  await button(page, 'Python').click();
  await expect(page.locator('.snippet pre')).toContainText('import requests');
  await button(page, 'JavaScript').click();
  await button(page, 'Copy code').click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain('await fetch');
  await page.getByRole('tab', { name: 'Playground', exact: true }).click();
  await button(page, 'Expand playground').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('.request').getByLabel('limit')).toHaveValue('4');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('guides, keyboard search, theme persistence and OpenAPI download', async ({ page }) => {
  await page.goto('/reference');
  await page.getByRole('link', { name: 'Guides', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Send your first request' })).toBeVisible();
  await send(page, '200 OK');
  await button(page, 'Switch theme').click();
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.keyboard.press('Control+k');
  await page.getByRole('searchbox').fill('PATCH users');
  await page.getByRole('searchbox').press('Enter');
  await expect(page).toHaveURL(/reference\/update-user/);
  await expect(page.getByRole('heading', { name: 'Update a user' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'OpenAPI', exact: true }).click();
  expect((await download).suggestedFilename()).toBe('openapi.json');
});

test('sends JSON, explains invalid input, and returns API errors', async ({ page }) => {
  await page.goto('/reference/create-user');
  const editor = page.getByLabel('Request body');
  await editor.fill('{');
  await button(page, 'Send request').click();
  await expect(page.getByRole('alert').filter({ hasText: 'valid JSON' })).toBeVisible();
  await editor.fill('{}');
  await send(page, '400 Bad Request');
  await expect(page.locator('.response pre')).toContainText('name is required');
  await editor.fill(JSON.stringify({ name: 'Robin Park', email: 'robin@example.com' }));
  await send(page, '201 Created');
  await expect(page.locator('.response pre')).toContainText('Robin Park');
  await page.goto('/reference/get-user');
  await page.locator('.request').getByLabel('user_id').fill('missing');
  await send(page, '404 Not Found');
  await page.goto('/reference/delete-user');
  await send(page, '204 No Content');
  await expect(page.locator('.response')).toContainText('Empty response');
});

test('handles auth failure, success and redaction', async ({ page }) => {
  await page.goto('/reference/list-webhooks');
  const token = page.getByLabel('bearerAuth', { exact: true });
  await token.fill('wrong');
  await send(page, '401 Unauthorized');
  await token.fill('grantha_demo');
  await send(page, '200 OK');
  await expect(page.locator('.response pre')).toContainText('wh_01');
  await page.getByRole('tab', { name: 'Code', exact: true }).click();
  await expect(page.locator('.snippet pre')).not.toContainText('grantha_demo');
  await expect(page.locator('.snippet pre')).toContainText('Bearer <token>');
  await button(page, 'Reset request').click();
  await expect(token).toHaveValue('');
});

test('cancels a slow call and recovers from a connection error', async ({ page }) => {
  await page.goto('/reference/list-users');
  await page.route(
    '**/sandbox/**',
    async (route) => {
      await button(page, 'Cancel request').click();
      await route.abort();
    },
    { times: 1 }
  );
  await button(page, 'Send request').click();
  await expect(page.locator('.feedback')).toContainText('canceled');
  await page.route('**/sandbox/**', (route) => route.abort(), { times: 1 });
  await button(page, 'Send request').click();
  await expect(page.locator('.feedback')).toContainText('CORS');
  await send(page, '200 OK');
});

test('leads from the Grantha introduction to the usage guide and keeps details reachable', async ({
  page,
  request,
}) => {
  await page.goto('/');
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Documentation' })
    .click();
  await expect(page).toHaveURL(/\/guides\/introduction$/);
  const sidebar = page.locator('.sidebar');
  const primary = sidebar.locator('a[href^="/guides/"]');
  await expect(primary).toHaveText(['Introduction', 'Usage guide']);
  await expect(sidebar.getByRole('heading', { name: 'Example guides' })).toHaveCount(0);
  await expect(page.locator('.guide h1')).toHaveText('Introduction');
  await expect(page.locator('.guide .prose')).toContainText(
    'Grantha is an open-source Next.js framework'
  );
  await expect(page.locator('.guide .prose a[href="/specification"]')).toBeVisible();
  await page.locator('.guide .request').getByLabel('limit').fill('2');
  await send(page, '200 OK');
  expect(JSON.parse(await page.locator('.guide .response pre').innerText()).data).toHaveLength(2);
  await page.locator('.guide .pager a[rel="next"]').click();
  await expect(page).toHaveURL(/\/guides\/quickstart$/);
  await expect(page.locator('.guide h1')).toHaveText('Usage guide');
  await expect(page.locator('.guide .pager a[rel="prev"]')).toHaveText(/Introduction/);
  await expect(page.locator('.guide')).toContainText('npm run create -- ../my-docs');
  await page.getByRole('tab', { name: 'npm', exact: true }).click();
  await expect(page.getByRole('tabpanel')).toContainText('npx create-grantha@latest');
  await page.locator('.guide .prose a[href="/guides/openapi"]').click();
  await expect(page.locator('.guide h1')).toHaveText('Connect OpenAPI');
  await expect(primary).toHaveText(['Introduction', 'Usage guide']);
  await expect(sidebar.locator('a[aria-current="location"]')).toHaveText('Usage guide');
  await expect(page.locator('.guide .trail a')).toHaveAttribute('href', '/guides/quickstart');
  const search = await (await request.get('/search.json')).json();
  expect(search['/guides/openapi']).toContain('operationId');
  expect(search['/guides/authentication']).toContain('bearer');
  await page.goto('/guides');
  await expect(page.locator('.guide h1')).toHaveText('Introduction');
  await expect(sidebar.locator('a[aria-current="page"]')).toHaveText('Introduction');
});

test('phone layout navigates, expands groups, and has no page overflow', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/guides/quickstart');
  await button(page, 'Open navigation').click();
  await expect(page.locator('.drawer a[href="/examples"]')).toHaveCount(0);
  await expect(page.locator('.drawer .docsNav a[href^="/guides/"]')).toHaveText([
    'Introduction',
    'Usage guide',
  ]);
  await button(page, 'Teams').click();
  await page.getByRole('link', { name: /List teams/ }).click();
  await expect(page).toHaveURL(/list-teams/);
  await page.getByText('Try this endpoint').click();
  await send(page, '200 OK');
  await expect(page.locator('.response pre')).toContainText('Engineering');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('searches full guide text and schema fields, then selects a named OpenAPI example', async ({
  page,
}) => {
  await page.goto('/reference/list-users');
  await page.locator('.playground:not([inert])').waitFor();
  await page.getByRole('button', { name: /Search docs/ }).click();
  await page.getByRole('searchbox').fill('disposable');
  await page
    .getByRole('dialog')
    .getByRole('link', { name: /^Authentication\b/ })
    .click();
  await expect(page.getByRole('navigation', { name: 'On this page' })).toContainText(
    'Choose credentials'
  );
  await page.keyboard.press('Control+k');
  await page.getByRole('searchbox').fill('created_at');
  await expect(page.getByRole('dialog')).toContainText('List users');
  await page.getByRole('searchbox').fill('PATCH users');
  await page.getByRole('searchbox').press('Enter');
  await choose(page.getByLabel('Request example'), 'Deactivate account');
  await expect(page.locator('textarea')).toHaveValue(/inactive/);
  await send(page, '200 OK');
  await expect(page.locator('.response pre')).toContainText('inactive');
});

test('automated accessibility checks on the light reference and dark MDX guide', async ({
  page,
}) => {
  await page.goto('/reference/list-users');
  await page.locator('.playground:not([inert])').waitFor();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await button(page, 'Switch theme').click();
  await page.getByRole('link', { name: 'Guides', exact: true }).click();
  await expect(page.getByText('Send your first request', { exact: true }).first()).toBeVisible();
  await page.locator('.playground:not([inert])').waitFor();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
