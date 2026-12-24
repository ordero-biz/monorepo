import { getProductsListFilter } from './url';

describe('getProductsListFilter', () => {
  it('trims the search value', () => {
    expect(getProductsListFilter({ search: ' rice ' })).toEqual({
      search: 'rice',
    });
  });

  it.each([
    {},
    { search: '' },
    { search: '   ' },
  ])('returns no filter for %o', (searchParams) => {
    expect(getProductsListFilter(searchParams)).toBeUndefined();
  });
});
