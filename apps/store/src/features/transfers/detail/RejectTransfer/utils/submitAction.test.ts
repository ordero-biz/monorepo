import { rejectTransfer } from '@/lib/client/api/transfers';
import { submitRejectTransfer } from './submitAction';

vi.mock('@/lib/client/api/transfers', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/transfers')>(
    '@/lib/client/api/transfers'
  )),
  rejectTransfer: vi.fn(),
}));

const rejectTransferMock = vi.mocked(rejectTransfer);

describe('submitRejectTransfer', () => {
  it('maps backend errors to submit action errors', async () => {
    rejectTransferMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Validation failed.',
        fieldErrors: { rejectionReason: 'Reason is too long.' },
      },
    });

    await expect(
      submitRejectTransfer({ transferId: 5, rejectionReason: 'Other' })
    ).resolves.toEqual({
      ok: false,
      error: {
        isConflict: false,
        fieldErrors: { rejectionReason: 'Reason is too long.' },
        formError: 'Validation failed.',
      },
    });
    expect(rejectTransferMock).toHaveBeenCalledExactlyOnceWith({
      transferId: 5,
      rejectionReason: 'Other',
    });
  });
});
