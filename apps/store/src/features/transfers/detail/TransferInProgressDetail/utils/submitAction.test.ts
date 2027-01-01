import {
  acceptTransfer,
  receiveTransferReturn,
} from '@/lib/client/api/transfers';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import { submitReceiveReturn, submitReceiveTransfer } from './submitAction';

vi.mock('@/lib/client/api/transfers', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/transfers')>(
    '@/lib/client/api/transfers'
  )),
  acceptTransfer: vi.fn(),
  receiveTransferReturn: vi.fn(),
}));

const acceptTransferMock = vi.mocked(acceptTransfer);
const receiveTransferReturnMock = vi.mocked(receiveTransferReturn);

const transfer: TransferDetails = {
  id: 5,
  sourceWarehouse: { id: 1, name: 'Main Warehouse', status: 'ACTIVE' },
  destinationWarehouse: { id: 2, name: 'East Warehouse', status: 'ACTIVE' },
  transferNumber: 'Weekend restock',
  status: TRANSFER_STATUS.COMPLETED,
  comment: null,
  dispatchedAt: '2026-10-30T09:00:00Z',
  dispatchedBy: 'owner@example.test',
  rejectedAt: null,
  rejectedBy: null,
  rejectionReason: null,
  rejectionComment: null,
  totalPrice: null,
  completedAt: '2026-10-31T09:00:00Z',
  completedBy: 'owner@example.test',
  createdAt: '2026-10-29T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-31T09:00:00Z',
  updatedBy: 'owner@example.test',
  transferEntries: [],
  version: 3,
};

const submitData = {
  transferId: 5,
  transferEntries: [
    { transferEntryId: 17, sentQuantity: 5, receivedQuantity: 5 },
  ],
};

describe('submitReceiveTransfer', () => {
  beforeEach(() => {
    acceptTransferMock.mockReset();
  });

  it('accepts the transfer and returns the completed result', async () => {
    acceptTransferMock.mockResolvedValue({ ok: true, data: transfer });

    const result = await submitReceiveTransfer(submitData);

    expect(acceptTransferMock).toHaveBeenCalledExactlyOnceWith(submitData);
    expect(result).toEqual({ ok: true, data: transfer });
  });

  it('maps backend conflict errors on accept failure', async () => {
    acceptTransferMock.mockResolvedValue({
      ok: false,
      error: { status: 409, message: 'Transfer was already received.' },
    });

    const result = await submitReceiveTransfer(submitData);

    expect(result).toEqual({
      ok: false,
      error: {
        isConflict: true,
        formError: 'Transfer was already received.',
      },
    });
  });

  it('maps RFC 9457 validation details on accept failure', async () => {
    acceptTransferMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          'transferEntries[0].receivedQuantity': {
            code: 'RECEIVED_QUANTITY_INVALID',
          },
        },
      },
    });

    const result = await submitReceiveTransfer(submitData);

    expect(result).toEqual({
      ok: false,
      error: {
        isConflict: false,
        fieldErrors: {
          'transferEntries[0].receivedQuantity': 'This field needs attention.',
        },
      },
    });
  });
});

describe('submitReceiveReturn', () => {
  it('receives the transfer back without accepting it', async () => {
    acceptTransferMock.mockReset();
    receiveTransferReturnMock.mockResolvedValue({ ok: true, data: transfer });

    const result = await submitReceiveReturn(submitData);

    expect(receiveTransferReturnMock).toHaveBeenCalledExactlyOnceWith(
      submitData
    );
    expect(acceptTransferMock).not.toHaveBeenCalled();
    expect(result).toEqual({ ok: true, data: transfer });
  });
});
