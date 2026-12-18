import { updateSurplus } from '@/lib/client/api/surpluses';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { submitUpdateSurplus } from './submitAction';

vi.mock('@/lib/client/api/surpluses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/surpluses')>(
    '@/lib/client/api/surpluses'
  )),
  updateSurplus: vi.fn(),
}));

const updateSurplusMock = vi.mocked(updateSurplus);

const initialSurplus: SurplusDetails = {
  completedAt: null,
  completedBy: null,
  createdAt: '2026-10-28T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-28T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouseTransfer: null,
  type: 'MANUAL',
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  status: SURPLUS_STATUS.DRAFT,
  surplusNumber: 'SUR-001',
  comment: 'Found during stocktake',

  totalPrice: 560,
  version: 2,
  surplusEntries: [
    {
      id: 17,
      productVariant: {
        barcode: '',
        id: 11,
        name: 'Jasmine Rice 5kg',
        sku: 'RICE-5KG',
      },
      unitOfMeasurement: {
        id: 2,
        name: 'Bag',
        status: 'ACTIVE',
        symbol: 'bag',
      },
      quantity: 20,
      unitCost: 28,
      comment: 'New batch',
    },
  ],
};

describe('submitUpdateSurplus', () => {
  beforeEach(() => {
    updateSurplusMock.mockReset();
  });

  it('saves pending edits and finalizes in one versioned request', async () => {
    const updatedSurplus = {
      ...initialSurplus,
      status: SURPLUS_STATUS.COMPLETED,
      comment: null,
      version: 3,
    };
    updateSurplusMock.mockResolvedValue({ ok: true, data: updatedSurplus });

    const result = await submitUpdateSurplus({
      surplusId: 9,
      expectedVersion: 2,
      submitData: { comment: null, status: SURPLUS_STATUS.COMPLETED },
    });

    expect(updateSurplusMock).toHaveBeenCalledExactlyOnceWith({
      surplusId: 9,
      expectedVersion: 2,
      comment: null,
      status: SURPLUS_STATUS.COMPLETED,
    });
    expect(result).toEqual({ ok: true, data: updatedSurplus });
  });

  it('preserves backend version and field errors on update failure', async () => {
    const error = {
      status: 409,
      message: 'Surplus was changed by another user.',
      fieldErrors: { expectedVersion: 'Version conflict' },
    };
    updateSurplusMock.mockResolvedValue({ ok: false, error });

    const result = await submitUpdateSurplus({
      surplusId: 9,
      expectedVersion: 2,
      submitData: { status: SURPLUS_STATUS.COMPLETED },
    });

    expect(result).toEqual({ ok: false, error });
  });
});
