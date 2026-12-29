import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import {
  deleteSurplus,
  getSurplus,
  getSurpluses,
  getSurplusesPath,
  updateSurplus,
} from '.';

const surplusDetails = {
  comment: null,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-12-05T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-05T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 7,
  warehouse: { id: 3, name: 'Main warehouse', status: 'ACTIVE' },
  warehouseTransfer: null,
  type: 'MANUAL',
  status: SURPLUS_STATUS.DRAFT,
  surplusNumber: 'SUR-007',

  totalPrice: 0,
  surplusEntries: [],
  version: 1,
} satisfies SurplusDetails;

describe('surplus client helpers', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('builds surplus pageable search params', () => {
    expect(
      getSurplusesPath({
        page: 2,
        size: 10,
        sort: ['createdAt,desc'],
      })
    ).toBe(
      '/api/backend/api/v1/inventory-surpluses?page=1&size=10&sort=createdAt%2Cdesc'
    );
  });

  it('gets surpluses from the backend proxy', async () => {
    const response = {
      content: [
        {
          id: 1,
          warehouse: { id: 3, name: 'Main warehouse', status: 'ACTIVE' },
          warehouseTransfer: null,
          type: 'MANUAL',
          surplusNumber: 'SUR-001',
          status: SURPLUS_STATUS.DRAFT,
          comment: 'Found on shelf B-4',
          totalPrice: 36.4,
          completedAt: null,
          completedBy: null,
          createdAt: '2026-12-05T10:00:00Z',
        },
      ],
      page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
    };
    const fetchMock = vi.mocked(fetch);

    fetchMock.mockResolvedValue(new Response(JSON.stringify(response)));

    await expect(getSurpluses()).resolves.toEqual({
      ok: true,
      data: response,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/inventory-surpluses?page=0&size=10',
      expect.objectContaining({
        cache: 'no-store',
        method: 'GET',
      })
    );
  });

  it('returns normalized failures from the surpluses route', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({
          code: 'SURPLUSES_LOOKUP_FAILED',
          message: 'Surpluses lookup failed.',
        }),
        { status: 503, statusText: 'Service Unavailable' }
      )
    );

    await expect(getSurpluses()).resolves.toEqual({
      ok: false,
      error: {
        code: 'SURPLUSES_LOOKUP_FAILED',
        fieldErrors: undefined,
        message: 'Surpluses lookup failed.',
        status: 503,
      },
    });
  });

  it('gets a surplus detail from the backend proxy', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(new Response(JSON.stringify(surplusDetails)));

    await expect(getSurplus(7)).resolves.toEqual({
      ok: true,
      data: surplusDetails,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/inventory-surpluses/7',
      expect.objectContaining({ method: 'GET', cache: 'no-store' })
    );
  });
  it('patches the latest version with replacement entries and completion status', async () => {
    const fetchMock = vi.mocked(fetch);
    const completedSurplus = {
      ...surplusDetails,
      status: SURPLUS_STATUS.COMPLETED,
      version: 2,
    };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(completedSurplus)));

    await expect(
      updateSurplus({
        surplusId: 7,
        expectedVersion: 1,
        status: SURPLUS_STATUS.COMPLETED,
        surplusEntries: [
          {
            productVariantId: 21,
            unitOfMeasurementId: 4,
            quantity: 12,
            unitCost: 4,
            comment: 'Found on shelf',
          },
        ],
      })
    ).resolves.toEqual({ ok: true, data: completedSurplus });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/inventory-surpluses/7',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          expectedVersion: 1,
          status: SURPLUS_STATUS.COMPLETED,
          surplusEntries: [
            {
              productVariantId: 21,
              unitOfMeasurementId: 4,
              quantity: 12,
              unitCost: 4,
              comment: 'Found on shelf',
            },
          ],
        }),
      })
    );
  });

  it('deletes a surplus through the backend proxy', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));

    await expect(deleteSurplus(5)).resolves.toMatchObject({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/inventory-surpluses/5',
      expect.objectContaining({ method: 'DELETE' })
    );
  });
});
