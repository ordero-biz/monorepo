import {
  firstInvalidVariantControlId,
  getInvalidProductVariantIds,
  variantControlId,
} from './productVariantErrorRecovery';

const group = (...keys: string[]) => ({
  cells: new Map(keys.map((key) => [key, 'Invalid'])),
  rows: new Map(),
  collection: [],
});
it('expands each affected detail once across validation and submission errors', () => {
  expect(
    getInvalidProductVariantIds(
      {
        onChange: group(
          '0.sku',
          'tea.red.description',
          'tea.red.attributeValueIds'
        ),
        onSubmit: group(
          'tea.red.description',
          '2.attributeValueIds',
          '3.status'
        ),
      },
      ['description', 'attributeValueIds']
    )
  ).toEqual(['tea.red', '2']);
});
it('ignores channels without variant errors', () => {
  expect(
    getInvalidProductVariantIds({ onSubmit: 'unrelated' }, ['description'])
  ).toEqual([]);
});

it('resolves errors in visual order across channels without crossing variants', () => {
  const rows = [{ clientId: 'coffee' }, { clientId: 'tea' }];
  const errors = {
    onChange: group('tea.description', 'tea.attributeValueIds', '2.name'),
    onSubmit: group('tea.status', 'tea.unitOfMeasurement', 'tea.barcode'),
  };
  expect(firstInvalidVariantControlId(rows, 'tea', errors)).toBe(
    variantControlId(1, 'barcode')
  );
  errors.onSubmit.cells.delete('tea.barcode');
  expect(firstInvalidVariantControlId(rows, 'tea', errors)).toBe(
    variantControlId(1, 'unitOfMeasurement')
  );
  errors.onSubmit.cells.clear();
  expect(firstInvalidVariantControlId(rows, 'tea', errors)).toBe(
    variantControlId(1, 'attributeValueIds')
  );
  errors.onChange.cells.delete('tea.attributeValueIds');
  expect(firstInvalidVariantControlId(rows, 'tea', errors)).toBe(
    variantControlId(1, 'description')
  );
  expect(firstInvalidVariantControlId(rows, 'missing', errors)).toBeUndefined();
});
