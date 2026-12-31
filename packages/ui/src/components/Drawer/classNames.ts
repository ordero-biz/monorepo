const transitionClassName =
  'duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none';

export const backdropClassName = `fixed inset-0 z-50 min-h-dvh bg-[var(--backdrop)] transition-opacity data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 supports-[-webkit-touch-callout:none]:absolute ${transitionClassName}`;

export const backdropVariantClassNames = {
  default: backdropClassName,
  'mobile-only': `${backdropClassName} sm:bg-transparent`,
  none: `fixed inset-0 z-50 min-h-dvh bg-transparent supports-[-webkit-touch-callout:none]:absolute`,
} as const;

export const popupBorderClassNames = {
  default: '',
  'mobile-only': 'sm:border-l sm:border-border',
  none: 'border-l border-border',
} as const;

export const viewportClassName = 'fixed inset-0 z-50';

// On narrow screens part of the page stays visible to show the panel is on top.
export const popupClassName = `absolute inset-y-0 right-0 flex h-dvh w-80 max-w-[calc(100%-var(--space-6))] flex-col bg-popover text-popover-foreground shadow-lg outline-none [transform:translateX(var(--drawer-swipe-movement-x,0px))] transition-transform data-[ending-style]:[transform:translateX(100%)] data-[starting-style]:[transform:translateX(100%)] data-[swiping]:transition-none ${transitionClassName}`;

export const headerClassName =
  'flex shrink-0 items-center gap-[var(--space-1)] border-b border-dashed border-border py-[var(--space-2)] pr-[var(--space-1)] pl-[var(--space-2-5)]';

export const titleClassName =
  'flex-1 text-[length:var(--h6-size-desktop)] leading-[var(--h6-line-height-desktop)] font-[var(--h6-weight)] [font-family:var(--h6-family)]';

export const contentRootClassName =
  'relative flex min-h-0 flex-auto overflow-hidden has-[>_:first-child:focus-visible]:outline-2 has-[>_:first-child:focus-visible]:outline-offset-0 has-[>_:first-child:focus-visible]:outline-ring';

export const contentViewportClassName =
  'flex-auto min-h-0 overflow-y-auto overscroll-contain outline-none';

export const contentBodyClassName =
  'flex flex-col gap-[var(--space-3)] p-[var(--space-2-5)]';

export const footerClassName =
  'flex shrink-0 flex-col gap-[var(--space-1)] border-t border-dashed border-border p-[var(--space-2-5)]';
