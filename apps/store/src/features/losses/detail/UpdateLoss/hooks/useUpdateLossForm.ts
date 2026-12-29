import type { LossDetails } from '@/lib/domain/losses/types';
import { isApiConflict } from '@/lib/utils/apiError';
import {
  getLossFormDefaults,
  useSubmitLossForm,
} from '../../../shared/LossEditorForm';
import { getLossUpdateChanges } from '../utils/getUpdateChanges';
import { submitUpdateLoss } from '../utils/submitAction';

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

      if (isApiConflict(result)) {
        await onVersionConflict();
      }

      return result;
    },
    onSaved: onUpdated,
  });
