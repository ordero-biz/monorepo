import { type CreateLossData, createLoss } from '@/lib/client/api/losses';

export const submitCreateLoss = (submitData: CreateLossData) =>
  createLoss(submitData);
