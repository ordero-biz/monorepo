import { useSelector } from '@tanstack/react-store';
import type { FormRefreshAdapter } from '../types';

type Store<State> = Parameters<typeof useSelector<State>>[0];
type Options<
  Values extends object,
  State extends { isPristine: boolean; values: Values },
> = {
  form: {
    state: State;
    store: Store<State>;
    setFieldValue: (
      field: Extract<keyof Values, string>,
      value: Values[Extract<keyof Values, string>],
      options: { dontRunListeners: true; dontValidate: true }
    ) => void;
  };
  reset: (defaults: Values) => void;
  pendingIntent: string | null;
};

// The editor owns resetting interaction history. Replaying edits must keep them dirty.
export const useFormRefreshAdapter = <
  Values extends object,
  State extends { isPristine: boolean; values: Values },
>({
  form,
  pendingIntent,
  reset,
}: Options<Values, State>): FormRefreshAdapter<Values> => {
  const isPristine = useSelector(form.store, (state) => state.isPristine);
  return {
    isPristine,
    isSubmitting: pendingIntent !== null,
    getValues: () => form.state.values,
    reset,
    setFieldValue: (field, value) =>
      form.setFieldValue(field, value, {
        dontRunListeners: true,
        dontValidate: true,
      }),
  };
};
