import { LocalizationProvider } from '@ordero/localization/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import {
  NumericField,
  type NumericFieldProps,
} from '@/ui/components/NumericField';

const meta = {
  title: 'Components/NumericField',
  component: NumericField,
  tags: ['autodocs'],
  decorators: [
    (Story, context) => (
      <LocalizationProvider locale={context.parameters.locale ?? 'en-US'}>
        <Story />
      </LocalizationProvider>
    ),
  ],
  args: { label: 'Amount', defaultValue: 1234.5, maxFractionDigits: 2 },
} satisfies Meta<typeof NumericField>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox', { name: 'Amount' });
    await expect(input).toHaveValue('1,234.5');
    await userEvent.click(input);
    await expect(input).toHaveValue('1234.5');
    await userEvent.tab();
    await expect(input).toHaveValue('1,234.5');
  },
};
export const Ukrainian: Story = {
  parameters: { locale: 'uk-UA' },
  args: {
    helperText: 'Use a comma for decimals. Grouping is hidden while editing.',
  },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', {
      name: 'Amount',
    });
    await userEvent.click(input);
    await expect(input).toHaveValue('1234,5');
    await userEvent.clear(input);
    await userEvent.type(input, '12,50');
    await expect(input).toHaveValue('12,50');
    await userEvent.tab();
    await expect(input).toHaveValue('12,5');
  },
};
export const Filled: Story = { args: { variant: 'filled' } };
export const Small: Story = { args: { size: 's' } };
export const Invalid: Story = {
  args: { invalid: true, errorText: 'Check the amount.' },
};
export const Disabled: Story = { args: { disabled: true } };
export const ReadOnly: Story = { args: { readOnly: true } };
export const Integer: Story = {
  args: { label: 'Quantity', defaultValue: 1200, maxFractionDigits: 0 },
};
export const Negative: Story = {
  args: { label: 'Adjustment', defaultValue: -1234.5, allowNegative: true },
};
export const Adornment: Story = {
  args: {
    label: 'Price',
    startAdornment: '$',
    helperText: 'The callback receives a JavaScript number.',
  },
};

const ControlledExample = (args: NumericFieldProps) => {
  const [value, setValue] = useState<number | undefined>(1234.5);
  const [locale, setLocale] = useState('en-US');
  return (
    <LocalizationProvider locale={locale}>
      <div className="flex flex-col gap-[var(--space-2)]">
        <NumericField {...args} onValueChange={setValue} value={value} />
        <output>
          Stored value: {value === undefined ? 'empty' : String(value)}
        </output>
        <button
          type="button"
          onClick={() => setLocale(locale === 'en-US' ? 'uk-UA' : 'en-US')}
        >
          Change locale
        </button>
      </div>
    </LocalizationProvider>
  );
};
export const Controlled: Story = {
  render: (args) => <ControlledExample {...args} />,
};

const PartialInputExample = (args: NumericFieldProps) => {
  const [value, setValue] = useState<number | undefined>(args.defaultValue);

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <NumericField {...args} onValueChange={setValue} value={value} />
      <output aria-label="Stored numeric value">
        {value === undefined ? 'undefined (empty)' : String(value)}
      </output>
      <div className="flex gap-[var(--space-2)]">
        <button type="button">Finish editing</button>
        <button type="button" onClick={() => setValue(args.defaultValue)}>
          Reset example
        </button>
      </div>
    </div>
  );
};

export const NegativeTyping: Story = {
  args: {
    label: 'Negative adjustment',
    defaultValue: undefined,
    allowNegative: true,
    helperText:
      'Type a minus sign, then digits, for example -12.50. Finish editing to normalize the display.',
  },
  render: (args) => <PartialInputExample {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox', { name: 'Negative adjustment' });
    const storedValue = canvas.getByRole('status', {
      name: 'Stored numeric value',
    });
    await userEvent.type(input, '-');
    await expect(input).toHaveValue('-');
    await expect(storedValue).toHaveTextContent('undefined (empty)');
    await userEvent.type(input, '12.50');
    await expect(input).toHaveValue('-12.50');
    await expect(storedValue).toHaveTextContent('-12.5');
    await userEvent.click(
      canvas.getByRole('button', { name: 'Finish editing' })
    );
    await expect(input).toHaveValue('-12.5');
    await userEvent.click(
      canvas.getByRole('button', { name: 'Reset example' })
    );
  },
};

const exercisePartialDecimal = async (
  canvasElement: HTMLElement,
  separator: string
) => {
  const canvas = within(canvasElement);
  const input = canvas.getByRole('textbox', { name: 'Partial decimal' });
  const storedValue = canvas.getByRole('status', {
    name: 'Stored numeric value',
  });
  await userEvent.type(input, `-${separator}`);
  await expect(input).toHaveValue(`-${separator}`);
  await expect(storedValue).toHaveTextContent('undefined (empty)');
  await userEvent.click(canvas.getByRole('button', { name: 'Finish editing' }));
  await expect(input).toHaveValue('');
  await userEvent.type(input, `12${separator}`);
  await expect(input).toHaveValue(`12${separator}`);
  await expect(storedValue).toHaveTextContent('12');
  await userEvent.type(input, '50');
  await expect(input).toHaveValue(`12${separator}50`);
  await expect(storedValue).toHaveTextContent('12.5');
  await userEvent.click(canvas.getByRole('button', { name: 'Finish editing' }));
  await expect(input).toHaveValue(`12${separator}5`);
  await userEvent.click(canvas.getByRole('button', { name: 'Reset example' }));
};

export const PartialDecimalInput: Story = {
  args: {
    label: 'Partial decimal',
    defaultValue: undefined,
    allowNegative: true,
    helperText:
      'Try -, ., -., or 12. before adding fractional digits. A sign-only or decimal-only draft becomes empty on blur when no numeric value was entered.',
  },
  render: (args) => <PartialInputExample {...args} />,
  play: async ({ canvasElement }) => exercisePartialDecimal(canvasElement, '.'),
};

export const UkrainianPartialInput: Story = {
  ...PartialDecimalInput,
  parameters: { locale: 'uk-UA' },
  args: {
    ...PartialDecimalInput.args,
    helperText:
      'Try -, comma, minus-comma, or 12, before adding fractional digits. Stored values always use JavaScript numbers.',
  },
  play: async ({ canvasElement }) => exercisePartialDecimal(canvasElement, ','),
};

export const ReplaceExistingValueWithMinus: Story = {
  args: {
    label: 'Existing adjustment',
    defaultValue: 42,
    allowNegative: true,
    helperText:
      'Select all of 42 and type only -. The stored value stays 42, and Finish editing restores 42. Clearing first instead makes the stored value empty.',
  },
  render: (args) => <PartialInputExample {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole<HTMLInputElement>('textbox', {
      name: 'Existing adjustment',
    });
    const storedValue = canvas.getByRole('status', {
      name: 'Stored numeric value',
    });
    await userEvent.click(input);
    input.setSelectionRange(0, input.value.length);
    await userEvent.keyboard('-');
    await expect(input).toHaveValue('-');
    await expect(storedValue).toHaveTextContent('42');
    await userEvent.click(
      canvas.getByRole('button', { name: 'Finish editing' })
    );
    await expect(input).toHaveValue('42');
    await expect(storedValue).toHaveTextContent('42');
    await userEvent.clear(input);
    await userEvent.type(input, '-');
    await expect(storedValue).toHaveTextContent('undefined (empty)');
    await userEvent.click(
      canvas.getByRole('button', { name: 'Finish editing' })
    );
    await expect(input).toHaveValue('');
    await userEvent.click(
      canvas.getByRole('button', { name: 'Reset example' })
    );
    await expect(input).toHaveValue('42');
  },
};

export const PreserveCaretOnFocus: Story = {
  args: {
    label: 'Grouped amount',
    defaultValue: 1234.5,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole<HTMLInputElement>('textbox', {
      name: 'Grouped amount',
    });
    await expect(input).toHaveValue('1,234.5');
    input.setSelectionRange(3, 3);
    input.focus();
    await waitFor(() => expect(input).toHaveValue('1234.5'));
    await userEvent.keyboard('9');
    await expect(input).toHaveValue('12934.5');
  },
};
