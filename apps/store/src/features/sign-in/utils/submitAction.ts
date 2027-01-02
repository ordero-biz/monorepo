import { signIn } from '@/lib/client/api/auth';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';
import type { SignInFormValues } from './validations';

export const submitSignIn = async (value: SignInFormValues) => {
  const result = await signIn(value);

  if (!result.ok) {
    return {
      ok: false,
      error: mapApiFormError<keyof SignInFormValues>(result.error),
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
