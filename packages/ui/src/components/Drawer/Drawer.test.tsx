import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Drawer } from '.';

const DrawerTestFixture = ({ closeLabel }: { closeLabel?: string }) => (
  <Drawer.Root>
    <Drawer.Trigger>Filters</Drawer.Trigger>
    <Drawer.Popup>
      <Drawer.Header closeLabel={closeLabel}>
        <Drawer.Title>Filters</Drawer.Title>
      </Drawer.Header>
      <Drawer.Content>
        <p>Supplier</p>
      </Drawer.Content>
      <Drawer.Footer>
        <Drawer.Close fullWidth variant="contained">
          Show results
        </Drawer.Close>
      </Drawer.Footer>
    </Drawer.Popup>
  </Drawer.Root>
);

describe('Drawer', () => {
  it('opens a labelled dialog and returns focus to the trigger on close', async () => {
    const user = userEvent.setup();

    render(<DrawerTestFixture />);
    const trigger = screen.getByRole('button', { name: 'Filters' });

    await user.click(trigger);

    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Filters' })
    ).toBeInTheDocument();
    expect(screen.getByText('Supplier')).toBeInTheDocument();
    expect(
      screen.getByText('Supplier').closest('[data-drawer-content]')
    ).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByText('Supplier')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes from a footer button and from Escape', async () => {
    const user = userEvent.setup();

    render(<DrawerTestFixture closeLabel="Close filters" />);
    const trigger = screen.getByRole('button', { name: 'Filters' });

    await user.click(trigger);
    expect(
      screen.getByRole('button', { name: 'Close filters' })
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show results' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(trigger);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps part of the page visible on narrow screens', async () => {
    render(
      <Drawer.Root defaultOpen>
        <Drawer.Popup>
          <Drawer.Header>
            <Drawer.Title>Filters</Drawer.Title>
          </Drawer.Header>
        </Drawer.Popup>
      </Drawer.Root>
    );

    expect(screen.getByRole('dialog')).toHaveClass(
      'right-0',
      'w-80',
      'max-w-[calc(100%-var(--space-6))]'
    );
  });

  it('supports a mobile-only backdrop with a desktop border separator', () => {
    render(
      <Drawer.Root defaultOpen>
        <Drawer.Popup backdrop="mobile-only">
          <Drawer.Header>
            <Drawer.Title>Filters</Drawer.Title>
          </Drawer.Header>
        </Drawer.Popup>
      </Drawer.Root>
    );

    expect(screen.getByRole('dialog')).toHaveClass(
      'sm:border-l',
      'sm:border-border'
    );
  });
});
