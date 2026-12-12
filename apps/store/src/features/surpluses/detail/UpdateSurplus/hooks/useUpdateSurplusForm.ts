import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { isApiConflict } from '@/lib/utils/apiError';
import {
  getSurplusFormDefaults,
  useSubmitSurplusForm,
} from '../../../shared/SurplusEditorForm';
import { getSurplusUpdateChanges } from '../utils/getUpdateChanges';
import { submitUpdateSurplus } from '../utils/submitAction';

type UseUpdateSurplusFormArgs = {
  surplus: SurplusDetails;
  onUpdated: (surplus: SurplusDetails) => Promise<void> | void;
  onVersionConflict: () => Promise<void> | void;
};

export const useUpdateSurplusForm = ({
  surplus,
  onUpdated,
  onVersionConflict,
}: UseUpdateSurplusFormArgs) =>
  useSubmitSurplusForm({
    defaultValues: getSurplusFormDefaults(surplus),
    draftSuccessMessage: 'Surplus draft saved.',
    submitAction: async ({ value, status }) => {
      const changes = getSurplusUpdateChanges({
        surplus,
        formValue: value,
        status,
      });

      if (!changes) {
        return null;
      }

      const result = await submitUpdateSurplus({
        surplusId: surplus.id,
        expectedVersion: surplus.version,
        submitData: changes,
      });

      if (isApiConflict(result)) {
        await onVersionConflict();
      }

      return result;
    },
    onSaved: onUpdated,
  });
