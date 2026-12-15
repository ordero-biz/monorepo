import type { TransferEntry } from '@/lib/domain/transfers/types';
import { getReceiveDiscrepancies } from './getReceiveDiscrepancies';

const createEntry = (id: number, quantity: number): TransferEntry => ({
  id,
  productVariant: { id, name: `Product ${id}`, sku: '', barcode: '' },
  unitOfMeasurement: {
    id: 4,
    name: 'Bag',
    symbol: 'bag',
    status: 'ACTIVE',
    comment: null,
  },
  quantity,
  availableQuantity: null,
  totalPrice: null,
  receivedQuantity: null,
  comment: null,
});

describe('getReceiveDiscrepancies', () => {
  it('splits differing entries into surpluses and losses', () => {
    const surplus = createEntry(1, 60);
    const loss = createEntry(2, 10);
    const matching = createEntry(3, 5);

    expect(
      getReceiveDiscrepancies(
        [surplus, loss, matching],
        [
          { entryId: 1, receivedQuantity: 65.5 },
          { entryId: 2, receivedQuantity: 0 },
          { entryId: 3, receivedQuantity: 5 },
        ]
      )
    ).toEqual({
      surpluses: [{ entry: surplus, receivedQuantity: 65.5, difference: 5.5 }],
      losses: [{ entry: loss, receivedQuantity: 0, difference: -10 }],
    });
  });

  it('skips entries without a received quantity', () => {
    expect(
      getReceiveDiscrepancies(
        [createEntry(1, 60)],
        [{ entryId: 1, receivedQuantity: undefined }]
      )
    ).toEqual({ surpluses: [], losses: [] });
  });
});
