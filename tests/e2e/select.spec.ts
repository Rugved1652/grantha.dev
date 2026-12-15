import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { choose } from '../choose';

test('Vayu Select keeps keyboard focus, announces the active option and cancels without committing', async ({
  page,
}) => {
  await page.goto('/reference/list-users');
  await page.locator('.playground:not([inert])').waitFor();
  await expect(page.locator('select')).toHaveCount(0);
  const status = page.getByRole('combobox', { name: 'status', exact: true });
  await expect(status).toHaveClass(/vayuSelect/);
  await status.press('End');
  const menu = page.getByRole('listbox', { name: 'status' });
  const invited = menu.getByRole('option', { name: 'invited' });
  await expect(invited).toHaveAttribute('data-active', 'true');
  await expect(status).toHaveAttribute(
    'aria-activedescendant',
    (await invited.getAttribute('id'))!
  );
  await expect(status).toBeFocused();
  await expect(menu.getByRole('option', { selected: true })).toHaveText('All');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await status.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(status).toHaveText('All');
  await status.pressSequentially('ina');
  await status.press('Enter');
  await expect(status).toHaveText('inactive');
  await status.press('Space');
  await status.press('Home');
  await status.press('Tab');
  await expect(menu).toHaveCount(0);
  await expect(status).not.toBeFocused();
  await expect(status).toHaveText('inactive');
  await status.click();
  await page.getByRole('heading', { name: 'List users' }).click();
  await expect(menu).toHaveCount(0);
});

test('a Vayu menu opens inside the quote dialog, dismisses separately and remains usable on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 722 });
  await page.goto('/pricing');
  await page.getByRole('button', { name: 'Contact us', exact: true }).click();
  const dialog = page.getByRole('dialog');
  const service = dialog.getByRole('combobox', { name: 'Service' });
  await service.click();
  const menu = dialog.getByRole('listbox');
  await expect(menu).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(service).toBeFocused();
  await choose(service, /^Docs migration/);
  await expect(service).toHaveText(/^Docs migration/);
  await expect(dialog.locator('select')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});

test('scrolling a Vayu trigger out of view closes its menu without committing a choice', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 590 });
  await page.goto('/specification#document');
  const trigger = page.getByRole('combobox', { name: 'Specification section' });
  await trigger.click();
  const menu = page.getByRole('listbox', { name: 'Specification section' });
  await expect(menu).toBeVisible();
  await trigger.press('ArrowDown');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(trigger).not.toBeInViewport();
  await expect(menu).toHaveCount(0);
  await expect(trigger).toHaveText('All sections');
});
