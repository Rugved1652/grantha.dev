import { choose } from '../choose';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the generated MDX homepage links to its own guides and API reference', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Developer documentation · Library API');
  await expect(page.locator('.brand')).toHaveText('Library');
  await expect(page.locator('.sidebar')).toHaveCount(0);
  await expect(page.locator('.eyebrow')).toContainText('2.0.0');
  await expect(page.locator('.homeResources a:not(.allEndpoints)')).toHaveCount(2);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('link', { name: 'Get started', exact: true }).click();
  await expect(page).toHaveURL(/\/guides\/introduction\/?$/);
  await page.locator('.brand').click();
  await page.locator('.allEndpoints').click();
  await expect(page).toHaveURL(/\/reference\/?$/);
  await expect(page.locator('.indexRow')).toHaveCount(2);
  await expect(page.locator('.referenceSource strong')).toHaveText('Library API');
  await expect(page.locator('.referenceSection h2 a')).toHaveText(['API Reference']);
  await expect(page.locator('.sidebar a[href*="specification"], .resourceLinks')).toHaveCount(0);
});

test('Vayu components hydrate in exported MDX without a Next.js server', async ({ page }) => {
  await page.goto('/guides/errors/');
  const timing = page.getByRole('button', { name: 'When can I retry a rate-limited request?' });
  await timing.press('Enter');
  await expect(timing).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.guideDetails')).toContainText('Retry-After: 60');
  await page.keyboard.press('Control+k');
  const search = page.getByRole('searchbox');
  await expect(search).toBeFocused();
  await search.fill('rate-limited request');
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Errors' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(timing).toBeFocused();
});

test('exports MDX, public downloads, operation links and server-specific credentials', async ({
  page,
  request,
}) => {
  const spec = await (await request.get('/openapi.json')).json();
  expect(spec.info.title).toBe('Library API');
  expect((await request.get('/sandbox/v1/users')).status()).toBe(404);
  const index = await (await request.get('/search.json')).json();
  expect(index['/reference/find-book']).toContain('isbn');
  await page.goto('/');
  await expect(page).toHaveTitle(/Library API/);
  await expect(page.locator('meta[name="application-name"]')).toHaveAttribute('content', 'Library');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    spec.info.description
  );
  await expect(page.locator('.landing h1')).toHaveText('Build with Library');
  await expect(page.locator('.homeResources')).toContainText('Books');
  await page.getByRole('button', { name: 'Authorize', exact: true }).click();
  const auth = page.getByRole('dialog');
  await auth.getByLabel('publicKey', { exact: true }).fill('region-test');
  await expect(auth.locator('.authScope')).toHaveText('https://us.example.test/api/');
  await auth.getByRole('button', { name: 'Apply' }).click();
  await page.locator('.homeResources a').first().click();
  await expect(page).toHaveURL(/\/reference\/find-book\/?$/);
  await expect(page.locator('h1')).toHaveText('Retrieve a book');
  await expect(page.locator('.response pre')).toContainText('The Glass City');
  const secret = page.locator('.request').getByLabel('publicKey', { exact: true });
  await expect(secret).toHaveValue('region-test');
  const path = page.getByRole('group', { name: 'path parameters reference' });
  await path.getByRole('button', { name: 'cURL', exact: true }).click();
  await expect(path.locator('pre')).toContainText(
    'us.example.test/api/books/9780123456789?edition=2'
  );
  await expect(path.locator('pre')).toContainText('key=%3Capi-key%3E');
  await expect(path).not.toContainText('region-test');
  await page.getByRole('tab', { name: 'Code', exact: true }).click();
  await expect(page.locator('.snippet')).not.toContainText('region-test');
  await expect(page.locator('.snippet')).toContainText('us.example.test');
  await page.getByRole('tab', { name: 'Playground', exact: true }).click();
  await choose(page.getByLabel('region', { exact: true }), 'eu');
  await choose(page.getByLabel('Authentication scheme'), 'publicKey');
  await expect(secret).toHaveValue('');
  await expect(path.locator('pre')).toContainText('eu.example.test/api/');
  await choose(page.getByLabel('region', { exact: true }), 'us');
  await expect(secret).toHaveValue('region-test');
  await page.locator('.pager [rel=next]').click();
  await expect(page.locator('h1')).toHaveText('Update metadata');
  await expect(page.getByLabel('Request body', { exact: true })).toHaveValue(/The Glass City/);
  await expect(page.locator('.authControl')).toHaveCount(0);
  if (process.env.GRANTHA_PLAYGROUND_MODE === 'read-only') {
    let sent = false;
    await page.route('https://**.example.test/**', (route) => {
      sent = true;
      return route.abort();
    });
    await expect(page.locator('.previewOnly')).toHaveText(/Sending is disabled/);
    await expect(page.getByRole('button', { name: 'Send request' })).toHaveCount(0);
    await page.getByLabel('Request body', { exact: true }).press('Control+Enter');
    await page.getByRole('tab', { name: 'Code', exact: true }).click();
    await expect(page.locator('.snippet pre')).toContainText('curl --request PUT');
    expect(sent).toBe(false);
  }
  await page.getByRole('link', { name: 'Guides', exact: true }).click();
  await expect(page.locator('.guide')).toContainText('Find a book by ISBN.');
  await expect(page.locator('.guide')).not.toContainText('local sandbox');
});

test('uses the selected content type and named examples on exported reference pages', async ({
  page,
}) => {
  await page.goto('/reference/find-book/');
  await page.locator('.playground:not([inert])').waitFor();
  const success = page.getByRole('group', { name: '200 response reference' });
  await success.getByRole('button', { name: 'JSON', exact: true }).click();
  await expect(success.locator('pre')).toContainText('The Glass City');
  await expect(success.locator('pre')).not.toContainText('Administrator');
  await choose(page.getByLabel('200 response media type'), 'text/plain');
  await expect(success.locator('pre')).toHaveText('The Glass City');
  await expect(
    success.getByRole('button', { name: 'Copy example for 200 response' })
  ).toBeEnabled();
  await page.locator('.responseDoc > summary').filter({ hasText: '404' }).click();
  const missing = page.getByRole('group', { name: '404 response reference' });
  await expect(missing.locator('pre')).toContainText('Book not found.');
  await choose(missing.getByLabel('404 response example'), 'Out of print');
  await expect(missing.locator('pre')).toContainText('This title is out of print.');
  await expect(success.locator('pre')).toHaveText('The Glass City');
  await page.locator('.pager [rel=next]').click();
  const body = page.getByRole('group', { name: 'request reference' });
  await body.getByRole('button', { name: 'JSON', exact: true }).click();
  await expect(body.locator('pre')).toContainText('Administrator');
  await expect(body.locator('pre')).not.toContainText('"id"');
  await choose(page.getByLabel('Request media type'), 'text/plain');
  await expect(page.getByLabel('Request body', { exact: true })).toHaveValue('A new title');
  await expect(body.locator('pre')).toHaveText('A new title');
  await choose(page.getByLabel('Content type', { exact: true }), 'application/json');
  await expect(body.locator('pre')).toContainText('The Glass City');
  await choose(page.getByLabel('Request media type'), 'multipart/form-data');
  await choose(body.getByLabel('Payload example'), 'Second edition');
  const title = page.locator('.request .upload').getByLabel('title');
  await expect(title).toHaveValue('The Glass City II');
  await expect(body.locator('pre')).toContainText('The Glass City II');
  await title.fill('New cover');
  await page.locator('.upload input[type=file]').setInputFiles({
    name: 'author-private.png',
    mimeType: 'image/png',
    buffer: Buffer.from('private bytes'),
  });
  expect(JSON.parse(await body.locator('pre').innerText())).toEqual({
    title: 'New cover',
    cover: '<file>',
  });
  await body.getByRole('button', { name: 'cURL', exact: true }).click();
  await expect(body.locator('pre')).toContainText('title=New cover');
  await expect(body.locator('pre')).toContainText('cover=@upload.bin');
  await expect(body.locator('pre')).not.toContainText('author-private');
  await expect(body.locator('pre')).not.toContainText('private bytes');
});

test('the exported Explorer previews the imported operations without sample integrations', async ({
  page,
}) => {
  await page.goto('/specification/');
  await expect(page.locator('.sidebar, .specPicker')).toHaveCount(0);
  await expect(page.locator('.top nav [aria-current]')).toHaveText('OpenAPI explorer');
  await expect(page.locator('.explorerDocument > strong')).toHaveText('Library API');
  const tabs = page.locator('.previewKinds');
  await expect(tabs.getByRole('link').locator('span')).toHaveText(['API', 'Auth', 'Overview']);
  await expect(page.locator('.manual h1')).toHaveText('Retrieve a book');
  await expect(page.locator('.endpointPath')).toContainText('/books/{isbn}');
  await page.getByRole('button', { name: 'Next definition' }).click();
  await expect(page.locator('.manual h1')).toHaveText('Update metadata');
  await expect(page.locator('.endpointRender')).toContainText('The Glass City');
  await tabs.getByText('Auth', { exact: true }).click();
  await expect(page.locator('.previewSecret')).toContainText('Bearer');
  await expect(page.locator('.previewOutput input')).toHaveCount(0);
  await expect(page.locator('select')).toHaveCount(0);
});
