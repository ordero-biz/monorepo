import { screen } from '@testing-library/react';
import { INVENTORY_COUNT_STATUS } from '@/lib/domain/inventory-counts/constants';
import type { InventoryCountStatus } from '@/lib/domain/inventory-counts/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { InventoryCountStatusChip } from './InventoryCountStatusChip';

const { setup } = prepareStoreSetup({
  component: InventoryCountStatusChip,
  props: {
    status: INVENTORY_COUNT_STATUS.DRAFT as InventoryCountStatus,
  },
});

describe('InventoryCountStatusChip', () => {
  it.each([
    [INVENTORY_COUNT_STATUS.DRAFT, 'Draft'],
    [INVENTORY_COUNT_STATUS.IN_PROGRESS, 'In progress'],
    [INVENTORY_COUNT_STATUS.COMPLETED, 'Completed'],
  ])('renders the %s status label', (status, label) => {
    setup({ status });

    expect(screen.getByText(label)).toBeVisible();
  });
});
