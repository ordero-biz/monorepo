import { getWarehouseTransferMovementDirection } from './transferDirection';

describe('getWarehouseTransferMovementDirection', () => {
  it.each([
    ['incoming', 'DRAFT', 'incoming'],
    ['outgoing', 'IN_TRANSIT', 'outgoing'],
    ['outgoing', 'RETURNED', 'outgoing'],
    ['incoming', 'REJECTED', 'outgoing'],
    ['outgoing', 'REJECTED', 'incoming'],
  ] as const)(
    'maps %s %s transfers to %s goods movement',
    (direction, status, expected) => {
      expect(getWarehouseTransferMovementDirection(direction, status)).toBe(
        expected
      );
    }
  );
});
