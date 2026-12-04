import { prepareSetup } from '@ordero/test-config/react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Alert } from './Alert';
import type { AlertProps } from './types';

describe('Alert', () => {
  const { setup } = prepareSetup<AlertProps>({
    component: Alert,
    props: {
      children: 'Status description',
    },
  });

  it('renders title and message with status role by default', () => {
    const { children, title } = setup({
      children: 'Activate this product before supplying or selling it.',
      title: 'Draft product',
    });

    const alert = screen.getByRole('status');
    expect(alert).toBeVisible();
    expect(screen.getByText(title)).toBeVisible();
    expect(screen.getByText(children)).toBeVisible();
  });

  it('uses alert role for error severity by default', () => {
    setup({
      children: 'Something went wrong.',
      severity: 'error',
    });

    expect(screen.getByRole('alert')).toBeVisible();
  });

  it('uses note role for neutral severity by default', () => {
    setup({
      children: 'Draft status note.',
      severity: 'neutral',
    });

    expect(screen.getByRole('note')).toBeVisible();
  });

  it('omits role when role is none', () => {
    const { children } = setup({
      children: 'Passive notice.',
      role: 'none',
    });

    expect(screen.getByText(children)).toBeVisible();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('omits the icon when icon is false', () => {
    const { children } = setup({
      children: 'Iconless alert.',
      icon: false,
    });

    expect(screen.getByText(children)).toBeVisible();
    expect(screen.getByRole('status').querySelector('svg')).toBeNull();
  });

  it('renders custom action content', () => {
    setup({
      action: <button type="button">Retry</button>,
      children: 'Could not save.',
      severity: 'warning',
    });

    expect(screen.getByRole('button', { name: 'Retry' })).toBeVisible();
  });

  it('calls onClose when the dismiss button is clicked', async () => {
    const user = userEvent.setup();
    const { onClose } = setup({
      children: 'Dismissible notice',
      onClose: vi.fn(),
    });

    await user.click(screen.getByRole('button', { name: 'Dismiss alert' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
