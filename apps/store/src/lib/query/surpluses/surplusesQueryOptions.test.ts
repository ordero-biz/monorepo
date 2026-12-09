import { QueryClient } from '@tanstack/react-query';
import { surplusesListQueryOptions } from './surplusesQueryOptions';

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
});
