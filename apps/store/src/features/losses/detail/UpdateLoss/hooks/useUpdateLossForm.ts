import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import type { LossDetails } from '@/lib/domain/losses/types';
import { isApiConflict } from '@/lib/utils/apiError';
import {
  getLossFormDefaults,
  useSubmitLossForm,
} from '../../../shared/LossEditorForm';
import { getLossUpdateChanges } from '../utils/getUpdateChanges';
import { submitUpdateLoss } from '../utils/submitAction';

const NON_VERSION_CONFLICT_CODES = new Set<string>([
  API_ERROR_CODES.DATA_INTEGRITY_VIOLATION,
  API_ERROR_CODES.INVENTORY_LOSS_NUMBER_ALREADY_EXISTS,
  API_ERROR_CODES.INVENTORY_LOSS_REQUIRES_ENTRIES,
]);

type UseUpdateLossFormArgs = {
  loss: LossDetails;
  onUpdated: (loss: LossDetails) => Promise<void> | void;
  onVersionConflict: () => Promise<void> | void;
};

export const useUpdateLossForm = ({
  loss,
  onUpdated,
  onVersionConflict,
}: UseUpdateLossFormArgs) =>
  useSubmitLossForm({
    defaultValues: getLossFormDefaults(loss),
    draftSuccessMessage: 'Loss draft saved.',
    submitAction: async ({ value, status }) => {
      const changes = getLossUpdateChanges({
        loss,
        formValue: value,
        status,
      });

      if (!changes) {
        return null;
      }

      const result = await submitUpdateLoss({
        lossId: loss.id,
        expectedVersion: loss.version,
        submitData: changes,
      });

      if (
        !result.ok &&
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
