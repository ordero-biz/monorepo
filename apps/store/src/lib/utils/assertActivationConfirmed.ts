import type { ApiError, ApiResult } from '@ordero/api-types';

type EntityWithStatus = {
  status?: string;
};

type AssertActivationConfirmedArgs<TData extends EntityWithStatus> = {
  activeStatus: NonNullable<TData['status']>;
  entityLabel: string;
  result: ApiResult<TData>;
};

export const assertActivationConfirmed = <TData extends EntityWithStatus>({
  activeStatus,
  entityLabel,
  result,
}: AssertActivationConfirmedArgs<TData>): TData => {
  if (!result.ok) {
    throw result.error;
  }

  if (result.data?.status !== activeStatus) {
    throw {
      status: 409,
      message: `Activation could not be confirmed. Check the ${entityLabel} status and try again.`,
    } satisfies ApiError;
  }

  return result.data;
};
