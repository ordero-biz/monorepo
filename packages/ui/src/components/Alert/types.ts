import type { MouseEventHandler, ReactNode, Ref } from 'react';

export type AlertSeverity =
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'error';

export type AlertVariant = 'soft' | 'outlined' | 'filled';

export type AlertRole = 'status' | 'alert' | 'note' | 'none';

export type AlertProps = {
  action?: ReactNode;
  children?: ReactNode;
  icon?: ReactNode | false;
  id?: string;
  onClose?: MouseEventHandler<HTMLButtonElement>;
  ref?: Ref<HTMLDivElement>;
  role?: AlertRole;
  severity?: AlertSeverity;
  title?: ReactNode;
  variant?: AlertVariant;
};
