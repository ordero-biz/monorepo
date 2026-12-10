import {
  createFormEntriesRenderer,
  FormEntriesComparison,
  FormEntriesTable,
} from '@/lib/components/FormConflictResolver';
import { isBlankSurplusEntry } from '../../../shared/SurplusEditorForm/utils/entries';
import { normalizeSurplusEntry } from '../utils/normalizeSurplusEntry';
import { columns } from './columns';
import type {
  SurplusProductsComparisonProps,
  SurplusProductsTableProps,
} from './types';

export const SurplusProductsTable = (props: SurplusProductsTableProps) => (
  <FormEntriesTable
    {...props}
    columns={columns}
    isBlankEntry={isBlankSurplusEntry}
    normalizeEntry={normalizeSurplusEntry}
  />
);

export const SurplusProductsComparison = (
  props: SurplusProductsComparisonProps
) => (
  <FormEntriesComparison
    {...props}
    columns={columns}
    isBlankEntry={isBlankSurplusEntry}
    normalizeEntry={normalizeSurplusEntry}
  />
);

export const surplusProductsRenderer = createFormEntriesRenderer({
  columns,
  isBlankEntry: isBlankSurplusEntry,
  normalizeEntry: normalizeSurplusEntry,
});
