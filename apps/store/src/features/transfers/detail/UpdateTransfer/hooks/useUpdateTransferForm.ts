import type { TransferDetails } from '@/lib/domain/transfers/types';
import { isApiConflict } from '@/lib/utils/apiError';
import {
  getTransferFormDefaults,
  useSubmitTransferForm,
} from '../../../shared/TransferEditorForm';
import { getTransferUpdateChanges } from '../utils/getUpdateChanges';
import { submitUpdateTransfer } from '../utils/submitAction';

type UseUpdateTransferFormArgs = {
  transfer: TransferDetails;
  onUpdated: (transfer: TransferDetails) => Promise<void> | void;
  onVersionConflict: () => Promise<void> | void;
};

export const useUpdateTransferForm = ({
  transfer,
  onUpdated,
  onVersionConflict,
}: UseUpdateTransferFormArgs) =>
  useSubmitTransferForm({
    defaultValues: getTransferFormDefaults(transfer),
    draftSuccessMessage: 'Transfer draft saved.',
    submitAction: async ({ value, status }) => {
      const changes = getTransferUpdateChanges({
        transfer,
        formValue: value,
        status,
      });

      if (!changes) {
        return null;
      }

      const result = await submitUpdateTransfer({
        transferId: transfer.id,
        expectedVersion: transfer.version,
        submitData: changes,
      });

      if (isApiConflict(result)) {
        await onVersionConflict();
      }

      return result;
    },
    onSaved: onUpdated,
  });
