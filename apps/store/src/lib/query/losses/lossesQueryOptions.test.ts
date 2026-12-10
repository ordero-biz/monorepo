import { QueryClient } from '@tanstack/react-query';
import { lossesListQueryOptions } from './lossesQueryOptions';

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
});
