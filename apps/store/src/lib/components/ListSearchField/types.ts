export type ListSearchFieldProps = {
  'aria-label': string;
  disabled?: boolean;
  onClear: () => void;
  onSubmit: () => void;
  onValueChange: (value: string) => void;
  placeholder: string;
  value: string;
};

export type ListSearchStatusProps = {
  message?: string;
};
