import type { SupplyDetails } from '@/lib/domain/supplies/types';
import { isApiConflict } from '@/lib/utils/apiError';
import {
  getSupplyFormDefaults,
  useSubmitSupplyForm,
} from '../../../shared/SupplyEditorForm';
import { getSupplyUpdateChanges } from '../utils/getUpdateChanges';
import { submitUpdateSupply } from '../utils/submitAction';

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
    entryFieldMode: 'indexed',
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

      if (isApiConflict(result)) {
        await onVersionConflict();
      }

      return result;
    },
    onSaved: onUpdated,
  });
