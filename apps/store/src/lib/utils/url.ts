export type PaginationSearchInput = {
  page?: number;
  size?: number;
  sort?: string[];
};

type QueryParamPrimitive = string | number | boolean;

export type QuerySearchParams = Record<
  string,
  QueryParamPrimitive | readonly QueryParamPrimitive[] | null | undefined
>;

export type SearchParamsInput = Record<string, string | string[] | undefined>;

export type SearchParamsLike =
  | SearchParamsInput
  | Pick<URLSearchParams, 'get' | 'getAll'>;

export const SORT_SEARCH_PARAM = 'sort';
export const LIST_SEARCH_PARAM = 'search';

export const PAGE_SIZE_OPTIONS = [5, 10, 25] as const;

export const DEFAULT_PAGE = {
  page: 1,
  size: 10,
} as const;

const hasUrlSearchParamsApi = (
  searchParams: SearchParamsLike
): searchParams is Pick<URLSearchParams, 'get' | 'getAll'> =>
  typeof (searchParams as Pick<URLSearchParams, 'get' | 'getAll'>).getAll ===
  'function';

export const getSearchParamValues = (
  searchParams: SearchParamsLike,
  key: string
) => {
  if (hasUrlSearchParamsApi(searchParams)) {
    return searchParams.getAll(key);
  }

  const value = searchParams[key];

  if (Array.isArray(value)) {
    return value;
  }

  return value === undefined ? [] : [value];
};

export const getSearchParamValue = (
  searchParams: SearchParamsLike,
  key: string
) => getSearchParamValues(searchParams, key)[0];

export const getIntegerSearchParam = (
  searchParams: SearchParamsLike,
  key: string,
  min: number
) => {
  const value = getSearchParamValue(searchParams, key);
  const parsedValue = Number(value);

  return Number.isInteger(parsedValue) && parsedValue >= min
    ? parsedValue
    : undefined;
};

export const getEnumSearchParam = <const TValues extends readonly string[]>(
  searchParams: SearchParamsLike,
  key: string,
  allowedValues: TValues
): TValues[number] | undefined => {
  const value = getSearchParamValue(searchParams, key);

  return allowedValues.find((item) => item === value);
};

export const getListSearch = (searchParams: SearchParamsLike = {}) =>
  getSearchParamValue(searchParams, LIST_SEARCH_PARAM)?.trim() ?? '';

const getPageSizeSearchParam = (
  searchParams: SearchParamsLike
): (typeof PAGE_SIZE_OPTIONS)[number] | undefined => {
  const value = getIntegerSearchParam(searchParams, 'size', 1);

  return PAGE_SIZE_OPTIONS.find((option) => option === value);
};

export const getPaginationSearchInput = (
  searchParams: SearchParamsLike = {}
): PaginationSearchInput => {
  const sort = getSearchParamValues(searchParams, SORT_SEARCH_PARAM).filter(
    Boolean
  );

  return {
    page: getIntegerSearchParam(searchParams, 'page', 1) ?? DEFAULT_PAGE.page,
    size: getPageSizeSearchParam(searchParams) ?? DEFAULT_PAGE.size,
    ...(sort.length > 0 ? { sort } : {}),
  };
};

const isQueryParamArray = (
  value: QueryParamPrimitive | readonly QueryParamPrimitive[]
): value is readonly QueryParamPrimitive[] => Array.isArray(value);

export const getQuerySearch = (params: QuerySearchParams = {}) => {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;

    if (isQueryParamArray(value)) {
      for (const item of value) {
        searchParams.append(key, String(item));
      }
    } else {
      searchParams.set(key, String(value));
    }
  }

  return searchParams.toString();
};

export const getPaginationSearch = ({
  page = DEFAULT_PAGE.page,
  size = DEFAULT_PAGE.size,
  sort,
}: PaginationSearchInput = {}) =>
  getQuerySearch({
    page: Math.max(0, page - 1),
    size,
    sort,
  });
