import {
  createProductGroup,
  createProductVariants,
  deleteProductGroup,
  deleteProductVariant,
  getProductGroup,
  getProductGroups,
  getProductGroupsPath,
  getProductVariants,
  getProductVariantsPath,
  updateProductGroup,
  updateProductVariant,
} from '.';

const pieceUnit = {
  id: 3,
  name: 'Piece',
  symbol: 'pc',
  status: 'ACTIVE' as const,
};

describe('products client helpers', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('builds product pageable search params', () => {
    expect(
      getProductGroupsPath({
        page: 2,
        size: 10,
        sort: ['name,asc', 'createdAt,desc'],
      })
    ).toBe(
      '/api/backend/api/v1/products?page=1&size=10&sort=name%2Casc&sort=createdAt%2Cdesc'
    );
  });

  it('builds product variant pageable search params', () => {
    expect(
      getProductVariantsPath({
        page: 2,
        size: 10,
        sort: ['name,asc', 'createdAt,desc'],
      })
    ).toBe(
      '/api/backend/api/v1/products/variants?page=1&size=10&sort=name%2Casc&sort=createdAt%2Cdesc'
    );
  });

  it('adds the search filter to both list paths', () => {
    const input = { page: 1, size: 10 };
    const filter = { search: 'rice & oil' };

    expect(getProductGroupsPath(input, filter)).toBe(
      '/api/backend/api/v1/products?page=0&size=10&search=rice+%26+oil'
    );
    expect(getProductVariantsPath(input, filter)).toBe(
      '/api/backend/api/v1/products/variants?page=0&size=10&search=rice+%26+oil'
    );
  });

  it('gets products from the backend proxy on success', async () => {
    const fetchMock = vi.mocked(fetch);

    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          content: [
            {
              id: 1,
              name: 'Running Shoes',
              description: 'Lightweight daily trainer',
              createdAt: '2026-07-03T07:20:30.291Z',
              category: {
                id: 2,
                name: 'Footwear',
                createdAt: '2026-07-01T07:20:30.291Z',
              },
            },
          ],
          page: {
            size: 10,
            number: 0,
            totalElements: 1,
            totalPages: 1,
          },
        })
      )
    );

    await expect(getProductGroups()).resolves.toEqual({
      ok: true,
      data: {
        content: [
          {
            id: 1,
            name: 'Running Shoes',
            description: 'Lightweight daily trainer',
            createdAt: '2026-07-03T07:20:30.291Z',
            category: {
              id: 2,
              name: 'Footwear',
              createdAt: '2026-07-01T07:20:30.291Z',
            },
          },
        ],
        page: {
          size: 10,
          number: 0,
          totalElements: 1,
          totalPages: 1,
        },
      },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/products?page=0&size=10',
      expect.objectContaining({
        method: 'GET',
        cache: 'no-store',
      })
    );
  });

  it('returns normalized failures from the products route', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({
          message: 'Products lookup failed.',
          code: 'PRODUCTS_LOOKUP_FAILED',
        }),
        {
          status: 503,
          statusText: 'Service Unavailable',
        }
      )
    );

    await expect(getProductGroups()).resolves.toEqual({
      ok: false,
      error: {
        status: 503,
        message: 'Products lookup failed.',
        code: 'PRODUCTS_LOOKUP_FAILED',
        fieldErrors: undefined,
      },
    });
  });

  it('gets product variants from the backend proxy on success', async () => {
    const fetchMock = vi.mocked(fetch);

    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          content: [
            {
              id: 7,
              name: 'Running Shoes / Blue / 42',
              description: 'Lightweight daily trainer',
              sku: 'RUN-BLU-42',
              barcode: '1234567890',
              unitOfMeasurement: pieceUnit,
              createdAt: '2026-07-20T18:23:01.675Z',
              productVariantAttributeValues: [
                {
                  id: 1,
                  attribute: {
                    id: 2,
                    name: 'Color',
                    sortOrder: 1,
                    createdAt: '2026-07-20T18:23:01.675Z',
                  },
                  attributeValue: {
                    id: 3,
                    name: 'Blue',
                    sortOrder: 1,
                    createdAt: '2026-07-20T18:23:01.675Z',
                  },
                },
              ],
            },
          ],
          page: {
            size: 10,
            number: 0,
            totalElements: 1,
            totalPages: 1,
          },
        })
      )
    );

    await expect(getProductVariants()).resolves.toEqual({
      ok: true,
      data: {
        content: [
          {
            id: 7,
            name: 'Running Shoes / Blue / 42',
            description: 'Lightweight daily trainer',
            sku: 'RUN-BLU-42',
            barcode: '1234567890',
            unitOfMeasurement: pieceUnit,
            createdAt: '2026-07-20T18:23:01.675Z',
            productVariantAttributeValues: [
              {
                id: 1,
                attribute: {
                  id: 2,
                  name: 'Color',
                  sortOrder: 1,
                  createdAt: '2026-07-20T18:23:01.675Z',
                },
                attributeValue: {
                  id: 3,
                  name: 'Blue',
                  sortOrder: 1,
                  createdAt: '2026-07-20T18:23:01.675Z',
                },
              },
            ],
          },
        ],
        page: {
          size: 10,
          number: 0,
          totalElements: 1,
          totalPages: 1,
        },
      },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/products/variants?page=0&size=10',
      expect.objectContaining({
        method: 'GET',
        cache: 'no-store',
      })
    );
  });

  it('returns normalized failures from the product variants route', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({
          message: 'Product variants lookup failed.',
          code: 'PRODUCT_VARIANTS_LOOKUP_FAILED',
        }),
        {
          status: 503,
          statusText: 'Service Unavailable',
        }
      )
    );

    await expect(getProductVariants()).resolves.toEqual({
      ok: false,
      error: {
        status: 503,
        message: 'Product variants lookup failed.',
        code: 'PRODUCT_VARIANTS_LOOKUP_FAILED',
        fieldErrors: undefined,
      },
    });
  });

  it('posts a new product through the backend proxy', async () => {
    const fetchMock = vi.mocked(fetch);

    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 3,
          name: 'Running Shoes',
          description: '',
          createdAt: '2026-07-03T07:20:30.291Z',
          category: {
            id: 2,
            name: 'Footwear',
            createdAt: '2026-07-01T07:20:30.291Z',
          },
        })
      )
    );

    await expect(
      createProductGroup({
        name: 'Running Shoes',
        categoryId: 2,
        status: 'DRAFT',
        productVariants: [
          {
            name: 'Running Shoes Blue',
            sku: 'SHOE-BLUE',
            barcode: 'barcode-1',
            attributeValueIds: [71],
            status: 'ACTIVE',
            unitOfMeasurementId: pieceUnit.id,
          },
        ],
      })
    ).resolves.toEqual({
      ok: true,
      data: {
        id: 3,
        name: 'Running Shoes',
        description: '',
        createdAt: '2026-07-03T07:20:30.291Z',
        category: {
          id: 2,
          name: 'Footwear',
          createdAt: '2026-07-01T07:20:30.291Z',
        },
      },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/products',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          name: 'Running Shoes',
          categoryId: 2,
          status: 'DRAFT',
          productVariants: [
            {
              name: 'Running Shoes Blue',
              sku: 'SHOE-BLUE',
              barcode: 'barcode-1',
              attributeValueIds: [71],
              status: 'ACTIVE',
              unitOfMeasurementId: pieceUnit.id,
            },
          ],
        }),
        cache: 'no-store',
      })
    );
  });

  it('returns normalized failures from product creation', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({
          message: 'Product creation failed.',
          fieldErrors: {
            name: 'Product name already exists.',
          },
        }),
        {
          status: 422,
          statusText: 'Unprocessable Entity',
        }
      )
    );

    await expect(
      createProductGroup({
        name: 'Running Shoes',
        categoryId: 2,
        status: 'DRAFT',
        productVariants: [],
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        status: 422,
        message: 'Product creation failed.',
        code: undefined,
        fieldErrors: {
          name: 'Product name already exists.',
        },
      },
    });
  });

  it('gets a single product group by id through the backend proxy', async () => {
    const fetchMock = vi.mocked(fetch);
    const productGroup = {
      id: 42,
      name: 'Classic Cotton Tee',
      description: 'Heavyweight cotton',
      status: 'DRAFT',
      createdAt: '2026-07-03T07:20:30.291Z',
      category: {
        id: 2,
        name: 'Apparel',
        createdAt: '2026-07-01T07:20:30.291Z',
      },
    };

    fetchMock.mockResolvedValue(new Response(JSON.stringify(productGroup)));

    await expect(getProductGroup(42)).resolves.toEqual({
      ok: true,
      data: productGroup,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/products/42',
      expect.objectContaining({
        method: 'GET',
        cache: 'no-store',
      })
    );
  });

  it('patches a product group with partial fields including null description clearing', async () => {
    const fetchMock = vi.mocked(fetch);
    const updatedProductGroup = {
      id: 42,
      name: 'Updated Tee',
      description: '',
      status: 'DRAFT',
      createdAt: '2026-07-03T07:20:30.291Z',
      category: {
        id: 2,
        name: 'Apparel',
        createdAt: '2026-07-01T07:20:30.291Z',
      },
    };

    fetchMock.mockResolvedValue(
      new Response(JSON.stringify(updatedProductGroup))
    );

    await expect(
      updateProductGroup({
        productGroupId: 42,
        name: 'Updated Tee',
        description: null,
      })
    ).resolves.toEqual({
      ok: true,
      data: updatedProductGroup,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/products/42',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          name: 'Updated Tee',
          description: null,
        }),
        cache: 'no-store',
      })
    );
  });

  it('patches a product variant with partial fields including null description clearing', async () => {
    const fetchMock = vi.mocked(fetch);
    const updatedVariant = {
      id: 102,
      name: 'Olive M Updated',
      description: '',
      status: 'DRAFT',
      sku: 'TEE-OLV-M',
      barcode: '5060891240014',
      unitOfMeasurement: pieceUnit,
      createdAt: '2026-07-03T07:20:30.291Z',
      productVariantAttributeValues: [],
    };

    fetchMock.mockResolvedValue(new Response(JSON.stringify(updatedVariant)));

    await expect(
      updateProductVariant({
        productVariantId: 102,
        name: 'Olive M Updated',
        description: null,
        attributeValueIds: [11, 22],
        unitOfMeasurementId: pieceUnit.id,
      })
    ).resolves.toEqual({
      ok: true,
      data: updatedVariant,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/products/variants/102',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          name: 'Olive M Updated',
          description: null,
          attributeValueIds: [11, 22],
          unitOfMeasurementId: pieceUnit.id,
        }),
        cache: 'no-store',
      })
    );
  });

  it('posts new product variants for a product group', async () => {
    const fetchMock = vi.mocked(fetch);
    const createdVariants = [
      {
        id: 201,
        sku: 'TEE-BLK-L',
        barcode: '5060891240099',
        unitOfMeasurement: pieceUnit,
        productVariantAttributeValues: [{ id: 1 }],
      },
    ];

    fetchMock.mockResolvedValue(new Response(JSON.stringify(createdVariants)));

    await expect(
      createProductVariants({
        productGroupId: 42,
        variants: [
          {
            name: 'Black L',
            sku: 'TEE-BLK-L',
            barcode: '5060891240099',
            status: 'DRAFT',
            attributeValueIds: [11],
            unitOfMeasurementId: pieceUnit.id,
          },
        ],
      })
    ).resolves.toEqual({
      ok: true,
      data: createdVariants,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/products/42/variants',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify([
          {
            name: 'Black L',
            sku: 'TEE-BLK-L',
            barcode: '5060891240099',
            status: 'DRAFT',
            attributeValueIds: [11],
            unitOfMeasurementId: pieceUnit.id,
          },
        ]),
        cache: 'no-store',
      })
    );
  });

  it('deletes a product group by id', async () => {
    const fetchMock = vi.mocked(fetch);

    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));

    await expect(deleteProductGroup(42)).resolves.toEqual({
      ok: true,
      data: undefined,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/products/42',
      expect.objectContaining({
        method: 'DELETE',
        cache: 'no-store',
      })
    );
  });

  it('deletes a product variant by id', async () => {
    const fetchMock = vi.mocked(fetch);

    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));

    await expect(deleteProductVariant(102)).resolves.toEqual({
      ok: true,
      data: undefined,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/products/variants/102',
      expect.objectContaining({
        method: 'DELETE',
        cache: 'no-store',
      })
    );
  });

  it('returns normalized failures from variant update, create, and delete requests', async () => {
    const fetchMock = vi.mocked(fetch);

    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          message: 'Variant update failed.',
          fieldErrors: { sku: 'SKU already exists' },
        }),
        { status: 422, statusText: 'Unprocessable Entity' }
      )
    );

    await expect(
      updateProductVariant({
        productVariantId: 102,
        sku: 'DUP-SKU',
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        status: 422,
        message: 'Variant update failed.',
        code: undefined,
        fieldErrors: { sku: 'SKU already exists' },
      },
    });

    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          message: 'Variant creation failed.',
          fieldErrors: { '[0].barcode': 'Barcode already exists' },
        }),
        { status: 422, statusText: 'Unprocessable Entity' }
      )
    );

    await expect(
      createProductVariants({
        productGroupId: 42,
        variants: [
          {
            name: 'Black L',
            sku: 'TEE-BLK-L',
            barcode: '5060891240099',
            status: 'DRAFT',
            unitOfMeasurementId: pieceUnit.id,
          },
        ],
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        status: 422,
        message: 'Variant creation failed.',
        code: undefined,
        fieldErrors: { '[0].barcode': 'Barcode already exists' },
      },
    });

    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          message: 'Active variants cannot be deleted.',
          code: 'VARIANT_DELETE_FORBIDDEN',
        }),
        { status: 409, statusText: 'Conflict' }
      )
    );

    await expect(deleteProductVariant(102)).resolves.toEqual({
      ok: false,
      error: {
        status: 409,
        message: 'Active variants cannot be deleted.',
        code: 'VARIANT_DELETE_FORBIDDEN',
        fieldErrors: undefined,
      },
    });
  });
});
