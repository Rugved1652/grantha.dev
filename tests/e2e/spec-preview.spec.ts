import { test, expect, type Page } from '@playwright/test';
import { choose } from '../choose';

const category = (page: Page, name: string) =>
  page.locator('.previewKinds').getByRole('link', { name, exact: true });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

test('traces source and rendered sections both ways and copies the original folded JSON', async ({
  page,
  context,
  request,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const spec = await (await request.get('/openapi.json')).json();
  await page.goto('/specification');
  await expect(page.locator('.manual h1')).toHaveText('List users');
  await expect(page.locator('.manual')).toContainText('Pagination in v1');
  await expect(page.locator('.endpointRender .playground')).toBeVisible();
  await page.locator('.playground:not([inert])').first().waitFor();
  await page.locator('.request').getByLabel('limit').fill('2');
  const response = page.waitForResponse((res) => res.url().includes('/sandbox/v1/users?limit=2'));
  await button(page, 'Send request').click();
  expect((await response).status()).toBe(200);
  await page.getByRole('link', { name: 'Compare fields' }).click();
  await expect(page.locator('.specSource .previewBar strong')).toHaveText('OpenAPI spec');
  await expect(page.locator('.previewResult .previewBar strong')).toHaveText('Grantha render');
  await expect(page.locator('.fieldMapping code')).toHaveText('summary');
  await expect(page.locator('.fieldMapping span')).toHaveText('Page title');
  await expect(category(page, 'MCP').locator('code')).toHaveText('x-mcp');
  const code = page.locator('.sourceLines');
  const preview = page.locator('.previewResult');
  await expect(preview.locator('h2')).toHaveText('List users');
  await expect(code.locator('[data-lit=true]')).toContainText('"summary": "List users"');
  await expect(button(page, 'Expand x-codeSamples')).toHaveAttribute('aria-expanded', 'false');
  await button(page, 'Copy JSON').click();
  await expect
    .poll(() => clipboard(page))
    .toBe(JSON.stringify(spec.paths['/v1/users'].get, null, 2));
  await button(page, 'Expand x-codeSamples').click();
  await expect(code).toContainText('openapi-fetch');
  await button(page, 'Collapse x-codeSamples').click();
  await button(page, 'Parameters').click();
  await expect(page.locator('.fieldMapping code')).toHaveText('parameters');
  await expect(page.locator('.fieldMapping span')).toHaveText('Parameters');
  await expect(page).toHaveURL(/#preview\/paths\/~1v1~1users\/get\?field=parameters$/);
  await button(page, 'Copy link').click();
  await expect.poll(() => clipboard(page)).toBe(page.url());
  await page.reload();
  await expect(button(page, 'Parameters')).toHaveAttribute('aria-pressed', 'true');
  await expect(code.locator('[data-lit=true]')).toHaveAttribute('data-field', 'parameters');
  await expect(button(page, '"parameters"')).toBeInViewport();
  await button(page, '"responses"').click();
  await expect(preview.locator('[data-lit=true]')).toHaveAttribute('data-field', 'responses');
  await button(page, 'Response 400').click();
  await expect(preview.locator('.exampleStatuses [aria-pressed=true]')).toHaveText('400');
  await expect(page).toHaveURL(/\?field=responses&example=400$/);
  const invalid = code.locator('[data-example="400"]');
  await expect(invalid.first()).toBeInViewport();
  await expect(invalid.filter({ hasText: '#/components/responses/Invalid' })).toBeVisible();
  await page.goto('/specification#/paths/~1v1~1users/get/responses/400');

  await expect(preview.locator('.exampleStatuses [aria-pressed=true]')).toHaveText('400');
  await button(page, 'Next definition').click();
  await expect(page).toHaveURL(/#preview\/paths\/~1v1~1users\/post\?compare=1$/);
  await expect(preview.locator('h2')).toHaveText('Create a user');
  await expect(button(page, 'Next definition')).toBeFocused();
  await expect(preview.locator('.previewPath')).toContainText('POST');
  await button(page, 'Copy JSON Pointer').click();
  await expect.poll(() => clipboard(page)).toBe('#/paths/~1v1~1users/post');
  await preview.getByRole('link', { name: 'Open endpoint' }).click();
  await expect(page).toHaveURL(/\/reference\/create-user$/);
  await page.getByRole('link', { name: 'View in OpenAPI' }).click();
  await expect(page).toHaveURL(/#\/paths\/~1v1~1users\/post$/);

  await expect(preview.locator('h2')).toHaveText('Create a user');
});

test('previews all available integration types without opening a socket or sending a request', async ({
  page,
}) => {
  const attempts: string[] = [];
  page.on('request', (req) => {
    if (new URL(req.url()).pathname.startsWith('/sandbox/')) attempts.push(req.url());
  });
  page.on('websocket', (socket) => {
    if (socket.url().includes('/sandbox/')) attempts.push(socket.url());
  });
  await page.goto('/specification');
  const preview = page.locator('.previewResult');
  const source = page.locator('.previewPointer a');
  const choice = page.getByRole('combobox', { name: 'Preview definition' });
  await category(page, 'MCP').click();
  await expect(preview.locator('h2')).toHaveText('Look up a user');
  await button(page, 'Input schema').click();
  await expect(page.locator('.sourceGroup[data-lit=true]')).toContainText('user_id');
  await expect(preview.locator('.previewRoutes a')).toHaveAttribute('href', '/reference/get-user');
  await choose(choice, /workspace-users/);
  await expect(preview).toContainText('workspace://users');
  await choose(choice, /Summarize a profile/);
  await expect(preview).toContainText('The member to look up.');
  await choose(choice, /Workspace tools/);
  await preview.locator('a[href="#preview/x-mcp/tools/0"]').click();
  await expect(source).toHaveAttribute('href', '#/x-mcp/tools/0');
  await category(page, 'WebSockets').click();
  await expect(preview).toContainText('/sandbox/v1/socket');
  await choose(page.getByRole('combobox', { name: 'Message example' }), 'Ping');
  await expect(preview.locator('pre').first()).toContainText('"ping"');
  await expect(page).toHaveURL(/\?field=messages&example=2$/);
  await page.reload();
  await expect(preview.locator('pre').first()).toContainText('"ping"');
  await expect(
    page.locator('.sourceGroup [data-example="2"]').filter({ hasText: '"title": "Ping"' })
  ).toBeInViewport();
  await expect(preview.getByRole('link', { name: 'Open channel' })).toHaveAttribute(
    'href',
    '/reference/websockets/workspace#message-2'
  );
  await category(page, 'SDKs').click();
  await expect(preview).toContainText('npm install openapi-fetch');
  await choose(choice, /List users · TypeScript/);
  await expect(source).toHaveAttribute('href', '#/paths/~1v1~1users/get/x-codeSamples/0');
  await expect(preview.locator('pre')).toContainText('client.GET');
  await category(page, 'Webhooks').click();
  await expect(preview).toContainText('user.created');
  await expect(preview.locator('.previewBar a')).toHaveAttribute('href', '/reference#webhooks');
  await category(page, 'Auth').click();
  await expect(preview.locator('.previewSecret')).toContainText('X-API-Key');
  await expect(preview.locator('input')).toHaveCount(0);
  await category(page, 'Schemas').click();
  await choose(choice, 'User');
  await expect(preview.locator('.schemaFields')).toContainText('invited');
  await expect(preview.locator('.previewRoutes')).toContainText('/v1/users');
  await category(page, 'Overview').click();
  await expect(preview).toContainText('Grantha.dev API');
  await expect(page.locator('select')).toHaveCount(0);
  expect(attempts).toEqual([]);
});

test('keeps a preview deep link and its localized destination when switching languages', async ({
  page,
}) => {
  await page.goto('/en/v2/specification#preview/x-mcp/tools/0');
  const preview = page.locator('.previewResult');
  await expect(preview.locator('.previewBar a')).toHaveAttribute(
    'href',
    '/en/v2/reference/mcp/tools/get-user'
  );
  await choose(page.getByRole('combobox', { name: 'Language' }), /^हि/);
  await expect(page).toHaveURL(/\/hi\/v2\/specification#preview\/x-mcp\/tools\/0$/);
  await expect(preview.locator('h2')).toHaveText('उपयोगकर्ता खोजें');
  await expect(preview.locator('.previewBar a')).toHaveAttribute(
    'href',
    '/hi/v2/reference/mcp/tools/get-user'
  );
  await expect(preview.locator('.previewRoutes a')).toHaveAttribute(
    'href',
    '/hi/v2/reference/get-user'
  );
  await page.setViewportSize({ width: 320, height: 740 });
  await page.reload();
  await expect(preview.locator('h2')).toHaveText('उपयोगकर्ता खोजें');
  await button(page, 'इनपुट स्कीमा').click();
  await expect(page).toHaveURL(/\?field=inputSchema$/);
  await expect(page.locator('.sourceGroup[data-lit=true]')).toBeInViewport();
  await button(page, 'प्रीव्यू देखें').click();
  await expect(page.locator('.previewOutput')).toBeFocused();
  await expect(page.locator('.previewOutput')).toBeInViewport();
  await button(page, 'सोर्स देखें').click();
  await expect(page.locator('.sourceLines')).toBeFocused();
  await expect(page.locator('.sourceLines')).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('opens the standalone explorer from the website and compares independent specs without live requests', async ({
  page,
  request,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const attempts: string[] = [];
  const watch = (url: string) => {
    if (url.includes('/sandbox/') || new URL(url).hostname.endsWith('.example.com'))
      attempts.push(url);
  };
  page.on('request', (req) => watch(req.url()));
  page.on('websocket', (socket) => watch(socket.url()));
  await page.goto('/');
  await page.locator('.productHeader').getByRole('link', { name: 'OpenAPI explorer' }).click();
  const picker = page.getByRole('combobox', { name: 'OpenAPI document' });
  const tabs = page.locator('.previewKinds a span');
  const preview = page.locator('.previewResult');
  await expect(page.locator('.explorerHeading h1')).toHaveText('OpenAPI explorer');
  await expect(page.locator('.sidebar, select')).toHaveCount(0);
  await expect(page.locator('.top nav [aria-current]')).toHaveText('OpenAPI explorer');
  await expect(picker).toHaveText('Grantha.dev API');
  await expect(picker).toHaveClass(/vayuSelect/);
  await expect(category(page, 'WebSockets')).toBeVisible();
  await choose(picker, /^Orders API/);
  await expect(page).toHaveURL(/\/specification\/orders$/);
  await expect(preview.locator('h2')).toHaveText('Place an order');
  await expect(tabs).toHaveText(['API', 'SDKs', 'Auth', 'Schemas', 'Overview']);

  await expect(page.locator('.top .download, .previewBar a, .sidebar')).toHaveCount(0);
  await category(page, 'Schemas').click();
  await expect(preview.locator('h2')).toHaveText('Order');
  await preview.locator('.previewRoutes a').filter({ hasText: 'GET' }).click();
  await expect(preview.locator('h2')).toHaveText('Check delivery status');
  await expect(page).toHaveURL(/\/specification\/orders#preview\/paths\//);
  await choose(picker, /^Weather alerts/);
  await expect(page).toHaveURL(/\/specification\/weather$/);
  await expect(tabs).toHaveText(['MCP', 'WebSockets', 'Webhooks', 'Overview']);
  await expect(preview.locator('h2')).toHaveText('Get current conditions');
  await category(page, 'WebSockets').click();
  await expect(preview.locator('h2')).toHaveText('Station readings');
  await button(page, 'Copy link').click();
  await expect.poll(() => clipboard(page)).toBe(page.url());
  await page.reload();
  await expect(page.locator('.previewPointer a')).toContainText('#/x-websockets/0');
  await expect(preview).toContainText('weather.example.com');
  await choose(page.getByRole('combobox', { name: 'Language' }), /^हि/);
  await expect(page).toHaveURL(/\/hi\/v1\/specification\/weather#preview\/x-websockets\/0$/);
  await expect(page.locator('.specPicker')).toHaveText('मौसम के अलर्ट');
  await expect(preview.locator('h2')).toHaveText('मौसम स्टेशन की रीडिंग');
  await expect(preview).toContainText('DEL');
  await expect(page.locator('.previewBar a')).toHaveCount(0);
  expect(attempts).toEqual([]);
  await page.locator('.top nav a[href="/hi/v1/reference"]').click();
  await expect(page.locator('.sidebar .referenceSection')).toHaveCount(4);
  await expect(page.locator('.sidebar')).not.toContainText('Station readings');
  const doc = await (await request.get('/hi/v1/openapi.json')).json();
  expect(doc.info.title).toBe('Grantha.dev API');
  expect((await request.get('/specification/unknown')).status()).toBe(404);
});
