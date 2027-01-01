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
  beforeEach(() => {
    rejectTransferMock.mockReset();
  });

  it('maps RFC 9457 validation details to submit action field errors', async () => {
    rejectTransferMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          rejectionReason: { code: 'REJECTION_REASON_TOO_LONG' },
        },
      },
    });

    await expect(
      submitRejectTransfer({ transferId: 5, rejectionReason: 'Other' })
    ).resolves.toEqual({
      ok: false,
      error: {
        isConflict: false,
        fieldErrors: { rejectionReason: 'This field needs attention.' },
      },
    });
    expect(rejectTransferMock).toHaveBeenCalledExactlyOnceWith({
      transferId: 5,
      rejectionReason: 'Other',
    });
  });

  it('maps conflict responses to form errors with isConflict true', async () => {
    rejectTransferMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Transfer was already received.',
      },
    });

    await expect(submitRejectTransfer({ transferId: 5 })).resolves.toEqual({
      ok: false,
      error: {
        isConflict: true,
        formError: 'Transfer was already received.',
      },
    });
  });
});
