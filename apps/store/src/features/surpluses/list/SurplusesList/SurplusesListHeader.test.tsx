import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { clientRoutes } from '@/lib/client/routes';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { SurplusesListHeader } from './SurplusesListHeader';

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
  component: SurplusesListHeader,
});

describe('SurplusesListHeader', () => {
  beforeEach(() => {
    routerPushMock.mockClear();
  });

  it('renders the surpluses title without a breadcrumb', () => {
    setup();

    expect(screen.getByRole('heading', { name: 'Surpluses' })).toBeVisible();
    expect(
      screen.queryByRole('navigation', { name: 'Breadcrumb' })
    ).not.toBeInTheDocument();
  });

  it('opens the create surplus page', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Add surplus' }));

    expect(routerPushMock).toHaveBeenCalledWith(clientRoutes.addSurplus);
  });
});
