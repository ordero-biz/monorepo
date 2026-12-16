const PRODUCT_VARIANT_HISTORY_KEY = '__orderoProductVariantHistory';

type ProductVariantHistoryEntry = {
  depth: number;
  pathname: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

export const getProductVariantHistoryDepth = (pathname: string): number => {
  if (typeof window === 'undefined' || !isRecord(window.history.state)) {
    return 0;
  }

  const entry = window.history.state[PRODUCT_VARIANT_HISTORY_KEY];

  if (
    !isRecord(entry) ||
    entry.pathname !== pathname ||
    typeof entry.depth !== 'number' ||
    !Number.isInteger(entry.depth) ||
    entry.depth < 0
  ) {
    return 0;
  }

  return entry.depth;
};

export const buildProductVariantHistoryState = ({
  depth,
  pathname,
}: ProductVariantHistoryEntry) => ({
  [PRODUCT_VARIANT_HISTORY_KEY]: {
    depth,
    pathname,
  },
});
