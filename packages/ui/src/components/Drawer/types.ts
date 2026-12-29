import type { ReactNode, Ref } from 'react';
import type { ButtonColor, ButtonSize, ButtonVariant } from '../Button';

export type DrawerRootProps = {
  children?: ReactNode;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
};

export type DrawerTriggerProps = {
  'aria-label'?: string;
  children?: ReactNode;
  disabled?: boolean;
  id?: string;
  ref?: Ref<HTMLButtonElement>;
  title?: string;
};

export type DrawerBackdrop = 'default' | 'mobile-only' | 'none';

export type DrawerPopupProps = {
  'aria-describedby'?: string;
  backdrop?: DrawerBackdrop;
  children?: ReactNode;
  id?: string;
};

export type DrawerHeaderProps = {
  children?: ReactNode;
  closeLabel?: string;
};

export type DrawerTitleProps = {
  children?: ReactNode;
  id?: string;
};

export type DrawerContentProps = {
  children?: ReactNode;
  id?: string;
};

export type DrawerFooterProps = {
  children?: ReactNode;
};

export type DrawerCloseProps = {
  children?: ReactNode;
  color?: ButtonColor;
  disabled?: boolean;
  fullWidth?: boolean;
  id?: string;
  size?: ButtonSize;
  title?: string;
  variant?: ButtonVariant;
};
