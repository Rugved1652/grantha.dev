import { choose } from '../choose';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

const button = (scope: Page | Locator, name: string) =>
  scope.getByRole('button', { name, exact: true });
const group = (page: Page, name: string) =>
  page.getByRole('group', { name: name + ' reference', exact: true });
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

test('copies field names, examples, allowed values and JSON to the clipboard from the reference', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/reference/update-user');
  await page.locator('.playground:not([inert])').waitFor();
  const path = group(page, 'path parameters');
  const body = group(page, 'request');
  await button(path, 'Copy field user_id').click();
  await expect.poll(() => clipboard(page)).toBe('user_id');
  await expect(path.getByText('user_id', { exact: true })).toBeVisible();
  await button(path, 'Copy user_id value usr_01HQ8X').click();
  await expect.poll(() => clipboard(page)).toBe('usr_01HQ8X');
  await button(body, 'Copy status value inactive').click();
  await expect.poll(() => clipboard(page)).toBe('inactive');
  await button(body, 'Copy JSON for request').click();
  await expect.poll(() => clipboard(page)).toBe(JSON.stringify({ name: 'Olivia M.' }, null, 2));

  await button(path, 'JSON').click();
  await page.locator('.request').getByLabel('user_id').fill('001');
  await button(path, 'Copy JSON for path parameters').click();
  const expected = JSON.stringify({ user_id: '001' }, null, 2);
  await expect.poll(() => clipboard(page)).toBe(expected);
  expect(await path.locator('pre').textContent()).toBe(expected);
});

test('keeps named examples, edited JSON and the clipboard cURL in sync with the playground', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/reference/update-user');
  await page.locator('.playground:not([inert])').waitFor();
  const body = group(page, 'request');
  const editor = page.getByLabel('Request body', { exact: true });
  const endpoint = button(page, 'Copy cURL for this endpoint');
  await button(body, 'JSON').click();
  await choose(body.getByLabel('Payload example'), 'Deactivate account');
  await expect(editor).toHaveValue(/"status": "inactive"/);
  await expect(page.getByLabel('Request example')).toHaveText('Deactivate account');
  await choose(page.getByLabel('Request example'), 'Change display name');
  await expect(body.locator('pre')).toContainText('Olivia M.');
  await editor.fill('{');
  await expect(body.getByRole('status')).toContainText('Invalid JSON');
  await expect(button(body, 'Copy JSON for request')).toBeDisabled();
  await expect(endpoint).toBeDisabled();
  await button(body, 'cURL').click();
  await expect(body).toContainText('Enter valid JSON');
  await expect(button(body, 'Copy cURL from request')).toBeDisabled();
  const current = { name: "O'Neill", status: 'active' };
  await editor.fill(JSON.stringify(current));
  await page.locator('.request').getByLabel('user_id').fill('A/B');
  const command = await body.locator('pre').innerText();
  expect(command).toContain('curl --request PATCH');
  expect(command).toContain('/sandbox/v1/users/A%2FB');
  expect(command).toContain("O'\\''Neill");
  await endpoint.click();
  await expect.poll(() => clipboard(page)).toBe(command);
  await button(body, 'JSON').click();
  await expect(body.getByLabel('Payload example')).toHaveText('Edited in playground');
  await button(body, 'Copy JSON for request').click();
  await expect.poll(() => clipboard(page)).toBe(JSON.stringify(current, null, 2));
  await button(body, 'cURL').click();
  await button(body, 'Copy cURL from request').click();
  await expect.poll(() => clipboard(page)).toBe(command);
  await button(page, 'Reset request').click();
  await expect(body.locator('pre')).toContainText('Olivia M.');
  await expect(body.locator('pre')).not.toContainText('A%2FB');
});

test('keeps clipboard response JSON separate for every status, including after a live call', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/reference/get-user');
  await page.locator('.playground:not([inert])').waitFor();
  const success = group(page, '200 response');
  await expect(success).toBeVisible();
  await expect(success).toContainText('date-time');
  await button(success, 'JSON').click();
  await expect(success).toContainText('Example generated from the response schema.');
  const documented = await success.locator('pre').innerText();
  expect(JSON.parse(documented).name).toBe('Olivia Martin');
  await page.locator('.request').getByLabel('user_id').fill('missing');
  await button(page, 'Send request').click();
  await expect(page.locator('.resultStats')).toContainText('404');
  await button(success, 'Copy JSON for 200 response').click();
  await expect.poll(() => clipboard(page)).toBe(documented);
  await page.locator('.responseDoc > summary').filter({ hasText: '404' }).click();
  const missing = group(page, '404 response');
  await button(missing, 'JSON').click();
  await button(missing, 'Copy JSON for 404 response').click();
  await expect
    .poll(() => clipboard(page))
    .toBe(JSON.stringify({ error: 'Resource not found.' }, null, 2));
  expect(await missing.locator('pre').textContent()).toBe(await clipboard(page));
  expect(await success.locator('pre').textContent()).toBe(documented);
});

test('shows query values and safe cURL placeholders in the reference and handles empty responses', async ({
  page,
}) => {
  await page.goto('/reference/list-users');
  await page.locator('.playground:not([inert])').waitFor();
  const query = group(page, 'query parameters');
  await button(query, 'JSON').click();
  await page.locator('.request').getByLabel('limit').fill('3');
  expect(JSON.parse(await query.locator('pre').innerText())).toEqual({ limit: 3 });
  await button(query, 'cURL').click();
  await expect(query.locator('pre')).toContainText('/users?limit=3');
  await page.goto('/reference/list-webhooks');
  await page.locator('.request').getByLabel('bearerAuth', { exact: true }).fill('private-token');
  await expect(button(page, 'Copy cURL for this endpoint')).toHaveAttribute(
    'title',
    /placeholders/
  );
  await page.goto('/reference/delete-user');
  await page.locator('.responseDoc > summary').first().click();
  const noContent = page.locator('.responseDoc').first();
  await expect(noContent.locator('p')).toHaveText('No response body.');
  await expect(noContent.locator('.schemaTools')).toHaveCount(0);
});

test('keeps reference controls accessible on narrow and dark screens', async ({ page }) => {
  await page.goto('/reference/update-user');
  await page.locator('.playground:not([inert])').waitFor();
  await button(page, 'Switch theme').click();
  await button(group(page, 'request'), 'JSON').click();
  await button(group(page, '200 response'), 'JSON').click();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 375, 800, 801, 1041, 1280]) {
    await page.setViewportSize({ width, height: 790 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect(
      await page
        .locator('.schemaTools:visible')
        .evaluateAll((items) =>
          items.every((el) => el.scrollWidth <= el.clientWidth && el.clientHeight < 60)
        )
    ).toBe(true);
  }
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
