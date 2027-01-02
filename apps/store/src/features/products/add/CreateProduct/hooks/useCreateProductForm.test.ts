import { useField } from '@tanstack/react-form';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createElement } from 'react';
import { prepareFormHookTestSetup } from '@/test/prepareFormHookTestSetup';
import { prepareStoreSetup } from '@/test/prepareSetup';
import type { ProductVariantsCreationFormApi } from '../types';
import { submitCreateProduct } from '../utils/submitAction';
import { validateSingleProductConfiguration } from '../utils/validations';
import { useCreateProductForm } from './useCreateProductForm';

const { addToastMock } = vi.hoisted(() => ({
  addToastMock: vi.fn(),
}));

vi.mock('@ordero/ui', async () => ({
  ...(await vi.importActual<typeof import('@ordero/ui')>('@ordero/ui')),
  useToastManager: () => ({
    add: addToastMock,
  }),
}));

vi.mock('../utils/submitAction', async () => ({
  ...(await vi.importActual<typeof import('../utils/submitAction')>(
    '../utils/submitAction'
  )),
  submitCreateProduct: vi.fn(),
}));

const submitCreateProductMock = vi.mocked(submitCreateProduct);
const validateConfiguration = () => undefined;
const defaultHookProps: Parameters<typeof useCreateProductForm>[0] = {
  onCreated: vi.fn(),
  validateConfiguration,
};
const { setup } = prepareFormHookTestSetup({
  hookProps: defaultHookProps,
  useFormHook: useCreateProductForm,
});

const setupCreateProductFormHook = () => {
  const user = userEvent.setup();
  const hookProps = {
    onCreated: vi.fn(),
    validateConfiguration,
  };
  const result = setup({
    hookProps,
  });

  return {
    onCreated: result.hookProps?.onCreated ?? hookProps.onCreated,
    submitButton: screen.getByRole('button', { name: 'Submit' }),
    user,
    ...result,
  };
};

describe('useCreateProductForm', () => {
  beforeEach(() => {
    addToastMock.mockClear();
    submitCreateProductMock.mockReset();
  });

  it('runs the created callback after a successful submit', async () => {
    submitCreateProductMock.mockResolvedValue({
      ok: true,
      data: {
        id: 3,
        name: 'Running Shoes',
        description: '',
        status: 'ACTIVE',
        createdAt: '2026-07-03T07:20:30.291Z',
        category: {
          id: 2,
          name: 'Footwear',
          status: 'ACTIVE',
          createdAt: '2026-07-01T07:20:30.291Z',
        },
      },
    });
    const { onCreated, submitButton, user } = setupCreateProductFormHook();

    await user.click(submitButton);

    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(addToastMock).toHaveBeenCalledWith({
      description: 'Product Running Shoes was created',
      type: 'success',
    });
  });

  it('shows a toast when submit fails with a form-level error', async () => {
    submitCreateProductMock.mockResolvedValue({
      ok: false,
      error: {
        formError: 'Product creation failed.',
      },
    });
    const { onCreated, submitButton, user } = setupCreateProductFormHook();

    await user.click(submitButton);

    await waitFor(() =>
      expect(addToastMock).toHaveBeenCalledWith({
        description: 'Product creation failed.',
        type: 'error',
      })
    );
    expect(onCreated).not.toHaveBeenCalled();
  });

  it('falls back to a toast for unmounted product-detail errors when onFieldErrors is omitted', async () => {
    submitCreateProductMock.mockResolvedValue({
      ok: false,
      error: {
        fieldErrors: {
          name: 'A product with this name already exists',
        },
      },
    });
    const onCreated = vi.fn();
    const TestComponent = () => {
      const { form } = useCreateProductForm({
        onCreated,
        validateConfiguration,
      });
      useField({ form, name: 'productVariants' });

      return createElement(
        'form',
        {
          noValidate: true,
          onSubmit: (event: Event) => {
            event.preventDefault();
            form.handleSubmit();
          },
        },
        createElement('button', { type: 'submit' }, 'Submit')
      );
    };
    const { setup: setupWithMountedVariants } = prepareStoreSetup({
      component: TestComponent,
      props: {},
    });
    const user = userEvent.setup();
    setupWithMountedVariants();

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(addToastMock).toHaveBeenCalledWith({
        description: 'A product with this name already exists',
        type: 'error',
      })
    );
    expect(onCreated).not.toHaveBeenCalled();
  });

  it('registers fieldMeta and notifies onFieldErrors for unmounted product-detail errors without showing a toast', async () => {
    submitCreateProductMock.mockResolvedValue({
      ok: false,
      error: {
        fieldErrors: {
          name: 'A product with this name already exists',
        },
      },
    });
    let capturedForm: ProductVariantsCreationFormApi | undefined;
    const onFieldErrors = vi.fn();
    const TestComponent = () => {
      const { form } = useCreateProductForm({
        onCreated: vi.fn(),
        onFieldErrors,
        validateConfiguration,
      });
      useField({ form, name: 'productVariants' });
      capturedForm = form;

      return createElement(
        'form',
        {
          noValidate: true,
          onSubmit: (event: Event) => {
            event.preventDefault();
            form.handleSubmit();
          },
        },
        createElement('button', { type: 'submit' }, 'Submit')
      );
    };
    const { setup: setupWithMountedVariants } = prepareStoreSetup({
      component: TestComponent,
      props: {},
    });
    const user = userEvent.setup();
    setupWithMountedVariants();

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(onFieldErrors).toHaveBeenCalledWith({
        name: 'A product with this name already exists',
      })
    );
    expect(capturedForm?.state.fieldMeta.name?.errorMap.onSubmit).toBe(
      'A product with this name already exists'
    );
    expect(addToastMock).not.toHaveBeenCalled();
  });

  it('validates common details without mounted inputs before sending a request', async () => {
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        onCreated: vi.fn(),
        onFieldErrors: vi.fn(),
        validateConfiguration: validateSingleProductConfiguration,
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(hookProps?.onFieldErrors).toHaveBeenCalledWith({
        name: 'Product name is required',
        category: 'Category is required',
      })
    );
    expect(submitCreateProductMock).not.toHaveBeenCalled();
    expect(hookProps?.onCreated).not.toHaveBeenCalled();
  });
});
