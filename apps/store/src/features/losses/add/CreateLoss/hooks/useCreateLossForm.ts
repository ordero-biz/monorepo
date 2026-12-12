import type { LossDetails } from '@/lib/domain/losses/types';
import {
  getLossFormDefaults,
  useSubmitLossForm,
} from '../../../shared/LossEditorForm';
import { getCreateLossData } from '../utils/getCreateData';
import { submitCreateLoss } from '../utils/submitAction';

type UseCreateLossFormArgs = {
  onCreated: (loss: LossDetails) => Promise<void> | void;
};

export const useCreateLossForm = ({ onCreated }: UseCreateLossFormArgs) =>
  useSubmitLossForm({
    defaultValues: getLossFormDefaults(),
    draftSuccessMessage: 'Loss draft created.',
    submitAction: ({ value, status }) =>
      submitCreateLoss(getCreateLossData(value, status)),
    onSaved: onCreated,
  });
