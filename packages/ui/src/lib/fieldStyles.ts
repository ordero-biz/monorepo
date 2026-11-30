export const fieldFrameClassNames = {
  outlined:
    'relative flex w-full min-w-0 rounded-[var(--textfield-outlined-radius)] bg-background px-[var(--textfield-outlined-px)] transition-[box-shadow]',
  filled:
    'relative flex w-full min-w-0 rounded-[var(--textfield-filled-radius)] px-[var(--textfield-filled-pl)] pr-[var(--textfield-filled-pr)] transition-[background-color]',
} as const;

export const fieldHeightClassNames = {
  outlined: {
    m: 'h-[var(--textfield-outlined-md-height)]',
    s: 'h-[var(--textfield-outlined-sm-height)]',
  },
  filled: {
    m: 'h-[var(--textfield-md-height)]',
    s: 'h-[var(--textfield-sm-height)]',
  },
} as const;

export const fieldMinHeightClassNames = {
  outlined: {
    m: 'min-h-[var(--textfield-outlined-md-height)]',
    s: 'min-h-[var(--textfield-outlined-sm-height)]',
  },
  filled: {
    m: 'min-h-[var(--textfield-md-height)]',
    s: 'min-h-[var(--textfield-sm-height)]',
  },
} as const;

export const getFieldStateClassName = ({
  active,
  disabled,
  invalid,
  variant,
}: {
  active: boolean;
  disabled: boolean;
  invalid: boolean;
  variant: 'outlined' | 'filled';
}) => {
  if (variant === 'filled') {
    if (invalid) {
      return 'bg-[var(--color-error-8)] hover:bg-[var(--color-error-8)]';
    }

    if (active) {
      return 'bg-[var(--color-grey-16)] hover:bg-[var(--color-grey-16)]';
    }

    if (disabled) {
      return 'bg-[var(--color-grey-8)] hover:bg-[var(--color-grey-8)]';
    }

    return 'bg-[var(--color-grey-8)] hover:bg-[var(--color-grey-16)]';
  }

  if (disabled) {
    return 'shadow-[inset_0_0_0_1px_var(--color-grey-20)] hover:shadow-[inset_0_0_0_1px_var(--color-grey-20)]';
  }

  if (invalid && active) {
    return 'shadow-[inset_0_0_0_2px_var(--destructive)] hover:shadow-[inset_0_0_0_2px_var(--destructive)]';
  }

  if (invalid) {
    return 'shadow-[inset_0_0_0_1px_var(--destructive)] hover:shadow-[inset_0_0_0_1px_var(--destructive)]';
  }

  if (active) {
    return 'shadow-[inset_0_0_0_2px_var(--foreground)] hover:shadow-[inset_0_0_0_2px_var(--foreground)]';
  }

  return 'shadow-[inset_0_0_0_1px_var(--input)] hover:shadow-[inset_0_0_0_1px_var(--foreground)]';
};
