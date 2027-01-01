import {
  firstInvalidVariantControlId,
  getInvalidProductVariantIndexes,
  variantControlId,
} from './productVariantErrorRecovery';

const group = (...keys: string[]) => ({
  cells: new Map(keys.map((key) => [key, 'Invalid'])),
  rows: new Map(),
  collection: [],
});
it('expands each affected detail once across validation and submission errors', () => {
  expect(
    getInvalidProductVariantIndexes(
      {
        onChange: group('0.sku', '1.description', '1.attributeValueIds'),
        onSubmit: group('1.description', '2.attributeValueIds', '3.status'),
      },
      ['description', 'attributeValueIds']
    )
  ).toEqual([1, 2]);
});
it('ignores channels without variant errors', () => {
  expect(
    getInvalidProductVariantIndexes({ onSubmit: 'unrelated' }, ['description'])
  ).toEqual([]);
});

it('resolves errors in visual order across channels without crossing variants', () => {
  const errors = {
    onChange: group('4.description', '4.attributeValueIds', '2.name'),
    onSubmit: group('4.status', '4.unitOfMeasurement', '4.barcode'),
  };
  expect(firstInvalidVariantControlId(4, errors)).toBe(
    variantControlId(4, 'barcode')
  );
  errors.onSubmit.cells.delete('4.barcode');
  expect(firstInvalidVariantControlId(4, errors)).toBe(
    variantControlId(4, 'unitOfMeasurement')
  );
  errors.onSubmit.cells.clear();
  expect(firstInvalidVariantControlId(4, errors)).toBe(
    variantControlId(4, 'attributeValueIds')
  );
  errors.onChange.cells.delete('4.attributeValueIds');
  expect(firstInvalidVariantControlId(4, errors)).toBe(
    variantControlId(4, 'description')
  );
  expect(firstInvalidVariantControlId(5, errors)).toBeUndefined();
});
