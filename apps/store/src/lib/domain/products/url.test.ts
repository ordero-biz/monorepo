import { getProductsListFilter, getProductsSearch } from './url';

describe('getProductsListFilter', () => {
  it('trims the search value', () => {
    expect(getProductsListFilter({ search: ' rice ' })).toEqual({
      search: 'rice',
    });
  });

  it('reads positive category ids once each from repeated params', () => {
    expect(
      getProductsListFilter({ categoryIds: ['4', 'rice', '7', '4', '0'] })
    ).toEqual({ categoryIds: [4, 7] });
    expect(
      getProductsListFilter(new URLSearchParams('categoryIds=4&categoryIds=7'))
    ).toEqual({ categoryIds: [4, 7] });
  });

  it('reads a single category id with the search', () => {
    expect(getProductsListFilter({ categoryIds: '4', search: 'rice' })).toEqual(
      {
        categoryIds: [4],
        search: 'rice',
      }
    );
  });

  it.each([
    {},
    { search: '' },
    { search: '   ' },
    { categoryIds: '0' },
    { categoryIds: '-2' },
    { categoryIds: '2.5' },
    { categoryIds: 'rice' },
  ])('returns no filter for %o', (searchParams) => {
    expect(getProductsListFilter(searchParams)).toBeUndefined();
  });
});

describe('getProductsSearch', () => {
  it('adds the category ids and search to the request query', () => {
    expect(
      getProductsSearch(
        { page: 2, size: 10 },
        { categoryIds: [4, 7], search: 'rice' }
      )
    ).toBe('page=1&size=10&categoryIds=4&categoryIds=7&search=rice');
  });
});
