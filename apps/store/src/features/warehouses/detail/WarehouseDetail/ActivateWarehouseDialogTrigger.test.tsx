import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { ActivateWarehouseDialogTrigger } from './ActivateWarehouseDialogTrigger';

const { setup } = prepareStoreSetup({
  component: ActivateWarehouseDialogTrigger,
  props: {
    warehouse: {
      phone: null,
      totalItemQuantity: 0,
      totalPrice: 0,
      id: 1,
      name: 'Main Warehouse',
      status: WAREHOUSE_STATUS.DRAFT,
      address: '123 Commerce Ave',
      comment: 'Primary stock location',
    },
  },
});

describe('ActivateWarehouseDialogTrigger', () => {
  it('opens a confirmation dialog before activating', async () => {
    const user = userEvent.setup();

    setup();

    await user.click(screen.getByRole('button', { name: 'Activate' }));

    expect(
      screen.getByRole('dialog', { name: 'Activate warehouse' })
    ).toBeVisible();
  });
});
