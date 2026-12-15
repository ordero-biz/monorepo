import { Typography } from '@ordero/ui';
import {
  createFormEntriesRenderer,
  FormEntriesComparison,
  FormEntriesTable,
  type FormFieldRenderer,
} from '@/lib/components/FormConflictResolver';
import type { LossFormValues } from '../../../shared/LossEditorForm';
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

const baseLossProductsRenderer = createFormEntriesRenderer({
  columns,
  isBlankEntry: isBlankLossEntry,
  normalizeEntry: normalizeLossEntry,
});

export const lossProductsRenderer: FormFieldRenderer<
  LossFormValues['lossEntries'],
  LossFormValues
> = {
  renderUpdate: baseLossProductsRenderer.renderUpdate,
  renderChoice: (args) => {
    const option = baseLossProductsRenderer.renderChoice?.(args);
    if (!option) {
      throw new Error('lossProductsRenderer requires renderChoice');
    }
    const warehouseChanged =
      (args.values.warehouse?.id ?? null) !==
      (args.otherValues.warehouse?.id ?? null);
    if (!warehouseChanged) {
      return option;
    }

    return {
      label: option.label,
      content: (
        <div className="flex min-w-0 flex-col gap-[var(--space-1)]">
          <Typography color="text-secondary" variant="body2">
            Warehouse: {args.values.warehouse?.name || '(none)'}
          </Typography>
          {option.content}
        </div>
      ),
    };
  },
};
