import { screen, within } from '@testing-library/react';
import { LOSS_STATUS, LOSS_TYPE } from '@/lib/domain/losses/constants';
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
  warehouseTransfer: null,
  type: LOSS_TYPE.MANUAL,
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
    expect(screen.getByText('Completed', { ignore: 'dt *' })).toBeVisible();
    expect(screen.getByText('Main Warehouse')).toBeVisible();
    expect(screen.queryByText('Loss number')).not.toBeInTheDocument();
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

  it('shows a manual source when the loss has no transfer', () => {
    setup();

    expect(screen.getByText('Manual')).toBeVisible();
    expect(
      screen
        .queryAllByRole('link')
        .some((link) =>
          link.getAttribute('href')?.startsWith('/warehouse/transfers/')
        )
    ).toBe(false);
  });

  it('links the source transfer when the loss came from a transfer', () => {
    setup({
      loss: {
        ...loss,
        warehouseTransfer: {
          id: 31,
          transferNumber: 'TR-031',
          completedAt: '2026-12-05T09:00:00Z',
        },
        type: LOSS_TYPE.FROM_TRANSFER,
      },
    });

    const link = screen.getByRole('link', {
      name: /^Transfer TR-031\s*\(opens in a new tab\)$/,
    });
    expect(link).toHaveAttribute('href', '/warehouse/transfers/31');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.queryByText('Manual')).not.toBeInTheDocument();
  });

  it('shows the created and completed audit entries like the transfer detail', () => {
    setup();

    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      ['Warehouse', 'Source', 'Created', 'Completed', 'Comment']
    );
    expect(
      screen.getAllByRole('definition').map((item) => item.textContent)
    ).toEqual([
      'Main Warehouse',
      'Manual',
      'Dec 5, 2026, 10:00 AM · owner@example.test',
      'Dec 5, 2026, 12:00 PM · owner@example.test',
      'Damaged during stocktake',
    ]);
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

  it('formats entry quantities according to the active locale', () => {
    const localizedLoss: LossDetails = {
      ...loss,
      lossEntries: [
        {
          ...loss.lossEntries[0],
          quantity: 1200,
        },
      ],
    };

    setup({ loss: localizedLoss });
    expect(screen.getByText('1,200')).toBeVisible();
  });

  it('formats entry quantities for uk-UA locale', () => {
    const localizedLoss: LossDetails = {
      ...loss,
      lossEntries: [
        {
          ...loss.lossEntries[0],
          quantity: 1200,
        },
      ],
    };

    const { setup: setupUk } = prepareStoreSetup({
      component: LossReadOnly,
      props: { loss: localizedLoss },
      locale: 'uk-UA',
    });

    setupUk();
    expect(screen.getByText('1 200')).toBeVisible();
  });

  it('displays dashes for entry and footer totals when the loss is a draft', () => {
    setup({
      loss: {
        ...loss,
        status: LOSS_STATUS.DRAFT,
        completedAt: null,
        completedBy: null,
        totalPrice: 0,
        lossEntries: [
          {
            ...loss.lossEntries[0],
            totalPrice: 0,
          },
        ],
      },
    });

    const table = screen.getByRole('table', { name: 'Loss entries' });
    const rice = within(table).getByRole('row', { name: /Jasmine Rice 5kg/ });
    expect(within(rice).getByText('-')).toBeVisible();
    expect(within(table).getByRole('row', { name: 'Total -' })).toBeVisible();
    expect(screen.queryByText('$0.00')).not.toBeInTheDocument();
  });
});
