import type { Page } from '@playwright/test';
import { draftSupply, expect, supplyPath, test } from './fixtures/supply';

test.use({ viewport: { width: 1440, height: 900 } });

test.beforeEach(async ({ savedSupply }) => {
  await savedSupply.replace({
    supplyEntries: Array.from({ length: 500 }, (_, index) => ({
      ...draftSupply.supplyEntries[0],
      id: index + 1,
    })),
    totalPrice: 5000,
  });
});

const scrollToMiddle = (page: Page) =>
  page.locator('form tbody').evaluate((body) => {
    const rect = body.getBoundingClientRect();
    window.scrollBy(0, rect.top + (rect.height - window.innerHeight) / 2);
    return window.scrollY;
  });

const checkPosition = async (page: Page, position: number) => {
  expect(position).toBeGreaterThan(10000);
  await expect(
    page.getByLabel('Quantity for row 250', { exact: true })
  ).toBeInViewport();
  await expect
    .poll(() => page.evaluate((y) => Math.abs(window.scrollY - y), position))
    .toBeLessThan(65);
};

test('hydrates a draft scrolled before the client scripts load', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const scripts = Promise.withResolvers<void>();
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() === 'script') await scripts.promise;
    await route.continue();
  });
  await page.goto(supplyPath, { waitUntil: 'commit' });
  const first = await page
    .getByLabel('Quantity for row 1', { exact: true })
    .evaluateHandle((element) => element);
  const position = await scrollToMiddle(page);
  scripts.resolve();
  await checkPosition(page, position);
  expect(errors).toEqual([]);
  // Row one is pinned. Hydration recovery would replace this server node.
  expect(await first.evaluate((element) => element.isConnected)).toBe(true);
});

test('restores a large saved draft on reload and Back', async ({ page }) => {
  await page.goto(supplyPath);
  await page.getByRole('combobox', { name: 'Supplier', exact: true }).click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  const position = await scrollToMiddle(page);
  await checkPosition(page, position);
  await page.reload();
  await checkPosition(page, position);
  await page.goto('/warehouse/supplies/add');
  await page.goBack();
  await checkPosition(page, position);
  const quantity = page.getByLabel('Quantity for row 250', { exact: true });
  await quantity.fill('7');
  await quantity.blur();
  await expect(quantity).toHaveValue('7');
});
