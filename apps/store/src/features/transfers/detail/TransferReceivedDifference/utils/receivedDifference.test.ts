import { getReceivedDifference } from './receivedDifference';

describe('getReceivedDifference', () => {
  it('returns undefined when the received quantity is missing', () => {
    expect(getReceivedDifference(5, undefined)).toBeUndefined();
  });

  it('returns received minus sent', () => {
    expect(getReceivedDifference(5, 5)).toBe(0);
    expect(getReceivedDifference(5, 8)).toBe(3);
    expect(getReceivedDifference(5, 0)).toBe(-5);
    expect(getReceivedDifference(1.2, 1.3)).toBe(0.1);
    expect(getReceivedDifference(1.3, 1.2)).toBe(-0.1);
  });
});
