'use client';

import { useQuery } from '@tanstack/react-query';
import { getLoss } from '@/lib/client/api/losses';
import { lossQueryOptions } from '@/lib/query/losses/lossesQueryOptions';

export const useLossQuery = (lossId: string | number) =>
  useQuery(lossQueryOptions(lossId, getLoss));
