import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { clientRoutes } from '@/lib/client/routes';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { LossesListHeader } from './LossesListHeader';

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
  component: LossesListHeader,
});

describe('LossesListHeader', () => {
  beforeEach(() => {
    routerPushMock.mockClear();
  });

  it('renders the losses title and breadcrumb', () => {
    setup();

    expect(screen.getByRole('heading', { name: 'Losses list' })).toBeVisible();
    expect(
      within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByText(
        'Losses'
      )
    ).toHaveAttribute('aria-current', 'page');
  });

  it('opens the create loss page', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Add loss' }));

    expect(routerPushMock).toHaveBeenCalledWith(clientRoutes.addLoss);
  });
});
