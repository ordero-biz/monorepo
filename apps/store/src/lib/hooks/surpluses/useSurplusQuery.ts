'use client';

import { useQuery } from '@tanstack/react-query';
import { getSurplus } from '@/lib/client/api/surpluses';
import { surplusQueryOptions } from '@/lib/query/surpluses/surplusesQueryOptions';

export const useSurplusQuery = (surplusId: string | number) =>
  useQuery(surplusQueryOptions(surplusId, getSurplus));
