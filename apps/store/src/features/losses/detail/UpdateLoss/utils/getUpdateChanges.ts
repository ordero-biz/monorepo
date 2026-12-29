import type { UpdateLossFieldData } from '@/lib/client/api/losses';
import type { LossDetails, LossStatus } from '@/lib/domain/losses/types';
import { getChangedValues } from '@/lib/utils/form/comparison/getChangedValues';
import { normalizeOptionalText } from '@/lib/utils/form/normalizeOptionalText';
import {
  getLossEntriesPayload,
  getLossFormDefaults,
  type LossFormValues,
} from '../../../shared/LossEditorForm';

type GetLossUpdateChangesArgs = {
  loss: LossDetails;
  formValue: LossFormValues;
  status: LossStatus;
};

const normalizeUpdateLossFormData = (
  value: LossFormValues,
  status: LossStatus
) => ({
  warehouseId: Number(value.warehouse?.id),
  lossNumber: value.lossNumber.trim(),
  comment: normalizeOptionalText(value.comment),
  lossEntries: getLossEntriesPayload(value),
  status,
});

export const getLossUpdateChanges = ({
  loss,
  formValue,
  status,
}: GetLossUpdateChangesArgs): UpdateLossFieldData | undefined =>
  getChangedValues({
    initialData: normalizeUpdateLossFormData(
      getLossFormDefaults(loss),
      loss.status
    ),
    submitData: normalizeUpdateLossFormData(formValue, status),
  });
