'use client';

import { cva } from 'class-variance-authority';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react';
import { IconButton } from '@/ui/components/IconButton';
import { cn } from '@/ui/lib/utils';
import type { AlertProps, AlertSeverity } from './types';

const alertVariants = cva(
  'flex items-start gap-[var(--alert-spacing)] rounded-[var(--alert-radius)] border border-transparent py-[var(--alert-py)] pl-[var(--alert-pl)] text-[length:var(--body2-size-desktop)] leading-[var(--body2-line-height-desktop)]',
  {
    variants: {
      hasCloseButton: {
        false: 'pr-[var(--alert-pl)]',
        true: 'pr-[var(--alert-pr)]',
      },
      severity: {
        error: '',
        info: '',
        neutral: '',
        success: '',
        warning: '',
      },
      variant: {
        filled: '',
        outlined: 'bg-transparent',
        soft: '',
      },
    },
    compoundVariants: [
      {
        severity: 'neutral',
        variant: 'soft',
        class:
          'border-[var(--border)] bg-[var(--background-neutral)] text-[var(--text-primary)]',
      },
      {
        severity: 'neutral',
        variant: 'outlined',
        class: 'border-[var(--border)] text-[var(--text-primary)]',
      },
      {
        severity: 'neutral',
        variant: 'filled',
        class: 'bg-foreground text-background',
      },
      {
        severity: 'info',
        variant: 'soft',
        class:
          'bg-[var(--color-info-16)] text-[var(--swap-darker-lighter-info)]',
      },
      {
        severity: 'success',
        variant: 'soft',
        class:
          'bg-[var(--color-success-16)] text-[var(--swap-darker-lighter-success)]',
      },
      {
        severity: 'warning',
        variant: 'soft',
        class:
          'bg-[var(--color-warning-16)] text-[var(--swap-darker-lighter-warning)]',
      },
      {
        severity: 'error',
        variant: 'soft',
        class:
          'bg-[var(--color-error-16)] text-[var(--swap-darker-lighter-error)]',
      },
      {
        severity: 'info',
        variant: 'outlined',
        class: 'border-[var(--info-main)] text-[var(--swap-dark-light-info)]',
      },
      {
        severity: 'success',
        variant: 'outlined',
        class:
          'border-[var(--success-main)] text-[var(--swap-darker-lighter-success)]',
      },
      {
        severity: 'warning',
        variant: 'outlined',
        class:
          'border-[var(--warning-main)] text-[var(--swap-darker-lighter-warning)]',
      },
      {
        severity: 'error',
        variant: 'outlined',
        class: 'border-[var(--error-main)] text-[var(--swap-dark-light-error)]',
      },
      {
        severity: 'info',
        variant: 'filled',
        class: 'bg-[var(--info-main)] text-[var(--white-main)]',
      },
      {
        severity: 'success',
        variant: 'filled',
        class: 'bg-[var(--success-main)] text-[var(--white-main)]',
      },
      {
        severity: 'warning',
        variant: 'filled',
        class: 'bg-[var(--warning-main)] text-[var(--grey-800)]',
      },
      {
        severity: 'error',
        variant: 'filled',
        class: 'bg-[var(--error-main)] text-[var(--white-main)]',
      },
    ],
    defaultVariants: {
      hasCloseButton: false,
      severity: 'info',
      variant: 'soft',
    },
  }
);

const iconColorClassNames: Record<AlertSeverity, string> = {
  error: 'text-swap-main-light-error',
  info: 'text-swap-main-light-info',
  neutral: 'text-[var(--text-secondary)]',
  success: 'text-swap-main-light-success',
  warning: 'text-swap-main-light-warning',
};

const defaultIcons: Record<AlertSeverity, typeof Info> = {
  error: AlertCircle,
  info: Info,
  neutral: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
};

export const Alert = ({
  action,
  children,
  icon,
  id,
  onClose,
  ref,
  role,
  severity = 'info',
  title,
  variant = 'soft',
}: AlertProps) => {
  const DefaultIcon = defaultIcons[severity];
  const defaultRole =
    severity === 'error' ? 'alert' : severity === 'neutral' ? 'note' : 'status';
  const resolvedRole = role === 'none' ? undefined : (role ?? defaultRole);

  const hasCloseButton = Boolean(onClose);

  return (
    <div
      className={cn(alertVariants({ hasCloseButton, severity, variant }))}
      data-slot="alert"
      id={id}
      ref={ref}
      role={resolvedRole}
    >
      {icon !== false ? (
        <span
          aria-hidden="true"
          className={cn(
            'mt-[var(--space-2px)] inline-flex size-[var(--alert-icon)] shrink-0 items-center justify-center [&>svg]:size-[var(--space-2-5)]',
            variant === 'filled'
              ? 'text-current'
              : iconColorClassNames[severity]
          )}
        >
          {icon ?? <DefaultIcon />}
        </span>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-0-5)] py-[var(--space-0-5)]">
        {title ? (
          <div className="font-[var(--subtitle2-weight)] text-[length:var(--subtitle2-size-desktop)] leading-[var(--subtitle2-line-height-desktop)]">
            {title}
          </div>
        ) : null}
        {children ? (
          <div className="min-w-0 break-words">{children}</div>
        ) : null}
      </div>

      {action || onClose ? (
        <div
          className={cn(
            'flex shrink-0 items-center gap-[var(--space-1)] self-center',
            // Inherit-colored actions follow the filled surface text color.
            variant === 'filled' &&
              '[&_[data-slot=button]]:text-current [&_[data-slot=icon-button]]:text-current'
          )}
        >
          {action}
          {onClose ? (
            <IconButton
              aria-label="Dismiss alert"
              color="inherit"
              onClick={onClose}
              size="xs"
              type="button"
              variant="text"
            >
              <X aria-hidden="true" />
            </IconButton>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
