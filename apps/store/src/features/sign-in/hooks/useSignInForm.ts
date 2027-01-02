import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import type { AuthSession } from '@/lib/server/types';
import { applyMountedFormErrors } from '@/lib/utils/form/error/mapApiFormError';
import { signInDefaultValues } from '../constants';
import { submitSignIn } from '../utils/submitAction';

type UseSignInFormArgs = {
  onSignedIn: (session: AuthSession) => Promise<void> | void;
};

export const useSignInForm = ({ onSignedIn }: UseSignInFormArgs) => {
  const { add: addToast } = useToastManager();
  const form = useForm({
    defaultValues: signInDefaultValues,
    onSubmit: async ({ formApi, value }) => {
      const result = await submitSignIn(value);

      if (!result.ok) {
        applyMountedFormErrors(formApi, result.error, (description) =>
          addToast({ description, type: 'error' })
        );
        return;
      }

      await onSignedIn(result.data);
      formApi.reset({
        ...signInDefaultValues,
        email: value.email,
      });
    },
  });

  return {
    form,
  };
};
