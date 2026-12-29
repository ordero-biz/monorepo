import { getProductsListFilter, getProductsSearch } from './url';

describe('getProductsListFilter', () => {
  it('trims the search value', () => {
    expect(getProductsListFilter({ search: ' rice ' })).toEqual({
      search: 'rice',
    });
  });

  it('reads a positive category id', () => {
    expect(getProductsListFilter({ categoryId: '4', search: 'rice' })).toEqual({
      categoryId: 4,
      search: 'rice',
    });
  });

  it.each([
    {},
    { search: '' },
    { search: '   ' },
    { categoryId: '0' },
    { categoryId: '-2' },
    { categoryId: '2.5' },
    { categoryId: 'rice' },
  ])('returns no filter for %o', (searchParams) => {
    expect(getProductsListFilter(searchParams)).toBeUndefined();
  });
});

describe('getProductsSearch', () => {
  it('adds the category id and search to the request query', () => {
    expect(
      getProductsSearch(
        { page: 2, size: 10 },
        { categoryId: 4, search: 'rice' }
      )
    ).toBe('page=1&size=10&categoryId=4&search=rice');
  });
});
