import { screen } from '@testing-library/react';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { QuantityTableCell } from './QuantityTableCell';
import type { QuantityTableCellProps } from './types';

const { setup } = prepareStoreSetup<QuantityTableCellProps>({
  component: QuantityTableCell,
  props: {
    quantity: 12,
    unitOfMeasurement: {
      name: 'Pieces',
      symbol: 'pcs',
    },
  },
});

describe('QuantityTableCell', () => {
  it('renders formatted quantity and unit with symbol', () => {
    setup();

    expect(screen.getByText('12 Pieces (pcs)')).toBeVisible();
  });

  it('omits parentheses when symbol is missing', () => {
    setup({
      unitOfMeasurement: {
        name: 'Box',
        symbol: null,
      },
    });

    expect(screen.getByText('12 Box')).toBeVisible();
  });
});
