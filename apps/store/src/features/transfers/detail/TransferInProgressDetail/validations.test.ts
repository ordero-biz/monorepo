import { validateReceivedQuantity } from './validations';

describe('receive transfer validations', () => {
  it('requires a received quantity', () => {
    expect(validateReceivedQuantity({ value: undefined })).toBe(
      'Received quantity is required'
    );
  });

  it('accepts whole numbers of 0 or more', () => {
    expect(validateReceivedQuantity({ value: 0 })).toBe(undefined);
    expect(validateReceivedQuantity({ value: 1200 })).toBe(undefined);
  });

  it('rejects negative and fractional quantities', () => {
    expect(validateReceivedQuantity({ value: -1 })).toBe(
      'Received quantity must be a whole number of 0 or more'
    );
    expect(validateReceivedQuantity({ value: 1.5 })).toBe(
      'Received quantity must be a whole number of 0 or more'
    );
  });
});
