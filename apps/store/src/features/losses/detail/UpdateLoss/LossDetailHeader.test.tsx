import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { clientRoutes } from '@/lib/client/routes';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { LossDetailHeader } from './LossDetailHeader';
import type { LossDetailHeaderProps } from './types';

const loss: LossDetails = {
  id: 5,
  warehouse: { id: 1, name: 'Main Warehouse', status: 'ACTIVE' },
  lossNumber: 'LOS-005',
  warehouseTransfer: null,
  type: 'MANUAL',
  status: LOSS_STATUS.DRAFT,
  comment: null,
  totalPrice: 0,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-12-05T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-05T10:00:00Z',
  updatedBy: 'owner@example.test',
  lossEntries: [],
  version: 1,
};

const { setup } = prepareStoreSetup<LossDetailHeaderProps>({
  component: LossDetailHeader,
  props: {
    isDeleteDialogOpen: false,
    isSubmitting: false,
    onDeleteDialogOpenChange: vi.fn(),
    onDeleted: vi.fn(),
    loss,
  },
});

describe('LossDetailHeader', () => {
  it('shows the title, status and breadcrumb', () => {
    setup();

    expect(screen.getByRole('heading', { name: 'LOS-005' })).toBeVisible();
    expect(screen.getByText('Draft')).toBeVisible();
    const breadcrumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(
      within(breadcrumbs).getByRole('link', { name: 'Losses' })
    ).toHaveAttribute('href', clientRoutes.losses);
    expect(within(breadcrumbs).getByText('LOS-005')).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  it('falls back to a generic title when the loss has no number', () => {
    setup({ loss: { ...loss, lossNumber: '' } });

    expect(screen.getByRole('heading', { name: 'Loss' })).toBeVisible();
  });

  it('requests opening the delete dialog from the actions menu', async () => {
    const user = userEvent.setup();
    const { onDeleteDialogOpenChange } = setup({
      onDeleteDialogOpenChange: vi.fn(),
    });

    await user.click(
      screen.getByRole('button', { name: 'Actions for LOS-005' })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Delete loss' })
    );

    expect(onDeleteDialogOpenChange).toHaveBeenCalledWith(true);
  });
});
