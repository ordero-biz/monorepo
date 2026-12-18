import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import {
  acceptTransfer,
  createTransfer,
  deleteTransfer,
  getTransfer,
  getTransfers,
  getTransfersPath,
  previewTransferLosses,
  previewTransferSurpluses,
  receiveTransferReturn,
  rejectTransfer,
  updateTransfer,
} from '.';

describe('transfer client helpers', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('builds transfer pagination with a zero-based backend page', () => {
    expect(getTransfersPath()).toBe(
      '/api/backend/api/v1/warehouse-transfers?page=0&size=10'
    );
    expect(
      getTransfersPath({ page: 2, size: 10, sort: ['createdAt,desc'] })
    ).toBe(
      '/api/backend/api/v1/warehouse-transfers?page=1&size=10&sort=createdAt%2Cdesc'
    );
  });

  it('gets transfers from the backend proxy', async () => {
    const fetchMock = vi.mocked(fetch);
    const response = {
      content: [],
      page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
    };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(response)));

    await expect(getTransfers()).resolves.toEqual({
      ok: true,
      data: response,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouse-transfers?page=0&size=10',
      expect.objectContaining({ cache: 'no-store', method: 'GET' })
    );
  });

  it('posts a warehouse transfer through the backend proxy', async () => {
    const fetchMock = vi.mocked(fetch);
    const input = {
      sourceWarehouseId: 1,
      destinationWarehouseId: 2,
      transferNumber: 'Weekend restock',
      status: TRANSFER_STATUS.DRAFT,
      transferEntries: [
        { productVariantId: 11, unitOfMeasurementId: 4, quantity: 3 },
      ],
    };
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ id: 5 })));

    await expect(createTransfer(input)).resolves.toEqual({
      ok: true,
      data: { id: 5 },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouse-transfers',
      expect.objectContaining({ method: 'POST' })
    );
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual(
      input
    );
  });

  it('gets a transfer detail from the backend proxy', async () => {
    const fetchMock = vi.mocked(fetch);
    const transfer = { id: 5, status: TRANSFER_STATUS.DRAFT, version: 1 };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(transfer)));

    await expect(getTransfer(5)).resolves.toEqual({
      ok: true,
      data: transfer,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouse-transfers/5',
      expect.objectContaining({ method: 'GET', cache: 'no-store' })
    );
  });

  it('patches the latest version with replacement entries and status', async () => {
    const fetchMock = vi.mocked(fetch);
    const transfer = { id: 5, status: TRANSFER_STATUS.IN_TRANSIT, version: 2 };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(transfer)));

    await expect(
      updateTransfer({
        transferId: 5,
        expectedVersion: 1,
        comment: null,
        status: TRANSFER_STATUS.IN_TRANSIT,
        transferEntries: [
          { productVariantId: 11, unitOfMeasurementId: 4, quantity: 3 },
        ],
      })
    ).resolves.toEqual({ ok: true, data: transfer });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouse-transfers/5',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          expectedVersion: 1,
          comment: null,
          status: TRANSFER_STATUS.IN_TRANSIT,
          transferEntries: [
            { productVariantId: 11, unitOfMeasurementId: 4, quantity: 3 },
          ],
        }),
      })
    );
  });

  it('accepts an in-transit transfer with sent and received quantities', async () => {
    const fetchMock = vi.mocked(fetch);
    const transfer = { id: 5, status: TRANSFER_STATUS.COMPLETED, version: 3 };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(transfer)));

    await expect(
      acceptTransfer({
        transferId: 5,
        transferEntries: [
          { transferEntryId: 17, sentQuantity: 3, receivedQuantity: 3 },
        ],
      })
    ).resolves.toEqual({ ok: true, data: transfer });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouse-transfers/5/accept',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          transferEntries: [
            { transferEntryId: 17, sentQuantity: 3, receivedQuantity: 3 },
          ],
        }),
      })
    );
  });

  it('previews losses with dispatched and received quantities', async () => {
    const fetchMock = vi.mocked(fetch);
    const entries = [
      { transferEntryId: 17, dispatchedQuantity: 3, receivedQuantity: 1 },
    ];
    const losses = [
      {
        transferEntryId: 17,
        totalLoss: 24,
        lossAllocations: [
          {
            missingQuantity: 2,
            unitCost: 12,
            totalLoss: 24,
            origin: { type: 'SUPPLY', documentId: 42 },
          },
        ],
      },
    ];
    fetchMock.mockResolvedValue(new Response(JSON.stringify(losses)));

    await expect(
      previewTransferLosses({ transferId: 5, entries })
    ).resolves.toEqual({ ok: true, data: losses });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouse-transfers/5/acceptance-preview/losses',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ entries }),
      })
    );
  });

  it('previews surpluses with dispatched and received quantities', async () => {
    const fetchMock = vi.mocked(fetch);
    const entries = [
      { transferEntryId: 17, dispatchedQuantity: 3, receivedQuantity: 5 },
    ];
    const surpluses = [
      { transferEntryId: 17, surplusQuantity: 2, suggestedUnitCost: 12 },
    ];
    fetchMock.mockResolvedValue(new Response(JSON.stringify(surpluses)));

    await expect(
      previewTransferSurpluses({ transferId: 5, entries })
    ).resolves.toEqual({ ok: true, data: surpluses });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouse-transfers/5/acceptance-preview/surpluses',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ entries }),
      })
    );
  });

  it('rejects an in-transit transfer with an optional reason and comment', async () => {
    const fetchMock = vi.mocked(fetch);
    const transfer = { id: 5, status: TRANSFER_STATUS.REJECTED, version: 3 };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(transfer)));

    await expect(
      rejectTransfer({
        transferId: 5,
        rejectionReason: 'Damaged',
        rejectionComment: 'Boxes are wet',
      })
    ).resolves.toEqual({ ok: true, data: transfer });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouse-transfers/5/reject',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          rejectionReason: 'Damaged',
          rejectionComment: 'Boxes are wet',
        }),
      })
    );
  });

  it('receives a rejected transfer back with sent and received quantities', async () => {
    const fetchMock = vi.mocked(fetch);
    const transfer = { id: 5, status: TRANSFER_STATUS.RETURNED, version: 4 };
    const transferEntries = [
      { transferEntryId: 17, sentQuantity: 3, receivedQuantity: 3 },
    ];
    fetchMock.mockResolvedValue(new Response(JSON.stringify(transfer)));

    await expect(
      receiveTransferReturn({ transferId: 5, transferEntries })
    ).resolves.toEqual({ ok: true, data: transfer });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouse-transfers/5/receive-return',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ transferEntries }),
      })
    );
  });

  it('deletes a transfer through the backend proxy', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));

    await expect(deleteTransfer(5)).resolves.toMatchObject({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouse-transfers/5',
      expect.objectContaining({ method: 'DELETE' })
    );
  });
});
