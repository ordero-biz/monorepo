import {
  getAddedFormEntries,
  mergeAddedFormEntries,
} from '@/lib/components/FormConflictResolver';
import type { LossDetails } from '@/lib/domain/losses/types';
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
import { normalizeLossEntry } from './normalizeLossEntry';

export type LossMergeChoices = FormMergeChoices<keyof LossFormValues>;

type MergeLossChangesArgs = {
  baseline: LossDetails;
  current: LossFormValues;
  latest: LossDetails;
  choices?: LossMergeChoices;
};

// Compare product lists without UI ids or option display metadata. Keep blank
// rows in this comparison so unfinished rows are preserved during refresh.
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

export const getAddedLossEntries = ({
  baseline,
  current,
}: Pick<
  FormMergeValues<LossFormValues['lossEntries']>,
  'baseline' | 'current'
>) =>
  getAddedFormEntries({
    baseline,
    current,
    normalizeEntry: normalizeLossEntry,
  });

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
}: MergeLossChangesArgs) =>
  mergeFormValues({
    baseline: getLossFormDefaults(baseline),
    current,
    latest: getLossFormDefaults(latest),
    fields,
    choices,
  });
