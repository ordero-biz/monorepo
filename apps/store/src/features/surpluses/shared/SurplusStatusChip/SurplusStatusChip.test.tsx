import { screen } from '@testing-library/react';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusStatus } from '@/lib/domain/surpluses/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { SurplusStatusChip } from './SurplusStatusChip';

const { setup } = prepareStoreSetup({
  component: SurplusStatusChip,
  props: {
    status: SURPLUS_STATUS.DRAFT as SurplusStatus,
  },
});

describe('SurplusStatusChip', () => {
  it.each([
    [SURPLUS_STATUS.DRAFT, 'Draft'],
    [SURPLUS_STATUS.COMPLETED, 'Completed'],
  ])('renders the %s status label', (status, label) => {
    setup({ status });

    expect(screen.getByText(label)).toBeVisible();
  });
});
