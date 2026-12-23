import { screen } from '@testing-library/react';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { SuppliersListHeader } from './SuppliersListHeader';

vi.mock('@/features/suppliers/list/CreateSupplier', () => ({
  CreateSupplierDialogTrigger: () => (
    <button type="button">Add supplier</button>
  ),
}));

const { setup } = prepareStoreSetup({
  component: SuppliersListHeader,
});

describe('SuppliersListHeader', () => {
  it('renders the suppliers title and create action', () => {
    setup();

    expect(screen.getByRole('heading', { name: 'Suppliers' })).toBeVisible();
    expect(
      screen.queryByRole('navigation', { name: 'Breadcrumb' })
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add supplier' })).toBeVisible();
  });
});
