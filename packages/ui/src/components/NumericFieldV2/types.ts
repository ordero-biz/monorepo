import type { InputChangeEventDetails } from '@base-ui/react/input';
import type { TextFieldProps } from '@/ui/components/TextField';

export type NumericFieldV2Props = Omit<
  TextFieldProps,
  'defaultValue' | 'onValueChange' | 'type' | 'value' | 'inputMode'
> & {
  allowNegative?: boolean;
  defaultValue?: number;
  maxFractionDigits?: number;
  onValueChange?: (
    value: number | undefined,
    details: InputChangeEventDetails
  ) => void;
  value?: number;
};
