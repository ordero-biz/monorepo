import {
  createFormEntriesRenderer,
  FormEntriesComparison,
  FormEntriesTable,
} from '@/lib/components/FormConflictResolver';
import { isBlankLossEntry } from '../../../shared/LossEditorForm/utils/entries';
import { normalizeLossEntry } from '../utils/normalizeLossEntry';
import { columns } from './columns';
import type {
  LossProductsComparisonProps,
  LossProductsTableProps,
} from './types';

export const LossProductsTable = (props: LossProductsTableProps) => (
  <FormEntriesTable
    {...props}
    columns={columns}
    isBlankEntry={isBlankLossEntry}
    normalizeEntry={normalizeLossEntry}
  />
);

export const LossProductsComparison = (props: LossProductsComparisonProps) => (
  <FormEntriesComparison
    {...props}
    columns={columns}
    isBlankEntry={isBlankLossEntry}
    normalizeEntry={normalizeLossEntry}
  />
);

export const lossProductsRenderer = createFormEntriesRenderer({
  columns,
  isBlankEntry: isBlankLossEntry,
  normalizeEntry: normalizeLossEntry,
});
