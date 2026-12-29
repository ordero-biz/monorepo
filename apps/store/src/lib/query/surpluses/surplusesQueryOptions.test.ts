import { QueryClient } from '@tanstack/react-query';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import {
  surplusesListQueryOptions,
  surplusQueryOptions,
} from './surplusesQueryOptions';

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

describe('surplus query options', () => {
  it('uses a stable paginated key and unwraps fetched surpluses', async () => {
    const input = { page: 2, size: 10, sort: ['createdAt,desc'] };
    const surpluses = {
      content: [],
      page: { size: 10, number: 1, totalElements: 0, totalPages: 0 },
    };
    const fetchSurpluses = vi.fn(async () => ({
      ok: true as const,
      data: surpluses,
    }));
    const options = surplusesListQueryOptions(fetchSurpluses, input);

    expect(surplusesListQueryOptions(fetchSurpluses).queryKey).toEqual([
      'surpluses',
      'list',
      {},
    ]);
    expect(options.queryKey).toEqual(['surpluses', 'list', input]);
    await expect(createQueryClient().fetchQuery(options)).resolves.toEqual(
      surpluses
    );
    expect(fetchSurpluses).toHaveBeenCalledWith(input);
  });

  it('throws the normalized API error', async () => {
    const error = { status: 500, message: 'Could not load surpluses.' };
    const options = surplusesListQueryOptions(async () => ({
      ok: false as const,
      error,
    }));

    await expect(createQueryClient().fetchQuery(options)).rejects.toEqual(
      error
    );
  });

  it('uses the surplus id for detail queries', async () => {
    const surplus = {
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
    const fetchSurplus = vi.fn(async () => ({
      ok: true as const,
      data: surplus,
    }));
    const options = surplusQueryOptions(7, fetchSurplus);

    expect(options.queryKey).toEqual(['surpluses', 'detail', '7']);
    await expect(createQueryClient().fetchQuery(options)).resolves.toEqual(
      surplus
    );
    expect(fetchSurplus).toHaveBeenCalledWith(7);
  });

  it('throws the normalized API error for detail queries', async () => {
    const error = { status: 404, message: 'Surplus does not exist.' };
    const options = surplusQueryOptions(7, async () => ({
      ok: false as const,
      error,
    }));

    await expect(createQueryClient().fetchQuery(options)).rejects.toEqual(
      error
    );
  });
});
