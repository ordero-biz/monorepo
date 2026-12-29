import {
  DEFAULT_PAGE,
  getEnumSearchParam,
  getPaginationSearch,
  getPaginationSearchInput,
  getQuerySearch,
} from './url';

describe('url utils', () => {
  it('serializes scalar and repeated array query params while omitting nullish values', () => {
    expect(
      getQuerySearch({
        statuses: ['IN_TRANSIT', 'REJECTED', 'DRAFT'] as const,
        supplierId: 5,
        active: true,
        search: undefined,
        empty: null,
      })
    ).toBe(
      'statuses=IN_TRANSIT&statuses=REJECTED&statuses=DRAFT&supplierId=5&active=true'
    );
    expect(getQuerySearch()).toBe('');
  });
  it('builds default pagination search params', () => {
    expect(getPaginationSearch()).toBe('page=0&size=10');
    expect(DEFAULT_PAGE).toEqual({
      page: 1,
      size: 10,
    });
  });

  it('builds pagination search params with repeated sort values', () => {
    expect(
      getPaginationSearch({
        page: 2,
        size: 10,
        sort: ['name,asc', 'code,desc'],
      })
    ).toBe('page=1&size=10&sort=name%2Casc&sort=code%2Cdesc');
  });

  it('reads pagination input from URLSearchParams', () => {
    expect(
      getPaginationSearchInput(
        new URLSearchParams('page=2&size=10&sort=name%2Casc&sort=code%2Cdesc')
      )
    ).toEqual({
      page: 2,
      size: 10,
      sort: ['name,asc', 'code,desc'],
    });
  });

  it('reads pagination input from route search params', () => {
    expect(
      getPaginationSearchInput({
        page: '3',
        size: '25',
        sort: ['name,asc', 'code,desc'],
      })
    ).toEqual({
      page: 3,
      size: 25,
      sort: ['name,asc', 'code,desc'],
    });
  });

  it('falls back to default pagination for missing or invalid values', () => {
    expect(
      getPaginationSearchInput({
        page: '0',
        size: '0',
      })
    ).toEqual({
      page: 1,
      size: 10,
    });
  });

  it.each(['5', '10', '25'])('accepts allowed page size %s', (size) => {
    expect(getPaginationSearchInput({ size })).toEqual({
      page: 1,
      size: Number(size),
    });
  });

  it.each(['1000', '15', '50', '-5', 'abc'])(
    'falls back to default page size for disallowed value %s',
    (size) => {
      expect(getPaginationSearchInput({ page: '2', size })).toEqual({
        page: 2,
        size: DEFAULT_PAGE.size,
      });
    }
  );

  it('reads allowed enum values and ignores invalid or missing ones', () => {
    const allowed = ['DRAFT', 'ACTIVE'] as const;

    expect(getEnumSearchParam({ status: 'ACTIVE' }, 'status', allowed)).toBe(
      'ACTIVE'
    );
    expect(
      getEnumSearchParam(
        new URLSearchParams('status=DRAFT&status=ACTIVE'),
        'status',
        allowed
      )
    ).toBe('DRAFT');
    expect(
      getEnumSearchParam({ status: 'UNKNOWN' }, 'status', allowed)
    ).toBeUndefined();
    expect(getEnumSearchParam({}, 'status', allowed)).toBeUndefined();
  });
});
