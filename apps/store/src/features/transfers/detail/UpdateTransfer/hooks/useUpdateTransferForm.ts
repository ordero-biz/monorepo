import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import { isApiConflict } from '@/lib/utils/apiError';
import {
  getTransferFormDefaults,
  useSubmitTransferForm,
} from '../../../shared/TransferEditorForm';
import { getTransferUpdateChanges } from '../utils/getUpdateChanges';
import { submitUpdateTransfer } from '../utils/submitAction';

const NON_VERSION_CONFLICT_CODES = new Set<string>([
  API_ERROR_CODES.DATA_INTEGRITY_VIOLATION,
  API_ERROR_CODES.WAREHOUSE_TRANSFER_ENTRIES_REQUIRED,
  API_ERROR_CODES.WAREHOUSE_TRANSFER_NUMBER_ALREADY_EXISTS,
]);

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
