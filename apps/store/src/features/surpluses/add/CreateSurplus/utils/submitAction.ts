import {
  type CreateSurplusData,
  createSurplus,
} from '@/lib/client/api/surpluses';

export const submitCreateSurplus = (submitData: CreateSurplusData) =>
  createSurplus(submitData);
