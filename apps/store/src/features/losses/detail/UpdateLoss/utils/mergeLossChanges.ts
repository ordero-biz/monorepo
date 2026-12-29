import { mergeAddedFormEntries } from '@/lib/components/FormConflictResolver';
import type { LossDetails } from '@/lib/domain/losses/types';
import { areFormValuesEqual } from '@/lib/utils/form/comparison/areFormValuesEqual';
import {
  type FormMergeChoices,
  type FormMergeFields,
  type FormMergeValues,
  mergeFormValues,
} from '@/lib/utils/form/comparison/mergeFormValues';
import {
  getLossFormDefaults,
  type LossFormValues,
} from '../../../shared/LossEditorForm';
import { isBlankLossEntry } from '../../../shared/LossEditorForm/utils/entries';
import { normalizeLossEntry } from './normalizeLossEntry';

export type LossMergeChoices = FormMergeChoices<keyof LossFormValues>;

type MergeLossChangesArgs = {
  baseline: LossDetails;
  current: LossFormValues;
  latest: LossDetails;
  choices?: LossMergeChoices;
};

// Compare product lists without UI ids, stock snapshots, or option display metadata.
// Keep blank rows in this comparison so unfinished rows are preserved during refresh.
const normalizeEntries = (entries: LossFormValues['lossEntries']) =>
  entries.map(normalizeLossEntry);

const describeValue = (value: LossFormValues[keyof LossFormValues]) => {
  if (Array.isArray(value)) {
    return value.length
      ? value
          .map(
            (entry, index) =>
              `${index + 1}. ${entry.stockItem?.productVariant.name || 'No product selected'}; ` +
              `quantity: ${entry.quantity ?? '(empty)'}; ` +
              `unit: ${entry.stockItem?.unitOfMeasurement.name || '(none)'}; ` +
              `comment: ${entry.comment || '(empty)'}`
          )
          .join('\n')
      : 'No products';
  }

  if (typeof value === 'string') {
    return value || '(empty)';
  }

  return value?.name || '(none)';
};

const mergeAddedEntries = (
  values: FormMergeValues<LossFormValues['lossEntries']>
) =>
  mergeAddedFormEntries({
    ...values,
    normalizeEntry: normalizeLossEntry,
  });

const fields: FormMergeFields<LossFormValues> = {
  warehouse: {
    label: 'Warehouse',
    normalize: (value) => value?.id ?? null,
    describe: describeValue,
  },
  lossNumber: {
    label: 'Loss number',
    normalize: (value) => value.trim(),
    describe: describeValue,
  },
  comment: {
    label: 'Comment',
    normalize: (value) => value.trim(),
    describe: describeValue,
  },
  lossEntries: {
    label: 'Loss products',
    normalize: normalizeEntries,
    describe: describeValue,
    merge: mergeAddedEntries,
    helperText:
      'Choose one complete product list. Products from the other list will not be included.',
  },
};

export const mergeLossChanges = ({
  baseline,
  current,
  latest,
  choices,
}: MergeLossChangesArgs) => {
  const baselineValues = getLossFormDefaults(baseline);
  const latestValues = getLossFormDefaults(latest);
  const initialWarehouseId = baselineValues.warehouse?.id ?? null;
  const localWarehouseId = current.warehouse?.id ?? null;
  const serverWarehouseId = latestValues.warehouse?.id ?? null;
  const localWarehouseChanged = localWarehouseId !== initialWarehouseId;
  const serverWarehouseChanged = serverWarehouseId !== initialWarehouseId;
  const serverEntriesChanged = !areFormValuesEqual(
    normalizeEntries(latestValues.lossEntries),
    normalizeEntries(baselineValues.lossEntries)
  );
  const preserveLocalEntries =
    localWarehouseChanged && !serverWarehouseChanged && !serverEntriesChanged;
  const sameWarehouse = !localWarehouseChanged && !serverWarehouseChanged;

  const result = mergeFormValues({
    baseline: baselineValues,
    current,
    latest: latestValues,
    fields: sameWarehouse
      ? fields
      : {
          ...fields,
          lossEntries: {
            ...fields.lossEntries,
            // A reselected stock line can have the same product and unit IDs.
            merge: preserveLocalEntries
              ? ({ current }) => ({ value: current })
              : undefined,
          },
        },
    choices,
  });

  const localEntriesChanged = !areFormValuesEqual(
    normalizeEntries(current.lossEntries),
    normalizeEntries(baselineValues.lossEntries)
  );
  const hasProducts =
    !current.lossEntries.every(isBlankLossEntry) ||
    !latestValues.lossEntries.every(isBlankLossEntry);
  const hasCoupledWarehouseAndEntriesConflict =
    localWarehouseId !== serverWarehouseId &&
    hasProducts &&
    (localWarehouseChanged || localEntriesChanged) &&
    (serverWarehouseChanged || serverEntriesChanged);

  if (!hasCoupledWarehouseAndEntriesConflict) {
    return result;
  }

  const coupledChoice = choices?.lossEntries ?? choices?.warehouse;
  const useServerWarehouseAndEntries = coupledChoice === 'server';
  const values: LossFormValues = {
    ...result.values,
    warehouse: useServerWarehouseAndEntries
      ? latestValues.warehouse
      : current.warehouse,
    lossEntries: useServerWarehouseAndEntries
      ? latestValues.lossEntries
      : current.lossEntries,
  };
  const choiceDetails = {
    local: `Warehouse: ${describeValue(current.warehouse)}`,
    server: `Warehouse: ${describeValue(latestValues.warehouse)}`,
  };
  const coupledConflict = {
    field: 'lossEntries' as const,
    label: fields.lossEntries.label,
    localValue: `${choiceDetails.local}\n${describeValue(current.lossEntries)}`,
    serverValue: `${choiceDetails.server}\n${describeValue(latestValues.lossEntries)}`,
    choiceDetails,
    helperText:
      'Products belong to the warehouse. Choose one warehouse and its complete product list.',
  };
  const conflicts = [
    ...result.conflicts.filter(
      ({ field }) => field !== 'warehouse' && field !== 'lossEntries'
    ),
    coupledConflict,
  ];
  const updates = result.updates.filter(
    ({ field }) => field !== 'warehouse' && field !== 'lossEntries'
  );
  const fieldNames = Object.keys(fields) as (keyof LossFormValues)[];
  const changedFields = fieldNames.filter(
    (field) => !areFormValuesEqual(values[field], latestValues[field])
  );
  const hasUnresolvedConflicts = conflicts.some(({ field }) =>
    field === 'lossEntries' ? !coupledChoice : !choices?.[field]
  );

  return {
    values,
    conflicts,
    updates,
    changedFields,
    hasUnresolvedConflicts,
  };
};
