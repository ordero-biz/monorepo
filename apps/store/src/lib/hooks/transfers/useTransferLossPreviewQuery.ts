'use client';

import { useQuery } from '@tanstack/react-query';
import { previewTransferLosses } from '@/lib/client/api/transfers';
import type { TransferEntryCount } from '@/lib/domain/transfers/types';
import { transferLossPreviewQueryOptions } from '@/lib/query/transfers/transfersQueryOptions';

export const useTransferLossPreviewQuery = (
  transferId: string | number,
  entries: TransferEntryCount[]
) =>
  useQuery({
    ...transferLossPreviewQueryOptions({
      transferId,
      entries,
      fetchTransferLossPreview: previewTransferLosses,
    }),
    // The backend rejects a preview request without entries.
    enabled: entries.length > 0,
  });
