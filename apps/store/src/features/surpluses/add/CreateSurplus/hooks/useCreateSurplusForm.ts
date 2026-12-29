import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import {
  getSurplusFormDefaults,
  useSubmitSurplusForm,
} from '../../../shared/SurplusEditorForm';
import { getCreateSurplusData } from '../utils/getCreateData';
import { submitCreateSurplus } from '../utils/submitAction';

type UseCreateSurplusFormArgs = {
  onCreated: (surplus: SurplusDetails) => Promise<void> | void;
};

export const useCreateSurplusForm = ({ onCreated }: UseCreateSurplusFormArgs) =>
  useSubmitSurplusForm({
    defaultValues: getSurplusFormDefaults(),
    draftSuccessMessage: 'Surplus draft created.',
    submitAction: ({ value, status }) =>
      submitCreateSurplus(getCreateSurplusData(value, status)),
    onSaved: onCreated,
  });
