import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getSurplus } from '@/lib/client/api/surpluses';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { surplusesQueryKeys } from '@/lib/query/surpluses/surplusesQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { SurplusDetail } from './SurplusDetail';

vi.mock('@/lib/client/api/surpluses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/surpluses')>(
    '@/lib/client/api/surpluses'
  )),
  getSurplus: vi.fn(),
}));

const getSurplusMock = vi.mocked(getSurplus);

const { setup } = prepareStoreSetup({
  component: SurplusDetail,
  props: {
    surplusId: '9',
  },
});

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
  warehouseTransferId: null,
  status: SURPLUS_STATUS.DRAFT,
  surplusNumber: 'SUR-009',

  totalPrice: 0,
  surplusEntries: [],
  version: 1,
} satisfies SurplusDetails;

describe('SurplusDetail', () => {
  beforeEach(() => {
    getSurplusMock.mockReset();
  });

  it('shows a loading state while the surplus is requested', () => {
    getSurplusMock.mockReturnValue(new Promise(() => {}));

    setup();

    expect(screen.getByText('Loading surplus...')).toBeVisible();
  });

  it('displays the loaded surplus', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });

    setup();

    expect(
      await screen.findByRole('heading', { name: 'SUR-009' })
    ).toBeVisible();
    expect(screen.getByText('Draft')).toBeVisible();
    expect(screen.getByText('Main Warehouse')).toBeVisible();
    expect(getSurplusMock).toHaveBeenCalledWith('9');
  });

  it('retries when the surplus cannot be loaded', async () => {
    getSurplusMock
      .mockResolvedValueOnce({
        ok: false,
        error: { status: 500, message: 'Could not load surplus.' },
      })
      .mockResolvedValueOnce({ ok: true, data: surplus });
    const user = userEvent.setup();

    setup();

    expect(
      await screen.findByText("We couldn't load this surplus right now.")
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(
      await screen.findByRole('heading', { name: 'SUR-009' })
    ).toBeVisible();
    expect(getSurplusMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    403, 404,
  ])('hides the cached surplus when a background refresh returns %i', async (status) => {
    getSurplusMock.mockResolvedValueOnce({ ok: true, data: surplus });
    const { queryClient } = setup();

    expect(
      await screen.findByRole('heading', { name: 'SUR-009' })
    ).toBeVisible();

    getSurplusMock.mockResolvedValueOnce({
      ok: false,
      error: { status, message: 'Unavailable' },
    });

    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );

    expect(
      await screen.findByText("We couldn't load this surplus right now.")
    ).toBeVisible();
    expect(
      screen.queryByRole('heading', { name: 'SUR-009' })
    ).not.toBeInTheDocument();
  });
});
