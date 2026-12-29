import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  deleteAttributes,
  getAttribute,
  updateAttribute,
} from '@/lib/client/api/attributes';
import { clientRoutes, getAttributeDetailRoute } from '@/lib/client/routes';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { AttributeDetailHeader } from './AttributeDetailHeader';

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
}));

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  useRouter: () => ({
    replace: mocks.replace,
  }),
}));

vi.mock('@/lib/client/api/attributes', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/attributes')>(
    '@/lib/client/api/attributes'
  )),
  deleteAttributes: vi.fn(),
  getAttribute: vi.fn(),
  updateAttribute: vi.fn(),
}));

const deleteAttributesMock = vi.mocked(deleteAttributes);
const getAttributeMock = vi.mocked(getAttribute);
const updateAttributeMock = vi.mocked(updateAttribute);

const { setup } = prepareStoreSetup({
  component: AttributeDetailHeader,
  props: {
    attributeId: '7',
  },
});

describe('AttributeDetailHeader', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  beforeEach(() => {
    deleteAttributesMock.mockReset();
    getAttributeMock.mockReset();
    mocks.replace.mockReset();
    updateAttributeMock.mockReset();
  });

  it('loads the attribute', async () => {
    getAttributeMock.mockReturnValue(new Promise(() => {}));

    setup();

    expect(screen.getByText('Loading Attribute...')).toBeVisible();
    await waitFor(() => expect(getAttributeMock).toHaveBeenCalledWith('7'));
  });

  it('renders the attribute name and its actions', async () => {
    getAttributeMock.mockResolvedValue({
      ok: true,
      data: {
        id: 7,
        name: 'Color',
        sortOrder: 10,
        status: 'DRAFT' as const,
        createdAt: '2026-06-24T20:07:32.467Z',
      },
    });

    setup();

    expect(await screen.findByRole('heading', { name: 'Color' })).toBeVisible();
    const breadcrumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(
      within(breadcrumbs).getByRole('link', { name: 'Attributes' })
    ).toHaveAttribute('href', clientRoutes.attributes);
    expect(within(breadcrumbs).getByText('Color')).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(screen.getByText('Draft')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Activate' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Add value' })).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Actions for Color' })
    ).toBeVisible();
  });

  it('opens the activate dialog for draft attributes', async () => {
    getAttributeMock.mockResolvedValue({
      ok: true,
      data: {
        id: 7,
        name: 'Color',
        sortOrder: 10,
        status: 'DRAFT' as const,
        createdAt: '2026-06-24T20:07:32.467Z',
      },
    });
    const user = userEvent.setup();

    setup();

    await user.click(await screen.findByRole('button', { name: 'Activate' }));

    expect(
      screen.getByRole('dialog', { name: 'Activate attribute' })
    ).toBeVisible();
  });

  it('refreshes the attribute once after activation', async () => {
    const draftAttribute = {
      id: 7,
      name: 'Color',
      sortOrder: 10,
      status: 'DRAFT' as const,
      createdAt: '2026-06-24T20:07:32.467Z',
    };
    getAttributeMock
      .mockResolvedValueOnce({
        ok: true,
        data: draftAttribute,
      })
      .mockResolvedValue({
        ok: true,
        data: {
          ...draftAttribute,
          status: 'ACTIVE',
        },
      });
    updateAttributeMock.mockResolvedValue({
      ok: true,
      data: {
        ...draftAttribute,
        status: 'ACTIVE',
      },
    });
    const user = userEvent.setup();

    setup();

    await user.click(await screen.findByRole('button', { name: 'Activate' }));
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Activate attribute' })
      ).getByRole('button', { name: 'Activate' })
    );

    expect(updateAttributeMock).toHaveBeenCalledWith({
      attributeId: 7,
      status: 'ACTIVE',
    });
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Activate' })
      ).not.toBeInTheDocument()
    );
    expect(screen.getByText('Active')).toBeVisible();
    expect(getAttributeMock).toHaveBeenCalledTimes(2);
  });

  it('opens the delete dialog from the actions menu', async () => {
    getAttributeMock.mockResolvedValue({
      ok: true,
      data: {
        id: 7,
        name: 'Color',
        sortOrder: 10,
        status: 'DRAFT' as const,
        createdAt: '2026-06-24T20:07:32.467Z',
      },
    });
    const user = userEvent.setup();

    setup();

    await user.click(
      await screen.findByRole('button', { name: 'Actions for Color' })
    );
    expect(
      await screen.findByRole('menuitem', { name: 'Edit attribute name' })
    ).toBeVisible();
    await user.click(
      await screen.findByRole('menuitem', { name: 'Delete attribute' })
    );

    expect(
      screen.getByRole('dialog', { name: 'Delete attribute' })
    ).toBeVisible();
  });

  it('deletes the attribute and replaces its history entry with the attributes list', async () => {
    window.history.replaceState(null, '', getAttributeDetailRoute(7));
    getAttributeMock.mockResolvedValue({
      ok: true,
      data: {
        id: 7,
        name: 'Color',
        sortOrder: 10,
        status: 'DRAFT' as const,
        createdAt: '2026-06-24T20:07:32.467Z',
      },
    });
    deleteAttributesMock.mockResolvedValue({
      ok: true,
      data: undefined,
    });
    const user = userEvent.setup();

    setup();

    await user.click(
      await screen.findByRole('button', { name: 'Actions for Color' })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Delete attribute' })
    );
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Delete attribute' })
      ).getByRole('button', { name: 'Delete' })
    );

    expect(deleteAttributesMock).toHaveBeenCalledWith({
      attributeIds: [7],
    });
    await waitFor(() =>
      expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
        clientRoutes.attributes
      )
    );
  });

  it('hides the edit action for active attributes', async () => {
    getAttributeMock.mockResolvedValue({
      ok: true,
      data: {
        id: 7,
        name: 'Color',
        sortOrder: 10,
        status: 'ACTIVE',
        createdAt: '2026-06-24T20:07:32.467Z',
      },
    });
    const user = userEvent.setup();

    setup();

    await user.click(
      await screen.findByRole('button', { name: 'Actions for Color' })
    );

    expect(screen.getByText('Active')).toBeVisible();
    expect(
      screen.queryByRole('menuitem', { name: 'Edit attribute name' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Activate' })
    ).not.toBeInTheDocument();
    expect(
      await screen.findByRole('menuitem', { name: 'Delete attribute' })
    ).toBeVisible();
  });

  it('opens the add values dialog from the main action', async () => {
    getAttributeMock.mockResolvedValue({
      ok: true,
      data: {
        id: 7,
        name: 'Color',
        sortOrder: 10,
        status: 'DRAFT' as const,
        createdAt: '2026-06-24T20:07:32.467Z',
      },
    });
    const user = userEvent.setup();

    setup();

    await user.click(await screen.findByRole('button', { name: 'Add value' }));

    expect(
      screen.getByRole('dialog', { name: 'Add attribute values' })
    ).toBeVisible();
  });

  it('refreshes the header after updating the attribute name', async () => {
    getAttributeMock
      .mockResolvedValueOnce({
        ok: true,
        data: {
          id: 7,
          name: 'Color',
          sortOrder: 10,
          status: 'DRAFT' as const,
          createdAt: '2026-06-24T20:07:32.467Z',
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          id: 7,
          name: 'Material',
          sortOrder: 10,
          status: 'DRAFT' as const,
          createdAt: '2026-06-25T18:13:29.608Z',
        },
      });
    updateAttributeMock.mockResolvedValue({
      ok: true,
      data: {
        id: 7,
        name: 'Material',
        sortOrder: 10,
        status: 'DRAFT' as const,
        createdAt: '2026-06-25T18:13:29.608Z',
      },
    });
    const user = userEvent.setup();

    setup();

    expect(await screen.findByRole('heading', { name: 'Color' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Actions for Color' }));
    await user.click(
      await screen.findByRole('menuitem', { name: 'Edit attribute name' })
    );

    const nameField = screen.getByRole('textbox', {
      name: 'Attribute name',
    });

    await user.clear(nameField);
    await user.type(nameField, 'Material');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(updateAttributeMock).toHaveBeenCalledWith({
      attributeId: 7,
      name: 'Material',
    });
    expect(
      await screen.findByRole('heading', { name: 'Material' })
    ).toBeVisible();
    expect(getAttributeMock).toHaveBeenCalledTimes(2);
  });

  it('shows an error and retries loading the attribute', async () => {
    getAttributeMock
      .mockResolvedValueOnce({
        ok: false,
        error: {
          status: 500,
          message: 'Could not load attribute.',
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          id: 7,
          name: 'Color',
          sortOrder: 10,
          status: 'DRAFT' as const,
          createdAt: '2026-06-24T20:07:32.467Z',
        },
      });
    const user = userEvent.setup();

    setup();

    expect(
      await screen.findByText("We couldn't load this attribute right now.")
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByRole('heading', { name: 'Color' })).toBeVisible();
    expect(getAttributeMock).toHaveBeenCalledTimes(2);
  });
});
