'use client';

import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { Drawer as DrawerPrimitive } from '@base-ui/react/drawer';
import { ScrollArea } from '@base-ui/react/scroll-area';
import { X } from 'lucide-react';
import { buttonVariants } from '@/ui/components/Button/classNames';
import { IconButton } from '@/ui/components/IconButton';
import { cn } from '@/ui/lib/utils';
import {
  backdropVariantClassNames,
  contentBodyClassName,
  contentRootClassName,
  contentViewportClassName,
  footerClassName,
  headerClassName,
  popupBorderClassNames,
  popupClassName,
  titleClassName,
  viewportClassName,
} from './classNames';
import type {
  DrawerCloseProps,
  DrawerContentProps,
  DrawerFooterProps,
  DrawerHeaderProps,
  DrawerPopupProps,
  DrawerRootProps,
  DrawerTitleProps,
  DrawerTriggerProps,
} from './types';

export const DrawerRoot = ({
  children,
  defaultOpen,
  onOpenChange,
  open,
}: DrawerRootProps) => (
  <DrawerPrimitive.Root
    defaultOpen={defaultOpen}
    onOpenChange={onOpenChange}
    open={open}
    swipeDirection="right"
  >
    {children}
  </DrawerPrimitive.Root>
);

export const DrawerTrigger = ({
  'aria-label': ariaLabel,
  children,
  disabled,
  id,
  ref,
  title,
}: DrawerTriggerProps) => (
  <DrawerPrimitive.Trigger
    aria-label={ariaLabel}
    disabled={disabled}
    id={id}
    ref={ref}
    render={(props) => (
      <ButtonPrimitive
        {...props}
        className={cn(buttonVariants({ variant: 'outlined' }), props.className)}
        disabled={disabled}
        id={id}
        title={title}
      >
        {children}
      </ButtonPrimitive>
    )}
    title={title}
  >
    {null}
  </DrawerPrimitive.Trigger>
);

export const DrawerPopup = ({
  'aria-describedby': ariaDescribedBy,
  backdrop = 'default',
  children,
  id,
}: DrawerPopupProps) => (
  <DrawerPrimitive.Portal>
    <DrawerPrimitive.Backdrop className={backdropVariantClassNames[backdrop]} />
    <DrawerPrimitive.Viewport className={viewportClassName}>
      <DrawerPrimitive.Popup
        {...(ariaDescribedBy === undefined
          ? {}
          : { 'aria-describedby': ariaDescribedBy })}
        className={cn(popupClassName, popupBorderClassNames[backdrop])}
        id={id}
      >
        {children}
      </DrawerPrimitive.Popup>
    </DrawerPrimitive.Viewport>
  </DrawerPrimitive.Portal>
);

export const DrawerHeader = ({
  children,
  closeLabel = 'Close',
}: DrawerHeaderProps) => (
  <header className={headerClassName}>
    {children}
    <DrawerPrimitive.Close aria-label={closeLabel} render={<IconButton />}>
      <X aria-hidden="true" />
    </DrawerPrimitive.Close>
  </header>
);

export const DrawerTitle = ({ children, id }: DrawerTitleProps) => (
  <DrawerPrimitive.Title className={titleClassName} id={id}>
    {children}
  </DrawerPrimitive.Title>
);

export const DrawerContent = ({ children, id }: DrawerContentProps) => (
  <DrawerPrimitive.Content
    render={<ScrollArea.Root className={contentRootClassName} id={id} />}
  >
    <ScrollArea.Viewport className={contentViewportClassName}>
      <ScrollArea.Content className={contentBodyClassName}>
        {children}
      </ScrollArea.Content>
    </ScrollArea.Viewport>
  </DrawerPrimitive.Content>
);

export const DrawerFooter = ({ children }: DrawerFooterProps) => (
  <footer className={footerClassName}>{children}</footer>
);

export const DrawerClose = ({
  children,
  color,
  disabled,
  fullWidth,
  id,
  size,
  title,
  variant = 'outlined',
}: DrawerCloseProps) => (
  <DrawerPrimitive.Close
    disabled={disabled}
    id={id}
    render={(props) => (
      <ButtonPrimitive
        {...props}
        className={cn(
          buttonVariants({ color, fullWidth, size, variant }),
          props.className
        )}
        disabled={disabled}
        id={id}
        title={title}
      >
        {children}
      </ButtonPrimitive>
    )}
    title={title}
  >
    {null}
  </DrawerPrimitive.Close>
);
