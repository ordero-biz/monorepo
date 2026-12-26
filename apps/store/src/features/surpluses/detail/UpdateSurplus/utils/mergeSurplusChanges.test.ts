import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { getSurplusFormDefaults } from '../../../shared/SurplusEditorForm';
import { getSurplusUpdateChanges } from './getUpdateChanges';
import { mergeSurplusChanges } from './mergeSurplusChanges';

const baseline: SurplusDetails = {
  completedAt: null,
  completedBy: null,
  createdAt: '2026-10-28T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-28T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouseTransfer: null,
  type: 'MANUAL',
  warehouse: { id: 2, name: 'Warehouse', status: 'ACTIVE' },
  status: 'DRAFT',
  surplusNumber: 'SUR-9',
  comment: 'Original comment',

  totalPrice: 10,
  surplusEntries: [
    {
      comment: null,

      id: 17,
      productVariant: {
        sku: '',
        barcode: '',
        id: 11,
        name: 'Rice',
      },
      unitOfMeasurement: { id: 3, name: 'Bag', status: 'ACTIVE' },
      quantity: 2,
      unitCost: 5,
    },
  ],
  version: 1,
};

describe('mergeSurplusChanges', () => {
  it('keeps local edits and brings in changes to other fields', () => {
    const current = {
      ...getSurplusFormDefaults(baseline),
      comment: 'LOCAL-COMMENT',
    };
    const latest = { ...baseline, surplusNumber: 'SERVER-NUMBER', version: 2 };

    const merged = mergeSurplusChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.comment).toBe('LOCAL-COMMENT');
    expect(merged.values.surplusNumber).toBe('SERVER-NUMBER');
    expect(
      getSurplusUpdateChanges({
        surplus: latest,
        formValue: merged.values,
        status: 'DRAFT',
      })
    ).toEqual({
      comment: 'LOCAL-COMMENT',
    });
  });

  it('requires an explicit choice when the same field changed differently', () => {
    const current = {
      ...getSurplusFormDefaults(baseline),
      comment: 'My comment',
    };
    const latest = { ...baseline, comment: 'Saved comment', version: 2 };

    const merged = mergeSurplusChanges({ baseline, current, latest });

    expect(merged.hasUnresolvedConflicts).toBe(true);
    expect(merged.conflicts).toEqual([
      {
        field: 'comment',
        label: 'Comment',
        localValue: 'My comment',
        serverValue: 'Saved comment',
      },
    ]);
    const keepMine = mergeSurplusChanges({
      baseline,
      current,
      latest,
      choices: { comment: 'local' },
    });
    expect(keepMine.hasUnresolvedConflicts).toBe(false);
    expect(keepMine.values.comment).toBe('My comment');
    const useSaved = mergeSurplusChanges({
      baseline,
      current,
      latest,
      choices: { comment: 'server' },
    });
    expect(useSaved.hasUnresolvedConflicts).toBe(false);
    expect(useSaved.values.comment).toBe('Saved comment');
  });

  it('preserves clearing an optional value as a pending null update', () => {
    const latest = { ...baseline, surplusNumber: 'SERVER-NUMBER', version: 2 };
    const merged = mergeSurplusChanges({
      baseline,
      current: { ...getSurplusFormDefaults(baseline), comment: '' },
      latest,
    });

    expect(merged.values.comment).toBe('');
    expect(
      getSurplusUpdateChanges({
        surplus: latest,
        formValue: merged.values,
        status: 'DRAFT',
      })
    ).toEqual({ comment: null });
  });

  it('refreshes option display metadata without treating it as a conflicting selection', () => {
    const current = {
      ...getSurplusFormDefaults(baseline),
      comment: 'My comment',
    };
    const latest = {
      ...baseline,
      warehouse: { ...baseline.warehouse, name: 'Renamed warehouse' },
      version: 2,
    };
    const merged = mergeSurplusChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.warehouse).toEqual(latest.warehouse);
    expect(merged.changedFields).toEqual(['comment']);
  });

  it('preserves local product edits when only surplus metadata changed remotely', () => {
    const current = getSurplusFormDefaults(baseline);
    current.surplusEntries[0].quantity = 3;
    const merged = mergeSurplusChanges({
      baseline,
      current,
      latest: { ...baseline, surplusNumber: 'SERVER-NUMBER', version: 2 },
    });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.surplusEntries[0].quantity).toBe(3);
    expect(merged.values.surplusNumber).toBe('SERVER-NUMBER');
  });

  it('brings in saved products when the local product list is unchanged', () => {
    const current = {
      ...getSurplusFormDefaults(baseline),
      comment: 'My comment',
    };
    const latest = {
      ...baseline,
      surplusEntries: [{ ...baseline.surplusEntries[0], quantity: 4 }],
      version: 2,
    };
    const merged = mergeSurplusChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.surplusEntries[0].quantity).toBe(4);
    expect(merged.values.comment).toBe('My comment');
  });

  it('requires choosing a complete product list when both lists changed', () => {
    const current = getSurplusFormDefaults(baseline);
    current.surplusEntries[0].quantity = 3;
    const latest = {
      ...baseline,
      surplusEntries: [{ ...baseline.surplusEntries[0], id: 20, unitCost: 6 }],
      version: 2,
    };
    const merged = mergeSurplusChanges({ baseline, current, latest });

    expect(merged.hasUnresolvedConflicts).toBe(true);
    expect(merged.conflicts[0].field).toBe('surplusEntries');
    expect(merged.conflicts[0].localValue).toContain('quantity: 3');
    expect(merged.conflicts[0].serverValue).toContain('unit price: 6');
    const keepMine = mergeSurplusChanges({
      baseline,
      current,
      latest,
      choices: { surplusEntries: 'local' },
    });
    expect(keepMine.values.surplusEntries).toEqual(current.surplusEntries);
    const useSaved = mergeSurplusChanges({
      baseline,
      current,
      latest,
      choices: { surplusEntries: 'server' },
    });
    expect(useSaved.values.surplusEntries).toEqual(
      getSurplusFormDefaults(latest).surplusEntries
    );
  });

  it('appends unsaved rows after refreshed products when existing rows are unchanged', () => {
    const current = getSurplusFormDefaults(baseline);
    current.surplusEntries[0].unitCost = 5;
    const addedEntry = {
      ...current.surplusEntries[0],
      clientId: 'new-0',
      quantity: 3,
    };
    current.surplusEntries.push(addedEntry);
    const latest = {
      ...baseline,
      surplusEntries: [
        { ...baseline.surplusEntries[0], id: 20, quantity: 4 },
        {
          ...baseline.surplusEntries[0],
          id: 21,
          productVariant: {
            sku: '',
            barcode: '',
            id: 12,
            name: 'Beans',
          },
        },
      ],
      version: 2,
    };

    const merged = mergeSurplusChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.surplusEntries).toEqual([
      ...getSurplusFormDefaults(latest).surplusEntries,
      addedEntry,
    ]);
    expect(merged.changedFields).toEqual(['surplusEntries']);
    expect(
      getSurplusUpdateChanges({
        surplus: latest,
        formValue: merged.values,
        status: 'DRAFT',
      })
    ).toEqual({
      surplusEntries: [
        {
          productVariantId: 11,
          unitOfMeasurementId: 3,
          quantity: 4,
          unitCost: 5,
          comment: null,
        },
        {
          productVariantId: 12,
          unitOfMeasurementId: 3,
          quantity: 2,
          unitCost: 5,
          comment: null,
        },
        {
          productVariantId: 11,
          unitOfMeasurementId: 3,
          quantity: 3,
          unitCost: 5,
          comment: null,
        },
      ],
    });
  });

  it('keeps separately added local and saved rows even when their values match', () => {
    const current = getSurplusFormDefaults(baseline);
    const addedEntry = { ...current.surplusEntries[0], clientId: 'new-0' };
    current.surplusEntries.push(addedEntry);
    const latest = {
      ...baseline,
      surplusEntries: [
        ...baseline.surplusEntries,
        { ...baseline.surplusEntries[0], id: 20 },
      ],
      version: 2,
    };

    const merged = mergeSurplusChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.surplusEntries).toEqual([
      ...getSurplusFormDefaults(latest).surplusEntries,
      addedEntry,
    ]);
  });

  it('preserves a new blank row across refreshes when the server removes every saved row', () => {
    const current = getSurplusFormDefaults(baseline);
    const addedEntry = {
      ...getSurplusFormDefaults().surplusEntries[0],
      clientId: 'new-0',
    };
    current.surplusEntries.push(addedEntry);
    const latest = { ...baseline, surplusEntries: [], version: 2 };

    const merged = mergeSurplusChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.surplusEntries).toEqual([addedEntry]);
    const refreshed = mergeSurplusChanges({
      baseline: latest,
      current: merged.values,
      latest: { ...latest, version: 3 },
    });
    expect(refreshed.values.surplusEntries).toEqual([addedEntry]);
    expect(refreshed.changedFields).toEqual(['surplusEntries']);
  });

  it('appends edits to an empty surplus placeholder after newly saved rows', () => {
    const emptySurplus = { ...baseline, surplusEntries: [] };
    const current = getSurplusFormDefaults(emptySurplus);
    current.surplusEntries[0].comment = 'Unfinished new row';
    const latest = { ...baseline, version: 2 };

    const merged = mergeSurplusChanges({
      baseline: emptySurplus,
      current,
      latest,
    });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.surplusEntries).toEqual([
      ...getSurplusFormDefaults(latest).surplusEntries,
      ...current.surplusEntries,
    ]);
  });

  it('replaces an untouched empty surplus placeholder with saved rows', () => {
    const emptySurplus = { ...baseline, surplusEntries: [] };
    const latest = { ...baseline, version: 2 };
    const merged = mergeSurplusChanges({
      baseline: emptySurplus,
      current: {
        ...getSurplusFormDefaults(emptySurplus),
        comment: 'My comment',
      },
      latest,
    });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.surplusEntries).toEqual(
      getSurplusFormDefaults(latest).surplusEntries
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
      surplusEntries: [
        ...baseline.surplusEntries,
        { ...baseline.surplusEntries[0], id: 18, quantity: 4 },
      ],
    };
    const current = getSurplusFormDefaults(initial);
    if (change === 'edited') {
      current.surplusEntries[0].quantity = 3;
    } else if (change === 'deleted') {
      current.surplusEntries.shift();
    } else {
      current.surplusEntries.reverse();
    }
    current.surplusEntries.push({
      ...getSurplusFormDefaults().surplusEntries[0],
      clientId: 'new-0',
    });
    const latest = { ...baseline, surplusEntries: [], version: 2 };

    const merged = mergeSurplusChanges({ baseline: initial, current, latest });

    expect(merged.hasUnresolvedConflicts).toBe(true);
    expect(merged.conflicts.map(({ field }) => field)).toEqual([
      'surplusEntries',
    ]);
    expect(merged.values.surplusEntries).toEqual(current.surplusEntries);
  });

  it('preserves unfinished product rows', () => {
    const current = getSurplusFormDefaults(baseline);
    current.surplusEntries.push({
      ...getSurplusFormDefaults().surplusEntries[0],
      clientId: 'new-1',
    });
    const merged = mergeSurplusChanges({
      baseline,
      current,
      latest: { ...baseline, surplusNumber: 'SERVER-NUMBER', version: 2 },
    });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values.surplusEntries).toEqual(current.surplusEntries);
    expect(merged.changedFields).toContain('surplusEntries');
  });

  it('does not create conflicts for unchanged numeric values and trimmed text', () => {
    const current = getSurplusFormDefaults(baseline);
    current.surplusEntries[0].unitCost = 5;
    current.surplusNumber = ' SUR-9 ';
    const latest = {
      ...baseline,
      surplusNumber: 'NEW',
      surplusEntries: [{ ...baseline.surplusEntries[0], quantity: 4 }],
      version: 2,
    };
    const merged = mergeSurplusChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.values).toEqual(getSurplusFormDefaults(latest));
    expect(merged.changedFields).toEqual([]);
  });

  it('treats matching local and saved changes as already saved', () => {
    const current = {
      ...getSurplusFormDefaults(baseline),
      comment: 'Same edit',
    };
    const latest = { ...baseline, comment: 'Same edit', version: 2 };
    const merged = mergeSurplusChanges({ baseline, current, latest });

    expect(merged.conflicts).toEqual([]);
    expect(merged.changedFields).toEqual([]);
  });
});
