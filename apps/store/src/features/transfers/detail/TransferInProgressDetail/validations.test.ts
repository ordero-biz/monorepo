import { validateReceivedQuantity } from './validations';

describe('receive transfer validations', () => {
  it('requires a received quantity', () => {
    expect(validateReceivedQuantity({ value: undefined })).toBe(
      'Received quantity is required'
    );
  });

  it('accepts 0 and positive quantities with up to 3 decimal places', () => {
    expect(validateReceivedQuantity({ value: 0 })).toBe(undefined);
    expect(validateReceivedQuantity({ value: 1.255 })).toBe(undefined);
    expect(validateReceivedQuantity({ value: 1200 })).toBe(undefined);
  });

  it('rejects negative quantities and more than 3 decimal places', () => {
    expect(validateReceivedQuantity({ value: -1 })).toBe(
      'Received quantity must be 0 or more'
    );
    expect(validateReceivedQuantity({ value: 1.2345 })).toBe(
      'Received quantity must have at most 3 decimal places'
    );
  });
});
