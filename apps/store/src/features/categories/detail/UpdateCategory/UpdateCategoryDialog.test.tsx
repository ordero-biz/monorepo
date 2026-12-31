import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getCategories, updateCategory } from '@/lib/client/api/categories';
import { categoriesQueryKeys } from '@/lib/query/categories/categoriesQueryKeys';
import {
  productGroupsQueryKeys,
  productVariantsQueryKeys,
} from '@/lib/query/products/productsQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { UpdateCategoryDialog } from './UpdateCategoryDialog';

const onOpenChangeMock = vi.fn();

vi.mock('@/lib/client/api/categories', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/categories')>(
    '@/lib/client/api/categories'
  )),
  updateCategory: vi.fn(),
  getCategories: vi.fn(),
}));

const updateCategoryMock = vi.mocked(updateCategory);
const getCategoriesMock = vi.mocked(getCategories);

const category = {
  id: 2,
  name: 'Sneakers',
  sortOrder: 15,
  status: 'DRAFT' as const,
  createdAt: '2026-07-01T11:22:53.562Z',
  parentCategory: {
    id: 1,
    name: 'Shoes',
    status: 'ACTIVE' as const,
    createdAt: '2026-07-01T10:54:34.839Z',
  },
};

const { setup } = prepareStoreSetup({
  component: UpdateCategoryDialog,
  props: {
    category,
    onOpenChange: onOpenChangeMock,
    open: true,
  },
});

describe('UpdateCategoryDialog', () => {
  beforeEach(() => {
    onOpenChangeMock.mockClear();
    updateCategoryMock.mockReset();
    getCategoriesMock.mockReset();
    getCategoriesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [
          {
            id: 1,
            name: 'Shoes',
            sortOrder: 10,
            status: 'ACTIVE',
            createdAt: '2026-07-01T10:54:34.839Z',
          },
          category,
        ],
        page: {
          number: 0,
          size: 100,
          totalElements: 2,
          totalPages: 1,
        },
      },
    });
  });

  it('updates a category, closes, and refreshes category caches', async () => {
    updateCategoryMock.mockResolvedValue({
      ok: true,
      data: { ...category, name: 'Running shoes' },
    });
    const user = userEvent.setup();
    const { onOpenChange, queryClient } = setup();
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const dialog = screen.getByRole('dialog', { name: 'Edit category' });
    const nameField = within(dialog).getByRole('textbox', { name: 'Name' });

    await user.clear(nameField);
    await user.type(nameField, ' Running shoes ');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(updateCategoryMock).toHaveBeenCalledWith({
      categoryId: 2,
      name: 'Running shoes',
    });
    await waitFor(() =>
      expect(invalidateQueriesSpy).toHaveBeenCalledWith({
        queryKey: categoriesQueryKeys.list,
      })
    );
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: categoriesQueryKeys.detail(2),
    });
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: categoriesQueryKeys.children(1),
    });
    expect(invalidateQueriesSpy).not.toHaveBeenCalledWith({
      queryKey: productGroupsQueryKeys.list,
    });
    expect(invalidateQueriesSpy).not.toHaveBeenCalledWith({
      queryKey: productVariantsQueryKeys.list,
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('invalidates product and variant list caches when the parent changes', async () => {
    const user = userEvent.setup();
    updateCategoryMock.mockResolvedValue({
      ok: true,
      data: { ...category, parentCategory: null },
    });
    const { queryClient } = setup();
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await user.click(screen.getByRole('combobox', { name: 'Parent category' }));
    await user.click(
      await screen.findByRole('option', { name: 'No parent category' })
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(invalidateQueriesSpy).toHaveBeenCalledWith({
        queryKey: productGroupsQueryKeys.list,
      })
    );
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: productVariantsQueryKeys.list,
    });
  });

  it('does not send normalized values that match the initial category', async () => {
    const user = userEvent.setup();
    const { onOpenChange, renderResult } = setup();
    const dialog = screen.getByRole('dialog', { name: 'Edit category' });
    const nameField = within(dialog).getByRole('textbox', { name: 'Name' });

    await user.clear(nameField);
    await user.type(nameField, ' Sneakers ');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(updateCategoryMock).not.toHaveBeenCalled();
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(screen.queryByText(/was updated/)).not.toBeInTheDocument();

    renderResult.rerender({ open: false });
    renderResult.rerender({ open: true });

    expect(
      within(screen.getByRole('dialog', { name: 'Edit category' })).getByRole(
        'textbox',
        { name: 'Name' }
      )
    ).toHaveValue('Sneakers');
  });

  it('shows the saved parent before loading its options', () => {
    setup();
    expect(
      screen.getByRole('combobox', { name: 'Parent category' })
    ).toHaveValue('Shoes');
    expect(getCategoriesMock).not.toHaveBeenCalled();
  });

  it('submits null when the parent is removed', async () => {
    const user = userEvent.setup();
    updateCategoryMock.mockResolvedValue({
      ok: true,
      data: { ...category, parentCategory: null },
    });
    setup();
    await user.click(screen.getByRole('combobox', { name: 'Parent category' }));
    await user.click(
      await screen.findByRole('option', { name: 'No parent category' })
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(updateCategoryMock).toHaveBeenCalledWith({
      categoryId: 2,
      parentId: null,
    });
  });

  it('maps backend INVALID_PARENT_CATEGORY errors to the parent category field', async () => {
    const user = userEvent.setup();
    updateCategoryMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        code: 'INVALID_PARENT_CATEGORY',
        message:
          'Cannot assign category Running as parent of category Sneakers, because it is nested.',
      },
    });
    setup();
    await user.type(screen.getByRole('textbox', { name: 'Name' }), ' changed');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(
      await screen.findByText(
        'A category cannot be assigned to one of its subcategories'
      )
    ).toBeVisible();
    expect(
      screen.getByRole('combobox', { name: 'Parent category' })
    ).toHaveAccessibleDescription(
      'A category cannot be assigned to one of its subcategories'
    );
  });

  it('prevents the category itself from being selected as a parent', async () => {
    const user = userEvent.setup();

    setup();

    const dialog = screen.getByRole('dialog', { name: 'Edit category' });

    const parentCategoryField = within(dialog).getByRole('combobox', {
      name: 'Parent category',
    });

    await user.clear(parentCategoryField);
    await user.click(parentCategoryField);

    expect(await screen.findByRole('option', { name: 'Shoes' })).toBeVisible();
    expect(
      await screen.findByRole('option', { name: /^Sneakers\b/ })
    ).toHaveAttribute('aria-disabled', 'true');
  });

  it('renders missing editable values as empty strings', () => {
    setup({
      category: {
        ...category,
        name: null,
      } as unknown as typeof category,
    });

    const dialog = screen.getByRole('dialog', { name: 'Edit category' });

    expect(within(dialog).getByRole('textbox', { name: 'Name' })).toHaveValue(
      ''
    );
    expect(within(dialog).getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('prevents another save while the update is in flight', async () => {
    let resolveUpdate:
      | ((value: Awaited<ReturnType<typeof updateCategory>>) => void)
      | undefined;
    updateCategoryMock.mockReturnValue(
      new Promise((resolve) => {
        resolveUpdate = resolve;
      })
    );
    const user = userEvent.setup();

    setup();

    const dialog = screen.getByRole('dialog', { name: 'Edit category' });
    const nameField = within(dialog).getByRole('textbox', { name: 'Name' });
    const saveButton = within(dialog).getByRole('button', { name: 'Save' });

    await user.clear(nameField);
    await user.type(nameField, 'Running shoes');
    await user.click(saveButton);

    expect(saveButton).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeVisible();

    resolveUpdate?.({
      ok: true,
      data: {
        ...category,
        name: 'Running shoes',
      },
    });

    await screen.findByRole('button', { name: 'Save' });
  });
});
