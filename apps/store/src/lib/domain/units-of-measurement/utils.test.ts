import {
  getUnitOfMeasurementLabel,
  getUnitOfMeasurementShortLabel,
} from './utils';

describe('unit of measurement label helpers', () => {
  it('formats full labels with optional symbol in parentheses', () => {
    expect(getUnitOfMeasurementLabel({ name: 'Pieces', symbol: 'pcs' })).toBe(
      'Pieces (pcs)'
    );
    expect(getUnitOfMeasurementLabel({ name: 'Box', symbol: null })).toBe(
      'Box'
    );
    expect(getUnitOfMeasurementLabel({ name: 'Box', symbol: '' })).toBe('Box');
  });

  it('prefers symbol over name for short labels', () => {
    expect(
      getUnitOfMeasurementShortLabel({ name: 'Pieces', symbol: 'pcs' })
    ).toBe('pcs');
    expect(getUnitOfMeasurementShortLabel({ name: 'Box', symbol: null })).toBe(
      'Box'
    );
    expect(getUnitOfMeasurementShortLabel({ name: 'Box', symbol: '' })).toBe(
      'Box'
    );
  });
});
