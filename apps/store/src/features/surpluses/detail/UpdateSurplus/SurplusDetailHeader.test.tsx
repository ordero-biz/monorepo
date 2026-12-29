import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { clientRoutes } from '@/lib/client/routes';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { SurplusDetailHeader } from './SurplusDetailHeader';
import type { SurplusDetailHeaderProps } from './types';

const surplus: SurplusDetails = {
  id: 5,
  warehouse: { id: 1, name: 'Main Warehouse', status: 'ACTIVE' },
  warehouseTransfer: null,
  type: 'MANUAL',
  surplusNumber: 'SUR-005',
  status: SURPLUS_STATUS.DRAFT,
  comment: null,
  totalPrice: 0,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-12-05T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-05T10:00:00Z',
  updatedBy: 'owner@example.test',
  surplusEntries: [],
  version: 1,
};

const { setup } = prepareStoreSetup<SurplusDetailHeaderProps>({
  component: SurplusDetailHeader,
  props: {
    isDeleteDialogOpen: false,
    isSubmitting: false,
    onDeleteDialogOpenChange: vi.fn(),
    onDeleted: vi.fn(),
    surplus,
  },
});

describe('SurplusDetailHeader', () => {
  it('shows the title, status and breadcrumb', () => {
    setup();

    expect(screen.getByRole('heading', { name: 'SUR-005' })).toBeVisible();
    expect(screen.getByText('Draft')).toBeVisible();
    const breadcrumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(
      within(breadcrumbs).getByRole('link', { name: 'Surpluses' })
    ).toHaveAttribute('href', clientRoutes.surpluses);
    expect(within(breadcrumbs).getByText('SUR-005')).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  it('falls back to a generic title when the surplus has no number', () => {
    setup({ surplus: { ...surplus, surplusNumber: '' } });

    expect(screen.getByRole('heading', { name: 'Surplus' })).toBeVisible();
  });

  it('requests to open the delete dialog from the actions menu', async () => {
    const user = userEvent.setup();
    const { onDeleteDialogOpenChange } = setup();

    await user.click(
      screen.getByRole('button', { name: 'Actions for SUR-005' })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Delete surplus' })
    );

    expect(onDeleteDialogOpenChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('hides the actions menu for completed surpluses', () => {
    setup({ surplus: { ...surplus, status: SURPLUS_STATUS.COMPLETED } });

    expect(
      screen.queryByRole('button', { name: 'Actions for SUR-005' })
    ).not.toBeInTheDocument();
  });
});
