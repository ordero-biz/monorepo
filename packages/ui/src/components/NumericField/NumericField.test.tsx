import { LocalizationProvider } from '@ordero/localization/react';
import { prepareSetup } from '@ordero/test-config/react';
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { NumericField } from './NumericField';
import type { NumericFieldProps } from './types';

type HarnessProps = Omit<NumericFieldProps, 'label'> & {
  label: string;
  locale?: string;
};

const Harness = ({ locale = 'en-US', ...props }: HarnessProps) => (
  <LocalizationProvider locale={locale}>
    <NumericField {...props} />
  </LocalizationProvider>
);
const { setup } = prepareSetup<HarnessProps>({
  component: Harness,
  props: { label: 'Amount', onValueChange: vi.fn() },
});

describe('NumericField', () => {
  beforeEach(() => vi.clearAllMocks());
  it('localizes populated numbers, removes grouping on focus, and restores it on blur', async () => {
    const user = userEvent.setup();
    const { label, onValueChange } = setup({
      locale: 'uk-UA',
      defaultValue: 1234.5,
    });
    const input = screen.getByRole('textbox', { name: label });
    expect(input).toHaveDisplayValue('1\u00a0234,5');
    await user.click(input);
    expect(input).toHaveDisplayValue('1234,5');
    await user.tab();
    expect(input).toHaveDisplayValue('1\u00a0234,5');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('retains partial decimals and trailing zeros until blur while emitting JS numbers', async () => {
    const user = userEvent.setup();
    const { label, onValueChange } = setup({ locale: 'uk-UA' });
    const input = screen.getByRole('textbox', { name: label });
    await user.type(input, '12,50');
    expect(input).toHaveDisplayValue('12,50');
    expect(onValueChange).toHaveBeenLastCalledWith(12.5, expect.any(Object));
    await user.tab();
    expect(input).toHaveDisplayValue('12,5');
  });

  it.each([
    '1.234,56',
    '12abc',
    '12,34',
    '12.345',
  ])('rejects an entire unsupported paste: %s', async (pasted) => {
    const user = userEvent.setup();
    const { label, onValueChange } = setup({
      defaultValue: 42,
      maxFractionDigits: 2,
    });
    const input = screen.getByRole('textbox', { name: label });
    await user.click(input);
    await user.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
    await user.paste(pasted);
    expect(input).toHaveDisplayValue('42');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('accepts localized grouping on paste and keeps editing ungrouped', async () => {
    const user = userEvent.setup();
    const { label, onValueChange } = setup({ locale: 'uk-UA' });
    const input = screen.getByRole('textbox', { name: label });
    await user.click(input);
    await user.paste('1\u00a0234,50');
    expect(input).toHaveDisplayValue('1234,50');
    expect(onValueChange).toHaveBeenLastCalledWith(1234.5, expect.any(Object));
  });

  it('validates paste at the selection and supports replacing fractional digits', async () => {
    const user = userEvent.setup();
    const { label, onValueChange } = setup({
      defaultValue: 12.34,
      maxFractionDigits: 2,
    });
    const input = screen.getByRole<HTMLInputElement>('textbox', {
      name: label,
    });
    await user.click(input);
    input.setSelectionRange(3, 5);
    await user.paste('56');
    expect(input).toHaveDisplayValue('12.56');
    expect(onValueChange).toHaveBeenLastCalledWith(12.56, expect.any(Object));
    input.setSelectionRange(5, 5);
    await user.paste('7');
    expect(input).toHaveDisplayValue('12.56');
  });

  it('allows pasting a digit into a partial decimal draft', async () => {
    const user = userEvent.setup();
    const { label, onValueChange } = setup({ locale: 'uk-UA' });
    const input = screen.getByRole<HTMLInputElement>('textbox', {
      name: label,
    });
    await user.type(input, '12,');
    input.setSelectionRange(1, 2);
    await user.paste('5');
    expect(input).toHaveDisplayValue('15,');
    expect(onValueChange).toHaveBeenLastCalledWith(15, expect.any(Object));
    await user.tab();
    expect(input).toHaveDisplayValue('15');
  });

  it('supports negative drafts and emits undefined when cleared', async () => {
    const user = userEvent.setup();
    const { label, onValueChange } = setup({ allowNegative: true });
    const input = screen.getByRole('textbox', { name: label });
    await user.type(input, '-');
    expect(input).toHaveDisplayValue('-');
    expect(onValueChange).not.toHaveBeenCalled();
    await user.type(input, '12.5');
    expect(onValueChange).toHaveBeenLastCalledWith(-12.5, expect.any(Object));
    await user.clear(input);
    expect(input).toHaveDisplayValue('');
    expect(onValueChange).toHaveBeenLastCalledWith(
      undefined,
      expect.any(Object)
    );
  });

  it('accepts typing negative Arabic numbers without entering direction marks', async () => {
    const user = userEvent.setup();
    const { label, onValueChange } = setup({
      locale: 'ar-EG',
      allowNegative: true,
    });
    const input = screen.getByRole('textbox', { name: label });
    await user.type(input, '-');
    expect(onValueChange).not.toHaveBeenCalled();
    await user.type(input, '١٢٫٥');
    expect(onValueChange).toHaveBeenLastCalledWith(-12.5, expect.any(Object));
    await user.tab();
    expect(input).toHaveDisplayValue('\u061c-١٢٫٥');
  });

  it('rejects excess fractional digits and decimal separators for integer fields', async () => {
    const user = userEvent.setup();
    const { label, onValueChange } = setup({ maxFractionDigits: 0 });
    const input = screen.getByRole('textbox', { name: label });
    await user.click(input);
    await user.paste('12.3');
    expect(input).toHaveDisplayValue('');
    expect(onValueChange).not.toHaveBeenCalled();
    await user.type(input, '12');
    expect(onValueChange).toHaveBeenLastCalledWith(12, expect.any(Object));
  });

  it('reformats numeric state on a locale change without reinterpreting the old draft', async () => {
    const user = userEvent.setup();
    const { label, onValueChange, renderResult } = setup({
      defaultValue: 1234.5,
    });
    const input = screen.getByRole('textbox', { name: label });
    await user.click(input);
    await user.type(input, '0');
    expect(input).toHaveDisplayValue('1234.50');
    renderResult.rerender({ locale: 'uk-UA' });
    expect(input).toHaveDisplayValue('1234,5');
    expect(onValueChange).not.toHaveBeenCalled();
    await user.tab();
    expect(input).toHaveDisplayValue('1\u00a0234,5');
  });

  it('reflects external controlled updates while preserving accepted editing drafts', async () => {
    const ControlledField = ({ value: externalValue }: { value: number }) => {
      const [value, setValue] = useState<number | undefined>(externalValue);
      return (
        <LocalizationProvider locale="uk-UA">
          <NumericField
            label="Controlled amount"
            value={value}
            onValueChange={setValue}
          />
          <button type="button" onClick={() => setValue(2500)}>
            Reset value
          </button>
        </LocalizationProvider>
      );
    };
    const { setup: setupControlled } = prepareSetup({
      component: ControlledField,
      props: { value: 1 },
    });
    setupControlled();
    const user = userEvent.setup();
    const input = screen.getByRole('textbox', { name: 'Controlled amount' });
    await user.type(input, '2,');
    expect(input).toHaveDisplayValue('12,');
    await user.type(input, '50');
    expect(input).toHaveDisplayValue('12,50');
    await user.click(screen.getByRole('button', { name: 'Reset value' }));
    expect(input).toHaveDisplayValue('2\u00a0500');
  });

  it('normalizes negative zero on blur while allowing typing negative decimals', async () => {
    const user = userEvent.setup();
    const { label, onValueChange } = setup({ allowNegative: true });
    const input = screen.getByRole('textbox', { name: label });
    await user.type(input, '-0');
    expect(input).toHaveDisplayValue('-0');
    expect(onValueChange).toHaveBeenLastCalledWith(0, expect.any(Object));
    await user.type(input, '.5');
    expect(input).toHaveDisplayValue('-0.5');
    expect(onValueChange).toHaveBeenLastCalledWith(-0.5, expect.any(Object));
    await user.clear(input);
    await user.type(input, '-0');
    await user.tab();
    expect(input).toHaveDisplayValue('0');
  });

  it('preserves caret position and selection when ungrouping on focus', async () => {
    const user = userEvent.setup();
    const { label, onValueChange } = setup({
      locale: 'en-US',
      defaultValue: 1234.5,
    });
    const input = screen.getByRole<HTMLInputElement>('textbox', {
      name: label,
    });
    expect(input).toHaveDisplayValue('1,234.5');
    act(() => {
      input.setSelectionRange(3, 3);
      input.focus();
    });
    expect(input).toHaveDisplayValue('1234.5');
    expect(input.selectionStart).toBe(2);
    expect(input.selectionEnd).toBe(2);
    await user.keyboard('9');
    expect(input).toHaveDisplayValue('12934.5');
    expect(onValueChange).toHaveBeenLastCalledWith(12934.5, expect.any(Object));
  });

  it('keeps read-only values intact', async () => {
    const user = userEvent.setup();
    const { label, onValueChange } = setup({
      defaultValue: 12,
      readOnly: true,
    });
    const input = screen.getByRole('textbox', { name: label });
    await user.type(input, '34');
    await user.paste('56');
    expect(input).toHaveDisplayValue('12');
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
