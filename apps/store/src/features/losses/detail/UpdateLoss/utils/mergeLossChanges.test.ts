import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { getLossFormDefaults } from '../../../shared/LossEditorForm';
import { getLossUpdateChanges } from './getUpdateChanges';
import { mergeLossChanges } from './mergeLossChanges';

const baseline: LossDetails = {
  id: 5,
  warehouse: {
    id: 1,
    name: 'Main Warehouse',
    status: WAREHOUSE_STATUS.ACTIVE,
  },
  lossNumber: 'LOS-001',
  warehouseTransfer: null,
  type: 'MANUAL',
  status: LOSS_STATUS.DRAFT,
  comment: 'Original comment',
  totalPrice: 0,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-11-17T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-11-17T10:00:00Z',
  updatedBy: 'owner@example.test',
  lossEntries: [
    {
      id: 17,
      productVariant: {
        id: 11,
        name: 'Rice',
        sku: 'GR-1',
        barcode: '',
      },
      unitOfMeasurement: {
        id: 4,
        name: 'Bag',
        symbol: 'bag',
        status: 'ACTIVE',
        comment: null,
      },
      quantity: 2,
      totalPrice: 0,
      comment: null,
    },
  ],
  version: 1,
};

describe('mergeLossChanges', () => {
  it('keeps local edits and brings in changes to other fields', () => {
    const current = {
      ...getLossFormDefaults(baseline),
      comment: 'Local comment',
    };
    const latest = {
      ...baseline,
      lossNumber: 'LOS-002',
      version: 2,
    };

    const merged = mergeLossChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.comment).toBe('Local comment');
    expect(merged.values.lossNumber).toBe('LOS-002');
    expect(
      getLossUpdateChanges({
        loss: latest,
        formValue: merged.values,
        status: LOSS_STATUS.DRAFT,
      })
    ).toEqual({
      comment: 'Local comment',
    });
  });

  it('requires an explicit choice when the same field changed differently', () => {
    const current = {
      ...getLossFormDefaults(baseline),
      comment: 'My comment',
      lossNumber: 'My loss',
    };
    const latest = { ...baseline, comment: 'Saved comment', version: 2 };

    const merged = mergeLossChanges({ baseline, current, latest });

    expect(merged.hasUnresolvedConflicts).toBe(true);
    expect(merged.conflicts).toEqual([
      {
        field: 'comment',
        label: 'Comment',
        localValue: 'My comment',
        serverValue: 'Saved comment',
      },
    ]);
    const keepMine = mergeLossChanges({
      baseline,
      current,
      latest,
      choices: { comment: 'local' },
    });
    expect(keepMine.hasUnresolvedConflicts).toBe(false);
    expect(keepMine.values.comment).toBe('My comment');
    const useSaved = mergeLossChanges({
      baseline,
      current,
      latest,
      choices: { comment: 'server' },
    });
    expect(useSaved.hasUnresolvedConflicts).toBe(false);
    expect(useSaved.values.comment).toBe('Saved comment');
    expect(useSaved.values.lossNumber).toBe('My loss');
  });

  it('preserves clearing an optional value as a pending null update', () => {
    const latest = {
      ...baseline,
      lossNumber: 'LOS-002',
      version: 2,
    };
    const merged = mergeLossChanges({
      baseline,
      current: { ...getLossFormDefaults(baseline), comment: '' },
      latest,
    });

    expect(merged.values.comment).toBe('');
    expect(
      getLossUpdateChanges({
        loss: latest,
        formValue: merged.values,
        status: LOSS_STATUS.DRAFT,
      })
    ).toEqual({ comment: null });
  });

  it('refreshes option display metadata without treating it as a conflicting selection', () => {
    const current = {
      ...getLossFormDefaults(baseline),
      comment: 'My comment',
    };
    const latest = {
      ...baseline,
      warehouse: {
        ...baseline.warehouse,
        name: 'Renamed warehouse',
      },
      version: 2,
    };
    const merged = mergeLossChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.warehouse).toEqual(latest.warehouse);
    expect(merged.changedFields).toEqual(['comment']);
  });

  it('preserves local product edits when only loss metadata changed remotely', () => {
    const current = getLossFormDefaults(baseline);
    current.lossEntries[0].quantity = 3;
    const merged = mergeLossChanges({
      baseline,
      current,
      latest: { ...baseline, lossNumber: 'LOS-002', version: 2 },
    });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.lossEntries[0].quantity).toBe(3);
    expect(merged.values.lossNumber).toBe('LOS-002');
  });

  it('keeps the stock selection from the locally chosen warehouse when the saved product values match', () => {
    const [{ productVariant, unitOfMeasurement, quantity }] =
      baseline.lossEntries;
    const current = {
      ...getLossFormDefaults(baseline),
      warehouse: { ...baseline.warehouse, id: 3, name: 'North Hub' },
      lossEntries: [
        {
          clientId: 'new-0',
          stockItem: { productVariant, unitOfMeasurement, available: 3 },
          quantity,
          comment: '',
        },
      ],
    };
    const latest = { ...baseline, comment: 'Saved comment', version: 2 };

    const merged = mergeLossChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values).toEqual({ ...current, comment: 'Saved comment' });
    expect(merged.changedFields).toEqual(['warehouse', 'lossEntries']);
  });

  it('brings in saved products when the local product list is unchanged', () => {
    const current = {
      ...getLossFormDefaults(baseline),
      comment: 'My comment',
    };
    const latest = {
      ...baseline,
      lossEntries: [{ ...baseline.lossEntries[0], quantity: 4 }],
      version: 2,
    };
    const merged = mergeLossChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.lossEntries[0].quantity).toBe(4);
    expect(merged.values.comment).toBe('My comment');
  });

  it('requires choosing a complete product list when both lists changed', () => {
    const current = getLossFormDefaults(baseline);
    current.lossEntries[0].quantity = 3;
    const latest = {
      ...baseline,
      lossEntries: [{ ...baseline.lossEntries[0], id: 20, quantity: 6 }],
      version: 2,
    };
    const merged = mergeLossChanges({ baseline, current, latest });

    expect(merged.hasUnresolvedConflicts).toBe(true);
    expect(merged.conflicts[0].field).toBe('lossEntries');
    expect(merged.conflicts[0].localValue).toContain('quantity: 3');
    expect(merged.conflicts[0].serverValue).toContain('quantity: 6');
    const keepMine = mergeLossChanges({
      baseline,
      current,
      latest,
      choices: { lossEntries: 'local' },
    });
    expect(keepMine.values.lossEntries).toEqual(current.lossEntries);
    const useSaved = mergeLossChanges({
      baseline,
      current,
      latest,
      choices: { lossEntries: 'server' },
    });
    expect(useSaved.values.lossEntries).toEqual(
      getLossFormDefaults(latest).lossEntries
    );
  });

  it('appends unsaved rows after refreshed products when existing rows are unchanged', () => {
    const current = getLossFormDefaults(baseline);
    const addedEntry = {
      ...current.lossEntries[0],
      clientId: 'new-0',
      stockItem: {
        productVariant: { id: 12, name: 'Beans', sku: 'GR-2', barcode: '' },
        unitOfMeasurement: { id: 4, name: 'Bag', symbol: 'bag' },
        available: 25,
      },
      quantity: 3,
    };
    current.lossEntries.push(addedEntry);
    const latest = {
      ...baseline,
      lossEntries: [{ ...baseline.lossEntries[0], id: 20, quantity: 4 }],
      version: 2,
    };

    const merged = mergeLossChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.lossEntries).toEqual([
      ...getLossFormDefaults(latest).lossEntries,
      addedEntry,
    ]);
    expect(merged.changedFields).toEqual(['lossEntries']);
    expect(
      getLossUpdateChanges({
        loss: latest,
        formValue: merged.values,
        status: LOSS_STATUS.DRAFT,
      })
    ).toEqual({
      lossEntries: [
        {
          productVariantId: 11,
          unitOfMeasurementId: 4,
          quantity: 4,
          comment: null,
        },
        {
          productVariantId: 12,
          unitOfMeasurementId: 4,
          quantity: 3,
          comment: null,
        },
      ],
    });
  });

  it('couples warehouse and product choices when the warehouse changed', () => {
    const northHub = {
      id: 3,
      name: 'North Hub',
      status: WAREHOUSE_STATUS.ACTIVE,
    };
    const current = getLossFormDefaults(baseline);
    current.lossEntries.push({
      ...current.lossEntries[0],
      clientId: 'new-0',
      quantity: 3,
    });
    const latest = {
      ...baseline,
      warehouse: northHub,
      lossEntries: [],
      version: 2,
    };

    const merged = mergeLossChanges({ baseline, current, latest });

    expect(merged.hasUnresolvedConflicts).toBe(true);
    expect(merged.conflicts).toEqual([
      {
        field: 'lossEntries',
        label: 'Loss products',
        localValue: expect.stringContaining('Warehouse: Main Warehouse'),
        serverValue: expect.stringContaining('Warehouse: North Hub'),
        choiceDetails: {
          local: 'Warehouse: Main Warehouse',
          server: 'Warehouse: North Hub',
        },
        helperText:
          'Products belong to the warehouse. Choose one warehouse and its complete product list.',
      },
    ]);
    expect(merged.updates).toEqual([]);

    const keepLocal = mergeLossChanges({
      baseline,
      current,
      latest,
      choices: { lossEntries: 'local' },
    });
    expect(keepLocal.hasUnresolvedConflicts).toBe(false);
    expect(keepLocal.values.warehouse).toEqual(baseline.warehouse);
    expect(keepLocal.values.lossEntries).toEqual(current.lossEntries);
    expect(keepLocal.changedFields).toEqual(['warehouse', 'lossEntries']);

    const useServer = mergeLossChanges({
      baseline,
      current,
      latest,
      choices: { lossEntries: 'server' },
    });
    expect(useServer.hasUnresolvedConflicts).toBe(false);
    expect(useServer.values.warehouse).toEqual(northHub);
    expect(useServer.values.lossEntries).toEqual(
      getLossFormDefaults(latest).lossEntries
    );
    expect(useServer.changedFields).toEqual([]);
  });

  it('couples local warehouse changes with remote product edits on the original warehouse', () => {
    const northHub = {
      id: 3,
      name: 'North Hub',
      status: WAREHOUSE_STATUS.ACTIVE,
    };
    const emptyBaseline = { ...baseline, lossEntries: [] };
    const current = {
      ...getLossFormDefaults(emptyBaseline),
      warehouse: northHub,
    };
    const latest = {
      ...baseline,
      version: 2,
    };

    const merged = mergeLossChanges({
      baseline: emptyBaseline,
      current,
      latest,
    });

    expect(merged.hasUnresolvedConflicts).toBe(true);
    expect(merged.conflicts.map(({ field }) => field)).toEqual(['lossEntries']);
    expect(merged.updates).toEqual([]);

    const keepLocal = mergeLossChanges({
      baseline: emptyBaseline,
      current,
      latest,
      choices: { lossEntries: 'local' },
    });
    expect(keepLocal.values.warehouse).toEqual(northHub);
    expect(keepLocal.values.lossEntries).toEqual(current.lossEntries);

    const useServer = mergeLossChanges({
      baseline: emptyBaseline,
      current,
      latest,
      choices: { lossEntries: 'server' },
    });
    expect(useServer.values.warehouse).toEqual(baseline.warehouse);
    expect(useServer.values.lossEntries).toEqual(
      getLossFormDefaults(latest).lossEntries
    );
  });

  it('preserves a new blank row across refreshes when the server removes every saved row', () => {
    const current = getLossFormDefaults(baseline);
    const addedEntry = {
      ...getLossFormDefaults().lossEntries[0],
      clientId: 'new-0',
    };
    current.lossEntries.push(addedEntry);
    const latest = { ...baseline, lossEntries: [], version: 2 };

    const merged = mergeLossChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.lossEntries).toEqual([addedEntry]);
    const refreshed = mergeLossChanges({
      baseline: latest,
      current: merged.values,
      latest: { ...latest, version: 3 },
    });
    expect(refreshed.values.lossEntries).toEqual([addedEntry]);
    expect(refreshed.changedFields).toEqual(['lossEntries']);
  });

  it('appends edits to an empty loss placeholder after newly saved rows', () => {
    const emptyLoss = { ...baseline, lossEntries: [] };
    const current = getLossFormDefaults(emptyLoss);
    current.lossEntries[0].comment = 'Unfinished new row';
    const latest = { ...baseline, version: 2 };

    const merged = mergeLossChanges({
      baseline: emptyLoss,
      current,
      latest,
    });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.lossEntries).toEqual([
      ...getLossFormDefaults(latest).lossEntries,
      ...current.lossEntries,
    ]);
  });

  it('replaces an untouched empty loss placeholder with saved rows', () => {
    const emptyLoss = { ...baseline, lossEntries: [] };
    const latest = { ...baseline, version: 2 };
    const merged = mergeLossChanges({
      baseline: emptyLoss,
      current: {
        ...getLossFormDefaults(emptyLoss),
        comment: 'My comment',
      },
      latest,
    });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.lossEntries).toEqual(
      getLossFormDefaults(latest).lossEntries
    );
    expect(merged.changedFields).toEqual(['comment']);
  });

  it.each([
    'edited',
    'deleted',
    'reordered',
  ] as const)('still requires a product list choice when existing rows are %s as well as added', (change) => {
    const initial = {
      ...baseline,
      lossEntries: [
        ...baseline.lossEntries,
        { ...baseline.lossEntries[0], id: 18, quantity: 4 },
      ],
    };
    const current = getLossFormDefaults(initial);
    if (change === 'edited') {
      current.lossEntries[0].quantity = 3;
    } else if (change === 'deleted') {
      current.lossEntries.shift();
    } else {
      current.lossEntries.reverse();
    }
    current.lossEntries.push({
      ...getLossFormDefaults().lossEntries[0],
      clientId: 'new-0',
    });
    const latest = { ...baseline, lossEntries: [], version: 2 };

    const merged = mergeLossChanges({ baseline: initial, current, latest });

    expect(merged.hasUnresolvedConflicts).toBe(true);
    expect(merged.conflicts.map(({ field }) => field)).toEqual(['lossEntries']);
    expect(merged.values.lossEntries).toEqual(current.lossEntries);
  });

  it('preserves unfinished product rows', () => {
    const current = getLossFormDefaults(baseline);
    current.lossEntries.push({
      ...getLossFormDefaults().lossEntries[0],
      clientId: 'new-1',
    });
    const merged = mergeLossChanges({
      baseline,
      current,
      latest: { ...baseline, lossNumber: 'LOS-002', version: 2 },
    });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.lossEntries).toEqual(current.lossEntries);
    expect(merged.changedFields).toContain('lossEntries');
  });

  it('does not create conflicts for equivalent text formatting and stock snapshots', () => {
    const current = getLossFormDefaults(baseline);
    if (current.lossEntries[0].stockItem) {
      current.lossEntries[0].stockItem = {
        ...current.lossEntries[0].stockItem,
        available: 50,
      };
    }
    current.lossNumber = ' LOS-001 ';
    const latest = {
      ...baseline,
      lossNumber: 'LOS-002',
      lossEntries: [{ ...baseline.lossEntries[0], quantity: 4 }],
      version: 2,
    };
    const merged = mergeLossChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values).toEqual(getLossFormDefaults(latest));
    expect(merged.changedFields).toEqual([]);
  });

  it('treats matching local and saved changes as already saved', () => {
    const current = {
      ...getLossFormDefaults(baseline),
      comment: 'Same edit',
    };
    const latest = { ...baseline, comment: 'Same edit', version: 2 };
    const merged = mergeLossChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.changedFields).toEqual([]);
  });

  it('allows a standalone warehouse conflict when both product lists are empty', () => {
    const northHub = {
      id: 3,
      name: 'North Hub',
      status: WAREHOUSE_STATUS.ACTIVE,
    };
    const returnsCenter = {
      id: 4,
      name: 'Returns Center',
      status: WAREHOUSE_STATUS.ACTIVE,
    };
    const emptyBaseline = { ...baseline, lossEntries: [] };
    const current = {
      ...getLossFormDefaults(emptyBaseline),
      warehouse: northHub,
    };
    const latest = {
      ...emptyBaseline,
      warehouse: returnsCenter,
      version: 2,
    };

    const merged = mergeLossChanges({
      baseline: emptyBaseline,
      current,
      latest,
    });

    expect(merged.hasUnresolvedConflicts).toBe(true);
    expect(merged.conflicts).toEqual([
      {
        field: 'warehouse',
        label: 'Warehouse',
        localValue: 'North Hub',
        serverValue: 'Returns Center',
      },
    ]);
  });

  it('preserves unrelated conflicts and updates alongside a coupled warehouse and products conflict', () => {
    const northHub = {
      id: 3,
      name: 'North Hub',
      status: WAREHOUSE_STATUS.ACTIVE,
    };
    const current = {
      ...getLossFormDefaults(baseline),
      comment: 'Local comment',
    };
    current.lossEntries[0].quantity = 5;
    const latest = {
      ...baseline,
      warehouse: northHub,
      lossNumber: 'LOS-002',
      comment: 'Saved comment',
      lossEntries: [],
      version: 2,
    };

    const merged = mergeLossChanges({ baseline, current, latest });

    expect(merged.hasUnresolvedConflicts).toBe(true);
    expect(merged.updates).toEqual([
      {
        field: 'lossNumber',
        label: 'Loss number',
        currentValue: 'LOS-001',
        mergedValue: 'LOS-002',
      },
    ]);
    expect(merged.conflicts.map(({ field }) => field)).toEqual([
      'comment',
      'lossEntries',
    ]);
    expect(
      mergeLossChanges({
        baseline,
        current,
        latest,
        choices: { lossEntries: 'local' },
      }).hasUnresolvedConflicts
    ).toBe(true);

    const resolved = mergeLossChanges({
      baseline,
      current,
      latest,
      choices: { comment: 'server', lossEntries: 'local' },
    });
    expect(resolved.hasUnresolvedConflicts).toBe(false);
    expect(resolved.values.comment).toBe('Saved comment');
    expect(resolved.values.lossNumber).toBe('LOS-002');
    expect(resolved.values.warehouse).toEqual(baseline.warehouse);
    expect(resolved.values.lossEntries).toEqual(current.lossEntries);
  });
});
