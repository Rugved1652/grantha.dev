import { choose } from '../choose';
import { readFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('edits, formats, previews and copies the current request with shell quoting', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/reference/create-user');
  const editor = page.getByLabel('Request body', { exact: true });
  const initial = await editor.inputValue();
  await editor.fill('{\n  "name":\n}');
  await expect(page.locator('.payloadState')).toContainText('line 3, column 1');
  await expect(button(page, 'Copy cURL')).toBeDisabled();
  await expect(button(page, 'Format JSON')).toBeDisabled();
  const payload = { name: "O'Neill", email: 'sample@example.com' };
  await editor.fill(JSON.stringify(payload));
  await button(page, 'Format JSON').click();
  const pretty = JSON.stringify(payload, null, 2);
  await expect(editor).toHaveValue(pretty);
  await button(page, 'Preview payload').click();
  await expect(page.locator('.payloadEditor .key').first()).toHaveText('"name"');
  await button(page, 'Copy payload').click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(pretty);
  await button(page, 'Copy cURL').click();
  const curl = await page.evaluate(() => navigator.clipboard.readText());
  expect(curl).toContain("curl --request POST 'http://127.0.0.1:3141/sandbox/v1/users'");
  expect(curl).toContain("--header 'Content-Type: application/json'");
  expect(curl).toContain('--data-raw');
  expect(curl).toContain("O'\\''Neill");
  await page.getByRole('tab', { name: 'Preview', exact: true }).click();
  await expect(page.locator('.previewUrl')).toContainText('POST');
  await expect(page.locator('.requestPreview .headerPairs')).toContainText('application/json');
  await expect(page.locator('.requestPreview pre')).toHaveText(pretty);
  await page.getByRole('tab', { name: 'Code', exact: true }).click();
  await expect(page.locator('.snippet pre')).toHaveText(curl);
  await page.getByRole('tab', { name: 'Playground', exact: true }).click();
  await button(page, 'Send request').click();
  await expect(page.locator('.response pre')).toContainText("O'Neill");
  await button(page, 'Restore example').click();
  await expect(editor).toHaveValue(initial);
});

test('switches between live data and examples, searches, folds, copies and downloads JSON', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const raw =
    '{"data":[{"id":9234500000000000123,"name":"Robin","nested":{"flag":false}},{"name":"Robin"}]}';
  let calls = 0;
  await page.route('**/sandbox/v1/users?**', async (route) => {
    calls++;
    await route.fulfill({
      contentType: 'application/json',
      body: raw,
      headers: { 'X-Demo': 'abc' },
    });
  });
  await page.goto('/reference/list-users');
  await button(page, 'Send request').click();
  await expect(page.locator('.response pre')).toContainText('9234500000000000123');
  await button(page, 'Raw').click();
  await expect(page.locator('.response pre')).toHaveText(raw);
  await button(page, 'Wrap lines').click();
  await expect(page.locator('.response pre')).toHaveAttribute('data-wrap', 'true');
  await button(page, 'Tree').click();
  const tree = page.getByRole('group', { name: 'JSON tree' });
  const row = tree.getByRole('button', { name: /^0:/ });
  await expect(row).toHaveAttribute('aria-expanded', 'false');
  await row.click();
  await expect(tree).toContainText('9234500000000000123');
  await row.click();
  await expect(tree).not.toContainText('9234500000000000123');
  await button(page, 'Search body').click();
  const query = page.getByLabel('Find in body');
  await query.fill('robin');
  await expect(page.locator('mark')).toHaveCount(2);
  await query.press('Enter');
  await expect(page.locator('mark').last()).toHaveAttribute('data-current', 'true');
  await query.fill('[');
  await expect(page.locator('mark')).toHaveCount(1);
  await query.press('Escape');
  await expect(query).toHaveCount(0);
  await button(page, 'Copy response').click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(raw);
  const downloading = page.waitForEvent('download');
  await button(page, 'Download body').click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('response.json');
  expect(await readFile(await download.path(), 'utf8')).toBe(raw);
  await page.getByRole('tab', { name: 'Examples', exact: true }).click();
  await choose(page.getByLabel('Response example'), '400 Bad Request');
  await expect(page.locator('.response pre')).toContainText('Invalid request.');
  await page.getByRole('tab', { name: 'Headers', exact: true }).click();
  await expect(page.locator('.headerPairs')).toContainText('x-demo');
  await page.getByRole('tab', { name: 'Body', exact: true }).click();
  await expect(page.locator('.response pre')).toContainText('Robin');
  expect(calls).toBe(1);
});

test('displays plain text safely and keeps an expanded request usable on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.route('**/sandbox/v1/users?**', async (route) => {
    await route.fulfill({
      contentType: 'text/html',
      body: '<strong>Maintenance</strong>',
      status: 503,
    });
  });
  await page.goto('/reference/list-users');
  await button(page, 'Expand playground').click();
  await page.locator('.request').getByLabel('limit').fill('5');
  await page.getByRole('tab', { name: 'Preview', exact: true }).click();
  await expect(page.locator('.previewUrl')).toContainText('?limit=5');
  await page.getByRole('tab', { name: 'Playground', exact: true }).click();
  await button(page, 'Send request').click();
  await expect(page.locator('.response pre')).toHaveText('<strong>Maintenance</strong>');
  await expect(page.locator('.response strong')).toHaveCount(0);
  await expect(button(page, 'Tree')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('.request').getByLabel('limit')).toHaveValue('5');
  await expect(page.locator('.response pre')).toHaveText('<strong>Maintenance</strong>');
});

test('downloads binary bytes intact and warns about partial responses', async ({ page }) => {
  const original = Buffer.from([1, 2, 3, 0, 250, 255, 99]);
  let data = original;
  await page.route('**/sandbox/v1/users?**', (route) =>
    route.fulfill({ body: data, contentType: 'application/octet-stream' })
  );
  await page.goto('/reference/list-users');
  await button(page, 'Send request').click();
  await expect(page.locator('.binaryBody')).toContainText('application/octet-stream');
  const pending = page.waitForEvent('download');
  await button(page, 'Download file').click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe('response.bin');
  expect(await readFile(await download.path())).toEqual(original);
  data = Buffer.alloc(1024 * 1024 + 1);
  await button(page, 'Send request').click();
  await expect(page.locator('.binaryBody')).toContainText('exceeds the 1 MiB limit');
  await expect(button(page, 'Download file')).toHaveCount(0);
});

test('shows ZIP response details without a download action', async ({ page }) => {
  const cases = [
    { type: 'application/zip' },
    { type: 'application/x-zip-compressed' },
    { type: 'application/octet-stream', name: 'attachment; filename="sample.ZIP"' },
    { type: 'application/octet-stream', signature: true },
  ];
  await page.goto('/reference/list-users');
  for (const { type, name, signature } of cases) {
    await page.route(
      '**/sandbox/v1/users?**',
      (route) =>
        route.fulfill({
          contentType: type,
          headers: name ? { 'content-disposition': name } : {},
          body: signature ? Buffer.from('PK\x05\x06') : Buffer.from('example'),
        }),
      { times: 1 }
    );
    await button(page, 'Send request').click();
    await expect(page.locator('.binaryBody')).toContainText('ZIP downloads are disabled');
    await expect(button(page, 'Download file')).toHaveCount(0);
    await expect(button(page, 'Download body')).toHaveCount(0);
    await expect(page.locator('.resultStats')).toContainText('200 OK');
  }
});
