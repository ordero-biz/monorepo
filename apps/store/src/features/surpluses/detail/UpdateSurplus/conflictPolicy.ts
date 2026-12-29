import type { FormConflictPolicy } from '@/lib/components/FormConflictResolver';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import {
  getSurplusFormDefaults,
  type SurplusFormValues,
} from '../../shared/SurplusEditorForm';
import { surplusProductsRenderer } from './SurplusProductsComparison';
import { mergeSurplusChanges } from './utils/mergeSurplusChanges';

export const surplusConflictPolicy: FormConflictPolicy<
  SurplusDetails,
  SurplusFormValues
> = {
  getVersion: (surplus) => surplus.version,
  getDefaultValues: getSurplusFormDefaults,
  merge: mergeSurplusChanges,
  fieldRenderers: { surplusEntries: surplusProductsRenderer },
  saveNotice: 'This action does not save or finalize this surplus.',
  notice: {
    title: 'Surplus changed',
    description:
      'A newer version of this surplus is available. Your unsaved edits are preserved. Review the updates before applying them to this form.',
  },
  readOnly: {
    isReadOnly: (surplus) => surplus.status === SURPLUS_STATUS.COMPLETED,
    notice: {
      title: 'Surplus finalized',
      description:
        'This surplus was finalized elsewhere. Your unsaved edits remain on this page, but can no longer be saved.',
    },
  },
};
