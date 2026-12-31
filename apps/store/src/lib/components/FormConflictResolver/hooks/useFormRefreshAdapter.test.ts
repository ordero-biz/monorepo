import { useField, useForm } from '@tanstack/react-form';
import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';
import { useFormRefreshAdapter } from './useFormRefreshAdapter';

it('accepts a saved revision then replays dirty edits without change listeners or validation', () => {
  const defaults = { note: 'original', count: 1 };
  const resetInteraction = vi.fn();
  const validate = vi.fn(() => undefined);
  const onChange = vi.fn();
  const initialProps: { pendingIntent: string | null } = {
    pendingIntent: 'draft',
  };
  const { result, rerender } = renderHook(
    ({ pendingIntent }: typeof initialProps) => {
      const [baseline, setBaseline] = useState(defaults);
      const form = useForm({
        defaultValues: baseline,
        validators: { onChange: validate },
        listeners: { onChange },
      });
      useField({
        form,
        name: 'note',
        listeners: { onChange },
        validators: { onChange: validate },
      });
      return useFormRefreshAdapter({
        form,
        pendingIntent,
        reset: (values: typeof defaults) => {
          resetInteraction();
          form.reset(values);
          setBaseline(values);
        },
      });
    },
    { initialProps }
  );
  expect(result.current.isSubmitting).toBe(true);
  rerender({ pendingIntent: null });
  expect(result.current.isSubmitting).toBe(false);
  act(() => result.current.reset({ note: 'remote', count: 2 }));
  expect(resetInteraction).toHaveBeenCalledOnce();
  expect(result.current.isPristine).toBe(true);
  act(() => result.current.setFieldValue('note', 'local'));
  expect(result.current.getValues()).toEqual({ note: 'local', count: 2 });
  expect(result.current.isPristine).toBe(false);
  expect(onChange).not.toHaveBeenCalled();
  expect(validate).not.toHaveBeenCalled();
});
