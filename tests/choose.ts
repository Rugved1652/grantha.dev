import { expect, type Locator } from '@playwright/test';

// The Vayu listbox is portaled to the document or the nearest modal.
export const choose = async (trigger: Locator, option: string | RegExp) => {
  const control = trigger.and(trigger.page().getByRole('combobox'));
  await control.click();
  await expect(control).toHaveAttribute('aria-expanded', 'true');
  const id = await control.getAttribute('aria-controls');
  const list = trigger.page().locator('[role="listbox"][id="' + id + '"]');
  await list.getByRole('option', { name: option, exact: typeof option === 'string' }).click();
};
