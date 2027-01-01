import { createLoss } from '@/lib/client/api/losses';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { submitCreateLoss } from './submitAction';

vi.mock('@/lib/client/api/losses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/losses')>(
    '@/lib/client/api/losses'
  )),
  createLoss: vi.fn(),
}));

const createLossMock = vi.mocked(createLoss);

const createdLoss: LossDetails = {
  completedAt: null,
  completedBy: null,
  createdAt: '2026-12-05T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-05T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  status: LOSS_STATUS.DRAFT,
  lossNumber: 'LOS-001',
  warehouseTransfer: null,
  type: 'MANUAL',
  comment: null,

  totalPrice: 0,
  version: 0,
  lossEntries: [],
};

describe('submitCreateLoss', () => {
  beforeEach(() => {
    createLossMock.mockReset();
  });

  it('submits prepared create data and returns the saved result', async () => {
    createLossMock.mockResolvedValue({ ok: true, data: createdLoss });
    const result = await submitCreateLoss({
      warehouseId: 4,
      lossNumber: 'LOS-001',
      lossEntries: [],
      status: LOSS_STATUS.DRAFT,
    });

    expect(createLossMock).toHaveBeenCalledExactlyOnceWith({
      warehouseId: 4,
      lossNumber: 'LOS-001',
      lossEntries: [],
      status: LOSS_STATUS.DRAFT,
    });
    expect(result).toEqual({ ok: true, data: createdLoss });
  });

  it('preserves backend RFC 9457 errors on create failure', async () => {
    const error = {
      status: 400,
      message: 'Bad Request',
      code: 'VALIDATION_ERROR',
      details: {
        lossNumber: { code: 'INVENTORY_LOSS_NUMBER_MUST_NOT_BE_BLANK' },
      },
    };
    createLossMock.mockResolvedValue({ ok: false, error });

    const result = await submitCreateLoss({
      warehouseId: 4,
      lossNumber: 'LOS-001',
      status: LOSS_STATUS.DRAFT,
    });

    expect(result).toEqual({ ok: false, error });
  });
});
