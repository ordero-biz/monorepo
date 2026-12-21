import { render, screen } from '@testing-library/react';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { surplusesQueryKeys } from '@/lib/query/surpluses/surplusesQueryKeys';
import { getServerSurplus } from '@/lib/server/api/surpluses';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import SurplusDetailPage from './page';

vi.mock('@/features/surpluses', () => ({
  SurplusDetail: ({ surplusId }: { surplusId: string }) => (
    <div>Surplus detail {surplusId}</div>
  ),
}));

vi.mock('@/lib/server/api/surpluses', () => ({
  getServerSurplus: vi.fn(),
}));

const getServerSurplusMock = vi.mocked(getServerSurplus);

describe('SurplusDetailPage', () => {
  beforeEach(() => {
    getServerSurplusMock.mockReset();
  });

  it('prefetches the saved surplus for the detail view', async () => {
    const surplus = {
      comment: null,
      completedAt: null,
      completedBy: null,
      createdAt: '2026-12-05T10:00:00Z',
      createdBy: 'owner@example.test',
      updatedAt: '2026-12-05T10:00:00Z',
      updatedBy: 'owner@example.test',

      id: 9,
      warehouse: { id: 2, name: 'Main Warehouse', status: 'ACTIVE' },
      warehouseTransfer: null,
      type: 'MANUAL',
      status: SURPLUS_STATUS.DRAFT,
      surplusNumber: 'SUR-009',

      totalPrice: 0,
      surplusEntries: [],
      version: 1,
    } satisfies SurplusDetails;
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);
    getServerSurplusMock.mockResolvedValue({ ok: true, data: surplus });

    render(await SurplusDetailPage({ params: Promise.resolve({ id: '9' }) }), {
      wrapper: TestQueryProvider,
    });

    expect(screen.getByText('Surplus detail 9')).toBeVisible();
    expect(getServerSurplusMock).toHaveBeenCalledWith('9');
    expect(queryClient.getQueryData(surplusesQueryKeys.detail('9'))).toEqual(
      surplus
    );
  });
});
