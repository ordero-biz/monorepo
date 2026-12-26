import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { ProductsListHeader } from './ProductsListHeader';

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
  component: ProductsListHeader,
});

describe('ProductsListHeader', () => {
  beforeEach(() => {
    routerPushMock.mockClear();
  });

  it('opens product creation from the Add product button', async () => {
    const user = userEvent.setup();

    setup();

    expect(screen.getByRole('heading', { name: 'Products' })).toBeVisible();
    expect(
      screen.queryByRole('navigation', { name: 'Breadcrumb' })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole('button', {
        name: /^(Single product|Multiple products)$/,
      })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add product' }));

    expect(routerPushMock).toHaveBeenCalledWith('/products/add');
  });
});
