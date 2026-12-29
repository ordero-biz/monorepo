import { getSuppliesListFilter } from './url';

describe('getSuppliesListFilter', () => {
  it('trims the search value', () => {
    expect(getSuppliesListFilter({ search: ' SUP-001 ' })).toEqual({
      search: 'SUP-001',
    });
  });

  it.each([
    {},
    { search: '' },
    { search: '   ' },
  ])('returns no filter for %o', (searchParams) => {
    expect(getSuppliesListFilter(searchParams)).toBeUndefined();
  });
});
