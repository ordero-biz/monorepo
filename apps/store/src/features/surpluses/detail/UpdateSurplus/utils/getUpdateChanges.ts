import type { UpdateSurplusFieldData } from '@/lib/client/api/surpluses';
import type {
  SurplusDetails,
  SurplusStatus,
} from '@/lib/domain/surpluses/types';
import { getChangedValues } from '@/lib/utils/form/comparison/getChangedValues';
import { normalizeOptionalText } from '@/lib/utils/form/normalizeOptionalText';
import {
  getSurplusEntriesPayload,
  getSurplusFormDefaults,
  type SurplusFormValues,
} from '../../../shared/SurplusEditorForm';

type GetSurplusUpdateChangesArgs = {
  surplus: SurplusDetails;
  formValue: SurplusFormValues;
  status: SurplusStatus;
};

const normalizeUpdateSurplusFormData = (
  value: SurplusFormValues,
  status: SurplusStatus
) => ({
  warehouseId: Number(value.warehouse?.id),
  surplusNumber: value.surplusNumber.trim(),
  comment: normalizeOptionalText(value.comment),
  surplusEntries: getSurplusEntriesPayload(value).map((entry) => ({
    ...entry,
    // Object.is distinguishes -0 from 0, but both represent the same price.
    unitCost: entry.unitCost === 0 ? 0 : entry.unitCost,
  })),
  status,
});

export const getSurplusUpdateChanges = ({
  surplus,
  formValue,
  status,
}: GetSurplusUpdateChangesArgs): UpdateSurplusFieldData | undefined =>
  getChangedValues({
    initialData: normalizeUpdateSurplusFormData(
      getSurplusFormDefaults(surplus),
      surplus.status
    ),
    submitData: normalizeUpdateSurplusFormData(formValue, status),
  });
