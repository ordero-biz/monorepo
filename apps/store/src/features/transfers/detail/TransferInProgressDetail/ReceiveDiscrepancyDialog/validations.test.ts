import { validateSurplusUnitCost } from './validations';

describe('surplus unit cost validation', () => {
  it('requires a unit price', () => {
    expect(validateSurplusUnitCost({ value: undefined })).toBe(
      'Unit price is required'
    );
  });

  it('accepts 0 and positive prices', () => {
    expect(validateSurplusUnitCost({ value: 0 })).toBe(undefined);
    expect(validateSurplusUnitCost({ value: 1.85 })).toBe(undefined);
  });

  it('rejects negative prices', () => {
    expect(validateSurplusUnitCost({ value: -1 })).toBe(
      'Unit price must be 0 or greater'
    );
  });
});
