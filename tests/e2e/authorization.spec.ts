import { choose } from '../choose';
import { test, expect, type Page } from '@playwright/test';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('shares a key with protected endpoints only and clears it on request', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/reference');
  await button(page, 'Authorize').click();
  const dialog = page.getByRole('dialog');
  const key = dialog.getByLabel('apiKey', { exact: true });
  await key.fill('grantha_demo');
  await expect(key).toHaveAttribute('type', 'password');
  await dialog.getByRole('button', { name: 'Show credential' }).last().click();
  await expect(key).toHaveAttribute('type', 'text');
  await button(page, 'Apply').click();
  await page.locator('.indexRow[href="/reference/list-webhooks"]').click();
  await expect(page.locator('.sharedAuth')).toContainText('Using saved');
  const inline = page.locator('.request').getByLabel('apiKey', { exact: true });
  await expect(inline).toHaveValue('grantha_demo');
  await expect(inline).toHaveAttribute('type', 'password');
  const request = page.waitForRequest('**/sandbox/v1/webhooks');
  await button(page, 'Send request').click();
  expect((await request).headers()['x-api-key']).toBe('grantha_demo');
  await expect(page.locator('.status')).toHaveText('200 OK');
  await button(page, 'Copy cURL').click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('X-API-Key: <api-key>');
  expect(copied).not.toContain('grantha_demo');
  await page.getByRole('tab', { name: 'Preview', exact: true }).click();
  await expect(page.locator('.requestPreview')).toContainText('<api-key>');
  await expect(page.locator('.requestPreview')).not.toContainText('grantha_demo');
  await page.getByRole('tab', { name: 'Playground', exact: true }).click();
  await inline.fill('one-off');
  await button(page, 'Copy cURL for this endpoint').click();
  await expect(page.locator('.endpointActions .copied')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(copied);
  await button(page, 'Send request').click();
  await expect(page.locator('.status')).toHaveText('401 Unauthorized');
  await button(page, 'Use saved credentials').click();
  await expect(inline).toHaveValue('grantha_demo');
  await page.locator('.pager [rel=next]').click();
  await expect(page).toHaveURL(/test-webhook$/);
  const delivery = page.waitForRequest('**/sandbox/v1/webhooks/test');
  await button(page, 'Send request').click();
  const headers = (await delivery).headers();
  expect(headers['x-api-key']).toBeUndefined();
  expect(headers.authorization).toBeUndefined();
  await expect(page.locator('.resultStats .status')).toHaveText('202 Accepted');
  await page.locator('.pager [rel=next]').click();
  await expect(page).toHaveURL(/list-events$/);
  const publicRequest = page.waitForRequest('**/sandbox/v1/events');
  await button(page, 'Send request').click();
  expect((await publicRequest).headers()['x-api-key']).toBeUndefined();
  await choose(page.getByLabel('Authentication scheme'), 'apiKey');
  await expect(inline).toHaveValue('grantha_demo');
  await button(page, 'Authorize').click();
  await button(page, 'Clear all keys').click();
  await expect(page.locator('.authDialog')).toHaveCount(0);
  await expect(inline).toHaveValue('');
});

test('keeps auth in memory, discards canceled edits and clears on reload', async ({ page }) => {
  await page.goto('/reference/list-webhooks');
  const inline = page.locator('.request').getByLabel('bearerAuth', { exact: true });
  await button(page, 'Authorize').click();
  const dialog = page.getByRole('dialog');
  const token = dialog.getByLabel('bearerAuth', { exact: true });
  await token.fill('demo-tab-only');
  await button(page, 'Apply').click();
  await expect(inline).toHaveValue('demo-tab-only');
  await button(page, 'Authorize').click();
  await token.fill('discard-me');
  await button(page, 'Cancel').click();
  await expect(inline).toHaveValue('demo-tab-only');
  expect(
    await page.evaluate(() =>
      JSON.stringify([localStorage, sessionStorage, document.cookie, location.href])
    )
  ).not.toContain('demo-tab-only');
  await page.reload();
  await page.locator('.playground:not([inert])').waitFor();
  await expect(inline).toHaveValue('');
});
