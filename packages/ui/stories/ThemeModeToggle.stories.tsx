import type { Meta, StoryObj } from '@storybook/react-vite';
import { ThemeModeProvider, ThemeModeToggle } from '@/ui/components/ThemeMode';

const meta = {
  title: 'Components/ThemeModeToggle',
  component: ThemeModeToggle,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <ThemeModeProvider>
        <Story />
      </ThemeModeProvider>
    ),
  ],
} satisfies Meta<typeof ThemeModeToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const CustomLabels: Story = {
  args: {
    switchToDarkLabel: 'Включить тёмную тему',
    switchToLightLabel: 'Включить светлую тему',
  },
};
