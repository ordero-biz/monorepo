import { screen } from '@testing-library/react';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { LossDetailHeader } from './LossDetailHeader';

const loss: LossDetails = {
  completedAt: null,
  completedBy: null,
  createdAt: '2026-12-05T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-05T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  status: LOSS_STATUS.DRAFT,
  lossNumber: 'LOS-009',
  comment: null,

  totalPrice: 0,
  version: 2,
  lossEntries: [],
};

const { setup } = prepareStoreSetup({
  component: LossDetailHeader,
  props: { loss },
});

describe('LossDetailHeader', () => {
  it('shows the loss number, status, and breadcrumb back to the list', () => {
    setup();

    expect(screen.getByRole('heading', { name: 'LOS-009' })).toBeVisible();
    expect(screen.getByText('Draft')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Losses' })).toHaveAttribute(
      'href',
      '/warehouse/losses'
    );
  });

  it('falls back to a generic title without a loss number', () => {
    setup({ loss: { ...loss, lossNumber: '' } });

    expect(screen.getByRole('heading', { name: 'Loss' })).toBeVisible();
  });
});
