import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  deleteCategories,
  getCategory,
  updateCategory,
} from '@/lib/client/api/categories';
import { clientRoutes, getCategoryDetailRoute } from '@/lib/client/routes';
import { CATEGORY_STATUS } from '@/lib/domain/categories/constants';
import type { Category } from '@/lib/domain/categories/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { CategoryDetail } from './CategoryDetail';

const routerReplaceMock = vi.fn();

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  useRouter: () => ({
    replace: routerReplaceMock,
  }),
}));

vi.mock('./CategoryDetailChildren', () => ({
  CategoryDetailChildren: ({ categoryId }: { categoryId: string }) => (
    <div>Child categories {categoryId}</div>
  ),
}));

vi.mock('@/lib/client/api/categories', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/categories')>(
    '@/lib/client/api/categories'
  )),
  deleteCategories: vi.fn(),
  getCategory: vi.fn(),
  updateCategory: vi.fn(),
}));

const deleteCategoriesMock = vi.mocked(deleteCategories);
const getCategoryMock = vi.mocked(getCategory);
const updateCategoryMock = vi.mocked(updateCategory);

const category: Category = {
  id: 2,
  name: 'Sneakers',
  sortOrder: 15,
  status: CATEGORY_STATUS.DRAFT,
  createdAt: '2026-07-01T11:22:53.562Z',
  parentCategory: {
    id: 1,
    name: 'Shoes',
    status: CATEGORY_STATUS.ACTIVE,
    createdAt: '2026-07-01T10:54:34.839Z',
  },
};

const { setup } = prepareStoreSetup({
  component: CategoryDetail,
  props: {
    categoryId: '2',
  },
});

describe('CategoryDetail', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  beforeEach(() => {
    deleteCategoriesMock.mockReset();
    getCategoryMock.mockReset();
    routerReplaceMock.mockReset();
    updateCategoryMock.mockReset();
  });

  it('refreshes the category once after editing', async () => {
    const updatedCategory = {
      ...category,
      name: 'Running shoes',
    };
    getCategoryMock
      .mockResolvedValueOnce({ ok: true, data: category })
      .mockResolvedValue({ ok: true, data: updatedCategory });
    updateCategoryMock.mockResolvedValue({ ok: true, data: updatedCategory });
    const user = userEvent.setup();

    setup();

    await user.click(
      await screen.findByRole('button', { name: 'Actions for Sneakers' })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Edit category' })
    );

    const dialog = screen.getByRole('dialog', { name: 'Edit category' });
    const nameField = within(dialog).getByRole('textbox', { name: 'Name' });

    await user.clear(nameField);
    await user.type(nameField, 'Running shoes');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByRole('heading', { name: 'Running shoes' })
    ).toBeVisible();
    expect(
      screen.queryByRole('dialog', { name: 'Edit category' })
    ).not.toBeInTheDocument();
    expect(updateCategoryMock).toHaveBeenCalledExactlyOnceWith({
      categoryId: 2,
      name: 'Running shoes',
    });
    expect(getCategoryMock).toHaveBeenCalledTimes(2);
  });

  it('renders category details and opens its edit dialog from the actions menu', async () => {
    getCategoryMock.mockResolvedValue({ ok: true, data: category });
    setup();

    expect(
      await screen.findByRole('heading', { name: 'Sneakers' })
    ).toBeVisible();
    expect(screen.getByRole('note')).toHaveTextContent(
      'Draft. This category cannot be assigned to products, and its child categories must remain Draft until you activate it.'
    );
    expect(screen.getByText('Category details')).toBeVisible();
    expect(screen.getByText('Shoes')).toBeVisible();
    expect(screen.getByText('Child categories 2')).toBeVisible();

    const user = userEvent.setup();

    await user.click(
      screen.getByRole('button', { name: 'Actions for Sneakers' })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Edit category' })
    );

    expect(screen.getByRole('dialog', { name: 'Edit category' })).toBeVisible();
  });

  it('retries loading after a category request fails', async () => {
    getCategoryMock
      .mockResolvedValueOnce({
        ok: false,
        error: { status: 500, message: 'Could not load category.' },
      })
      .mockResolvedValueOnce({ ok: true, data: category });
    const user = userEvent.setup();

    setup();

    expect(
      await screen.findByText("We couldn't load this category right now.")
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => expect(getCategoryMock).toHaveBeenCalledTimes(2));
  });

  it('refreshes the category once after activation', async () => {
    getCategoryMock
      .mockResolvedValueOnce({ ok: true, data: category })
      .mockResolvedValue({
        ok: true,
        data: { ...category, status: CATEGORY_STATUS.ACTIVE },
      });
    updateCategoryMock.mockResolvedValue({
      ok: true,
      data: {
        ...category,
        status: CATEGORY_STATUS.ACTIVE,
      },
    });
    const user = userEvent.setup();

    setup();

    await user.click(await screen.findByRole('button', { name: 'Activate' }));

    const confirmationDialog = await screen.findByRole('dialog', {
      name: 'Activate category',
    });
    expect(confirmationDialog).toBeVisible();
    expect(
      screen.getByText(
        'Are you sure you want to activate this category? Once active, it will be fully functional, available for products, and tracked in analytics.'
      )
    ).toBeVisible();

    const confirmButton = within(confirmationDialog).getByRole('button', {
      name: 'Activate',
    });

    await user.click(confirmButton);

    await waitFor(() =>
      expect(updateCategoryMock).toHaveBeenCalledWith({
        categoryId: 2,
        status: CATEGORY_STATUS.ACTIVE,
      })
    );
    expect(
      await screen.findByText('Category Sneakers was activated')
    ).toBeVisible();
    expect(await screen.findByText('Active')).toBeVisible();
    expect(
      screen.queryByRole('dialog', { name: 'Activate category' })
    ).not.toBeInTheDocument();
    expect(getCategoryMock).toHaveBeenCalledTimes(2);
  });

  it('deletes the category and replaces its history entry with the category list', async () => {
    window.history.replaceState(null, '', getCategoryDetailRoute(2));
    getCategoryMock.mockResolvedValue({ ok: true, data: category });
    deleteCategoriesMock.mockResolvedValue({
      ok: true,
      data: undefined,
    });
    const user = userEvent.setup();

    setup();

    await user.click(
      await screen.findByRole('button', { name: 'Actions for Sneakers' })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Delete category' })
    );
    await user.click(
      within(screen.getByRole('dialog', { name: 'Delete category' })).getByRole(
        'button',
        { name: 'Delete' }
      )
    );

    expect(deleteCategoriesMock).toHaveBeenCalledWith({
      categoryIds: [2],
    });
    await waitFor(() =>
      expect(routerReplaceMock).toHaveBeenCalledExactlyOnceWith(
        clientRoutes.categories
      )
    );
  });

  it('keeps delete available while hiding activate and edit when category status is active', async () => {
    getCategoryMock.mockResolvedValue({
      ok: true,
      data: {
        ...category,
        status: CATEGORY_STATUS.ACTIVE,
      },
    });

    setup();

    expect(
      await screen.findByRole('heading', { name: 'Sneakers' })
    ).toBeVisible();
    expect(screen.getByText('Active')).toBeVisible();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Activate' })
    ).not.toBeInTheDocument();

    const user = userEvent.setup();

    await user.click(
      screen.getByRole('button', { name: 'Actions for Sneakers' })
    );

    expect(
      screen.queryByRole('menuitem', { name: 'Edit category' })
    ).not.toBeInTheDocument();
    expect(
      await screen.findByRole('menuitem', { name: 'Delete category' })
    ).toBeVisible();
  });
});
