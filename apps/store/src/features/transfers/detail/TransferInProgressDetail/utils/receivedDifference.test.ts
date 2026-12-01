import {
  formatReceivedDifference,
  getReceivedDifference,
} from './receivedDifference';

describe('getReceivedDifference', () => {
  it('returns undefined when the received quantity is missing', () => {
    expect(getReceivedDifference(5, undefined)).toBeUndefined();
  });

  it('returns received minus sent', () => {
    expect(getReceivedDifference(5, 5)).toBe(0);
    expect(getReceivedDifference(5, 8)).toBe(3);
    expect(getReceivedDifference(5, 0)).toBe(-5);
  });
});

describe('formatReceivedDifference', () => {
  it('prefixes surpluses with a plus sign', () => {
    expect(formatReceivedDifference(5)).toBe('+5');
  });

  it('prefixes shortages with a minus sign', () => {
    expect(formatReceivedDifference(-2)).toBe('−2');
  });

  it('formats thousands', () => {
    expect(formatReceivedDifference(1200)).toBe('+1,200');
    expect(formatReceivedDifference(-1200)).toBe('−1,200');
  });
});
