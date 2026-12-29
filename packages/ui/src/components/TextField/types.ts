import type { InputChangeEventDetails } from '@base-ui/react/input';
import type {
  ClipboardEventHandler,
  ElementType,
  FocusEventHandler,
  HTMLAttributes,
  HTMLInputAutoCompleteAttribute,
  HTMLInputTypeAttribute,
  KeyboardEventHandler,
  ReactNode,
  Ref,
} from 'react';

export type TextFieldSize = 's' | 'm';
export type TextFieldVariant = 'outlined' | 'filled';

export type TextFieldProps = {
  'aria-describedby'?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  autoCapitalize?: HTMLAttributes<HTMLInputElement>['autoCapitalize'];
  autoComplete?: HTMLInputAutoCompleteAttribute;
  autoCorrect?: 'on' | 'off';
  autoFocus?: boolean;
  defaultValue?: string;
  disabled?: boolean;
  endAdornment?: ReactNode;
  endIcon?: ElementType<{ className?: string }>;
  enterKeyHint?: HTMLAttributes<HTMLInputElement>['enterKeyHint'];
  errorIcon?: ReactNode;
  errorText?: ReactNode;
  helperIcon?: ReactNode;
  helperText?: ReactNode;
  id?: string;
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode'];
  invalid?: boolean;
  label?: ReactNode;
  name?: string;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  onFocus?: FocusEventHandler<HTMLInputElement>;
  onPaste?: ClipboardEventHandler<HTMLInputElement>;
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
  onValueChange?: (value: string, details: InputChangeEventDetails) => void;
  placeholder?: string;
  readOnly?: boolean;
  ref?: Ref<HTMLElement>;
  required?: boolean;
  spellCheck?: boolean;
  size?: TextFieldSize;
  startAdornment?: ReactNode;
  startIcon?: ElementType<{ className?: string }>;
  type?: HTMLInputTypeAttribute;
  value?: string;
  variant?: TextFieldVariant;
};
