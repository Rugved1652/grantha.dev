import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });

test('Vayu MDX blocks work with a keyboard and copy the unwrapped code', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByRole('link', { name: 'MDX examples' }).click();
  await expect(page).toHaveURL(/\/guides\/writing-mdx$/);
  await expect(page.getByRole('tablist', { name: 'Request language' })).toBeVisible();
  const curl = tab(page, 'cURL');
  const js = tab(page, 'JavaScript');
  await expect(curl).toHaveAttribute('aria-selected', 'true');
  await curl.press('ArrowRight');
  await expect(js).toBeFocused();
  const panel = page.getByRole('tabpanel', { name: 'JavaScript' });
  await expect(panel).toBeVisible();
  await expect(button(page, 'Copy Terminal')).toHaveCount(0);
  const code = panel.locator('pre');
  const original = (await code.textContent())!;
  expect(original).toContain("await fetch('/sandbox/v1/users?limit=2')\n");
  const toggle = button(page, 'Wrap lines in Browser console');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await toggle.click();
  await expect(code).toHaveCSS('white-space', 'pre');
  await toggle.click();
  await expect(code).toHaveCSS('white-space', 'pre-wrap');
  await button(page, 'Copy Browser console').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(original);
  await js.press('Home');
  await expect(curl).toBeFocused();
  await curl.press('End');
  await expect(js).toBeFocused();
  await js.press('ArrowRight');
  await expect(curl).toBeFocused();
  await expect(page.getByRole('note')).toHaveCount(2);
  await expect(page.locator('[data-vayu="badge"]').filter({ hasText: /^Beta$/ })).toBeVisible();
  const detail = button(page, 'What happens if I exceed the rate limit?');
  const description = page.getByRole('group', { name: 'What happens if I exceed the rate limit?' });
  await expect(detail).toHaveAttribute('aria-expanded', 'false');
  await detail.press('Enter');
  await expect(description).toContainText('429 Too Many Requests');
  await detail.press('Space');
  await expect(description).toBeHidden();
});

test('guide content stays readable and accessible in light and dark themes', async ({ page }) => {
  await page.goto('/guides/writing-mdx');
  await page.evaluate(() => document.fonts.ready);
  await tab(page, 'JavaScript').click();
  await button(page, 'What happens if I exceed the rate limit?').click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await button(page, 'Switch theme').click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  for (const width of [1024, 801, 390, 320]) {
    await page.setViewportSize({ width, height: 780 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect(
      await page
        .locator('.guideCode pre:visible')
        .evaluateAll((examples) =>
          examples.every((node) => node.scrollWidth <= node.clientWidth + 1)
        )
    ).toBe(true);
  }
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('search and authorization restore focus and discard unsaved secrets', async ({ page }) => {
  await page.goto('/reference/list-webhooks');
  await page.locator('.playground:not([inert])').waitFor();
  const authorize = button(page, 'Authorize');
  await authorize.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Authorize requests' });
  const key = dialog.getByLabel('apiKey', { exact: true });
  await key.fill('discarded-value');
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(authorize).toBeFocused();
  await authorize.click();
  await expect(key).toHaveValue('');
  await page.mouse.click(5, 5);
  await expect(dialog).toHaveCount(0);
  const search = page.locator('.top .search');
  await search.click();
  const query = page.getByRole('searchbox');
  await expect(query).toBeFocused();
  await query.fill('exceed the rate limit');
  const result = page.getByRole('dialog').getByRole('link', { name: 'Write MDX guides' });
  await expect(result).toBeVisible();
  await page.keyboard.press('Control+k');
  await expect(search).toBeFocused();
  await search.press('Enter');
  await expect(query).toHaveValue('');
  await query.fill('rate limit');
  await expect(result.locator('small')).toContainText('exceed the rate limit');
  await expect(page.getByRole('dialog').getByRole('link', { name: /Usage guide/ })).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 740 });
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(search).toBeFocused();
});

test('request and response tabs preserve the edited payload and expose validation errors', async ({
  page,
}) => {
  await page.goto('/reference/create-user');
  const editor = page.getByLabel('Request body', { exact: true });
  await editor.fill('{');
  await expect(editor).toHaveAttribute('aria-invalid', 'true');
  await expect(editor).toHaveAttribute(
    'aria-errormessage',
    (await page.locator('.payloadState').getAttribute('id'))!
  );
  const data = '{"name":"River","email":"river@example.com"}';
  await editor.fill(data);
  await expect(editor).toHaveAttribute('aria-invalid', 'false');
  await expect(editor).not.toHaveAttribute('aria-errormessage');
  await tab(page, 'Playground').press('ArrowRight');
  await expect(tab(page, 'Preview')).toBeFocused();
  await expect(page.locator('.requestPreview')).toContainText('river@example.com');
  await tab(page, 'Preview').press('End');
  await expect(tab(page, 'Code')).toBeFocused();
  await expect(page.locator('.snippet pre')).toContainText('curl --request POST');
  await tab(page, 'Code').press('Home');
  await expect(editor).toHaveValue(data);
  await editor.press('Control+Enter');
  await expect(page.locator('.resultStats .status')).toHaveText('201 Created');
  await tab(page, 'Body').press('ArrowRight');
  await expect(tab(page, 'Headers')).toBeFocused();
  await tab(page, 'Headers').press('ArrowRight');
  await expect(tab(page, 'Timing')).toBeFocused();
  await expect(page.locator('.timings')).toContainText('Time to headers');
  await expect(tab(page, 'Playground')).toHaveAttribute('aria-selected', 'true');
});
