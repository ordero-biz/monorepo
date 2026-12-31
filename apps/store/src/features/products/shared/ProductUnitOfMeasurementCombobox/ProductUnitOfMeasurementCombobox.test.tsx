import { focusManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  getUnitOfMeasurement,
  getUnitsOfMeasurement,
  updateUnitOfMeasurement,
} from '@/lib/client/api/units-of-measurement';
import type { UnitOfMeasurement } from '@/lib/domain/units-of-measurement/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { ProductUnitOfMeasurementCombobox } from './ProductUnitOfMeasurementCombobox';
import type { ProductUnitOfMeasurementComboboxProps } from './types';

vi.mock('@/lib/client/api/units-of-measurement', async () => ({
  ...(await vi.importActual<
    typeof import('@/lib/client/api/units-of-measurement')
  >('@/lib/client/api/units-of-measurement')),
  getUnitsOfMeasurement: vi.fn(),
  getUnitOfMeasurement: vi.fn(),
  updateUnitOfMeasurement: vi.fn(),
}));

const draft: UnitOfMeasurement = {
  id: 2,
  name: 'Kilogram',
  symbol: 'kg',
  status: 'DRAFT',
  comment: 'Weight unit',
};
const active: UnitOfMeasurement = {
  id: 3,
  name: 'Piece',
  symbol: 'pc',
  status: 'ACTIVE',
};

const { setup } = prepareStoreSetup<ProductUnitOfMeasurementComboboxProps>({
  component: ProductUnitOfMeasurementCombobox,
  props: {
    label: 'Unit of measurement',
    value: null,
    onValueChange: vi.fn(),
    onBlur: vi.fn(),
  },
});

const openReview = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(
    screen.getByRole('combobox', { name: 'Unit of measurement' })
  );
  await user.click(await screen.findByRole('option', { name: /Kilogram/ }));
  return screen.findByRole('dialog', {
    name: 'Activate unit of measurement?',
  });
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getUnitsOfMeasurement)
    .mockReset()
    .mockResolvedValue({
      ok: true,
      data: {
        content: [draft, active],
        page: { number: 1, size: 100, totalPages: 1, totalElements: 2 },
      },
    });
  vi.mocked(getUnitOfMeasurement)
    .mockReset()
    .mockResolvedValue({ ok: true, data: draft });
  vi.mocked(updateUnitOfMeasurement)
    .mockReset()
    .mockResolvedValue({ ok: true, data: { ...draft, status: 'ACTIVE' } });
});

afterEach(() => focusManager.setFocused(undefined));

describe('Product unit of measurement selection', () => {
  it('keeps the warning and actions visible while initially loading unit details', async () => {
    const user = userEvent.setup();
    let finish!: (
      value: Awaited<ReturnType<typeof getUnitOfMeasurement>>
    ) => void;
    vi.mocked(getUnitOfMeasurement).mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        })
    );
    const { onValueChange } = setup();
    const dialog = await openReview(user);
    await waitFor(() =>
      expect(
        within(dialog).getByRole('region', {
          name: 'Unit of measurement details',
        })
      ).toHaveAttribute('aria-busy', 'true')
    );
    expect(within(dialog).getByRole('status')).toHaveTextContent(
      'Loading unit of measurement details'
    );
    expect(
      within(dialog).getByText(/You won’t be able to edit its name afterward/)
    ).toBeVisible();
    expect(
      within(dialog).getByRole('button', { name: 'Cancel' })
    ).toBeEnabled();
    expect(
      within(dialog).getByRole('button', { name: 'Activate and select' })
    ).toBeDisabled();
    expect(onValueChange).not.toHaveBeenCalled();
    await act(async () => finish({ ok: true, data: draft }));
    await waitFor(() =>
      expect(
        within(dialog).getByRole('region', {
          name: 'Unit of measurement details',
        })
      ).toHaveAttribute('aria-busy', 'false')
    );
    expect(within(dialog).getByText('Kilogram (kg)')).toBeVisible();
    expect(
      within(dialog).getByRole('button', { name: 'Activate and select' })
    ).toBeEnabled();
    expect(within(dialog).queryByRole('status')).not.toBeInTheDocument();
  });

  it.each([
    'mouse',
    'keyboard',
  ] as const)('suppresses review blur for %s selection and resumes normal blur after cancel', async (interaction) => {
    const user = userEvent.setup();
    const { onBlur, onValueChange } = setup();
    const input = screen.getByRole('combobox', {
      name: 'Unit of measurement',
    });
    await user.click(input);
    const option = await screen.findByRole('option', { name: /Kilogram/ });
    if (interaction === 'mouse') await user.click(option);
    else await user.keyboard('{ArrowDown}{Enter}');
    const dialog = await screen.findByRole('dialog', {
      name: 'Activate unit of measurement?',
    });
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: 'Activate and select' })
      ).toBeEnabled()
    );
    expect(onBlur).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(input).toHaveFocus());
    expect(onBlur).not.toHaveBeenCalled();
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('selects active units directly', async () => {
    const user = userEvent.setup();
    const { onValueChange } = setup();
    await user.click(
      screen.getByRole('combobox', { name: 'Unit of measurement' })
    );
    await user.click(await screen.findByRole('option', { name: 'Piece (pc)' }));
    expect(onValueChange).toHaveBeenCalledWith({
      id: 3,
      name: 'Piece',
      symbol: 'pc',
      status: 'ACTIVE',
    });
    expect(getUnitOfMeasurement).not.toHaveBeenCalled();
    expect(updateUnitOfMeasurement).not.toHaveBeenCalled();
  });

  it('explains drafts, reviews fresh details, and preserves the previous selection on cancel', async () => {
    const user = userEvent.setup();
    const { onValueChange, onBlur } = setup({ value: active });
    const dialog = await openReview(user);
    expect(await within(dialog).findByText('Kilogram (kg)')).toBeVisible();
    expect(
      within(dialog).getByText(/You won’t be able to edit its name afterward/)
    ).toBeVisible();
    expect(
      within(dialog).getByText(/even if you discard your changes/)
    ).toBeVisible();
    expect(
      within(dialog).getByText(/Symbol and comment remain editable/)
    ).toBeVisible();
    expect(
      within(dialog).getByRole('link', {
        name: /^View unit of measurement details\s*\(opens in a new tab\)$/,
      })
    ).toHaveAttribute('href', '/warehouse/units-of-measurement/2');
    expect(getUnitOfMeasurement).toHaveBeenCalledWith(2);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onBlur).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    );
    expect(
      screen.getByRole('combobox', { name: 'Unit of measurement' })
    ).toHaveValue('Piece (pc)');
    await waitFor(() =>
      expect(
        screen.getByRole('combobox', { name: 'Unit of measurement' })
      ).toHaveFocus()
    );
    expect(updateUnitOfMeasurement).not.toHaveBeenCalled();
  });

  it('activates only on confirmation and selects the returned unit', async () => {
    const user = userEvent.setup();
    const { onValueChange } = setup();
    const dialog = await openReview(user);
    const button = within(dialog).getByRole('button', {
      name: 'Activate and select',
    });
    await waitFor(() => expect(button).toBeEnabled());
    expect(updateUnitOfMeasurement).not.toHaveBeenCalled();
    await user.click(button);
    await waitFor(() =>
      expect(onValueChange).toHaveBeenCalledWith({
        id: 2,
        name: 'Kilogram',
        symbol: 'kg',
        status: 'ACTIVE',
      })
    );
    expect(updateUnitOfMeasurement).toHaveBeenCalledWith({
      unitOfMeasurementId: 2,
      status: 'ACTIVE',
    });
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    );
  });

  it('keeps the review open and selection unchanged when activation fails, then permits retry', async () => {
    const user = userEvent.setup();
    vi.mocked(updateUnitOfMeasurement).mockResolvedValueOnce({
      ok: false,
      error: { status: 403, message: 'You cannot activate this unit.' },
    });
    const { onValueChange } = setup();
    const dialog = await openReview(user);
    const button = within(dialog).getByRole('button', {
      name: 'Activate and select',
    });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
    expect(
      await within(screen.getByLabelText('Notifications')).findByText(
        'You cannot activate this unit.'
      )
    ).toBeVisible();
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(button);
    await waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(1));
  });

  it('blocks confirmation after a failed details request and offers retry', async () => {
    const user = userEvent.setup();
    vi.mocked(getUnitOfMeasurement).mockResolvedValueOnce({
      ok: false,
      error: { status: 404, message: 'Unit not found.' },
    });
    const { onValueChange } = setup();
    const dialog = await openReview(user);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Unit not found.'
    );
    expect(
      within(dialog).getByRole('button', { name: 'Activate and select' })
    ).toBeDisabled();
    await user.click(within(dialog).getByRole('button', { name: 'Try again' }));
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: 'Activate and select' })
      ).toBeEnabled()
    );
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('offers selection without a write when the latest details are already active', async () => {
    const user = userEvent.setup();
    vi.mocked(getUnitOfMeasurement).mockResolvedValue({
      ok: true,
      data: { ...draft, status: 'ACTIVE' },
    });
    const { onValueChange } = setup();
    await user.click(
      screen.getByRole('combobox', { name: 'Unit of measurement' })
    );
    await user.click(await screen.findByRole('option', { name: /Kilogram/ }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Select unit of measurement',
    });
    await user.click(
      within(dialog).getByRole('button', { name: 'Select unit' })
    );
    expect(onValueChange).toHaveBeenCalledWith({
      id: 2,
      name: 'Kilogram',
      symbol: 'kg',
      status: 'ACTIVE',
    });
    expect(updateUnitOfMeasurement).not.toHaveBeenCalled();
  });

  it('explains and disables confirmation when the latest status is unsupported', async () => {
    const user = userEvent.setup();
    vi.mocked(getUnitOfMeasurement).mockResolvedValue({
      ok: true,
      data: {
        ...draft,
        status: 'ARCHIVED' as UnitOfMeasurement['status'],
      },
    });
    const { onValueChange } = setup();
    const dialog = await openReview(user);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'This unit of measurement cannot be activated or selected here.'
    );
    expect(
      within(dialog).getByRole('button', { name: 'Activate and select' })
    ).toBeDisabled();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('prevents duplicate confirmation and closing during activation', async () => {
    const user = userEvent.setup();
    let finish!: (
      value: Awaited<ReturnType<typeof updateUnitOfMeasurement>>
    ) => void;
    vi.mocked(updateUnitOfMeasurement).mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        })
    );
    const { onValueChange } = setup();
    const dialog = await openReview(user);
    const button = within(dialog).getByRole('button', {
      name: 'Activate and select',
    });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
    expect(
      within(dialog).getByRole('button', { name: 'Activating...' })
    ).toBeDisabled();
    expect(
      within(dialog).getByRole('button', { name: 'Cancel' })
    ).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(dialog).toBeVisible();
    expect(onValueChange).not.toHaveBeenCalled();
    await act(async () =>
      finish({ ok: true, data: { ...draft, status: 'ACTIVE' } })
    );
    await waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(1));
  });

  it('refreshes after activation elsewhere and selects only on explicit confirmation', async () => {
    const user = userEvent.setup();
    const { onValueChange } = setup();
    const dialog = await openReview(user);
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: 'Activate and select' })
      ).toBeEnabled()
    );
    let finish!: (
      value: Awaited<ReturnType<typeof getUnitOfMeasurement>>
    ) => void;
    vi.mocked(getUnitOfMeasurement).mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        })
    );
    act(() => focusManager.setFocused(false));
    await act(async () => focusManager.setFocused(true));
    await waitFor(() =>
      expect(
        within(dialog).getByRole('region', {
          name: 'Unit of measurement details',
        })
      ).toHaveAttribute('aria-busy', 'true')
    );
    expect(within(dialog).getByText('Kilogram (kg)')).toBeVisible();
    expect(
      within(dialog).getByRole('button', { name: 'Activate and select' })
    ).toBeDisabled();
    await act(async () =>
      finish({ ok: true, data: { ...draft, status: 'ACTIVE' } })
    );
    const select = await within(dialog).findByRole('button', {
      name: 'Select unit',
    });
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(select);
    expect(onValueChange).toHaveBeenCalledWith({
      id: 2,
      name: 'Kilogram',
      symbol: 'kg',
      status: 'ACTIVE',
    });
    expect(updateUnitOfMeasurement).not.toHaveBeenCalled();
  });

  it('does not select a unit if the activation response does not confirm active status', async () => {
    const user = userEvent.setup();
    vi.mocked(updateUnitOfMeasurement).mockResolvedValue({
      ok: true,
      data: draft,
    });
    const { onValueChange } = setup();
    const dialog = await openReview(user);
    const button = within(dialog).getByRole('button', {
      name: 'Activate and select',
    });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
    expect(
      await within(screen.getByLabelText('Notifications')).findByText(
        'Activation could not be confirmed',
        { exact: false }
      )
    ).toBeVisible();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('refreshes cached dropdown options after activating a unit', async () => {
    const user = userEvent.setup();
    setup();
    const dialog = await openReview(user);
    const button = within(dialog).getByRole('button', {
      name: 'Activate and select',
    });
    await waitFor(() => expect(button).toBeEnabled());
    vi.mocked(getUnitsOfMeasurement).mockResolvedValue({
      ok: true,
      data: {
        content: [{ ...draft, status: 'ACTIVE' }, active],
        page: { number: 1, size: 100, totalPages: 1, totalElements: 2 },
      },
    });
    await user.click(button);
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    );
    await user.click(
      screen.getByRole('combobox', { name: 'Unit of measurement' })
    );
    expect(
      await screen.findByRole('option', { name: 'Kilogram (kg)' })
    ).toBeVisible();
  });
});
