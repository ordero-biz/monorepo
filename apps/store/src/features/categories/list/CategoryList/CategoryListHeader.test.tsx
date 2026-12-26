import { screen } from '@testing-library/react';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { CategoryListHeader } from './CategoryListHeader';

vi.mock('../CreateCategory', () => ({
  CreateCategoryDialogTrigger: () => (
    <button type="button">Add category</button>
  ),
}));

const { setup } = prepareStoreSetup({
  component: CategoryListHeader,
});

describe('CategoryListHeader', () => {
  it('renders the category title and create action', () => {
    setup();

    expect(screen.getByRole('heading', { name: 'Categories' })).toBeVisible();
    expect(
      screen.queryByRole('navigation', { name: 'Breadcrumb' })
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add category' })).toBeVisible();
  });
});
