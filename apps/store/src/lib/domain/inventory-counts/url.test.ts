import { getInventoryCountsListFilter } from './url';

describe('getInventoryCountsListFilter', () => {
  it.each([
    [{ warehouseId: '3' }, { warehouseId: 3 }],
    [{ status: 'IN_PROGRESS' }, { status: 'IN_PROGRESS' }],
    [
      { warehouseId: '3', status: 'DRAFT' },
      { warehouseId: 3, status: 'DRAFT' },
    ],
    [{ warehouseId: 'main', status: 'DRAFT' }, { status: 'DRAFT' }],
  ])('reads valid filters from %o', (searchParams, filter) => {
    expect(getInventoryCountsListFilter(searchParams)).toEqual(filter);
  });

  it.each([
    {},
    { warehouseId: '0' },
    { status: 'CANCELLED' },
  ])('returns no filter for %o', (searchParams) => {
    expect(getInventoryCountsListFilter(searchParams)).toBeUndefined();
  });
});
