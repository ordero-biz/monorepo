import type { InventoryCountDetails } from '@/lib/domain/inventory-counts/types';
import {
  getInventoryCountFormDefaults,
  useSubmitInventoryCountForm,
} from '../../../shared/InventoryCountEditorForm';
import { getCreateInventoryCountData } from '../utils/getCreateData';
import { submitCreateInventoryCount } from '../utils/submitAction';

type UseCreateInventoryCountFormArgs = {
  onCreated: (inventoryCount: InventoryCountDetails) => Promise<void> | void;
};

export const useCreateInventoryCountForm = ({
  onCreated,
}: UseCreateInventoryCountFormArgs) =>
  useSubmitInventoryCountForm({
    defaultValues: getInventoryCountFormDefaults(),
    successMessage: 'Inventory count draft created.',
    submitAction: (value) =>
      submitCreateInventoryCount(getCreateInventoryCountData(value)),
    onSaved: onCreated,
  });
