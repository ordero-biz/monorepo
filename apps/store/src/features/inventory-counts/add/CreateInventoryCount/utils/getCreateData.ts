import type { CreateInventoryCountData } from '@/lib/client/api/inventory-counts';
import { INVENTORY_COUNT_STATUS } from '@/lib/domain/inventory-counts/constants';
import { normalizeOptionalText } from '@/lib/utils/form/normalizeOptionalText';
import type { InventoryCountFormValues } from '../../../shared/InventoryCountEditorForm';
import { getInventoryCountEntriesPayload } from '../../../shared/InventoryCountEditorForm';

export const getCreateInventoryCountData = (
  value: InventoryCountFormValues
): CreateInventoryCountData => {
  const comment = normalizeOptionalText(value.comment);
  const inventoryCountEntries = getInventoryCountEntriesPayload(value).map(
    ({ comment: entryComment, ...entry }) =>
      entryComment ? { ...entry, comment: entryComment } : entry
  );

  return {
    warehouseId: Number(value.warehouse?.id),
    inventoryCountNumber: value.inventoryCountNumber.trim(),
    status: INVENTORY_COUNT_STATUS.DRAFT,
    inventoryCountEntries,
    ...(comment ? { comment } : {}),
  };
};
