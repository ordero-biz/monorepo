import { focusManager } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { getSurplus } from '@/lib/client/api/surpluses';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { surplusesQueryKeys } from '@/lib/query/surpluses/surplusesQueryKeys';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import { useSurplusQuery } from './useSurplusQuery';

vi.mock('@/lib/client/api/surpluses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/surpluses')>(
    '@/lib/client/api/surpluses'
  )),
  getSurplus: vi.fn(),
}));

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

const getSurplusMock = vi.mocked(getSurplus);

describe('surplus detail query', () => {
  beforeEach(() => {
    getSurplusMock.mockReset();
  });

  it('loads a saved surplus by id', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);
    const { result } = renderHook(() => useSurplusQuery('7'), {
      wrapper: TestQueryProvider,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(surplus);
    expect(getSurplusMock).toHaveBeenCalledWith('7');
  });

  it('uses prefetched surplus detail without another client request', async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(surplusesQueryKeys.detail(7), surplus);
    const TestQueryProvider = createTestQueryProvider(queryClient);
    const { result } = renderHook(() => useSurplusQuery('7'), {
      wrapper: TestQueryProvider,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(surplus);
    expect(getSurplusMock).not.toHaveBeenCalled();
  });

  it('refetches on every return to the tab even while the cached surplus is fresh', async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(surplusesQueryKeys.detail(7), surplus);
    const TestQueryProvider = createTestQueryProvider(queryClient);
    const { result, unmount } = renderHook(() => useSurplusQuery('7'), {
      wrapper: TestQueryProvider,
    });

    try {
      expect(result.current.data).toEqual(surplus);
      expect(getSurplusMock).not.toHaveBeenCalled();

      for (const version of [2, 3]) {
        const latest = { ...surplus, version };
        getSurplusMock.mockResolvedValue({ ok: true, data: latest });
        expect(result.current.isStale).toBe(false);

        act(() => {
          focusManager.setFocused(false);
          focusManager.setFocused(true);
        });

        await waitFor(() => expect(result.current.data).toEqual(latest));
        expect(getSurplusMock).toHaveBeenCalledTimes(version - 1);
        expect(getSurplusMock).toHaveBeenLastCalledWith('7');
      }
    } finally {
      unmount();
      focusManager.setFocused(undefined);
    }
  });
});
