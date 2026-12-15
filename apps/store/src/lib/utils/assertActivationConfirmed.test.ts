import type { ApiResult } from '@ordero/api-types';
import { assertActivationConfirmed } from './assertActivationConfirmed';

type TestStatus = 'ACTIVE' | 'DRAFT';

type TestEntity = {
  id: number;
  name: string;
  status?: TestStatus;
};

const catchThrown = (fn: () => unknown) => {
  try {
    fn();
  } catch (error) {
    return error;
  }

  return undefined;
};

describe('assertActivationConfirmed', () => {
  it('returns the entity when the response confirms the active status', () => {
    const entity: TestEntity = { id: 1, name: 'Apparel', status: 'ACTIVE' };

    expect(
      assertActivationConfirmed({
        activeStatus: 'ACTIVE',
        entityLabel: 'category',
        result: { ok: true, data: entity },
      })
    ).toBe(entity);
  });

  it('rethrows the API error when the request fails', () => {
    const error = { status: 422, message: 'Cannot activate' };
    const result: ApiResult<TestEntity> = { ok: false, error };

    expect(
      catchThrown(() =>
        assertActivationConfirmed({
          activeStatus: 'ACTIVE',
          entityLabel: 'category',
          result,
        })
      )
    ).toBe(error);
  });

  it('throws a 409 ApiError when a 2xx response does not confirm active status', () => {
    const result: ApiResult<TestEntity> = {
      ok: true,
      data: { id: 102, name: 'Olive M', status: 'DRAFT' },
    };

    expect(
      catchThrown(() =>
        assertActivationConfirmed({
          activeStatus: 'ACTIVE',
          entityLabel: 'variant',
          result,
        })
      )
    ).toEqual({
      status: 409,
      message:
        'Activation could not be confirmed. Check the variant status and try again.',
    });
  });

  it('throws a 409 ApiError when a 2xx response has an empty body', () => {
    const result = {
      ok: true,
      data: undefined,
    } as unknown as ApiResult<TestEntity>;

    expect(
      catchThrown(() =>
        assertActivationConfirmed({
          activeStatus: 'ACTIVE',
          entityLabel: 'variant',
          result,
        })
      )
    ).toEqual({
      status: 409,
      message:
        'Activation could not be confirmed. Check the variant status and try again.',
    });
  });
});
