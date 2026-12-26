import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import {
  createLoss,
  deleteLoss,
  getLoss,
  getLosses,
  getLossesPath,
  updateLoss,
} from '.';

const lossDetails = {
  comment: null,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-12-05T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-05T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 7,
  warehouse: { id: 3, name: 'Main warehouse', status: 'ACTIVE' },
  status: LOSS_STATUS.DRAFT,
  lossNumber: 'LOS-007',
  warehouseTransfer: null,
  type: 'MANUAL',

  totalPrice: 0,
  lossEntries: [],
  version: 1,
} satisfies LossDetails;

describe('loss client helpers', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('builds loss pageable search params', () => {
    expect(
      getLossesPath({
        page: 2,
        size: 10,
        sort: ['createdAt,desc'],
      })
    ).toBe(
      '/api/backend/api/v1/inventory-losses?page=1&size=10&sort=createdAt%2Cdesc'
    );
  });

  it('gets losses from the backend proxy', async () => {
    const response = {
      content: [
        {
          id: 1,
          warehouse: { id: 3, name: 'Main warehouse', status: 'ACTIVE' },
          lossNumber: 'LOS-001',
          status: LOSS_STATUS.DRAFT,
          comment: 'Damaged in storage',
          totalPrice: 0,
          completedAt: null,
          completedBy: null,
          createdAt: '2026-12-05T10:00:00Z',
        },
      ],
      page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
    };
    const fetchMock = vi.mocked(fetch);

    fetchMock.mockResolvedValue(new Response(JSON.stringify(response)));

    await expect(getLosses()).resolves.toEqual({
      ok: true,
      data: response,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/inventory-losses?page=0&size=10',
      expect.objectContaining({
        cache: 'no-store',
        method: 'GET',
      })
    );
  });

  it('returns normalized failures from the losses route', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({
          code: 'LOSSES_LOOKUP_FAILED',
          message: 'Losses lookup failed.',
        }),
        { status: 503, statusText: 'Service Unavailable' }
      )
    );

    await expect(getLosses()).resolves.toEqual({
      ok: false,
      error: {
        code: 'LOSSES_LOOKUP_FAILED',
        fieldErrors: undefined,
        message: 'Losses lookup failed.',
        status: 503,
      },
    });
  });

  it('gets a loss detail from the backend proxy', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(new Response(JSON.stringify(lossDetails)));

    await expect(getLoss(7)).resolves.toEqual({
      ok: true,
      data: lossDetails,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/inventory-losses/7',
      expect.objectContaining({ method: 'GET', cache: 'no-store' })
    );
  });

  it('creates a loss through the backend proxy', async () => {
    const fetchMock = vi.mocked(fetch);
    const input = {
      warehouseId: 3,
      lossNumber: 'LOS-001',
      status: LOSS_STATUS.DRAFT,
      lossEntries: [
        { productVariantId: 21, unitOfMeasurementId: 4, quantity: 2 },
      ],
    };
    const response = { id: 7, ...input };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(response)));

    await expect(createLoss(input)).resolves.toEqual({
      ok: true,
      data: response,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/inventory-losses',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(input),
      })
    );
  });

  it('patches the latest version with replacement entries and completion status', async () => {
    const fetchMock = vi.mocked(fetch);
    const completedLoss = {
      ...lossDetails,
      status: LOSS_STATUS.COMPLETED,
      version: 2,
    };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(completedLoss)));

    await expect(
      updateLoss({
        lossId: 7,
        expectedVersion: 1,
        status: LOSS_STATUS.COMPLETED,
        lossEntries: [
          {
            productVariantId: 21,
            unitOfMeasurementId: 4,
            quantity: 12,
            comment: 'Water damage',
          },
        ],
      })
    ).resolves.toEqual({ ok: true, data: completedLoss });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/inventory-losses/7',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          expectedVersion: 1,
          status: LOSS_STATUS.COMPLETED,
          lossEntries: [
            {
              productVariantId: 21,
              unitOfMeasurementId: 4,
              quantity: 12,
              comment: 'Water damage',
            },
          ],
        }),
      })
    );
  });

  it('deletes a loss through the backend proxy', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));

    await expect(deleteLoss(5)).resolves.toMatchObject({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/inventory-losses/5',
      expect.objectContaining({ method: 'DELETE' })
    );
  });
});
