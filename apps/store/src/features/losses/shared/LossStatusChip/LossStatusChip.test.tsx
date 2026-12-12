import { screen } from '@testing-library/react';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossStatus } from '@/lib/domain/losses/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { LossStatusChip } from './LossStatusChip';

const { setup } = prepareStoreSetup({
  component: LossStatusChip,
  props: {
    status: LOSS_STATUS.DRAFT as LossStatus,
  },
});

describe('LossStatusChip', () => {
  it.each([
    [LOSS_STATUS.DRAFT, 'Draft'],
    [LOSS_STATUS.COMPLETED, 'Completed'],
  ])('renders the %s status label', (status, label) => {
    setup({ status });

    expect(screen.getByText(label)).toBeVisible();
  });
});
