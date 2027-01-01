import { act, renderHook, waitFor } from '@testing-library/react';
import { deleteSurplus } from '@/lib/client/api/surpluses';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import { useDeleteSurplus } from './useDeleteSurplus';

const { addToastMock } = vi.hoisted(() => ({
  addToastMock: vi.fn(),
}));

vi.mock('@ordero/ui', async () => ({
  ...(await vi.importActual<typeof import('@ordero/ui')>('@ordero/ui')),
  useToastManager: () => ({
    add: addToastMock,
  }),
}));

vi.mock('@/lib/client/api/surpluses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/surpluses')>(
    '@/lib/client/api/surpluses'
  )),
  deleteSurplus: vi.fn(),
}));

const deleteSurplusMock = vi.mocked(deleteSurplus);

const setupDeleteSurplusHook = () => {
  const onDeleted = vi.fn();
  const TestQueryProvider = createTestQueryProvider(createTestQueryClient());
  const { result } = renderHook(
    () =>
      useDeleteSurplus({
        surplusId: 5,
        onDeleted,
      }),
    {
      wrapper: TestQueryProvider,
    }
  );

  return {
    result,
    onDeleted,
  };
};

describe('useDeleteSurplus', () => {
  beforeEach(() => {
    addToastMock.mockClear();
    deleteSurplusMock.mockReset();
  });

  it('deletes the surplus and runs success cleanup', async () => {
    deleteSurplusMock.mockResolvedValue({ ok: true, data: undefined });
    const { onDeleted, result } = setupDeleteSurplusHook();

    expect(result.current.isDeleting).toBe(false);

    act(() => {
      result.current.handleDelete();
    });

    await waitFor(() => expect(deleteSurplusMock).toHaveBeenCalledWith(5));
    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(addToastMock).toHaveBeenCalledWith({
      description: 'Surplus was deleted.',
      type: 'success',
    });
    expect(result.current.isDeleting).toBe(false);
  });

  it('shows a toast and skips success cleanup when delete fails', async () => {
    deleteSurplusMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Surplus delete failed',
      },
    });
    const { onDeleted, result } = setupDeleteSurplusHook();

    act(() => {
      result.current.handleDelete();
    });

    await waitFor(() =>
      expect(addToastMock).toHaveBeenCalledWith({
        description: 'Surplus delete failed',
        type: 'error',
      })
    );
    expect(onDeleted).not.toHaveBeenCalled();
    expect(result.current.isDeleting).toBe(false);
  });

  it('maps known RFC 9457 error codes to user-friendly messages when delete fails', async () => {
    deleteSurplusMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Raw backend message',
        code: 'DATA_INTEGRITY_VIOLATION',
      },
    });
    const { onDeleted, result } = setupDeleteSurplusHook();

    act(() => {
      result.current.handleDelete();
    });

    await waitFor(() =>
      expect(addToastMock).toHaveBeenCalledWith({
        description:
          'The submitted values violate a data constraint. Please review your input and try again.',
        type: 'error',
      })
    );
    expect(onDeleted).not.toHaveBeenCalled();
    expect(result.current.isDeleting).toBe(false);
  });
});
