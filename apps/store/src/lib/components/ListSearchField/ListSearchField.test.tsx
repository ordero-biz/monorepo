import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { ListSearchField } from './ListSearchField';
import { ListSearchStatus } from './ListSearchStatus';

const onSubmitMock = vi.fn();
const onClearMock = vi.fn();

const ControlledSearchField = ({
  disabled = false,
  initialValue = '',
  isLoading = false,
  submitOnBlur = true,
}: {
  disabled?: boolean;
  initialValue?: string;
  isLoading?: boolean;
  submitOnBlur?: boolean;
}) => {
  const [value, setValue] = useState(initialValue);

  return (
    <ListSearchField
      aria-label="Search products"
      disabled={disabled}
      isLoading={isLoading}
      onClear={() => {
        onClearMock();
        setValue('');
      }}
      onSubmit={onSubmitMock}
      onValueChange={setValue}
      placeholder="Search by name"
      submitOnBlur={submitOnBlur}
      value={value}
    />
  );
};

describe('ListSearchField', () => {
  beforeEach(() => {
    onSubmitMock.mockReset();
    onClearMock.mockReset();
  });

  it('renders a labelled searchbox inside a search element', () => {
    render(<ControlledSearchField />);

    const searchbox = screen.getByRole('searchbox', {
      name: 'Search products',
    });

    expect(searchbox.closest('search')).toBeInTheDocument();
    expect(searchbox).toHaveAttribute('enterkeyhint', 'search');
    expect(searchbox).toHaveAttribute('spellcheck', 'false');
    expect(searchbox).toHaveAttribute('autocomplete', 'off');
  });

  it('submits on Enter and when focus leaves the field', async () => {
    const user = userEvent.setup();

    render(<ControlledSearchField />);

    await user.type(screen.getByRole('searchbox'), 'rice{Enter}');
    expect(onSubmitMock).toHaveBeenCalledOnce();

    await user.tab();
    expect(onSubmitMock).toHaveBeenCalledTimes(2);
  });

  it('clears with Escape and keeps focus in the field', async () => {
    const user = userEvent.setup();

    render(<ControlledSearchField initialValue="rice" />);

    const searchbox = screen.getByRole('searchbox');
    await user.click(searchbox);
    await user.keyboard('{Escape}');

    expect(onClearMock).toHaveBeenCalledOnce();
    expect(searchbox).toHaveValue('');
    expect(searchbox).toHaveFocus();
  });

  it('returns focus to the field after the clear button', async () => {
    const user = userEvent.setup();

    render(<ControlledSearchField initialValue="rice" />);

    await user.click(screen.getByRole('button', { name: 'Clear search' }));

    expect(onClearMock).toHaveBeenCalledOnce();
    expect(screen.getByRole('searchbox')).toHaveFocus();
    expect(
      screen.queryByRole('button', { name: 'Clear search' })
    ).not.toBeInTheDocument();
  });

  it('disables both the searchbox and clear button when disabled', () => {
    render(<ControlledSearchField disabled initialValue="rice" />);

    expect(
      screen.getByRole('searchbox', { name: 'Search products' })
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeDisabled();
  });

  it('does not submit on blur when submitOnBlur is false', async () => {
    const user = userEvent.setup();

    render(<ControlledSearchField submitOnBlur={false} />);

    await user.type(screen.getByRole('searchbox'), 'rice');
    await user.tab();

    expect(onSubmitMock).not.toHaveBeenCalled();

    await user.click(screen.getByRole('searchbox'));
    await user.keyboard('{Enter}');

    expect(onSubmitMock).toHaveBeenCalledOnce();
  });

  it('pulses the search icon only after 250ms of loading', () => {
    vi.useFakeTimers();

    try {
      const { container, rerender } = render(
        <ControlledSearchField isLoading />
      );

      expect(container.querySelector('.animate-pulse')).not.toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(249);
      });
      expect(container.querySelector('.animate-pulse')).not.toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(container.querySelector('.animate-pulse')).toBeVisible();

      rerender(<ControlledSearchField isLoading={false} />);
      expect(container.querySelector('.animate-pulse')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('ListSearchStatus', () => {
  it('exposes the message as a polite status', () => {
    render(<ListSearchStatus message="2 products found" />);

    expect(screen.getByRole('status')).toHaveTextContent('2 products found');
  });
});
