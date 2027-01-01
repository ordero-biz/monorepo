import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { isApiConflict } from '@/lib/utils/apiError';
import {
  getSurplusFormDefaults,
  useSubmitSurplusForm,
} from '../../../shared/SurplusEditorForm';
import { getSurplusUpdateChanges } from '../utils/getUpdateChanges';
import { submitUpdateSurplus } from '../utils/submitAction';

const NON_VERSION_CONFLICT_CODES = new Set<string>([
  API_ERROR_CODES.DATA_INTEGRITY_VIOLATION,
  API_ERROR_CODES.INVENTORY_SURPLUS_ENTRY_DUPLICATED_IN_REQUEST,
  API_ERROR_CODES.INVENTORY_SURPLUS_NUMBER_ALREADY_EXISTS,
  API_ERROR_CODES.INVENTORY_SURPLUS_REQUIRES_ENTRIES,
]);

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

      if (
        isApiConflict(result) &&
        !(
          result.error.code && NON_VERSION_CONFLICT_CODES.has(result.error.code)
        )
      ) {
        await onVersionConflict();
      }

      return result;
    },
    onSaved: onUpdated,
  });
