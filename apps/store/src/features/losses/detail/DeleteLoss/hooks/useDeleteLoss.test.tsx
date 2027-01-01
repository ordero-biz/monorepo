import { act, renderHook, waitFor } from '@testing-library/react';
import { deleteLoss } from '@/lib/client/api/losses';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import { useDeleteLoss } from './useDeleteLoss';

const { addToastMock } = vi.hoisted(() => ({
  addToastMock: vi.fn(),
}));

vi.mock('@ordero/ui', async () => ({
  ...(await vi.importActual<typeof import('@ordero/ui')>('@ordero/ui')),
  useToastManager: () => ({
    add: addToastMock,
  }),
}));

vi.mock('@/lib/client/api/losses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/losses')>(
    '@/lib/client/api/losses'
  )),
  deleteLoss: vi.fn(),
}));

const deleteLossMock = vi.mocked(deleteLoss);

const setupDeleteLossHook = () => {
  const onDeleted = vi.fn();
  const TestQueryProvider = createTestQueryProvider(createTestQueryClient());
  const { result } = renderHook(
    () =>
      useDeleteLoss({
        lossId: 5,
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

describe('useDeleteLoss', () => {
  beforeEach(() => {
    addToastMock.mockClear();
    deleteLossMock.mockReset();
  });

  it('deletes the loss and runs success cleanup', async () => {
    deleteLossMock.mockResolvedValue({ ok: true, data: undefined });
    const { onDeleted, result } = setupDeleteLossHook();

    expect(result.current.isDeleting).toBe(false);

    act(() => {
      result.current.handleDelete();
    });

    await waitFor(() => expect(deleteLossMock).toHaveBeenCalledWith(5));
    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(addToastMock).toHaveBeenCalledWith({
      description: 'Loss was deleted.',
      type: 'success',
    });
    expect(result.current.isDeleting).toBe(false);
  });

  it('shows a toast and skips success cleanup when delete fails', async () => {
    deleteLossMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Loss delete failed',
      },
    });
    const { onDeleted, result } = setupDeleteLossHook();

    act(() => {
      result.current.handleDelete();
    });

    await waitFor(() =>
      expect(addToastMock).toHaveBeenCalledWith({
        description: 'Loss delete failed',
        type: 'error',
      })
    );
    expect(onDeleted).not.toHaveBeenCalled();
    expect(result.current.isDeleting).toBe(false);
  });

  it('maps known RFC 9457 error codes via getApiErrorMessage when delete fails', async () => {
    deleteLossMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Raw backend message',
        code: 'DATA_INTEGRITY_VIOLATION',
      },
    });
    const { onDeleted, result } = setupDeleteLossHook();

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
