import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  getAttribute,
  getAttributesDropdown,
  getAttributeValues,
  updateAttribute,
  updateAttributeValue,
} from '@/lib/client/api/attributes';
import type { AttributeDropdown } from '@/lib/domain/attributes/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { EditProductVariantAttributesDialog } from './EditProductVariantAttributesDialog';
import type { EditProductVariantAttributesDialogProps } from './types';

vi.mock('@/lib/client/api/attributes', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/attributes')>(
    '@/lib/client/api/attributes'
  )),
  getAttributesDropdown: vi.fn(),
  getAttribute: vi.fn(),
  getAttributeValues: vi.fn(),
  updateAttribute: vi.fn(),
  updateAttributeValue: vi.fn(),
}));

const colorAttribute: AttributeDropdown = {
  id: 1,
  name: 'Color',
  sortOrder: 0,
  status: 'ACTIVE',
  createdAt: '2026-09-04T12:00:00.000Z',
  attributeValues: [
    {
      id: 11,
      name: 'Blue',
      sortOrder: 0,
      status: 'ACTIVE',
      createdAt: '2026-09-04T12:00:00.000Z',
    },
    {
      id: 12,
      name: 'Red',
      sortOrder: 1,
      status: 'ACTIVE',
      createdAt: '2026-09-04T12:00:00.000Z',
    },
  ],
};

const materialAttribute: AttributeDropdown = {
  id: 2,
  name: 'Material',
  sortOrder: 1,
  status: 'ACTIVE',
  createdAt: '2026-09-04T12:00:00.000Z',
  attributeValues: [
    {
      id: 21,
      name: 'Cotton',
      sortOrder: 0,
      status: 'ACTIVE',
      createdAt: '2026-09-04T12:00:00.000Z',
    },
  ],
};

const { setup } = prepareStoreSetup<EditProductVariantAttributesDialogProps>({
  component: EditProductVariantAttributesDialog,
  props: {
    allowMultipleValuesPerAttribute: true,
    attributeValueIds: [11],
    attributes: [colorAttribute, materialAttribute],
    onOpenChange: vi.fn(),
    onUpdate: vi.fn(),
    open: true,
    productVariantName: 'Running Shoes Blue',
  },
});

const getDialog = () =>
  screen.getByRole('dialog', {
    name: 'Edit attributes',
  });

describe('EditProductVariantAttributesDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAttributesDropdown).mockResolvedValue({
      ok: true,
      data: [colorAttribute, materialAttribute],
    });
  });

  it.each([
    false,
    true,
  ])('reviews a draft value without applying the editor (multiple=%s)', async (multiple) => {
    const user = userEvent.setup();
    const draftRed = {
      ...colorAttribute.attributeValues[1],
      status: 'DRAFT' as const,
    };
    const selectedAttribute = {
      ...colorAttribute,
      attributeValues: [colorAttribute.attributeValues[0], draftRed],
    };
    const reviewedRed = {
      ...colorAttribute.attributeValues[1],
      name: 'Crimson',
    };
    vi.mocked(getAttribute).mockResolvedValue({
      ok: true,
      data: colorAttribute,
    });
    vi.mocked(getAttributeValues).mockResolvedValue({
      ok: true,
      data: selectedAttribute.attributeValues,
    });
    vi.mocked(updateAttributeValue).mockResolvedValue({
      ok: true,
      data: reviewedRed,
    });
    const { onUpdate, onOpenChange } = setup({
      attributes: [selectedAttribute],
      allowMultipleValuesPerAttribute: multiple,
    });
    const input = screen.getByRole('combobox', { name: 'Color' });
    await user.click(input);
    await user.click(screen.getByRole('option', { name: 'Red Draft' }));
    let review = await screen.findByRole('dialog', {
      name: 'Activate attribute value?',
    });
    await user.click(within(review).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(input).toHaveFocus());
    expect(onUpdate).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    await user.click(input);
    await user.click(screen.getByRole('option', { name: 'Red Draft' }));
    review = await screen.findByRole('dialog', {
      name: 'Activate attribute value?',
    });
    const confirm = within(review).getByRole('button', {
      name: 'Activate and select',
    });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    await waitFor(() => expect(input).toHaveFocus());
    expect(getDialog()).toBeVisible();
    expect(onUpdate).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    if (multiple) {
      expect(
        screen.getByRole('button', { name: 'Remove Crimson' })
      ).toBeVisible();
    } else {
      expect(input).toHaveValue('Crimson');
    }
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));
    expect(onUpdate).toHaveBeenCalledWith({
      attributeValueIds: multiple ? [11, 12] : [12],
      attributes: [
        {
          ...colorAttribute,
          attributeValues: [colorAttribute.attributeValues[0], reviewedRed],
        },
      ],
    });
  });

  it('reviews a draft inside the editor without applying or closing the parent dialog', async () => {
    const user = userEvent.setup();
    const draft = { ...materialAttribute, status: 'DRAFT' as const };
    vi.mocked(getAttributesDropdown).mockResolvedValue({
      ok: true,
      data: [colorAttribute, draft],
    });
    vi.mocked(getAttribute).mockResolvedValue({ ok: true, data: draft });
    vi.mocked(getAttributeValues).mockResolvedValue({
      ok: true,
      data: materialAttribute.attributeValues,
    });
    vi.mocked(updateAttribute).mockResolvedValue({
      ok: true,
      data: materialAttribute,
    });
    const { onUpdate, onOpenChange } = setup({ attributes: [colorAttribute] });
    await user.click(screen.getByRole('button', { name: 'Add attribute' }));
    await user.click(
      await screen.findByRole('option', { name: 'Material Draft' })
    );
    let review = await screen.findByRole('dialog', {
      name: 'Activate attribute?',
    });
    await user.click(within(review).getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Activate attribute?' })
      ).not.toBeInTheDocument()
    );
    expect(getDialog()).toBeVisible();
    expect(onUpdate).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    const attributeInput = screen.getByRole('combobox', { name: 'Attribute' });
    await waitFor(() => expect(attributeInput).toHaveFocus());
    await user.click(attributeInput);
    await user.click(
      await screen.findByRole('option', { name: 'Material Draft' })
    );
    review = await screen.findByRole('dialog', { name: 'Activate attribute?' });
    const confirm = within(review).getByRole('button', {
      name: 'Activate and select',
    });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);
    const valuesInput = await screen.findByRole('combobox', {
      name: 'Material',
    });
    await waitFor(() => expect(valuesInput).toHaveFocus());
    expect(getDialog()).toBeVisible();
    expect(onUpdate).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));
    expect(onUpdate).toHaveBeenCalledWith({
      attributeValueIds: [11],
      attributes: [colorAttribute, materialAttribute],
    });
  });

  it('adds and removes values for the same attribute without applying until confirmed', async () => {
    const user = userEvent.setup();
    const { onOpenChange, onUpdate } = setup();
    const dialog = getDialog();

    expect(within(dialog).getByText('Running Shoes Blue')).toBeVisible();
    expect(
      within(dialog).getByRole('button', { name: 'Remove Blue' })
    ).toBeVisible();
    await user.click(within(dialog).getByRole('combobox', { name: 'Color' }));
    await user.click(screen.getByRole('option', { name: 'Red' }));
    await user.keyboard('{Escape}');
    expect(
      within(dialog).getByRole('button', { name: 'Remove Blue' })
    ).toBeVisible();
    expect(
      within(dialog).getByRole('button', { name: 'Remove Red' })
    ).toBeVisible();
    await user.click(
      within(dialog).getByRole('button', { name: 'Remove Blue' })
    );
    expect(onUpdate).not.toHaveBeenCalled();
    await user.click(
      within(dialog).getByRole('button', { name: 'Apply changes' })
    );

    expect(onUpdate).toHaveBeenCalledWith({
      attributeValueIds: [12],
      attributes: [colorAttribute, materialAttribute],
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('replaces a value only within its attribute when multiple values are not allowed', async () => {
    const user = userEvent.setup();
    const { onUpdate } = setup({
      allowMultipleValuesPerAttribute: false,
      attributeValueIds: [11, 21],
    });
    const dialog = getDialog();
    expect(within(dialog).getByRole('combobox', { name: 'Color' })).toHaveValue(
      'Blue'
    );
    await user.click(within(dialog).getByRole('combobox', { name: 'Color' }));
    await user.click(screen.getByRole('option', { name: 'Red' }));
    expect(within(dialog).getByRole('combobox', { name: 'Color' })).toHaveValue(
      'Red'
    );
    expect(
      within(dialog).getByRole('combobox', { name: 'Material' })
    ).toHaveValue('Cotton');
    await user.click(
      within(dialog).getByRole('button', { name: 'Apply changes' })
    );

    expect(onUpdate).toHaveBeenCalledWith({
      attributeValueIds: [21, 12],
      attributes: [colorAttribute, materialAttribute],
    });
  });

  it('clears a single selection without removing other attribute values', async () => {
    const user = userEvent.setup();
    const { onUpdate } = setup({
      allowMultipleValuesPerAttribute: false,
      attributeValueIds: [11, 21],
    });
    const dialog = getDialog();
    await user.click(
      within(dialog).getByRole('button', { name: 'Clear Color' })
    );
    expect(within(dialog).getByRole('combobox', { name: 'Color' })).toHaveValue(
      ''
    );
    expect(
      within(dialog).getByRole('combobox', { name: 'Material' })
    ).toHaveValue('Cotton');
    await user.click(
      within(dialog).getByRole('button', { name: 'Apply changes' })
    );
    expect(onUpdate).toHaveBeenCalledWith({
      attributeValueIds: [21],
      attributes: [colorAttribute, materialAttribute],
    });
  });

  it('searches values and supports keyboard selection inside the dialog', async () => {
    const user = userEvent.setup();
    const { onUpdate } = setup({ allowMultipleValuesPerAttribute: false });
    const dialog = getDialog();
    const color = within(dialog).getByRole('combobox', { name: 'Color' });
    await user.clear(color);
    await user.type(color, 'Re');
    expect(screen.getByRole('option', { name: 'Red' })).toBeVisible();
    expect(
      screen.queryByRole('option', { name: 'Blue' })
    ).not.toBeInTheDocument();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(color).toHaveValue('Red');
    expect(dialog).toBeVisible();
    expect(onUpdate).not.toHaveBeenCalled();
    await user.click(
      within(dialog).getByRole('button', { name: 'Apply changes' })
    );
    expect(onUpdate).toHaveBeenCalledWith({
      attributeValueIds: [12],
      attributes: [colorAttribute, materialAttribute],
    });
  });

  it('allows clearing the last value without adding per-attribute requirements', async () => {
    const user = userEvent.setup();
    const { onUpdate } = setup({ allowMultipleValuesPerAttribute: false });
    const dialog = getDialog();
    await user.click(
      within(dialog).getByRole('button', { name: 'Clear Color' })
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'Apply changes' })
    );
    expect(onUpdate).toHaveBeenCalledWith({
      attributeValueIds: [],
      attributes: [colorAttribute, materialAttribute],
    });
  });

  it('discards draft changes when cancelled and restores the supplied values when reopened', async () => {
    const user = userEvent.setup();
    const { onOpenChange, onUpdate, renderResult } = setup();
    const dialog = getDialog();

    await user.click(within(dialog).getByRole('combobox', { name: 'Color' }));
    await user.click(screen.getByRole('option', { name: 'Red' }));
    await user.keyboard('{Escape}');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    expect(onUpdate).not.toHaveBeenCalled();

    await act(async () => {
      renderResult.rerender({ open: false });
    });
    await act(async () => {
      renderResult.rerender({ open: true });
    });

    const reopenedDialog = getDialog();
    expect(
      within(reopenedDialog).getByRole('button', { name: 'Remove Blue' })
    ).toBeVisible();
    expect(
      within(reopenedDialog).queryByRole('button', { name: 'Remove Red' })
    ).not.toBeInTheDocument();
  });

  it('adds an attribute to an empty variant and keeps it local until Apply', async () => {
    const user = userEvent.setup();
    const { onUpdate } = setup({ attributes: [], attributeValueIds: [] });
    await user.click(
      await screen.findByRole('option', { name: /^Material\b/ })
    );
    expect(screen.getByRole('button', { name: 'Add attribute' })).toBeVisible();
    const values = screen.getByRole('combobox', { name: 'Material' });
    expect(values).toHaveFocus();
    await user.click(values);
    await user.click(screen.getByRole('option', { name: 'Cotton' }));
    await user.keyboard('{Escape}');
    expect(onUpdate).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));
    expect(onUpdate).toHaveBeenCalledWith({
      attributeValueIds: [21],
      attributes: [materialAttribute],
    });
  });

  it('removes an attribute and its values, and permits adding it again without restoring removed values', async () => {
    const user = userEvent.setup();
    const { onUpdate } = setup({ attributeValueIds: [11, 21] });
    await user.click(
      screen.getByRole('button', { name: 'Remove Color attribute' })
    );
    expect(
      screen.queryByRole('combobox', { name: 'Color' })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add attribute' }));
    expect(
      await screen.findByRole('option', { name: /^Material\b/ })
    ).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('option', { name: /^Color\b/ }));
    expect(
      screen.queryByRole('button', { name: 'Remove Blue' })
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Remove Color attribute' })
    );
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));
    expect(onUpdate).toHaveBeenCalledWith({
      attributeValueIds: [21],
      attributes: [materialAttribute],
    });
  });

  it('discards added and removed attributes when cancelled', async () => {
    const user = userEvent.setup();
    const { onUpdate, renderResult } = setup({ attributes: [colorAttribute] });
    await user.click(
      screen.getByRole('button', { name: 'Remove Color attribute' })
    );
    await user.click(screen.getByRole('button', { name: 'Add attribute' }));
    await user.click(
      await screen.findByRole('option', { name: /^Material\b/ })
    );
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onUpdate).not.toHaveBeenCalled();
    await act(async () => {
      renderResult.rerender({ open: false });
    });
    await act(async () => {
      renderResult.rerender({ open: true });
    });
    expect(screen.getByRole('combobox', { name: 'Color' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Remove Blue' })).toBeVisible();
    expect(
      screen.queryByRole('combobox', { name: 'Material' })
    ).not.toBeInTheDocument();
  });

  it('preserves unsaved edits and merges new options when attributes refresh while open', async () => {
    const user = userEvent.setup();
    const partialColorAttribute: AttributeDropdown = {
      ...colorAttribute,
      attributeValues: [colorAttribute.attributeValues[0]],
    };
    const { onUpdate, renderResult } = setup({
      allowMultipleValuesPerAttribute: false,
      attributes: [partialColorAttribute],
      attributeValueIds: [11],
    });

    await user.click(screen.getByRole('button', { name: 'Add attribute' }));
    await user.click(
      await screen.findByRole('option', { name: /^Material\b/ })
    );
    await user.click(screen.getByRole('combobox', { name: 'Material' }));
    await user.click(screen.getByRole('option', { name: 'Cotton' }));

    await act(async () => {
      renderResult.rerender({
        attributes: [colorAttribute],
      });
    });

    expect(screen.getByRole('combobox', { name: 'Material' })).toHaveValue(
      'Cotton'
    );
    await user.click(screen.getByRole('combobox', { name: 'Color' }));
    await user.click(screen.getByRole('option', { name: 'Red' }));

    await user.click(screen.getByRole('button', { name: 'Apply changes' }));
    expect(onUpdate).toHaveBeenCalledWith({
      attributeValueIds: [21, 12],
      attributes: [colorAttribute, materialAttribute],
    });
  });

  it('preserves refreshed attribute options when draft attribute activation completes', async () => {
    const user = userEvent.setup();
    const partialColorAttribute: AttributeDropdown = {
      ...colorAttribute,
      attributeValues: [colorAttribute.attributeValues[0]],
    };
    const draftMaterial: AttributeDropdown = {
      ...materialAttribute,
      status: 'DRAFT',
    };
    let resolveActivation:
      | ((value: Awaited<ReturnType<typeof updateAttribute>>) => void)
      | undefined;

    vi.mocked(getAttributesDropdown).mockResolvedValue({
      ok: true,
      data: [partialColorAttribute, draftMaterial],
    });
    vi.mocked(getAttribute).mockResolvedValue({
      ok: true,
      data: draftMaterial,
    });
    vi.mocked(getAttributeValues).mockResolvedValue({
      ok: true,
      data: materialAttribute.attributeValues,
    });
    vi.mocked(updateAttribute).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveActivation = resolve;
        })
    );

    const { onUpdate, renderResult } = setup({
      allowMultipleValuesPerAttribute: false,
      attributes: [partialColorAttribute],
      attributeValueIds: [11],
    });

    await user.click(screen.getByRole('button', { name: 'Add attribute' }));
    await user.click(
      await screen.findByRole('option', { name: 'Material Draft' })
    );
    const review = await screen.findByRole('dialog', {
      name: 'Activate attribute?',
    });
    const confirm = within(review).getByRole('button', {
      name: 'Activate and select',
    });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);

    await act(async () => {
      renderResult.rerender({
        attributes: [colorAttribute],
      });
    });

    await act(async () => {
      resolveActivation?.({
        ok: true,
        data: materialAttribute,
      });
    });

    await screen.findByRole('combobox', { name: 'Material' });
    await user.click(screen.getByRole('combobox', { name: 'Color' }));
    await user.click(screen.getByRole('option', { name: 'Red' }));
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));

    expect(onUpdate).toHaveBeenCalledWith({
      attributeValueIds: [12],
      attributes: [colorAttribute, materialAttribute],
    });
  });
});
