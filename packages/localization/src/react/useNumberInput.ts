'use client';

import { useMemo } from 'react';
import type { NumberInputOptions } from '../types';
import { useLocalization } from './LocalizationProvider';

export const useNumberInput = ({
  allowNegative = false,
  maxFractionDigits,
}: NumberInputOptions = {}) => {
  const localization = useLocalization();
  return useMemo(
    () => localization.createNumberInput({ allowNegative, maxFractionDigits }),
    [localization, allowNegative, maxFractionDigits]
  );
};
