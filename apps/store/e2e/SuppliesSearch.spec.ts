import { expect, test } from './fixtures/supply';

test('searches supplies by supply or invoice number through the URL', async ({
  page,
}) => {
  await page.goto('/warehouse/supplies?page=1&size=10');

  const searchField = page
    .getByRole('search')
    .getByRole('searchbox', { name: 'Search supplies' });
  const supply = page.getByRole('link', { name: 'SUP-009' });
  await expect(supply).toBeVisible();

  await searchField.pressSequentially('sup-1', { delay: 50 });
  await expect(page).toHaveURL(/\/supplies\?page=1&size=10&search=sup-1$/);
  await expect(page.getByText('No supplies match your search.')).toBeVisible();
  await expect(supply).toHaveCount(0);
  await expect(searchField).toBeFocused();

  await searchField.fill('INV-ORIG');
  await expect(page).toHaveURL(/search=INV-ORIG$/);
  await expect(supply).toBeVisible();

  await page.reload();
  await expect(searchField).toHaveValue('INV-ORIG');
  await expect(supply).toBeVisible();

  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page).toHaveURL(/\/supplies\?page=1&size=10$/);
  await expect(searchField).toHaveValue('');
});
