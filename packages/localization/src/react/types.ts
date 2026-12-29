import type { ReactNode } from 'react';
import type { LocalizationOptions } from '../types';

export type LocalizationProviderProps = LocalizationOptions & {
  children: ReactNode;
};
