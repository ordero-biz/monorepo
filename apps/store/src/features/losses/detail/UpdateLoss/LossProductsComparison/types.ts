import type {
  FormEntriesComparisonProps,
  FormEntriesTableProps,
  FormEntryPreviewRow,
} from '@/lib/components/FormConflictResolver';
import type { LossEntryFormValues } from '../../../shared/LossEditorForm/types';

export type LossProductPreviewRow = FormEntryPreviewRow<LossEntryFormValues>;

export type LossProductsTableProps = Omit<
  FormEntriesTableProps<LossEntryFormValues>,
  'columns' | 'isBlankEntry' | 'normalizeEntry'
>;

export type LossProductsComparisonProps = Omit<
  FormEntriesComparisonProps<LossEntryFormValues>,
  'columns' | 'isBlankEntry' | 'normalizeEntry'
>;
