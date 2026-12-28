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
  it('renders formatted quantity with short symbol and full-label tooltip', () => {
    setup();

    const value = screen.getByText('12 pcs');
    expect(value).toBeVisible();
    expect(value).toHaveAttribute('title', 'Pieces (pcs)');
  });

  it('falls back to the unit name when symbol is missing', () => {
    setup({
      unitOfMeasurement: {
        name: 'Box',
        symbol: null,
      },
    });

    const value = screen.getByText('12 Box');
    expect(value).toBeVisible();
    expect(value).toHaveAttribute('title', 'Box');
  });
});
