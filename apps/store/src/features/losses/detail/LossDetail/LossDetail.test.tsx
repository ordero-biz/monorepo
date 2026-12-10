import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getLoss } from '@/lib/client/api/losses';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { lossesQueryKeys } from '@/lib/query/losses/lossesQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { LossDetail } from './LossDetail';

vi.mock('@/lib/client/api/losses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/losses')>(
    '@/lib/client/api/losses'
  )),
  getLoss: vi.fn(),
}));

const getLossMock = vi.mocked(getLoss);

const { setup } = prepareStoreSetup({
  component: LossDetail,
  props: {
    lossId: '9',
  },
});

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

  totalPrice: 0,
  lossEntries: [],
  version: 1,
} satisfies LossDetails;

describe('LossDetail', () => {
  beforeEach(() => {
    getLossMock.mockReset();
  });

  it('shows a loading state while the loss is requested', () => {
    getLossMock.mockReturnValue(new Promise(() => {}));

    setup();

    expect(screen.getByText('Loading loss...')).toBeVisible();
  });

  it('displays the loaded loss', async () => {
    getLossMock.mockResolvedValue({ ok: true, data: loss });

    setup();

    expect(
      await screen.findByRole('heading', { name: 'LOS-009' })
    ).toBeVisible();
    expect(screen.getByText('Draft')).toBeVisible();
    expect(screen.getByRole('combobox', { name: /Warehouse/ })).toHaveValue(
      'Main Warehouse'
    );
    expect(getLossMock).toHaveBeenCalledWith('9');
  });

  it('retries when the loss cannot be loaded', async () => {
    getLossMock
      .mockResolvedValueOnce({
        ok: false,
        error: { status: 500, message: 'Could not load loss.' },
      })
      .mockResolvedValueOnce({ ok: true, data: loss });
    const user = userEvent.setup();

    setup();

    expect(
      await screen.findByText("We couldn't load this loss right now.")
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(
      await screen.findByRole('heading', { name: 'LOS-009' })
    ).toBeVisible();
    expect(getLossMock).toHaveBeenCalledTimes(2);
  });

  it.each([403, 404])(
    'hides the cached loss when a background refresh returns %i',
    async (status) => {
      getLossMock.mockResolvedValueOnce({ ok: true, data: loss });
      const { queryClient } = setup();

      expect(
        await screen.findByRole('heading', { name: 'LOS-009' })
      ).toBeVisible();

      getLossMock.mockResolvedValueOnce({
        ok: false,
        error: { status, message: 'Unavailable' },
      });

      await act(() =>
        queryClient.invalidateQueries({ queryKey: lossesQueryKeys.detail(9) })
      );

      expect(await screen.findByRole('button', { name: 'Retry' })).toBeVisible();
      expect(
        screen.queryByRole('heading', { name: 'LOS-009' })
      ).not.toBeInTheDocument();
    }
  );
});
