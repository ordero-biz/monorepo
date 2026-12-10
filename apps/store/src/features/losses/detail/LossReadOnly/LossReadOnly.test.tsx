import { screen, within } from '@testing-library/react';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { LossReadOnly } from './LossReadOnly';

const loss: LossDetails = {
  completedAt: '2026-12-05T12:00:00Z',
  completedBy: 'owner@example.test',
  createdAt: '2026-12-05T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-05T12:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  status: LOSS_STATUS.COMPLETED,
  lossNumber: 'LOS-009',
  comment: 'Damaged during stocktake',

  totalPrice: 560,
  version: 2,
  lossEntries: [
    {
      id: 17,
      productVariant: {
        barcode: '4820019200014',
        id: 11,
        name: 'Jasmine Rice 5kg',
        sku: 'RICE-5KG',
      },
      unitOfMeasurement: {
        id: 2,
        name: 'Bag',
        symbol: 'bag',
        status: 'ACTIVE',
      },
      quantity: 20,
      totalPrice: 560,
      comment: 'Torn bags',
    },
    {
      id: 18,
      productVariant: {
        barcode: '4820019200021',
        id: 12,
        name: 'Rice sample',
        sku: 'RICE-SMPL',
      },
      unitOfMeasurement: { id: 3, name: 'Box', symbol: null, status: 'ACTIVE' },
      quantity: 2,
      totalPrice: 0,
      comment: null,
    },
  ],
};

const { setup } = prepareStoreSetup({
  component: LossReadOnly,
  props: { loss },
});

describe('LossReadOnly', () => {
  it('displays the loss and every persisted entry without editing controls', () => {
    setup();

    expect(screen.getByRole('heading', { name: 'LOS-009' })).toBeVisible();
    expect(screen.getByText('Completed')).toBeVisible();
    expect(screen.getByText('Main Warehouse')).toBeVisible();
    expect(screen.getByText('Damaged during stocktake')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Losses' })).toHaveAttribute(
      'href',
      '/warehouse/losses'
    );

    const table = screen.getByRole('table', { name: 'Loss entries' });
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    const rice = within(table).getByRole('row', { name: /Jasmine Rice 5kg/ });
    expect(within(rice).getByText('RICE-5KG')).toBeVisible();
    expect(within(rice).getByText('4820019200014')).toBeVisible();
    expect(
      within(rice).getByRole('button', { name: 'Copy barcode' })
    ).toBeVisible();
    expect(within(rice).getByText('Bag (bag)')).toBeVisible();
    expect(within(rice).getByText('20')).toBeVisible();
    expect(within(rice).getByText('$560.00')).toBeVisible();
    expect(within(rice).getByText('Torn bags')).toBeVisible();
    const sample = within(table).getByRole('row', { name: /Rice sample/ });
    expect(within(sample).getByText('Box')).toBeVisible();
    expect(within(sample).getByText('$0.00')).toBeVisible();
    expect(within(sample).getByText('-')).toBeVisible();
    expect(
      within(table).getByRole('row', { name: 'Total $560.00' })
    ).toBeVisible();

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', {
        name: /Save draft|Finalize loss|Delete/,
      })
    ).not.toBeInTheDocument();
  });

  it('displays empty entries and nullable values without adding a placeholder row', () => {
    setup({
      loss: {
        ...loss,
        comment: null,
        lossEntries: [],

        totalPrice: 0,
      },
    });

    expect(screen.getByText('No products in this loss.')).toBeVisible();
    expect(screen.getByText('-')).toBeVisible();
    expect(screen.getByRole('row', { name: 'Total $0.00' })).toBeVisible();
  });

  it('uses the supplied total instead of recalculating it from displayed entries', () => {
    setup({ loss: { ...loss, totalPrice: 600 } });

    expect(screen.getByRole('row', { name: 'Total $600.00' })).toBeVisible();
    expect(
      screen.queryByRole('row', { name: 'Total $560.00' })
    ).not.toBeInTheDocument();
  });
});
