'use client';

import { useLocalization } from '@ordero/localization/react';
import type { CurrencyValueProps } from './types';

export const CurrencyValue = ({ value, currency }: CurrencyValueProps) => {
  const { formatCurrency } = useLocalization();

  return <>{formatCurrency(value, { currency })}</>;
};
