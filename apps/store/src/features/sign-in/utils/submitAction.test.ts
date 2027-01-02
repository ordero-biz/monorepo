import { signIn } from '@/lib/client/api/auth';
import { submitSignIn } from './submitAction';

vi.mock('@/lib/client/api/auth', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/auth')>(
    '@/lib/client/api/auth'
  )),
  signIn: vi.fn(),
}));

const signInMock = vi.mocked(signIn);

describe('submitSignIn', () => {
  beforeEach(() => {
    signInMock.mockReset();
  });

  it('submits credentials and returns the authenticated session', async () => {
    const session = {
      authenticated: true,
      user: {
        email: 'admin@gmail.com',
      },
    };
    signInMock.mockResolvedValue({
      ok: true,
      data: session,
    });

    await expect(
      submitSignIn({
        email: 'admin@gmail.com',
        password: '123456',
      })
    ).resolves.toEqual({
      ok: true,
      data: session,
    });

    expect(signInMock).toHaveBeenCalledWith({
      email: 'admin@gmail.com',
      password: '123456',
    });
  });

  it('maps VALIDATION_ERROR field codes to fieldErrors without formError', async () => {
    signInMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          email: { code: 'EMAIL_IS_REQUIRED' },
          password: { code: 'PASSWORD_IS_REQUIRED' },
        },
      },
    });

    await expect(
      submitSignIn({
        email: '',
        password: '',
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          email: 'Email address is required.',
          password: 'Password is required.',
        },
      },
    });
  });

  it('maps INVALID_EMAIL_FORMAT to the email field', async () => {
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

    await expect(
      submitSignIn({
        email: 'not-an-email',
        password: '123',
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          email: 'Enter a valid email address.',
        },
      },
    });
  });

  it('maps EMPLOYEE_INVALID_CREDENTIALS to formError', async () => {
    signInMock.mockResolvedValue({
      ok: false,
      error: {
        status: 401,
        message: 'Invalid email or password.',
        code: 'EMPLOYEE_INVALID_CREDENTIALS',
      },
    });

    await expect(
      submitSignIn({
        email: 'admin@mail.com',
        password: 'wrongpassword',
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        formError: 'Invalid email or password.',
      },
    });
  });
});
