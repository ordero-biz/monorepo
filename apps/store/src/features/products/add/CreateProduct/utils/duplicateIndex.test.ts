import type { CreateProductVariantValues } from '../types';
import { createDuplicateIndex } from './duplicateIndex';

const row = (
  barcode: string,
  attributeValueIds: number[]
): CreateProductVariantValues => ({
  name: 'Shirt',
  sku: barcode,
  barcode,
  attributeValueIds,
  unitOfMeasurement: null,
  status: 'DRAFT',
  description: '',
});

it('tracks trimmed barcodes independently of SKUs and excludes empty identifiers', () => {
  const rows = [
    row('A', [1]),
    row(' A ', [2]),
    row('a', [3]),
    row(' ', []),
    row('', []),
  ];
  const index = createDuplicateIndex(rows);
  expect(index.isDuplicate('barcode', rows[2])).toBe(false);
  expect(index.isDuplicate('barcode', rows[3])).toBe(false);
  expect(index.isDuplicate('sku', rows[4])).toBe(false);
  const changed = { ...rows[1], barcode: ' a ' };
  expect(index.move('barcode', 1, rows[1], changed)).toEqual(
    new Set([0, 1, 2])
  );
  expect(index.isDuplicate('barcode', rows[0])).toBe(false);
  expect(index.isDuplicate('barcode', rows[2])).toBe(true);
  expect(index.isDuplicate('sku', rows[0])).toBe(true);
});

it('matches attribute sets regardless of order or repeated IDs and skips unchanged peers', () => {
  const rows = [
    row('a', [3, 2]),
    row('b', [2, 3, 2]),
    row('c', [3, 2]),
    row('d', []),
    row('e', []),
  ];
  const index = createDuplicateIndex(rows);
  expect(index.isDuplicate('attributeValueIds', rows[3])).toBe(false);
  const empty = row('b', []);
  expect(index.move('attributeValueIds', 1, rows[1], empty)).toEqual(
    new Set([1])
  );
  expect(index.isDuplicate('attributeValueIds', rows[0])).toBe(true);
  expect(index.move('attributeValueIds', 2, rows[2], empty)).toEqual(
    new Set([0, 2])
  );
  expect(index.isDuplicate('attributeValueIds', rows[0])).toBe(false);
  expect(index.move('attributeValueIds', 1, empty, rows[1])).toEqual(
    new Set([0, 1])
  );
  expect(index.move('attributeValueIds', 1, rows[1], row('b', [2, 3]))).toEqual(
    new Set([1])
  );
  expect(index.isDuplicate('attributeValueIds', rows[0])).toBe(true);
});
