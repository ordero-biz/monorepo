import { QueryClient } from '@tanstack/react-query';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { lossesListQueryOptions, lossQueryOptions } from './lossesQueryOptions';

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

describe('loss query options', () => {
  it('uses a stable paginated key and unwraps fetched losses', async () => {
    const input = { page: 2, size: 10, sort: ['createdAt,desc'] };
    const losses = {
      content: [],
      page: { size: 10, number: 1, totalElements: 0, totalPages: 0 },
    };
    const fetchLosses = vi.fn(async () => ({
      ok: true as const,
      data: losses,
    }));
    const options = lossesListQueryOptions(fetchLosses, input);

    expect(lossesListQueryOptions(fetchLosses).queryKey).toEqual([
      'losses',
      'list',
      {},
    ]);
    expect(options.queryKey).toEqual(['losses', 'list', input]);
    await expect(createQueryClient().fetchQuery(options)).resolves.toEqual(
      losses
    );
    expect(fetchLosses).toHaveBeenCalledWith(input);
  });

  it('throws the normalized API error', async () => {
    const error = { status: 500, message: 'Could not load losses.' };
    const options = lossesListQueryOptions(async () => ({
      ok: false as const,
      error,
    }));

    await expect(createQueryClient().fetchQuery(options)).rejects.toEqual(
      error
    );
  });

  it('uses the loss id for detail queries', async () => {
    const loss = {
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
    const fetchLoss = vi.fn(async () => ({
      ok: true as const,
      data: loss,
    }));
    const options = lossQueryOptions(7, fetchLoss);

    expect(options.queryKey).toEqual(['losses', 'detail', '7']);
    await expect(createQueryClient().fetchQuery(options)).resolves.toEqual(
      loss
    );
    expect(fetchLoss).toHaveBeenCalledWith(7);
  });

  it('throws the normalized API error for detail queries', async () => {
    const error = { status: 404, message: 'Loss does not exist.' };
    const options = lossQueryOptions(7, async () => ({
      ok: false as const,
      error,
    }));

    await expect(createQueryClient().fetchQuery(options)).rejects.toEqual(
      error
    );
  });
});
