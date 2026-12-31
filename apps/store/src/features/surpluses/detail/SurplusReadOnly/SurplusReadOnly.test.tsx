import { screen, within } from '@testing-library/react';
import { SURPLUS_STATUS, SURPLUS_TYPE } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { SurplusReadOnly } from './SurplusReadOnly';

const surplus: SurplusDetails = {
  completedAt: '2026-12-05T12:00:00Z',
  completedBy: 'owner@example.test',
  createdAt: '2026-12-05T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-05T12:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  warehouseTransfer: null,
  type: SURPLUS_TYPE.MANUAL,
  status: SURPLUS_STATUS.COMPLETED,
  surplusNumber: 'SUR-009',
  comment: 'Found during stocktake',

  totalPrice: 560,
  version: 2,
  surplusEntries: [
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
      unitCost: 28,
      comment: 'Keep dry',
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
      unitCost: 0,
      comment: null,
    },
  ],
};

const { setup } = prepareStoreSetup({
  component: SurplusReadOnly,
  props: { surplus },
});

describe('SurplusReadOnly', () => {
  it('displays the surplus and every persisted entry without editing controls', () => {
    setup();

    expect(screen.getByText('Completed', { ignore: 'dt *' })).toBeVisible();
    expect(screen.getByText('Main Warehouse')).toBeVisible();
    expect(screen.queryByText('Surplus number')).not.toBeInTheDocument();
    expect(screen.getByText('Manual')).toBeVisible();
    expect(screen.getByText('Found during stocktake')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Surpluses' })).toHaveAttribute(
      'href',
      '/warehouse/surpluses'
    );

    const table = screen.getByRole('table', { name: 'Surplus entries' });
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    const rice = within(table).getByRole('row', { name: /Jasmine Rice 5kg/ });
    expect(within(rice).getByText('RICE-5KG')).toBeVisible();
    expect(within(rice).getByText('4820019200014')).toBeVisible();
    expect(
      within(rice).getByRole('button', { name: 'Copy barcode' })
    ).toBeVisible();
    expect(within(rice).getByText('Bag (bag)')).toBeVisible();
    expect(within(rice).getByText('20')).toBeVisible();
    expect(within(rice).getByText('$28.00')).toBeVisible();
    expect(within(rice).getByText('$560.00')).toBeVisible();
    expect(within(rice).getByText('Keep dry')).toBeVisible();
    const sample = within(table).getByRole('row', { name: /Rice sample/ });
    expect(within(sample).getByText('Box')).toBeVisible();
    expect(within(sample).getAllByText('$0.00')).toHaveLength(2);
    expect(within(sample).getByText('-')).toBeVisible();
    expect(
      within(table).getByRole('row', { name: 'Total $560.00' })
    ).toBeVisible();

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', {
        name: /Save draft|Finalize surplus|Delete/,
      })
    ).not.toBeInTheDocument();
  });

  it('links the source transfer when the surplus came from a transfer', () => {
    setup({
      surplus: {
        ...surplus,
        warehouseTransfer: {
          id: 31,
          transferNumber: 'TR-031',
          completedAt: '2026-12-05T09:00:00Z',
        },
        type: SURPLUS_TYPE.FROM_TRANSFER,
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
      'Found during stocktake',
    ]);
  });

  it('displays empty entries and nullable values without adding a placeholder row', () => {
    setup({
      surplus: {
        ...surplus,
        comment: null,
        surplusEntries: [],

        totalPrice: 0,
      },
    });

    expect(screen.getByText('No products in this surplus.')).toBeVisible();
    expect(screen.getByText('-')).toBeVisible();
    expect(screen.getByRole('row', { name: 'Total $0.00' })).toBeVisible();
  });

  it('uses the supplied total instead of recalculating it from displayed entries', () => {
    setup({ surplus: { ...surplus, totalPrice: 600 } });

    expect(screen.getByRole('row', { name: 'Total $600.00' })).toBeVisible();
    expect(
      screen.queryByRole('row', { name: 'Total $560.00' })
    ).not.toBeInTheDocument();
  });
  it('treats an omitted transfer reference as a manual source', () => {
    setup({
      surplus: {
        ...surplus,
        warehouseTransfer: undefined as unknown as null,
      },
    });

    expect(screen.getByText('Manual')).toBeVisible();
    expect(
      screen
        .queryAllByRole('link')
        .some((link) =>
          link.getAttribute('href')?.startsWith('/warehouse/transfers/')
        )
    ).toBe(false);
  });

  it('shows a dash without a copy button when barcode is empty', () => {
    setup({
      surplus: {
        ...surplus,
        surplusEntries: [
          {
            ...surplus.surplusEntries[0],
            productVariant: {
              ...surplus.surplusEntries[0].productVariant,
              barcode: '',
            },
          },
        ],
      },
    });

    const table = screen.getByRole('table', { name: 'Surplus entries' });
    const row = within(table).getByRole('row', { name: /Jasmine Rice 5kg/ });
    expect(within(row).getByText('-')).toBeVisible();
    expect(
      within(row).queryByRole('button', { name: 'Copy barcode' })
    ).not.toBeInTheDocument();
  });

  it('formats quantities according to the active locale', () => {
    const { setup: setupUkrainian } = prepareStoreSetup({
      component: SurplusReadOnly,
      props: {
        surplus: {
          ...surplus,
          surplusEntries: [
            {
              ...surplus.surplusEntries[0],
              quantity: 1234.5,
            },
          ],
        },
      },
      locale: 'uk-UA',
    });

    setupUkrainian();

    const table = screen.getByRole('table', { name: 'Surplus entries' });
    const row = within(table).getByRole('row', { name: /Jasmine Rice 5kg/ });
    expect(within(row).getByText('1 234,5')).toBeVisible();
  });
});
