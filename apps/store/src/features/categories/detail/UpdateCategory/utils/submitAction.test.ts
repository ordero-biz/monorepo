import { updateCategory } from '@/lib/client/api/categories';
import {
  API_ERROR_CODES,
  API_FIELD_ERROR_CODES,
} from '@/lib/constants/apiErrorCodes';
import { submitUpdateCategory } from './submitAction';

vi.mock('@/lib/client/api/categories', () => ({
  updateCategory: vi.fn(),
}));

const updateCategoryMock = vi.mocked(updateCategory);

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

describe('submitUpdateCategory', () => {
  beforeEach(() => {
    updateCategoryMock.mockReset();
  });

  it('transfers prepared category update data', async () => {
    updateCategoryMock.mockResolvedValue({
      ok: true,
      data: { ...category, parentCategory: undefined },
    });

    await submitUpdateCategory({
      categoryId: category.id,
      submitData: { parentId: null },
    });

    expect(updateCategoryMock).toHaveBeenCalledWith({
      categoryId: 2,
      parentId: null,
    });
  });

  it('maps active category modification errors for the form', async () => {
    updateCategoryMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: API_ERROR_CODES.CATEGORY_MODIFICATION_NOT_ALLOWED,
        message: 'Conflict',
      },
    });

    await expect(
      submitUpdateCategory({
        categoryId: category.id,
        submitData: { name: 'Running shoes' },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        formError: 'Active categories cannot be edited',
      },
    });
  });

  it('maps VALIDATION_ERROR details to field errors without a generic toast', async () => {
    updateCategoryMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        code: API_ERROR_CODES.VALIDATION_ERROR,
        message: 'Bad Request',
        details: {
          name: {
            code: API_FIELD_ERROR_CODES.CATEGORY_NAME_MUST_NOT_BE_BLANK,
          },
        },
      },
    });

    await expect(
      submitUpdateCategory({
        categoryId: category.id,
        submitData: { name: '' },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          name: 'Category name is required',
        },
      },
    });
  });

  it('maps CATEGORY_NAME_ALREADY_EXISTS to the name field error', async () => {
    updateCategoryMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: API_ERROR_CODES.CATEGORY_NAME_ALREADY_EXISTS,
        message: 'Category with this name already exists.',
        details: { name: 'Coffee & Tea' },
      },
    });

    await expect(
      submitUpdateCategory({
        categoryId: category.id,
        submitData: { name: 'Coffee & Tea' },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          name: 'A category with this name already exists',
        },
      },
    });
  });

  it('distinguishes self-parenting from subcategory cycles for INVALID_PARENT_CATEGORY', async () => {
    updateCategoryMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        code: API_ERROR_CODES.INVALID_PARENT_CATEGORY,
        message:
          'Cannot assign category Sneakers as parent of category Sneakers, because it is nested.',
      },
    });

    await expect(
      submitUpdateCategory({
        categoryId: category.id,
        submitData: { parentId: category.id },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          parentCategory: 'A category cannot be its own parent',
        },
      },
    });

    await expect(
      submitUpdateCategory({
        categoryId: category.id,
        submitData: { parentId: 99 },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          parentCategory:
            'A category cannot be assigned to one of its subcategories',
        },
      },
    });
  });

  it('maps CATEGORY_NOT_FOUND to a form-level error on update', async () => {
    updateCategoryMock.mockResolvedValue({
      ok: false,
      error: {
        status: 404,
        code: API_ERROR_CODES.CATEGORY_NOT_FOUND,
        message: 'Category does not exist.',
      },
    });

    await expect(
      submitUpdateCategory({
        categoryId: category.id,
        submitData: { parentId: 999999999 },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        formError: 'Category does not exist',
      },
    });
  });
});
