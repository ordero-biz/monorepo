import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import { createLoss, getLosses, getLossesPath } from '.';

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
});
