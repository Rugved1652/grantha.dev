import { choose } from '../choose';
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';

test('keeps the starter homepage out of the website and links directly to the API', async ({
  page,
  request,
}) => {
  expect((await request.get('/examples')).status()).toBe(404);
  expect(await (await request.get('/sitemap.xml')).text()).not.toContain('/examples');
  await page.goto('/');
  await expect(page.locator('a[href="/examples"], .landing')).toHaveCount(0);
  await page.getByRole('link', { name: 'API playground', exact: true }).click();
  await expect(page).toHaveURL(/\/reference$/);
  await expect(page.locator('a[href="/examples"]')).toHaveCount(0);
  await page.locator('.indexRow[href="/reference/list-webhooks"]').click();
  await expect(page).toHaveURL(/reference\/list-webhooks$/);
  await expect(page.locator('h1')).toHaveText('List webhooks');
});

test('keeps previous and next controls on the correct edges even for a single link', async ({
  page,
}) => {
  await page.goto('/reference/list-webhooks');
  const previous = page.locator('.pager a[rel=prev]');
  const next = page.locator('.pager a[rel=next]');
  await expect(previous).toHaveAttribute('href', '/reference/get-project');
  await expect(next).toHaveAttribute('href', '/reference/test-webhook');
  const article = await page.locator('.manual').boundingBox();
  const left = await previous.boundingBox();
  const right = await next.boundingBox();
  if (!article || !left || !right) throw Error('Missing pager bounds.');
  expect(left.x).toBeCloseTo(article.x, 0);
  expect(left.y).toBeCloseTo(right.y, 0);
  expect(right.x + right.width).toBeCloseTo(article.x + article.width, 0);
  expect(left.x + left.width).toBeLessThan(right.x);
  await next.click();
  await expect(page).toHaveURL(/test-webhook$/);
  await expect(previous).toHaveAttribute('href', '/reference/list-webhooks');
  await expect(next).toHaveAttribute('href', '/reference/list-events');
  await next.click();
  await expect(page).toHaveURL(/list-events$/);
  await expect(next).toHaveCount(0);
  expect((await previous.boundingBox())?.x).toBeCloseTo(article.x, 0);
  await page.goto('/reference/list-users');
  await expect(previous).toHaveCount(0);
  const only = await next.boundingBox();
  if (!only) throw Error('No next page');
  expect(only.x + only.width).toBeCloseTo(article.x + article.width, 0);
});

test('stacks the pager after the response on phones and fits intermediate widths', async ({
  page,
}) => {
  await page.goto('/reference');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 375, 800, 801, 1041, 1081, 1230, 1280]) {
    await page.setViewportSize({ width, height: 765 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const clipped = await page
      .locator('.brand strong')
      .evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(clipped, `Brand clipped at ${width}px`).toBe(false);
    if (width > 600) {
      const wrapped = await page
        .locator('.top .search')
        .evaluate((search) =>
          [...search.children].some(
            (child) =>
              child.clientHeight > search.clientHeight || child.scrollWidth > child.clientWidth
          )
        );
      expect(wrapped, `Search or shortcut wrapped at ${width}px`).toBe(false);
    }
  }
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/reference/list-webhooks');
  await page.locator('.playground:not([inert])').waitFor();
  const controls = await page.locator('.pager').boundingBox();
  const response = await page.locator('.response').boundingBox();
  if (!controls || !response) throw Error('Missing playground');
  expect(controls.y).toBeGreaterThan(response.y + response.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const status = await page.locator('.responses summary code').last().boundingBox();
  expect(status?.height).toBeLessThan(30);
  await page.locator('.pager [rel=prev]').click();
  await expect(page).toHaveURL(/get-project$/);
});

test('checks accessibility on the endpoint index, auth form and payload editor', async ({
  page,
}) => {
  await page.goto('/reference');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('button', { name: 'Authorize', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');
  await page.goto('/reference/create-user');
  await page.locator('.playground:not([inert])').waitFor();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('finds and filters operations in the full reference', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Browse all endpoints' }).click();
  await expect(page).toHaveURL(/\/reference$/);
  const results = page.locator('.indexRow');
  await expect(results).toHaveCount(13);
  await choose(page.getByLabel('Filter by method'), 'PATCH');
  await expect(results).toHaveCount(1);
  const query = page.getByLabel('Filter endpoints');
  await query.fill('nothing-matches');
  await expect(results).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await query.fill('teams POST');
  await expect(results).toHaveCount(1);
  await results.first().click();
  await expect(page).toHaveURL(/create-team$/);
  await expect(page.getByRole('button', { name: 'Send request' })).toBeVisible();
});
