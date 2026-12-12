import type { CreateLossData } from '@/lib/client/api/losses';
import type { LossStatus } from '@/lib/domain/losses/types';
import { normalizeOptionalText } from '@/lib/utils/form/normalizeOptionalText';
import type { LossFormValues } from '../../../shared/LossEditorForm';
import { getLossEntriesPayload } from '../../../shared/LossEditorForm';

export const getCreateLossData = (
  value: LossFormValues,
  status: LossStatus
): CreateLossData => {
  const comment = normalizeOptionalText(value.comment);
  const lossEntries = getLossEntriesPayload(value).map(
    ({ comment: entryComment, ...entry }) =>
      entryComment ? { ...entry, comment: entryComment } : entry
  );

  return {
    warehouseId: Number(value.warehouse?.id),
    lossNumber: value.lossNumber.trim(),
    status,
    lossEntries,
    ...(comment ? { comment } : {}),
  };
};
