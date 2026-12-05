import type { CreateSurplusData } from '@/lib/client/api/surpluses';
import type { SurplusStatus } from '@/lib/domain/surpluses/types';
import { normalizeOptionalText } from '@/lib/utils/form/normalizeOptionalText';
import type { SurplusFormValues } from '../../../shared/SurplusEditorForm';
import { getSurplusEntriesPayload } from '../../../shared/SurplusEditorForm';

export const getCreateSurplusData = (
  value: SurplusFormValues,
  status: SurplusStatus
): CreateSurplusData => {
  const comment = normalizeOptionalText(value.comment);
  const surplusEntries = getSurplusEntriesPayload(value).map(
    ({ comment: entryComment, ...entry }) =>
      entryComment ? { ...entry, comment: entryComment } : entry
  );

  return {
    warehouseId: Number(value.warehouse?.id),
    surplusNumber: value.surplusNumber.trim(),
    status,
    surplusEntries,
    ...(comment ? { comment } : {}),
  };
};
