import {
  getAddedFormEntries,
  mergeAddedFormEntries,
} from '@/lib/components/FormConflictResolver';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import {
  type FormMergeChoices,
  type FormMergeFields,
  type FormMergeValues,
  mergeFormValues,
} from '@/lib/utils/form/comparison/mergeFormValues';
import {
  getSurplusFormDefaults,
  type SurplusFormValues,
} from '../../../shared/SurplusEditorForm';
import { normalizeSurplusEntry } from './normalizeSurplusEntry';

export type SurplusMergeChoices = FormMergeChoices<keyof SurplusFormValues>;

type MergeSurplusChangesArgs = {
  baseline: SurplusDetails;
  current: SurplusFormValues;
  latest: SurplusDetails;
  choices?: SurplusMergeChoices;
};

// Compare product lists without UI ids or option display metadata. Keep blank
// rows in this comparison so unfinished rows are preserved during refresh.
const normalizeEntries = (entries: SurplusFormValues['surplusEntries']) =>
  entries.map(normalizeSurplusEntry);

const describeValue = (value: SurplusFormValues[keyof SurplusFormValues]) => {
  if (Array.isArray(value)) {
    return value.length
      ? value
          .map(
            (entry, index) =>
              `${index + 1}. ${entry.productVariant?.name || 'No product selected'}; ` +
              `quantity: ${entry.quantity ?? '(empty)'}; ` +
              `unit: ${entry.productVariant?.unitOfMeasurement?.name || '(none)'}; ` +
              `unit price: ${entry.unitCost ?? '(empty)'}; ` +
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

export const getAddedSurplusEntries = ({
  baseline,
  current,
}: Pick<
  FormMergeValues<SurplusFormValues['surplusEntries']>,
  'baseline' | 'current'
>) =>
  getAddedFormEntries({
    baseline,
    current,
    normalizeEntry: normalizeSurplusEntry,
  });

const mergeAddedEntries = (
  values: FormMergeValues<SurplusFormValues['surplusEntries']>
) =>
  mergeAddedFormEntries({
    ...values,
    normalizeEntry: normalizeSurplusEntry,
  });

const fields: FormMergeFields<SurplusFormValues> = {
  warehouse: {
    label: 'Warehouse',
    normalize: (value) => value?.id ?? null,
    describe: describeValue,
  },
  surplusNumber: {
    label: 'Surplus number',
    normalize: (value) => value.trim(),
    describe: describeValue,
  },
  comment: {
    label: 'Comment',
    normalize: (value) => value.trim(),
    describe: describeValue,
  },
  surplusEntries: {
    label: 'Surplus products',
    normalize: normalizeEntries,
    describe: describeValue,
    merge: mergeAddedEntries,
    helperText:
      'Choose one complete product list. Products from the other list will not be included.',
  },
};

export const mergeSurplusChanges = ({
  baseline,
  current,
  latest,
  choices,
}: MergeSurplusChangesArgs) =>
  mergeFormValues({
    baseline: getSurplusFormDefaults(baseline),
    current,
    latest: getSurplusFormDefaults(latest),
    fields,
    choices,
  });
