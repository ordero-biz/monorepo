import type { Meta, StoryObj } from '@storybook/react-vite';
import { Package } from 'lucide-react';
import {
  IMAGE_PLACEHOLDER_AUTO_COLORS,
  ImagePlaceholder,
  type ImagePlaceholderColor,
  type ImagePlaceholderSize,
} from '@/ui/components/ImagePlaceholder';
import { Typography } from '@/ui/components/Typography';

const sizes = ['xs', 's', 'm', 'l', 'xl'] satisfies readonly ImagePlaceholderSize[];

const sizeDescriptions: Record<ImagePlaceholderSize, string> = {
  xs: 'xs (24px / --space-3)',
  s: 's (32px / --space-4)',
  m: 'm (40px / --space-5)',
  l: 'l (48px / --space-6)',
  xl: 'xl (96px / --space-12)',
};

const allColors = [
  'primary',
  'info',
  'warning',
  'secondary',
  'neutral',
  'success',
  'error',
] satisfies readonly ImagePlaceholderColor[];

const productItems = [
  {
    code: 'GR-3110 · 8001250310110',
    name: 'Penne Pasta 500 g',
  },
  {
    code: 'OL-0318 · 4820002203186',
    name: 'Sunflower Oil 1 L',
  },
  {
    code: 'GR-1110 · 4820001111104',
    name: 'Basmati Rice 1 kg',
  },
  {
    code: 'SN-0105 · 4820010101050',
    name: 'Dark Chocolate 70%, 100 g',
  },
  {
    code: 'HN-0420 · 4820010420102',
    name: 'Lavender Honey 250 g',
  },
] as const;

const meta = {
  title: 'Components/ImagePlaceholder',
  component: ImagePlaceholder,
  tags: ['autodocs'],
  args: {
    name: 'Penne Pasta 500 g',
    size: 'm',
  },
  argTypes: {
    color: {
      control: 'select',
      options: [undefined, ...allColors],
    },
    size: {
      control: 'select',
      options: sizes,
    },
  },
} satisfies Meta<typeof ImagePlaceholder>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-end gap-[var(--space-3)]">
      {sizes.map((size) => (
        <div
          className="flex flex-col items-center gap-[var(--space-1)]"
          key={size}
        >
          <ImagePlaceholder color="primary" name="Penne Pasta 500 g" size={size} />
          <Typography color="text-secondary" variant="caption">
            {sizeDescriptions[size]}
          </Typography>
        </div>
      ))}
    </div>
  ),
};

export const SoftPalette: Story = {
  render: () => (
    <div className="flex flex-col gap-[var(--space-3)]">
      <div className="flex flex-col gap-[var(--space-1-5)]">
        <Typography color="text-secondary" variant="subtitle2">
          Automatic soft palette (5 curated tones)
        </Typography>
        <div className="flex flex-wrap items-center gap-[var(--space-2)]">
          {IMAGE_PLACEHOLDER_AUTO_COLORS.map((color) => (
            <div
              className="flex flex-col items-center gap-[var(--space-1)]"
              key={color}
            >
              <ImagePlaceholder color={color} name={`${color} Item`} size="m" />
              <Typography color="text-secondary" variant="caption">
                {color}
              </Typography>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-[var(--space-1-5)]">
        <Typography color="text-secondary" variant="subtitle2">
          Explicit override tones
        </Typography>
        <div className="flex flex-wrap items-center gap-[var(--space-2)]">
          {(['success', 'error'] satisfies readonly ImagePlaceholderColor[]).map(
            (color) => (
              <div
                className="flex flex-col items-center gap-[var(--space-1)]"
                key={color}
              >
                <ImagePlaceholder color={color} name={`${color} Item`} size="m" />
                <Typography color="text-secondary" variant="caption">
                  {color}
                </Typography>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  ),
};

export const ProductList: Story = {
  render: () => (
    <ul className="flex max-w-[360px] flex-col divide-y divide-[var(--divider)] rounded-[var(--radius-1-5)] border border-border bg-card">
      {productItems.map((item) => (
        <li
          className="flex items-center gap-[var(--space-2)] px-[var(--space-2)] py-[var(--space-1-5)]"
          key={item.name}
        >
          <ImagePlaceholder name={item.name} size="m" />
          <div className="flex min-w-0 flex-col gap-[var(--space-2px)]">
            <Typography variant="subtitle2">{item.name}</Typography>
            <Typography color="text-secondary" variant="body2">
              {item.code}
            </Typography>
          </div>
        </li>
      ))}
    </ul>
  ),
};

export const InitialsEdgeCases: Story = {
  render: () => {
    const samples = [
      'Penne Pasta 500 g',
      'Espresso',
      'Coffee 250g',
      'Salt & Pepper',
      'Éclair Café',
      '2026',
    ];

    return (
      <div className="flex flex-wrap gap-[var(--space-3)]">
        {samples.map((sample) => (
          <div
            className="flex flex-col items-center gap-[var(--space-1)]"
            key={sample}
          >
            <ImagePlaceholder name={sample} size="m" />
            <Typography color="text-secondary" variant="caption">
              {sample}
            </Typography>
          </div>
        ))}
      </div>
    );
  },
};

export const StandaloneAccessible: Story = {
  args: {
    'aria-label': 'Basmati Rice 1 kg',
    name: 'Basmati Rice 1 kg',
    size: 'l',
  },
};

export const IconFallback: Story = {
  args: {
    'aria-label': 'Product image unavailable',
    icon: <Package aria-hidden="true" />,
    name: '',
    size: 'm',
  },
};
