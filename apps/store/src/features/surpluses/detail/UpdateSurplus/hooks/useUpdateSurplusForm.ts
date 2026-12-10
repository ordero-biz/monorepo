import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import {
  getSurplusFormDefaults,
  useSubmitSurplusForm,
} from '../../../shared/SurplusEditorForm';
import { getSurplusUpdateChanges } from '../utils/getUpdateChanges';
import { submitUpdateSurplus } from '../utils/submitAction';

type UseUpdateSurplusFormArgs = {
  surplus: SurplusDetails;
  onUpdated: (surplus: SurplusDetails) => Promise<void> | void;
};

export const useUpdateSurplusForm = ({
  surplus,
  onUpdated,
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

      return submitUpdateSurplus({
        surplusId: surplus.id,
        expectedVersion: surplus.version,
        submitData: changes,
      });
    },
    onSaved: onUpdated,
  });
