import { choose } from '../choose';
import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { site } from '../../grantha.config';

test('lets readers pause the lettering and stops it when the hero is off screen', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const artwork = page.getByRole('img', { name: 'Meet Grantha.dev' });
  const motion = () =>
    artwork.evaluate((node) => {
      const animations = node.getAnimations({ subtree: true });
      return [...new Set(animations.map((animation) => animation.playState))];
    });
  const trace = artwork.locator('.inkRibbon:visible').first();
  const offset = () => trace.evaluate((path) => getComputedStyle(path).strokeDashoffset);
  await expect.poll(motion).toEqual(['running']);
  const initial = await offset();
  await expect.poll(offset).not.toEqual(initial);

  await page.getByRole('button', { name: 'Pause animation' }).click();
  const play = page.getByRole('button', { name: 'Play animation' });
  await expect(play).toBeVisible();
  await expect.poll(motion).toEqual(['paused']);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(artwork).not.toBeInViewport();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(artwork).toBeInViewport();
  await expect.poll(motion).toEqual(['paused']);
  await play.press('Space');
  await expect.poll(motion).toEqual(['running']);

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect.poll(motion).toEqual(['paused']);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(motion).toEqual(['running']);
});

test('shows a complete still hero for reduced motion at both layouts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const artwork = page.getByRole('img', { name: 'Meet Grantha.dev' });
  await expect(page.getByRole('button', { name: /animation/i })).toHaveCount(0);
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    const design = artwork.locator('svg:visible');
    await expect(design).toHaveCount(1);
    const frame = await design.evaluate((svg) => {
      const intro = svg.querySelector('.moveMeet')!.getBoundingClientRect();
      const name = svg.querySelector('.moveName')!.getBoundingClientRect();
      const ribbon = getComputedStyle(svg.querySelector('.inkRibbon')!);
      return {
        animations: svg.getAnimations({ subtree: true }).length,
        stacked: intro.bottom < name.top,
        width: parseFloat(ribbon.strokeWidth),
        offset: parseFloat(ribbon.strokeDashoffset),
      };
    });
    expect(frame.animations).toBe(0);
    expect(frame.stacked).toBe(width === 375);
    expect(frame.width).toBeGreaterThan(0);
    expect(frame.offset).toBe(0);
  }
});

test('keeps the full Grantha.dev wordmark readable as the E expands', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  for (const width of [320, 660, 661, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const artwork = page.locator('.wordmark:visible');
    const gaps = await artwork.evaluate((svg) => {
      const animations = svg.getAnimations({ subtree: true });
      animations.forEach((animation) => animation.pause());
      const frame = svg.getBoundingClientRect();
      const first = svg.querySelector('.moveName > path')!;
      const e = svg.querySelector('.stretchDev')!;
      const v = svg.querySelector('.moveV')!;
      return [0, 1600, 3900, 5100, 6500].map((time) => {
        for (const animation of animations) animation.currentTime = time;
        const end = v.getBoundingClientRect();
        return Math.min(
          first.getBoundingClientRect().left - frame.left,
          end.left - e.getBoundingClientRect().right,
          frame.right - end.right
        );
      });
    });
    expect(Math.min(...gaps), `Wordmark clipped or overlapped at ${width}px`).toBeGreaterThan(0);
  }
});

test('shows the project identity, source and complete MIT terms', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('.productHeader .brand')).toHaveText('Grantha.dev');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    /^https:\/\/grantha\.dev\/?$/
  );
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
    'content',
    'Grantha.dev'
  );
  const map = await request.get('/sitemap.xml');
  expect(await map.text()).toContain('https://grantha.dev/guides/quickstart');
  const license = page.getByRole('button', { name: 'MIT License' });
  await license.click();
  const dialog = page.getByRole('dialog', { name: 'MIT License' });
  await expect(dialog).toBeVisible();
  const terms = (await readFile('LICENSE', 'utf8')).trim().split(/\r?\n\r?\n/);
  await expect(dialog.locator('h2, p')).toHaveText(terms);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  const source = page.getByRole('link', { name: 'Open Source' });
  const github = page.locator('header').getByRole('link', { name: 'GitHub' });
  await expect(github).toHaveAttribute('href', site.repository || '#open-source');
  await expect(source).toHaveAttribute('href', site.repository || '#open-source');
  if (site.repository) {
    await expect(page.getByRole('link', { name: 'View on GitHub' })).toHaveAttribute(
      'href',
      site.repository
    );
    await expect(page.locator('footer').getByRole('link', { name: 'GitHub' })).toHaveAttribute(
      'href',
      site.repository
    );
    await expect(page.getByText(/repository coming soon/i)).toHaveCount(0);
  } else {
    await github.click();
    await expect(page.getByText('GitHub repository coming soon')).toBeInViewport();
    await expect(page.getByRole('link', { name: 'Create your docs' })).toHaveAttribute(
      'href',
      '/guides/quickstart'
    );
    await page.getByRole('link', { name: 'Back to top' }).click();
    await expect(license).toBeInViewport();
  }
  await page.getByRole('link', { name: 'How it works' }).click();
  await expect(page.getByRole('heading', { name: 'From spec to site' })).toBeInViewport();
});

test('explains Grantha.dev and runs the same operation as the full playground', async ({
  page,
}) => {
  const sent: string[] = [];
  page.on('request', (req) => {
    const path = new URL(req.url()).pathname;
    if (path.startsWith('/sandbox/')) sent.push(path);
  });
  await page.goto('/');
  await expect(page).toHaveTitle('Grantha.dev — Interactive API docs with MDX and OpenAPI');
  await expect(page.locator('h1')).toHaveText('Create API docs with a live playground.');
  const demo = page.getByRole('region', { name: 'Try the API' });
  await expect(demo).toContainText('Example response');
  await expect(demo).toContainText('Olivia Martin');
  await demo.getByRole('button', { name: 'cURL' }).click();
  await expect(demo.locator('pre')).toContainText('/sandbox/v1/users/usr_01HQ8X');
  expect(sent).toEqual([]);
  // Hold the first request so we also check what a screen reader hears on a slow connection.
  const pending = Promise.withResolvers<void>();
  await page.route(
    '**/sandbox/v1/users/usr_01HQ8X',
    async (route) => {
      await pending.promise;
      await route.continue();
    },
    { times: 1 }
  );
  try {
    await demo.getByRole('button', { name: 'Send' }).click();
    await expect(demo.getByRole('status')).toHaveText('Sending…');
  } finally {
    pending.resolve();
  }
  await expect(demo.getByRole('status')).toHaveText(/200 OK.*\d+(\.\d+)? (ms|s).*\d+ B/);
  expect(sent).toEqual(['/sandbox/v1/users/usr_01HQ8X']);
  const timing = demo.getByRole('button', { name: 'Timing', exact: true });
  await timing.click();
  await expect(demo.getByText('Time to headers')).toBeVisible();
  await expect(demo.getByText('Read body')).toBeVisible();
  await demo.getByRole('button', { name: 'Send' }).click();
  await expect(demo.getByText('Average of last 2')).toBeVisible();
  await choose(demo.getByLabel('Demo endpoint'), /\/teams\//);
  await expect(timing).toHaveCount(0);
  await expect(demo).toContainText('Example response');
  await demo.getByRole('button', { name: 'Send' }).click();
  await expect(demo).toContainText('200 OK');
  await expect(demo.locator('pre')).toContainText('Design');
  expect(sent.at(-1)).toBe('/sandbox/v1/teams/tm_01');
  await demo.getByRole('link', { name: 'Open playground' }).click();
  await expect(page).toHaveURL(/\/reference\/get-team$/);
  await page.locator('.brand').click();
  await expect(page.locator('h1')).toContainText('live playground');
  await page.getByRole('link', { name: 'Get started' }).click();
  await expect(page).toHaveURL(/\/guides\/quickstart$/);
  await expect(page.getByRole('heading', { name: 'Usage guide', level: 1 })).toBeVisible();
});

test('keeps starter archives off the public site and out of search results', async ({
  page,
  request,
}) => {
  for (const path of ['/', '/guides/quickstart']) {
    await page.goto(path);
    await expect(page.locator('a[href*=".zip" i]')).toHaveCount(0);
    await expect(
      page.getByText(/download (?:the )?(?:template|starter)|starter SHA-256/i)
    ).toHaveCount(0);
  }
  for (const path of ['/grantha-starter.zip', '/grantha-starter.zip.sha256']) {
    expect((await request.get(path)).status()).toBe(404);
  }
  const search = await request.get('/search.json');
  expect(search.ok()).toBe(true);
  expect(await search.text()).not.toMatch(/grantha-starter\.zip|download the starter/i);
});

test('offers all three interactive workflow examples', async ({ page }) => {
  await page.goto('/');
  const code = page.locator('#workflow-example pre');
  await expect(code).toContainText('npx create-grantha@latest my-docs');
  await page.getByRole('button', { name: /Add an OpenAPI spec/ }).click();
  await expect(code).toContainText('operationId: ping');
  await page.getByRole('button', { name: /Write guides in MDX/ }).click();
  await expect(code).toContainText('<Playground id="ping" />');
  await page.getByRole('link', { name: 'Explore MDX components' }).click();
  await expect(page).toHaveURL(/\/guides\/writing-mdx$/);
  await expect(page.locator('article')).toContainText('content/docs/status.mdx');
});

test('copies the install command, demo cURL, JSON and MDX code to the clipboard', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  await page.getByRole('button', { name: 'MIT License' }).click();
  await page.getByRole('button', { name: 'Copy license' }).click();
  await expect.poll(clipboard).toBe(await readFile('LICENSE', 'utf8'));
  await page.getByRole('button', { name: 'Close license' }).click();
  await page.getByRole('button', { name: /Copy install command/ }).click();
  await expect.poll(clipboard).toBe('npx create-grantha@latest');
  await page.getByRole('button', { name: 'Copy JSON' }).click();
  await expect.poll(clipboard).toContain('"name": "Olivia Martin"');
  await page.getByRole('button', { name: 'cURL', exact: true }).click();
  await page.getByRole('button', { name: 'Copy cURL', exact: true }).click();
  await expect.poll(clipboard).toContain('/sandbox/v1/users/usr_01HQ8X');
  await page.goto('/guides/openapi');
  await page.getByRole('button', { name: 'Copy content/openapi.yaml' }).click();
  await expect.poll(clipboard).toBe(await page.locator('.guideCode pre').nth(1).textContent());
  await expect.poll(clipboard).toContain('\n  /ping:\n    get:\n');
});

test('supports compact navigation and theme changes without overflowing the page', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 350, 375, 390, 540, 768, 801, 901, 1024, 1141, 1280, 1536]) {
    await page.setViewportSize({ width, height: 845 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), String(width)).toBe(
      width
    );
    const button = page.getByRole('button', { name: 'Send', exact: true });
    await expect(button).toBeInViewport({ ratio: 0.5, timeout: 2000 });
    await expect(page.locator('header').getByRole('link', { name: 'GitHub' })).toBeInViewport({
      ratio: 1,
    });
    const clipped = await page
      .locator('.product .brand strong, .productActions .copy')
      .evaluateAll((items) => items.some((el) => el.scrollWidth > el.clientWidth));
    expect(clipped, `Brand or install command clipped at ${width}px`).toBe(false);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole('button', { name: 'Switch theme' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  const menu = page.getByRole('button', { name: 'Main menu' });
  await menu.click();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await expect(page.locator('.productHeader a[href="/examples"]')).toHaveCount(0);
  await page.getByRole('link', { name: 'API playground', exact: true }).click();
  await expect(page).toHaveURL(/\/reference$/);
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('passes accessibility checks on the public site and code samples', async ({ page }) => {
  await page.goto('/');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('button', { name: 'Switch theme' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('button', { name: 'MIT License' }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');
  await page.goto('/guides/openapi');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
