import { focusManager } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { getLoss } from '@/lib/client/api/losses';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { lossesQueryKeys } from '@/lib/query/losses/lossesQueryKeys';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import { useLossQuery } from './useLossQuery';

vi.mock('@/lib/client/api/losses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/losses')>(
    '@/lib/client/api/losses'
  )),
  getLoss: vi.fn(),
}));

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

const getLossMock = vi.mocked(getLoss);

describe('loss detail query', () => {
  beforeEach(() => {
    getLossMock.mockReset();
  });

  it('loads a saved loss by id', async () => {
    getLossMock.mockResolvedValue({ ok: true, data: loss });
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);
    const { result } = renderHook(() => useLossQuery('7'), {
      wrapper: TestQueryProvider,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(loss);
    expect(getLossMock).toHaveBeenCalledWith('7');
  });

  it('uses prefetched loss detail without another client request', async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(lossesQueryKeys.detail(7), loss);
    const TestQueryProvider = createTestQueryProvider(queryClient);
    const { result } = renderHook(() => useLossQuery('7'), {
      wrapper: TestQueryProvider,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(loss);
    expect(getLossMock).not.toHaveBeenCalled();
  });

  it('refetches on every return to the tab even while the cached loss is fresh', async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(lossesQueryKeys.detail(7), loss);
    const TestQueryProvider = createTestQueryProvider(queryClient);
    const { result, unmount } = renderHook(() => useLossQuery('7'), {
      wrapper: TestQueryProvider,
    });

    try {
      expect(result.current.data).toEqual(loss);
      expect(getLossMock).not.toHaveBeenCalled();

      for (const version of [2, 3]) {
        const latest = { ...loss, version };
        getLossMock.mockResolvedValue({ ok: true, data: latest });
        expect(result.current.isStale).toBe(false);

        act(() => {
          focusManager.setFocused(false);
          focusManager.setFocused(true);
        });

        await waitFor(() => expect(result.current.data).toEqual(latest));
        expect(getLossMock).toHaveBeenCalledTimes(version - 1);
        expect(getLossMock).toHaveBeenLastCalledWith('7');
      }
    } finally {
      unmount();
      focusManager.setFocused(undefined);
    }
  });
});
