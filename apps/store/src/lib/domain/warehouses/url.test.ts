import {
  getWarehouseListSwitchSearchQuery,
  getWarehouseTransferFilter,
  getWarehouseTransfersSearch,
} from './url';

describe('warehouse URL helpers', () => {
  it('requires both direction and status for transfer filters', () => {
    expect(
      getWarehouseTransferFilter({ direction: 'incoming' })
    ).toBeUndefined();
    expect(
      getWarehouseTransferFilter({ status: 'IN_TRANSIT' })
    ).toBeUndefined();
    expect(
      getWarehouseTransferFilter({
        direction: 'incoming',
        status: 'IN_TRANSIT',
      })
    ).toEqual({
      direction: 'incoming',
      status: 'IN_TRANSIT',
    });
  });

  it('sends only status in the transfer query string', () => {
    expect(
      getWarehouseTransfersSearch(
        { page: 2, size: 10 },
        { direction: 'incoming', status: 'IN_TRANSIT' }
      )
    ).toBe('page=1&size=10&status=IN_TRANSIT');
  });

  it('clears sort and transfer filters when switching away from transfers', () => {
    expect(
      getWarehouseListSwitchSearchQuery(
        new URLSearchParams(
          'view=transfers&page=3&size=25&sort=createdAt,desc&direction=incoming&status=DRAFT&keep=1'
        ),
        'products'
      )
    ).toBe('view=products&page=1&size=25&keep=1');
  });
});
