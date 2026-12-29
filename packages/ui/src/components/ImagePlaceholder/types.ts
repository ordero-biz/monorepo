import type { Ref } from 'react';

export type ImagePlaceholderAutoColor =
  | 'primary'
  | 'info'
  | 'warning'
  | 'secondary'
  | 'neutral';

export type ImagePlaceholderColor =
  | ImagePlaceholderAutoColor
  | 'success'
  | 'error';

export type ImagePlaceholderSize = 'xs' | 's' | 'm' | 'l' | 'xl';

export type ImagePlaceholderProps = {
  'aria-label'?: string;
  color?: ImagePlaceholderColor;
  id?: string;
  name: string;
  ref?: Ref<HTMLSpanElement>;
  seed?: string;
  size?: ImagePlaceholderSize;
  title?: string;
};
