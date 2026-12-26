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

export type InputSize = 's' | 'm';
export type InputVariant = 'outlined' | 'filled';

export type InputProps = {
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
  focused?: boolean;
  id?: string;
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode'];
  invalid?: boolean;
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
  size?: InputSize;
  startAdornment?: ReactNode;
  startIcon?: ElementType<{ className?: string }>;
  type?: HTMLInputTypeAttribute;
  value?: string;
  variant?: InputVariant;
};
