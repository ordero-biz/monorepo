'use client';

import { useQuery } from '@tanstack/react-query';
import { previewTransferSurpluses } from '@/lib/client/api/transfers';
import type { TransferEntryCount } from '@/lib/domain/transfers/types';
import { transferSurplusPreviewQueryOptions } from '@/lib/query/transfers/transfersQueryOptions';

export const useTransferSurplusPreviewQuery = (
  transferId: string | number,
  entries: TransferEntryCount[]
) =>
  useQuery({
    ...transferSurplusPreviewQueryOptions({
      transferId,
      entries,
      fetchTransferSurplusPreview: previewTransferSurpluses,
    }),
    // The backend rejects a preview request without entries.
    enabled: entries.length > 0,
  });
