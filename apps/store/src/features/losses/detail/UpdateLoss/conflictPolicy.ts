import type { FormConflictPolicy } from '@/lib/components/FormConflictResolver';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import {
  getLossFormDefaults,
  type LossFormValues,
} from '../../shared/LossEditorForm';
import { lossProductsRenderer } from './LossProductsComparison';
import { mergeLossChanges } from './utils/mergeLossChanges';

export const lossConflictPolicy: FormConflictPolicy<
  LossDetails,
  LossFormValues
> = {
  getVersion: (loss) => loss.version,
  getDefaultValues: getLossFormDefaults,
  merge: mergeLossChanges,
  fieldRenderers: { lossEntries: lossProductsRenderer },
  saveNotice: 'This action does not save or finalize this loss.',
  notice: {
    title: 'Loss changed',
    description:
      'A newer version of this loss is available. Your unsaved edits are preserved. Review the updates before applying them to this form.',
  },
  readOnly: {
    isReadOnly: (loss) => loss.status === LOSS_STATUS.COMPLETED,
    notice: {
      title: 'Loss finalized',
      description:
        'This loss was finalized elsewhere. Your unsaved edits remain on this page, but can no longer be saved.',
    },
  },
};
