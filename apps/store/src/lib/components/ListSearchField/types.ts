export type ListSearchFieldProps = {
  'aria-label': string;
  disabled?: boolean;
  isLoading?: boolean;
  onClear: () => void;
  onSubmit: () => void;
  onValueChange: (value: string) => void;
  placeholder: string;
  submitOnBlur?: boolean;
  value: string;
};

export type ListSearchStatusProps = {
  message?: string;
};
