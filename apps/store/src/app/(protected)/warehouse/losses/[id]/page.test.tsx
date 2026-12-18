import { render, screen } from '@testing-library/react';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { lossesQueryKeys } from '@/lib/query/losses/lossesQueryKeys';
import { getServerLoss } from '@/lib/server/api/losses';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import LossDetailPage from './page';

vi.mock('@/features/losses', () => ({
  LossDetail: ({ lossId }: { lossId: string }) => (
    <div>Loss detail {lossId}</div>
  ),
}));

vi.mock('@/lib/server/api/losses', () => ({
  getServerLoss: vi.fn(),
}));

const getServerLossMock = vi.mocked(getServerLoss);

describe('LossDetailPage', () => {
  beforeEach(() => {
    getServerLossMock.mockReset();
  });

  it('prefetches the saved loss for the detail view', async () => {
    const loss = {
      comment: null,
      completedAt: null,
      completedBy: null,
      createdAt: '2026-12-05T10:00:00Z',
      createdBy: 'owner@example.test',
      updatedAt: '2026-12-05T10:00:00Z',
      updatedBy: 'owner@example.test',

      id: 9,
      warehouse: { id: 2, name: 'Main Warehouse', status: 'ACTIVE' },
      status: LOSS_STATUS.DRAFT,
      lossNumber: 'LOS-009',
      warehouseTransfer: null,
      type: 'MANUAL',

      totalPrice: 0,
      lossEntries: [],
      version: 1,
    } satisfies LossDetails;
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);
    getServerLossMock.mockResolvedValue({ ok: true, data: loss });

    render(await LossDetailPage({ params: Promise.resolve({ id: '9' }) }), {
      wrapper: TestQueryProvider,
    });

    expect(screen.getByText('Loss detail 9')).toBeVisible();
    expect(getServerLossMock).toHaveBeenCalledWith('9');
    expect(queryClient.getQueryData(lossesQueryKeys.detail('9'))).toEqual(loss);
  });
});
