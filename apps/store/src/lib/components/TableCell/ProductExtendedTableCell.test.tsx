import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { ProductExtendedTableCell } from './ProductExtendedTableCell';

const { setup } = prepareStoreSetup({
  component: ProductExtendedTableCell,
  props: {
    name: 'Jasmine Rice 5kg',
    sku: 'RICE-5KG',
  },
});

describe('ProductExtendedTableCell', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the product image placeholder, name, and SKU', () => {
    setup();

    expect(screen.getByText('JR')).toBeVisible();
    expect(screen.getByText('Jasmine Rice 5kg')).toBeVisible();
    expect(screen.getByText('RICE-5KG')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Copy SKU' })).toBeVisible();
  });

  it('copies the SKU when the copy button is clicked', async () => {
    const user = userEvent.setup();
    const writeTextSpy = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue(undefined);

    setup();

    await user.click(screen.getByRole('button', { name: 'Copy SKU' }));

    expect(writeTextSpy).toHaveBeenCalledWith('RICE-5KG');
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeVisible();
  });
});
