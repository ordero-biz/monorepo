import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { signIn } from '@/lib/client/api/auth';
import { clientRoutes } from '@/lib/client/routes';
import { authQueryKeys } from '@/lib/hooks/auth/useSessionQuery';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { SignInForm } from './SignInForm';

const routerReplaceMock = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  useRouter: () => ({
    replace: routerReplaceMock,
  }),
}));

vi.mock('@/lib/client/api/auth', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/auth')>(
    '@/lib/client/api/auth'
  )),
  signIn: vi.fn(),
}));

const signInMock = vi.mocked(signIn);

const { setup } = prepareStoreSetup({
  component: SignInForm,
});

const setupSignInForm = () => {
  const user = userEvent.setup();

  const result = setup();

  return {
    emailField: screen.getByRole('textbox', { name: 'Email address' }),
    passwordField: screen.getByLabelText(/Password/),
    signInButton: screen.getByRole('button', { name: 'Sign in' }),
    user,
    ...result,
  };
};

describe('SignInForm', () => {
  beforeEach(() => {
    routerReplaceMock.mockClear();
    signInMock.mockReset();
  });

  it('renders the expected form controls and secondary actions', () => {
    const { emailField, passwordField, signInButton } = setupSignInForm();

    expect(emailField).toBeVisible();
    expect(passwordField).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Forgot password?' })
    ).toHaveAttribute('type', 'button');
    expect(signInButton).toHaveAttribute('type', 'submit');
  });

  it('shows submit validation when the user submits the untouched form', async () => {
    const { emailField, passwordField, signInButton, user } = setupSignInForm();

    await user.click(signInButton);

    expect(screen.getByText('Enter a valid email address.')).toBeVisible();
    expect(emailField).toHaveAccessibleDescription(
      'Enter a valid email address.'
    );
    expect(
      screen.getByText('Password must contain at least 6 characters.')
    ).toBeVisible();
    expect(passwordField).toHaveValue('');
  });

  it('shows validation when submitting an edited field without blurring it', async () => {
    const { emailField, user } = setupSignInForm();

    await user.type(emailField, 'invalid');

    expect(
      screen.queryByText('Enter a valid email address.')
    ).not.toBeInTheDocument();

    await user.keyboard('{Enter}');

    expect(emailField).toHaveFocus();
    expect(
      await screen.findByText('Enter a valid email address.')
    ).toBeVisible();
  });

  it('shows validation after blur and clears it as the email is corrected', async () => {
    const { emailField, user } = setupSignInForm();

    await user.type(emailField, 'invalid');

    expect(
      screen.queryByText('Enter a valid email address.')
    ).not.toBeInTheDocument();

    await user.tab();

    expect(screen.getByText('Enter a valid email address.')).toBeVisible();

    await user.clear(emailField);
    await user.type(emailField, 'admin@gmail.com');

    expect(
      screen.queryByText('Enter a valid email address.')
    ).not.toBeInTheDocument();
  });

  it('shows the backend email error without a redundant toast on VALIDATION_ERROR', async () => {
    signInMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          email: { code: 'INVALID_EMAIL_FORMAT' },
        },
      },
    });
    const { emailField, passwordField, signInButton, user } = setupSignInForm();

    await user.type(emailField, 'admin@mail.com');
    await user.type(passwordField, '123456');
    await user.click(signInButton);

    expect(signInMock).toHaveBeenCalledWith({
      email: 'admin@mail.com',
      password: '123456',
    });
    expect(screen.getByText('Enter a valid email address.')).toBeVisible();
    expect(emailField).toHaveAccessibleDescription(
      'Enter a valid email address.'
    );
    expect(
      screen.queryByRole('dialog', { name: 'Bad Request' })
    ).not.toBeInTheDocument();
    expect(passwordField).toHaveValue('123456');
  });

  it('submits credentials, keeps the email, and clears the password after successful sign in', async () => {
    signInMock.mockResolvedValue({
      ok: true,
      data: {
        authenticated: true,
        user: {
          email: 'admin@gmail.com',
        },
      },
    });
    const { emailField, passwordField, queryClient, signInButton, user } =
      setupSignInForm();

    await user.type(emailField, 'admin@gmail.com');
    await user.type(passwordField, '123456');
    await user.click(signInButton);

    expect(signInMock).toHaveBeenCalledWith({
      email: 'admin@gmail.com',
      password: '123456',
    });
    expect(routerReplaceMock).toHaveBeenCalledWith(clientRoutes.attributes);
    expect(queryClient.getQueryData(authQueryKeys.session)).toEqual({
      authenticated: true,
      user: {
        email: 'admin@gmail.com',
      },
    });
    expect(emailField).toHaveValue('admin@gmail.com');
    expect(passwordField).toHaveValue('');
  });

  it('prevents another sign-in while the request is in flight', async () => {
    let resolveSignIn:
      | ((value: Awaited<ReturnType<typeof signIn>>) => void)
      | undefined;

    signInMock.mockReturnValue(
      new Promise((resolve) => {
        resolveSignIn = resolve;
      })
    );
    const { emailField, passwordField, signInButton, user } = setupSignInForm();

    await user.type(emailField, 'admin@gmail.com');
    await user.type(passwordField, '123456');
    await user.click(signInButton);

    expect(
      screen.getByRole('button', { name: 'Signing in...' })
    ).toBeDisabled();

    resolveSignIn?.({
      ok: true,
      data: {
        authenticated: true,
        user: {
          email: 'admin@gmail.com',
        },
      },
    });

    await screen.findByRole('button', { name: 'Sign in' });
  });

  it('shows a toast when sign in fails with EMPLOYEE_INVALID_CREDENTIALS', async () => {
    signInMock.mockResolvedValue({
      ok: false,
      error: {
        status: 401,
        message: 'Invalid email or password.',
        code: 'EMPLOYEE_INVALID_CREDENTIALS',
      },
    });
    const { emailField, passwordField, signInButton, user } = setupSignInForm();

    await user.type(emailField, 'admin@gmail.com');
    await user.type(passwordField, '123456');
    await user.click(signInButton);

    expect(
      await screen.findByRole('dialog', { name: 'Invalid email or password.' })
    ).toBeVisible();
    expect(passwordField).toHaveValue('123456');
  });
});
