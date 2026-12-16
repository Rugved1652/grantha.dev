import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { choose } from '../choose';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const ready = (page: Page) => page.locator('#playground > .playground:not([inert])').waitFor();

test('opens a channel from the sidebar and keeps its session while inspecting and sending messages', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const sockets: string[] = [];
  page.on('websocket', (socket) => sockets.push(socket.url()));
  // The version picker loads a new document. Chromium can discard the old
  // frame before Playwright receives its socket's asynchronous close event.
  await page.addInitScript(() => {
    const close = WebSocket.prototype.close;
    WebSocket.prototype.close = function (...args) {
      if (new URL(this.url).pathname === '/sandbox/v1/socket')
        sessionStorage.setItem('closed-channel', 'v1');
      return close.apply(this, args);
    };
  });
  await page.goto('/reference');
  await button(page, 'Channels').click();
  const link = page.locator('.sidebar a[href="/reference/websockets/workspace"]');
  await link.click();
  await ready(page);
  await expect(link).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('h1')).toHaveText('Workspace events');
  expect(sockets).toEqual([]);
  const outgoing = page.getByRole('group', { name: 'Subscribe reference' });
  await expect(outgoing).toContainText('topic');
  await outgoing.getByRole('button', { name: 'JSON', exact: true }).click();
  await button(page, 'Copy JSON for Subscribe').click();
  await expect.poll(() => clipboard(page)).toContain('user.created');
  expect(JSON.parse(await clipboard(page))).toEqual({ type: 'subscribe', topic: 'user.created' });
  await button(page, 'Connect').click();
  const log = page.getByRole('log');
  await expect(log).toContainText('ready');
  await button(page, 'Ping').click();
  await expect(page.getByLabel('JSON message')).toHaveValue(/ping/);
  await page.getByLabel('JSON message').fill('{"type":"ping","n":42}');
  await button(page, 'Format').click();
  await tab(page, 'Preview').click();
  await expect(page.locator('.request pre')).toContainText('"n": 42');
  await tab(page, 'Code').click();
  await button(page, 'Copy WebSocket code').click();
  await expect.poll(() => clipboard(page)).toContain('new WebSocket(');
  expect(await clipboard(page)).toContain('/sandbox/v1/socket');
  expect(await clipboard(page)).toContain('42');
  await tab(page, 'Playground').click();
  await button(page, 'Expand playground').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByLabel('JSON message').press('Control+Enter');
  await expect(log).toContainText('pong');
  await expect(log.locator('.elapsed').first()).toHaveText(/\d+ ms/);
  await tab(page, 'Code').click();
  const panels = page.locator('dialog[open] .resourceCode:visible > .panel');
  await expect(panels.first()).toBeVisible();
  expect(
    await panels.evaluateAll((items) =>
      items.map((panel) => panel.parentElement!.clientWidth - panel.clientWidth)
    )
  ).toEqual([0, 0]);
  await tab(page, 'Playground').click();
  await button(page, 'Sent').click();
  await expect(log).not.toContainText('pong');
  await expect(log).toContainText('ping');
  await button(page, 'Received').click();
  await expect(log).toContainText('pong');
  await button(page, 'Minimize').click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(button(page, 'Disconnect')).toBeVisible();
  expect(sockets).toHaveLength(1);
  await button(page, 'Reset message').click();
  expect(JSON.parse(await page.getByLabel('JSON message').inputValue())).toEqual({ type: 'ping' });
  await choose(page.getByRole('combobox', { name: 'API version' }), /^v2\.0/);
  await expect(page).toHaveURL(/\/en\/v2\/reference\/websockets\/workspace$/);
  expect(await page.evaluate(() => sessionStorage.getItem('closed-channel'))).toBe('v1');
  await expect(page.locator('.manual .endpoint')).toContainText('/sandbox/v2/socket');
  await expect(button(page, 'Connect')).toBeEnabled();
  expect(sockets).toHaveLength(1);
});

test('generates scoped MCP requests from focused tool, resource and prompt pages', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/sandbox/v2/mcp')) requests.push(request.postDataJSON().method);
  });
  await page.goto('/en/v2/specification#preview/x-mcp/tools/0');
  await page.locator('.previewBar a[href$="/mcp/tools/get-user"]').click();
  await expect(page).toHaveURL(/\/en\/v2\/reference\/mcp\/tools\/get-user$/);
  await ready(page);
  await expect(page.locator('.manual')).toContainText('created_at');
  const user = page.getByRole('textbox', { name: 'User ID' });
  await user.fill('usr_02JP4Y');
  await tab(page, 'Preview').click();
  await button(page, 'Copy MCP request').click();
  await expect.poll(() => clipboard(page)).toContain('usr_02JP4Y');
  expect(JSON.parse(await clipboard(page)).params).toEqual({
    name: 'getUser',
    arguments: { user_id: 'usr_02JP4Y' },
  });
  await tab(page, 'Code').click();
  await expect(page.locator('.request pre')).toContainText('client.callTool');
  expect(requests).toEqual([]);
  await tab(page, 'Playground').click();
  await button(page, 'Run request').click();
  await expect(page.locator('.mcpExchange')).toContainText('Jackson Lee');
  await expect(page.locator('.protocolResult')).toContainText(/\d+ ms/);
  expect(requests).toEqual(['initialize', 'notifications/initialized', 'tools/call']);
  await page.locator('.pager a[rel="next"]').click();
  await expect(page).toHaveURL(/\/reference\/mcp\/resources\/workspace-users$/);
  await ready(page);
  await expect(user).toHaveCount(0);
  await button(page, 'Run request').click();
  await expect(page.locator('.mcpExchange')).toContainText('workspace://users');
  await expect(button(page, 'Resources')).toHaveAttribute('aria-expanded', 'true');
  await button(page, 'Prompts').click();
  await page.locator('.sidebar a[href$="/mcp/prompts/summarize-profile"]').click();
  await ready(page);
  await expect(user).toHaveValue('usr_01HQ8X');
  await button(page, 'Run request').click();
  await expect(page.locator('.mcpExchange')).toContainText('Summarize this workspace profile');
  expect(requests.filter((method) => method.includes('/'))).toEqual([
    'notifications/initialized',
    'tools/call',
    'notifications/initialized',
    'resources/read',
    'notifications/initialized',
    'prompts/get',
  ]);
});

test('opens an SDK on mobile, runs its linked HTTP operation and preserves the target across editions', async ({
  page,
  context,
  request,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/guides/introduction');
  await button(page, 'Open navigation').click();
  await button(page, 'Clients').click();
  await page.locator('.drawer a[href="/reference/sdks/fetch"]').click();
  await ready(page);
  await expect(page.locator('h1')).toHaveText('Fetch');
  await expect(page.locator('.sdkEndpoint')).toHaveAttribute('href', '/reference/test-webhook');
  await button(page, 'Copy usage for Fetch').click();
  await expect.poll(() => clipboard(page)).toContain('/sandbox/v1/webhooks/test');
  const sent = page.waitForResponse('**/sandbox/v1/webhooks/test');
  await button(page, 'Send request').click();
  expect((await sent).status()).toBe(202);
  await expect(page.locator('.resultStats')).toContainText(/\d+ ms/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 1420, height: 920 });
  await choose(page.getByRole('combobox', { name: 'Language' }), /^हि/);
  await expect(page).toHaveURL(/\/hi\/v1\/reference\/sdks\/fetch$/);
  await choose(page.getByRole('combobox', { name: 'API संस्करण' }), /^v2\.0/);
  await expect(page.locator('.sdkEndpoint')).toHaveAttribute(
    'href',
    '/hi/v2/reference/test-webhook'
  );
  await expect(page.locator('.manual pre')).toContainText('/sandbox/v2/webhooks/test');
  const search = await (await request.get('/hi/v2/search.json')).json();
  expect(search['/hi/v2/reference/mcp/tools/get-user']).toContain('getUser');
  expect(search['/hi/v2/reference/websockets/workspace']).toContain('पिंग');
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/hi/v2/reference/sdks/fetch');
  expect(sitemap).toContain('/reference/sdks/samples/list-users');
  expect((await request.get('/reference/mcp/tools/unknown')).status()).toBe(404);
  expect((await request.get('/reference/websockets/workspace/extra')).status()).toBe(404);
});

test('keeps the three detail views accessible in Hindi at narrow widths', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const slug of [
    'mcp/tools/get-user',
    'mcp/prompts/summarize-profile',
    'websockets/workspace',
    'sdks/samples/list-users',
  ]) {
    await page.goto('/hi/v1/reference/' + slug);
    await ready(page);
    await expect(page.locator('select')).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      slug
    ).toBeLessThanOrEqual(320);
    expect((await new AxeBuilder({ page }).analyze()).violations, slug).toEqual([]);
  }
});

test('retains the chosen example across languages without sharing edits and preserves long numeric IDs', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/specification#preview/x-websockets/0?field=messages&example=2');
  await page.locator('.previewBar a[href$="#message-2"]').click();
  await ready(page);
  const editor = page.getByLabel('JSON message');
  await expect(editor).toHaveValue(/ping/);
  const raw = '{"type":"ping","order":9007199254740993111}';
  await editor.fill(raw);
  await button(page, 'Format').click();
  await expect(editor).toHaveValue(/9007199254740993111/);
  await button(page, 'Copy link').click();
  await expect.poll(() => clipboard(page)).toMatch(/\/reference\/websockets\/workspace#message-2$/);
  expect(await clipboard(page)).not.toContain('order');
  await button(page, 'Connect').click();
  await button(page, 'Send message').click();
  await expect(page.getByRole('log')).toContainText('9007199254740993111');
  await choose(page.getByRole('combobox', { name: 'Language' }), /^हि/);
  await expect(page).toHaveURL(/\/hi\/v1\/reference\/websockets\/workspace#message-2$/);
  await expect(page.locator('.messageOptions [aria-pressed=true]')).toHaveText('पिंग');
  await expect(page.locator('.protocolEditor textarea')).not.toHaveValue(/order/);
});
