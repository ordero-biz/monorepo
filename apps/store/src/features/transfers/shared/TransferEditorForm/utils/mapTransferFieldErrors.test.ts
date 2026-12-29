import { mapTransferFieldErrors } from './entryCollection';

const row = (clientId: string) => ({
  clientId,
  stockItem: null,
  quantity: undefined,
  comment: '',
});

describe('mapTransferFieldErrors', () => {
  it('maps backend names to form fields and keeps errors with surviving IDs', () => {
    expect(
      mapTransferFieldErrors({
        fieldErrors: {
          sourceWarehouseId: 'Source is archived',
          destinationWarehouseId: 'Destination is archived',
          transferNumber: 'Name is taken',
          'transferEntries.0.productVariantId': 'Product is archived',
          'transferEntries.1.quantity': 'Not enough stock',
          'transferEntries.2.quantity': 'Removed row',
        },
        submittedEntryIds: ['a', 'b', 'gone'],
        currentEntries: [row('b'), row('a')],
      })
    ).toEqual({
      sourceWarehouse: 'Source is archived',
      destinationWarehouse: 'Destination is archived',
      transferNumber: 'Name is taken',
      transferEntries: {
        cells: new Map([
          ['a.stockItem', 'Product is archived'],
          ['b.quantity', 'Not enough stock'],
        ]),
        rows: new Map(),
        collection: [],
      },
    });
  });
});
