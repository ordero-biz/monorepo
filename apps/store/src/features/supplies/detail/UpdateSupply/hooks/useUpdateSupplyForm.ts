import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import type { SupplyDetails } from '@/lib/domain/supplies/types';
import { isApiConflict } from '@/lib/utils/apiError';
import {
  getSupplyFormDefaults,
  useSubmitSupplyForm,
} from '../../../shared/SupplyEditorForm';
import { getSupplyUpdateChanges } from '../utils/getUpdateChanges';
import { submitUpdateSupply } from '../utils/submitAction';

const NON_VERSION_CONFLICT_CODES = new Set<string>([
  API_ERROR_CODES.DATA_INTEGRITY_VIOLATION,
  API_ERROR_CODES.SUPPLY_ENTRY_DUPLICATED_IN_REQUEST,
  API_ERROR_CODES.SUPPLY_NUMBER_ALREADY_EXISTS,
  API_ERROR_CODES.SUPPLY_REQUIRES_ENTRIES,
]);

type UseUpdateSupplyFormArgs = {
  supply: SupplyDetails;
  onUpdated: (supply: SupplyDetails) => Promise<void> | void;
  onVersionConflict: () => Promise<void> | void;
};

export const useUpdateSupplyForm = ({
  supply,
  onUpdated,
  onVersionConflict,
}: UseUpdateSupplyFormArgs) =>
  useSubmitSupplyForm({
    defaultValues: getSupplyFormDefaults(supply),
    draftSuccessMessage: 'Supply draft saved.',
    submitAction: async ({ value, status }) => {
      const changes = getSupplyUpdateChanges({
        supply,
        formValue: value,
        status,
      });

      if (!changes) {
        return null;
      }

      const result = await submitUpdateSupply({
        supplyId: supply.id,
        expectedVersion: supply.version,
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
