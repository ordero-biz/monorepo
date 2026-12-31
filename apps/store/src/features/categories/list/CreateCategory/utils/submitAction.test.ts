import { createCategory } from '@/lib/client/api/categories';
import {
  API_ERROR_CODES,
  API_FIELD_ERROR_CODES,
} from '@/lib/constants/apiErrorCodes';
import { submitCreateCategory } from './submitAction';

vi.mock('@/lib/client/api/categories', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/categories')>(
    '@/lib/client/api/categories'
  )),
  createCategory: vi.fn(),
}));

const createCategoryMock = vi.mocked(createCategory);

describe('submitCreateCategory', () => {
  beforeEach(() => {
    createCategoryMock.mockReset();
  });

  it('normalizes form values before creating the category', async () => {
    const category = {
      id: 3,
      name: 'Sneakers',
      sortOrder: 15,
      status: 'ACTIVE' as const,
      createdAt: '2026-07-01T11:22:53.562Z',
      parentCategory: {
        id: 1,
        name: 'Shoes',
        status: 'ACTIVE' as const,
        createdAt: '2026-07-01T10:54:34.839Z',
      },
    };
    createCategoryMock.mockResolvedValue({
      ok: true,
      data: category,
    });

    await expect(
      submitCreateCategory({
        name: '  Sneakers  ',
        parentCategory: { id: 1, name: 'Shoes', status: 'ACTIVE' },
        status: 'ACTIVE',
      })
    ).resolves.toEqual({
      ok: true,
      data: category,
    });

    expect(createCategoryMock).toHaveBeenCalledWith({
      name: 'Sneakers',
      parentId: 1,
      status: 'ACTIVE',
    });
  });

  it('maps unknown backend errors to a form-level error', async () => {
    createCategoryMock.mockResolvedValue({
      ok: false,
      error: {
        status: 500,
        message: 'Category creation failed.',
      },
    });

    await expect(
      submitCreateCategory({
        name: 'Sneakers',
        parentCategory: { id: 1, name: 'Shoes', status: 'ACTIVE' },
        status: 'DRAFT',
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        formError: 'Category creation failed.',
      },
    });
  });

  it('omits the parent id when no parent category is selected', async () => {
    const category = {
      id: 3,
      name: 'Sneakers',
      sortOrder: 15,
      status: 'DRAFT' as const,
      createdAt: '2026-07-01T11:22:53.562Z',
    };
    createCategoryMock.mockResolvedValue({
      ok: true,
      data: category,
    });

    await expect(
      submitCreateCategory({
        name: 'Sneakers',
        parentCategory: null,
        status: 'DRAFT',
      })
    ).resolves.toEqual({
      ok: true,
      data: category,
    });

    expect(createCategoryMock).toHaveBeenCalledWith({
      name: 'Sneakers',
      status: 'DRAFT',
    });
  });

  it('maps VALIDATION_ERROR details to field errors without a generic toast', async () => {
    createCategoryMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: API_ERROR_CODES.VALIDATION_ERROR,
        details: {
          name: {
            code: API_FIELD_ERROR_CODES.CATEGORY_NAME_MUST_NOT_BE_BLANK,
          },
        },
      },
    });

    await expect(
      submitCreateCategory({
        name: '',
        parentCategory: null,
        status: 'DRAFT',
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
    createCategoryMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Category with this name already exists.',
        code: API_ERROR_CODES.CATEGORY_NAME_ALREADY_EXISTS,
        details: { name: 'Coffee & Tea' },
      },
    });

    await expect(
      submitCreateCategory({
        name: 'Coffee & Tea',
        parentCategory: null,
        status: 'DRAFT',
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

  it('maps ACTIVE_CATEGORY_REQUIRES_ACTIVE_PARENT to the status field error', async () => {
    createCategoryMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message:
          "Active category 'Espresso' cannot be assigned to draft parent category 'Filter Coffee'.",
        code: API_ERROR_CODES.ACTIVE_CATEGORY_REQUIRES_ACTIVE_PARENT,
      },
    });

    await expect(
      submitCreateCategory({
        name: 'Espresso',
        parentCategory: { id: 105, name: 'Filter Coffee', status: 'DRAFT' },
        status: 'ACTIVE',
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          status:
            'Activate the parent category first, or save this category as a draft',
        },
      },
    });
  });

  it('maps CATEGORY_NOT_FOUND to the parentCategory field with create-specific copy', async () => {
    createCategoryMock.mockResolvedValue({
      ok: false,
      error: {
        status: 404,
        message: 'Category does not exist.',
        code: API_ERROR_CODES.CATEGORY_NOT_FOUND,
      },
    });

    await expect(
      submitCreateCategory({
        name: 'Espresso',
        parentCategory: {
          id: 999999999,
          name: 'Deleted Parent',
          status: 'ACTIVE',
        },
        status: 'DRAFT',
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          parentCategory: 'Selected parent category no longer exists',
        },
      },
    });
  });

  it('maps DATA_INTEGRITY_VIOLATION to a form-level toast error', async () => {
    createCategoryMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Request violates a database constraint.',
        code: API_ERROR_CODES.DATA_INTEGRITY_VIOLATION,
      },
    });

    await expect(
      submitCreateCategory({
        name: 'a'.repeat(300),
        parentCategory: null,
        status: 'DRAFT',
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        formError:
          'The submitted values violate a data constraint. Please review your input and try again.',
      },
    });
  });
});
