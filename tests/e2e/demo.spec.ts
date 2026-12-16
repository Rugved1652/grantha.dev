import { readFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { choose } from '../choose';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const noOverflow = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()?.width
  );
};

test('shows the full tour and sends a webhook from the mobile landing page', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read']);
  await page.setViewportSize({ width: 320, height: 825 });
  await page.goto('/');
  const links = page.locator('.demoLinks a');
  await expect(links).toHaveCount(6);
  expect(await links.evaluateAll((items) => items.map((a) => a.getAttribute('href')))).toEqual([
    '/reference/test-webhook',
    '/websockets',
    '/mcp',
    '/sdks',
    '/en/v2/guides/events',
    '/hi/v1/reference',
  ]);
  const demo = page.getByRole('region', { name: 'Try the API' });
  await choose(demo.getByLabel('Demo endpoint'), /webhooks\/test/);
  await demo.getByRole('button', { name: 'Payload' }).click();
  await expect(demo.locator('pre')).toContainText('user.created');
  const result = page.waitForResponse('**/sandbox/v1/webhooks/test');
  await demo.getByRole('button', { name: 'Send' }).click();
  expect((await result).status()).toBe(202);
  await expect(demo.getByRole('status')).toContainText('202 Accepted');
  await demo.getByRole('button', { name: 'Copy JSON' }).click();
  await expect.poll(() => clipboard(page)).toContain('"accepted": true');
  const tabs = page.locator('.demoTabs');
  expect(await tabs.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await noOverflow(page);
  await page.locator('.demoLinks a[href="/websockets"]').click();
  await expect(page.locator('h1')).toHaveText('WebSocket reference');
});

test('edits the reference in MDX, previews the webhook and authorizes only the public demo request', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read']);
  await page.goto('/reference');
  const picker = page.getByRole('combobox', { name: 'Sample operation' });
  await choose(picker, /^Test a webhook/);
  await button(page, 'View payload').click();
  await button(page, 'Copy JSON').click();
  await expect.poll(() => clipboard(page)).toContain('"type": "user.created"');
  await button(page, 'Copy cURL').click();
  await expect.poll(() => clipboard(page)).toContain('/sandbox/v1/webhooks/test');
  await button(page, 'Send request').click();
  const output = page.locator('.quickOutput');
  await expect(output.locator('.resourceCodeHead')).toContainText(/202 · .* · \d+ B/);
  await expect(output.locator('pre')).toContainText('"event_id"');
  await expect(output.locator('pre')).toHaveAttribute('data-wrap', 'true');
  await page.setViewportSize({ width: 320, height: 780 });
  expect(
    await output.locator('pre').evaluate((node) => node.scrollWidth <= node.clientWidth + 1)
  ).toBe(true);
  await page.setViewportSize({ width: 1280, height: 850 });
  await choose(picker, /^List webhooks/);
  await expect(output).toHaveCount(0);
  await expect(page.locator('.quickAuth')).toContainText('grantha_demo');
  await button(page, 'Copy cURL').click();
  await expect.poll(() => clipboard(page)).toContain('/sandbox/v1/webhooks');
  expect(await clipboard(page)).not.toContain('grantha_demo');
  const request = page.waitForRequest('**/sandbox/v1/webhooks');
  await button(page, 'Send request').click();
  const headers = (await request).headers();
  expect(headers.authorization ?? headers['x-api-key']).toContain('grantha_demo');
  await expect(output.locator('.resourceCodeHead')).toContainText('200');
  await page.getByRole('link', { name: 'Open full playground' }).click();
  await expect(page).toHaveURL(/\/reference\/list-webhooks$/);
  await expect(page.locator('.sharedAuth')).toHaveCount(0);
  await expect(page.locator('.request').getByLabel('bearerAuth', { exact: true })).toHaveValue('');
});

test('keeps the active MDX guide, API endpoint, links and search index aligned across editions', async ({
  page,
  request,
}) => {
  await page.goto('/guides/events');
  await expect(page.locator('h1')).toHaveText('Events in v1');
  await expect(page.locator('.guide .endpoint')).toHaveAttribute('href', '/reference/list-events');
  await choose(page.getByRole('combobox', { name: 'API version' }), /^v2\.0/);
  await expect(page.locator('h1')).toHaveText('Events in v2');
  await expect(page.locator('.guide .endpoint')).toHaveAttribute(
    'href',
    '/en/v2/reference/get-usage'
  );
  await choose(page.getByRole('combobox', { name: 'Language' }), /^हि/);
  await expect(page).toHaveURL(/\/hi\/v2\/guides\/events$/);
  await expect(page.locator('h1')).toHaveText('v2 में इवेंट');
  await expect(page.locator('.guide .endpoint')).toHaveAttribute(
    'href',
    '/hi/v2/reference/get-usage'
  );
  await expect(page.locator('.guide a[href="/hi/v2/websockets"]')).toBeVisible();
  await expect(page.locator('.top nav a').first()).toHaveAttribute(
    'href',
    '/hi/v2/guides/introduction'
  );
  await expect(page.locator('.top nav a').nth(1)).toHaveAttribute('href', '/hi/v2/reference');
  await expect(page.locator('.top nav a').last()).toHaveAttribute('href', '/hi/v2/specification');
  const sent = page.waitForResponse('**/sandbox/v2/webhooks/test');
  await button(page, 'अनुरोध भेजें').click();
  expect((await sent).status()).toBe(202);
  const localized = await (await request.get('/hi/v2/search.json')).json();
  expect(localized['/hi/v2/guides/events']).toContain('वर्कस्पेस के आँकड़े');
  expect(localized['/hi/v2/websockets']).toContain('user.created');
  expect((await request.get('/guides/vayu-ui')).status()).toBe(404);
  expect((await request.get('/examples')).status()).toBe(404);
});

test('opens a WebSocket only on request, validates frames and follows the selected version', async ({
  page,
}) => {
  const sockets: string[] = [];
  page.on('websocket', (socket) => sockets.push(socket.url()));
  await page.goto('/en/v2/websockets');
  await expect(button(page, 'Connect')).toBeEnabled();
  expect(sockets).toEqual([]);
  await button(page, 'Connect').click();
  const log = page.getByRole('log');
  await expect(log).toContainText('ready');
  expect(sockets).toHaveLength(1);
  expect(sockets[0]).toMatch(/\/sandbox\/v2\/socket$/);
  await button(page, 'Send message').click();
  await expect(log).toContainText('user.created');
  await expect(log).toContainText('usr_01HQ8X');
  await choose(page.getByRole('combobox', { name: 'Message example' }), 'Publish an event');
  await button(page, 'Send message').click();
  await expect(log).toContainText('usr_02JP4Y');
  await page.getByLabel('JSON message').fill('{');
  await button(page, 'Send message').click();
  await expect(page.locator('.protocolInputs').getByRole('alert')).toContainText('valid JSON');
  await choose(page.getByRole('combobox', { name: 'Message example' }), 'Ping');
  await button(page, 'Send message').click();
  await expect(log).toContainText('pong');
  await expect(log).toContainText('v2');
  await button(page, 'Disconnect').click();
  await expect(button(page, 'Connect')).toBeEnabled();
  await expect(button(page, 'Send message')).toBeDisabled();
  await button(page, 'Clear').click();
  await expect(log).toHaveCount(0);
  await expect(page.locator('.protocolLog')).toContainText('Connect and send a message');
  await expect(page.locator('select')).toHaveCount(0);
  await page.getByRole('link', { name: 'View in OpenAPI' }).click();
  await expect(page.locator('.previewResult h2')).toHaveText('Workspace events');
  await expect(page).toHaveURL(/\/specification#\/x-websockets\/0$/);
  await page.reload();
  await expect(page.locator('.previewResult h2')).toHaveText('Workspace events');
});

test('runs MCP tools, reports missing users, reads resources and formats the JSON-RPC exchange', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read']);
  const calls: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/sandbox/v2/mcp')) calls.push(request.postDataJSON().method);
  });
  await page.goto('/en/v2/mcp');
  const run = button(page, 'Run request');
  await expect(run).toBeEnabled();
  expect(calls).toEqual([]);
  await run.click();
  const status = page.locator('.protocolResult');
  await expect(status).toContainText(/Request completed in \d+ ms/);
  expect(calls).toEqual(['initialize', 'notifications/initialized', 'tools/call']);
  await button(page, 'Copy MCP result').click();
  await expect.poll(() => clipboard(page)).toContain('Olivia Martin');
  expect(JSON.parse(await clipboard(page)).id).toBe('usr_01HQ8X');
  await button(page, 'JSON-RPC').click();
  await button(page, 'Copy MCP response').click();
  await expect.poll(() => clipboard(page)).toContain('Olivia Martin');
  expect(JSON.parse(await clipboard(page)).result.structuredContent.id).toBe('usr_01HQ8X');
  await page.getByRole('textbox', { name: 'User ID' }).fill('missing');
  await run.click();
  await expect(status).toHaveText('The server returned an error.');
  await expect(page.locator('.mcpExchange')).toContainText('User not found.');
  const method = page.getByRole('combobox', { name: 'MCP method' });
  await choose(method, 'resources/read');
  await run.click();
  await expect(status).toContainText('Request completed');
  await expect(page.locator('.mcpExchange')).toContainText('workspace://users');
  await button(page, 'Copy MCP result').click();
  await expect.poll(() => clipboard(page)).toContain('Olivia Martin');
  expect(JSON.parse(await clipboard(page))).toHaveLength(12);
  await choose(method, 'prompts/get');
  await page.getByRole('textbox', { name: 'User ID' }).fill('usr_01HQ8X');
  await run.click();
  await expect(status).toContainText('Request completed');
  await expect(page.locator('.mcpExchange')).toContainText('Summarize this workspace profile');
  await page.setViewportSize({ width: 320, height: 800 });
  await noOverflow(page);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('renders editable MDX product pages with a working guide and keyboard accessible example', async ({
  page,
}) => {
  await page.goto('/how-it-works');
  await expect(page.locator('h1')).toHaveText('From spec to site');
  await button(page, 'View payload').click();
  await button(page, 'Send request').click();
  await expect(page.locator('.quickOutput')).toContainText('202');
  await page.setViewportSize({ width: 320, height: 800 });
  await noOverflow(page);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('link', { name: /Follow the event guide/ }).click();
  await expect(page).toHaveURL(/\/guides\/events$/);
});

test('includes both published MCP contracts when packaging server routes', async () => {
  for (const version of ['v1', 'v2']) {
    const path = '.next/server/app/sandbox/' + version + '/[...path]/route.js.nft.json';
    const manifest = JSON.parse(await readFile(path, 'utf8'));
    const file = version === 'v1' ? 'grantha.yaml' : 'grantha-v2.yaml';
    expect(manifest.files.some((name: string) => name.endsWith('/examples/' + file))).toBe(true);
  }
});
