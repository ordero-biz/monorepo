import type { Meta, StoryObj } from '@storybook/react-vite';
import { ListFilter } from 'lucide-react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Checkbox } from '@/ui/components/Checkbox';
import { CheckboxGroup } from '@/ui/components/CheckboxGroup';
import { Drawer } from '@/ui/components/Drawer';
import { Select } from '@/ui/components/Select';

const supplierOptions = [
  { label: 'All suppliers', value: 'all' },
  { label: 'Agro Trade', value: 'agro' },
  { label: 'Golden Field', value: 'golden' },
];

const weightOptions = ['500 g', '1 kg', '5 kg', '10 kg'] as const;

type DrawerStoryProps = {
  defaultOpen?: boolean;
  withFooter?: boolean;
};

const DrawerStory = ({ defaultOpen, withFooter = true }: DrawerStoryProps) => (
  <div className="flex min-h-[320px] items-start justify-end bg-[var(--background-paper)] p-[var(--space-3)]">
    <Drawer.Root defaultOpen={defaultOpen}>
      <Drawer.Trigger>
        <ListFilter aria-hidden="true" />
        Filters
      </Drawer.Trigger>
      <Drawer.Popup>
        <Drawer.Header closeLabel="Close filters">
          <Drawer.Title>Filters</Drawer.Title>
        </Drawer.Header>
        <Drawer.Content>
          <Select
            defaultValue="all"
            label="Supplier"
            options={supplierOptions}
          />
          <CheckboxGroup
            defaultValue={['1 kg']}
            label="Weight"
            orientation="vertical"
          >
            {weightOptions.map((option) => (
              <Checkbox key={option} value={option}>
                {option}
              </Checkbox>
            ))}
          </CheckboxGroup>
        </Drawer.Content>
        {withFooter && (
          <Drawer.Footer>
            <Drawer.Close
              color="primary"
              fullWidth
              size="l"
              variant="contained"
            >
              Show results
            </Drawer.Close>
          </Drawer.Footer>
        )}
      </Drawer.Popup>
    </Drawer.Root>
  </div>
);

const meta = {
  title: 'Components/Drawer',
  component: DrawerStory,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof DrawerStory>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('button', { name: 'Filters' });

    await userEvent.click(trigger);
    await expect(
      await body.findByRole('dialog', { name: 'Filters' })
    ).toBeVisible();

    await userEvent.click(body.getByRole('button', { name: 'Close filters' }));
    await waitFor(() => expect(body.queryByRole('dialog')).toBeNull());
    await expect(trigger).toHaveFocus();
  },
};

export const Open: Story = {
  args: {
    defaultOpen: true,
  },
};

export const WithoutFooter: Story = {
  args: {
    defaultOpen: true,
    withFooter: false,
  },
};
