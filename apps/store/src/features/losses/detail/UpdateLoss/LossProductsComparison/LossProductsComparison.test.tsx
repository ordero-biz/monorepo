import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { prepareStoreSetup } from '@/test/prepareSetup';
import {
  getLossFormDefaults,
  type LossFormValues,
} from '../../../shared/LossEditorForm';
import type { LossEntryFormValues } from '../../../shared/LossEditorForm/types';
import { createEmptyLossEntry } from '../../../shared/LossEditorForm/utils/entries';
import {
  LossProductsComparison,
  LossProductsTable,
  lossProductsRenderer,
} from './LossProductsComparison';

const rice: LossEntryFormValues = {
  clientId: 'existing-1',
  stockItem: {
    productVariant: { id: 11, name: 'Rice', sku: 'RICE', barcode: '' },
    unitOfMeasurement: { id: 3, name: 'Bag', symbol: 'bag' },
  },
  quantity: 2,
  comment: '',
};
const added: LossEntryFormValues = {
  ...createEmptyLossEntry('local-added'),
  stockItem: {
    productVariant: { id: 13, name: 'Lentils', sku: 'LENTILS', barcode: '' },
    unitOfMeasurement: { id: 3, name: 'Bag', symbol: 'bag' },
  },
  comment: 'Keep dry',
};
const saved: LossEntryFormValues = {
  ...rice,
  clientId: 'existing-20',
  quantity: 4,
};

const { setup } = prepareStoreSetup({
  component: LossProductsComparison,
  props: {
    baseline: [rice],
    current: [rice, added],
    latest: [saved],
    merged: [saved, added],
  },
});

const { setup: setupTable } = prepareStoreSetup({
  component: LossProductsTable,
  props: { label: 'Saved product list', entries: [rice] },
});

describe('LossProductsComparison', () => {
  it('shows the saved rows first and identifies preserved unfinished additions', async () => {
    const user = userEvent.setup();
    setup();

    expect(
      screen.getByText(
        'The latest saved products will appear first. Your 1 row will be kept at the end.'
      )
    ).toBeVisible();
    const table = within(
      screen.getByRole('table', { name: 'Products after applying' })
    );
    const rows = table.getAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(within(rows[1]).getByText('Rice')).toBeVisible();
    expect(
      within(rows[1]).getByRole('cell', { name: '4 Bag (bag)' })
    ).toBeVisible();
    expect(within(rows[1]).getByText('Saved version')).toBeVisible();
    expect(within(rows[1]).getByText('Different')).toBeVisible();
    expect(within(rows[2]).getByText('Your added row · kept')).toBeVisible();
    expect(within(rows[2]).queryByText('Different')).not.toBeInTheDocument();
    expect(
      within(rows[2]).getByRole('cell', { name: 'Not entered Bag (bag)' })
    ).toBeVisible();
    expect(table.getByText(added.comment)).not.toBeVisible();
    await user.click(table.getByText('Comment', { exact: true }));
    expect(table.getByText(added.comment)).toBeVisible();
    await user.click(
      screen.getByText('Products currently on your page (2 rows)')
    );
    expect(
      within(
        screen.getByRole('table', { name: 'Products currently on your page' })
      ).getByRole('cell', { name: '2 Bag (bag)' })
    ).toBeVisible();
  });

  it('keeps identical saved and unsaved products as separate rows', () => {
    const duplicate = { ...rice, clientId: 'local-duplicate' };
    const firstSaved = { ...rice, clientId: 'existing-20' };
    setup({
      current: [rice, duplicate],
      latest: [firstSaved, { ...rice, clientId: 'existing-21' }],
      merged: [firstSaved, { ...rice, clientId: 'existing-21' }, duplicate],
    });
    const table = within(
      screen.getByRole('table', { name: 'Products after applying' })
    );
    expect(table.getAllByText('Rice')).toHaveLength(3);
    expect(table.getAllByText('Saved version')).toHaveLength(2);
    expect(table.getAllByText('Your added row · kept')).toHaveLength(1);
    const rows = table.getAllByRole('row');
    expect(within(rows[1]).queryByText('Different')).not.toBeInTheDocument();
    expect(within(rows[2]).getByText('Different')).toBeVisible();
    expect(within(rows[3]).queryByText('Different')).not.toBeInTheDocument();
  });

  it('exposes product identifiers and unpicked states', () => {
    setupTable({
      entries: [
        rice,
        {
          ...rice,
          clientId: 'no-symbol',
          stockItem: {
            productVariant: { id: 12, name: 'Flour', sku: '', barcode: '' },
            unitOfMeasurement: { id: 5, name: 'Box', symbol: '' },
          },
        },
        createEmptyLossEntry('unfinished'),
      ],
    });
    const table = within(
      screen.getByRole('table', { name: 'Saved product list' })
    );
    expect(table.getByText('RICE')).toBeVisible();
    expect(table.getByRole('cell', { name: '2 Bag (bag)' })).toBeVisible();
    expect(table.getByRole('cell', { name: '2 Box' })).toBeVisible();
    expect(
      table.getByRole('cell', { name: 'Not entered Not selected' })
    ).toBeVisible();
  });

  it('shows an empty saved list while keeping the current products available for review', async () => {
    const user = userEvent.setup();
    const empty = createEmptyLossEntry('initial-placeholder');
    setup({ current: [rice], latest: [empty], merged: [empty] });

    expect(screen.getByText('After applying · 0 rows')).toBeVisible();
    expect(screen.getByText('No products')).toBeVisible();
    expect(
      screen.queryByText(/will be kept at the end/)
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByText('Products currently on your page (1 row)')
    );
    expect(
      within(
        screen.getByRole('table', { name: 'Products currently on your page' })
      ).getByText('Rice')
    ).toBeVisible();
  });

  it('shows warehouse names in conflict choices only when the warehouses differ', () => {
    const mainWarehouse = {
      id: 1,
      name: 'Main Warehouse',
      status: WAREHOUSE_STATUS.ACTIVE,
    };
    const northHub = {
      id: 2,
      name: 'North Hub',
      status: WAREHOUSE_STATUS.ACTIVE,
    };
    const localValues: LossFormValues = {
      ...getLossFormDefaults(),
      warehouse: mainWarehouse,
      lossEntries: [rice],
    };
    const serverValues: LossFormValues = {
      ...getLossFormDefaults(),
      warehouse: northHub,
      lossEntries: [saved],
    };

    const coupledOption = lossProductsRenderer.renderChoice?.({
      value: localValues.lossEntries,
      otherValue: serverValues.lossEntries,
      values: localValues,
      otherValues: serverValues,
      choice: 'local',
    });
    const { renderResult } = prepareStoreSetup({
      component: () => <>{coupledOption?.content}</>,
    }).setup();
    expect(screen.getByText('Warehouse: Main Warehouse')).toBeVisible();
    renderResult.unmount();

    const sameWarehouseOption = lossProductsRenderer.renderChoice?.({
      value: localValues.lossEntries,
      otherValue: serverValues.lossEntries,
      values: localValues,
      otherValues: { ...serverValues, warehouse: mainWarehouse },
      choice: 'local',
    });
    prepareStoreSetup({
      component: () => <>{sameWarehouseOption?.content}</>,
    }).setup();
    expect(
      screen.queryByText(/Warehouse:/)
    ).not.toBeInTheDocument();
  });
});
