import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { clientRoutes } from '@/lib/client/routes';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { InventoryCountsListHeader } from './InventoryCountsListHeader';

const { routerPushMock } = vi.hoisted(() => ({
  routerPushMock: vi.fn(),
}));

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  useRouter: () => ({
    push: routerPushMock,
  }),
}));

const { setup } = prepareStoreSetup({
  component: InventoryCountsListHeader,
});

describe('InventoryCountsListHeader', () => {
  beforeEach(() => {
    routerPushMock.mockClear();
  });

  it('renders the inventory counts title without a breadcrumb', () => {
    setup();

    expect(
      screen.getByRole('heading', { name: 'Inventory counts' })
    ).toBeVisible();
    expect(
      screen.queryByRole('navigation', { name: 'Breadcrumb' })
    ).not.toBeInTheDocument();
  });

  it('opens the create inventory count page', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(
      screen.getByRole('button', { name: 'Add inventory count' })
    );

    expect(routerPushMock).toHaveBeenCalledWith(clientRoutes.addInventoryCount);
  });
});
