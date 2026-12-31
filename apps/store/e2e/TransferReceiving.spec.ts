import {
  draftTransfer,
  expect,
  returnToEditor,
  test,
  transferPath,
} from './fixtures/transfer';

test.use({ viewport: { width: 1440, height: 900 } });

const products = (length: number) =>
  Array.from({ length }, (_, index) => ({
    ...draftTransfer.transferEntries[0],
    id: index + 1,
    quantity: 2 + (index % 3),
    productVariant: {
      ...draftTransfer.transferEntries[0].productVariant,
      id: index + 11,
      name: `Product ${index + 1}`,
    },
  }));

for (const length of [30, 31]) {
  test(`Receiving mounts the expected counts at ${length} products`, async ({
    page,
    savedTransfer,
  }) => {
    await savedTransfer.replace({
      status: 'IN_TRANSIT',
      transferEntries: products(length),
    });
    await page.goto(transferPath);
    const table = page.getByRole('table', { name: 'Transfer entries' });
    const counts = table.getByLabel(/^Received quantity of Product /);
    await expect(
      table.getByLabel(`Received quantity of Product ${length}`, {
        exact: true,
      })
    ).toBeVisible();
    if (length === 30) {
      await expect(counts).toHaveCount(30);
    } else {
      await expect(table).toHaveAttribute('aria-rowcount', '32');
      await expect.poll(() => counts.count()).toBeLessThan(length);
    }
  });
}

for (const status of ['IN_TRANSIT', 'REJECTED'] as const) {
  const action = status === 'REJECTED' ? 'Receive return' : 'Receive';
  test(`${action} preserves counts across a focus refetch that moves a product offscreen`, async ({
    page,
    savedTransfer,
  }) => {
    const entries = products(60);
    await savedTransfer.replace({ status, transferEntries: entries });
    await page.goto(transferPath);
    const match = page.getByRole('button', { name: 'Match all sent' });
    await match.click();
    await expect(match).toBeDisabled();
    const first = page.getByLabel('Received quantity of Product 1', {
      exact: true,
    });
    const middle = page.getByLabel('Received quantity of Product 30', {
      exact: true,
    });
    await first.fill('0');
    await page
      .getByLabel('Received quantity of Product 2', { exact: true })
      .focus();
    await expect(first).toHaveValue('0');
    [entries[0], entries[29]] = [entries[29], entries[0]];
    await savedTransfer.replace({ transferEntries: entries });
    await returnToEditor(page);
    await expect(middle).toHaveValue('4');
    await expect(first).toHaveCount(0);
    await page
      .getByRole('table', { name: 'Transfer entries' })
      .evaluate((element) => {
        const { top, height } = element.getBoundingClientRect();
        window.scrollBy(0, top + (height - window.innerHeight) / 2);
      });
    await expect(first).toHaveValue('0');
    await first.fill('2');
    await expect(match).toBeDisabled();
    await page.getByRole('button', { name: action, exact: true }).click();
    await expect(page.getByRole('dialog')).toContainText(
      status === 'REJECTED' ? 'Receive return' : 'Receive transfer'
    );
  });

  test(`${action} reveals a missing offscreen count and recovers with Match all sent`, async ({
    page,
    savedTransfer,
  }) => {
    await savedTransfer.replace({ status, transferEntries: products(60) });
    await page.goto(transferPath);
    const match = page.getByRole('button', { name: 'Match all sent' });
    const count = page.getByLabel('Received quantity of Product 30', {
      exact: true,
    });
    const review = page.getByRole('button', { name: action, exact: true });
    await match.click();
    await expect(match).toBeDisabled();
    const table = page.getByRole('table', { name: 'Transfer entries' });
    await expect(table).toHaveAttribute('aria-rowcount', '61');
    await expect(count).toHaveCount(0);
    await table.evaluate((element) => {
      const { top, height } = element.getBoundingClientRect();
      window.scrollBy(0, top + (height - window.innerHeight) / 2);
    });
    await expect(count).toHaveValue('4');
    await count.focus();
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(count).not.toBeInViewport();
    await expect(count).toBeFocused();
    const nextRow = table.getByRole('row', { name: /^Product 31 / });
    for (const name of ['Copy SKU', 'Copy barcode']) {
      await page.keyboard.press('Tab');
      await expect(nextRow.getByRole('button', { name })).toBeFocused();
    }
    await page.keyboard.press('Tab');
    await expect(
      page.getByLabel('Received quantity of Product 31', { exact: true })
    ).toBeFocused();
    await count.clear();
    await expect(match).toBeEnabled();
    await page
      .getByLabel('Received quantity of Product 1', { exact: true })
      .focus();
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(count).toHaveCount(0);
    await review.click();
    await expect(count).toBeFocused();
    await expect(count).toBeInViewport();
    await expect(count).toHaveAccessibleDescription(
      'Received quantity is required'
    );
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await match.click();
    await expect(count).toHaveValue('4');
    await expect(count).not.toHaveAttribute('aria-invalid', 'true');
    await expect(
      page.getByRole('button', { name: 'Go to first product error' })
    ).toHaveCount(0);
    await review.click();
    await expect(page.getByRole('dialog')).toContainText(
      status === 'REJECTED' ? 'Receive return' : 'Receive transfer'
    );
  });
}
