import type {
  FormEntriesComparisonProps,
  FormEntriesTableProps,
  FormEntryPreviewRow,
} from '@/lib/components/FormConflictResolver';
import type { SurplusEntryFormValues } from '../../../shared/SurplusEditorForm/types';

export type SurplusProductPreviewRow =
  FormEntryPreviewRow<SurplusEntryFormValues>;

export type SurplusProductsTableProps = Omit<
  FormEntriesTableProps<SurplusEntryFormValues>,
  'columns' | 'isBlankEntry' | 'normalizeEntry'
>;

export type SurplusProductsComparisonProps = Omit<
  FormEntriesComparisonProps<SurplusEntryFormValues>,
  'columns' | 'isBlankEntry' | 'normalizeEntry'
>;
