import { updateLoss } from '@/lib/client/api/losses';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import { submitUpdateLoss } from './submitAction';

vi.mock('@/lib/client/api/losses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/losses')>(
    '@/lib/client/api/losses'
  )),
  updateLoss: vi.fn(),
}));

const updateLossMock = vi.mocked(updateLoss);

describe('submitUpdateLoss', () => {
  beforeEach(() => {
    updateLossMock.mockReset();
  });

  it('sends only the changed fields with the expected version', async () => {
    const error = { status: 409, message: 'Loss was modified.' };
    updateLossMock.mockResolvedValue({ ok: false, error });

    await expect(
      submitUpdateLoss({
        lossId: 9,
        expectedVersion: 2,
        submitData: { comment: 'Water damage', status: LOSS_STATUS.DRAFT },
      })
    ).resolves.toEqual({ ok: false, error });
    expect(updateLossMock).toHaveBeenCalledExactlyOnceWith({
      lossId: 9,
      expectedVersion: 2,
      comment: 'Water damage',
      status: LOSS_STATUS.DRAFT,
    });
  });
});
