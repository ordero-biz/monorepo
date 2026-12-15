'use client';

import { useQuery } from '@tanstack/react-query';
import { getSurplus } from '@/lib/client/api/surpluses';
import { surplusQueryOptions } from '@/lib/query/surpluses/surplusesQueryOptions';

type UseSurplusQueryOptions = {
  enabled?: boolean;
};

export const useSurplusQuery = (
  surplusId: string | number,
  options?: UseSurplusQueryOptions
) =>
  useQuery({
    ...surplusQueryOptions(surplusId, getSurplus),
    enabled: options?.enabled ?? true,
  });
