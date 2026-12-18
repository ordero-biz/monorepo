import type { TransferDetails } from '@/lib/domain/transfers/types';

export type TransferValueProps = {
  label: string;
  value: TransferDetails['totalPrice'];
};
