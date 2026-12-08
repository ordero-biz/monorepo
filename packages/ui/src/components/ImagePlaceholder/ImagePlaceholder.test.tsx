import { prepareSetup } from '@ordero/test-config/react';
import { screen } from '@testing-library/react';
import { Package } from 'lucide-react';
import { ImagePlaceholder } from './ImagePlaceholder';
import type { ImagePlaceholderProps } from './types';
import {
  getImagePlaceholderColor,
  getImagePlaceholderInitials,
  IMAGE_PLACEHOLDER_AUTO_COLORS,
  resolveImagePlaceholderColor,
} from './utils';

describe('ImagePlaceholder', () => {
  const { setup } = prepareSetup<ImagePlaceholderProps>({
    component: ImagePlaceholder,
    props: {
      name: 'Penne Pasta 500 g',
    },
  });

  it('renders capitalized initials from the first two words of the item name', () => {
    setup({ name: 'Penne Pasta 500 g' });

    expect(screen.getByText('PP')).toBeInTheDocument();
  });

  it('ignores measurement numbers and punctuation when deriving initials', () => {
    setup({ name: 'Dark Chocolate 70%, 100 g' });

    expect(screen.getByText('DC')).toBeInTheDocument();
  });

  it('renders the first two letters capitalized for a single-word item', () => {
    setup({ name: 'espresso' });

    expect(screen.getByText('ES')).toBeInTheDocument();
  });

  it('uses the first two letters of a single word when followed only by numeric quantities', () => {
    setup({ name: 'Coffee 250g' });

    expect(screen.getByText('CO')).toBeInTheDocument();
  });

  it('ignores spaced measurement units after numeric quantities on single-word names', () => {
    expect(getImagePlaceholderInitials('Coffee 250 g')).toBe('CO');
    expect(getImagePlaceholderInitials('Milk 1 L')).toBe('MI');
    expect(getImagePlaceholderInitials('Мед 500 г')).toBe('МЕ');
    expect(getImagePlaceholderInitials('100% Arabica Coffee')).toBe('AC');
  });

  it('handles punctuation separators and accented or non-Latin characters', () => {
    expect(getImagePlaceholderInitials('Salt & Pepper')).toBe('SP');
    expect(getImagePlaceholderInitials('éclair café')).toBe('ÉC');
    expect(getImagePlaceholderInitials('соняшникова олія 1 л')).toBe('СО');
  });

  it('falls back to numeric tokens when the name has no letters and empty text when blank', () => {
    expect(getImagePlaceholderInitials('2026')).toBe('20');
    expect(getImagePlaceholderInitials('   ')).toBe('');
  });

  it('is decorative by default when aria-label is omitted', () => {
    setup({ name: 'Sunflower Oil 1 L' });

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('SO')).toHaveAttribute('aria-hidden', 'true');
  });

  it('exposes an img role and accessible name when aria-label is provided', () => {
    const { 'aria-label': ariaLabel } = setup({
      'aria-label': 'Basmati Rice 1 kg placeholder',
      name: 'Basmati Rice 1 kg',
    });

    const placeholder = screen.getByRole('img', { name: ariaLabel });

    expect(placeholder).toHaveTextContent('BR');
    expect(placeholder).not.toHaveAttribute('aria-hidden');
  });

  it('stays decorative when aria-label is whitespace only', () => {
    setup({
      'aria-label': '   ',
      name: 'Basmati Rice 1 kg',
    });

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('BR')).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders the fallback icon when name is omitted or blank', () => {
    setup({
      'aria-label': 'Product image unavailable',
      icon: <Package aria-hidden="true" data-testid="placeholder-icon" />,
      name: undefined,
    });

    const placeholder = screen.getByRole('img', {
      name: 'Product image unavailable',
    });

    expect(placeholder).toContainElement(
      screen.getByTestId('placeholder-icon')
    );
  });

  it('prefers initials over the fallback icon when name produces initials', () => {
    setup({
      icon: <Package aria-hidden="true" data-testid="placeholder-icon" />,
      name: 'Penne Pasta 500 g',
    });

    expect(screen.getByText('PP')).toBeInTheDocument();
    expect(screen.queryByTestId('placeholder-icon')).not.toBeInTheDocument();
  });
});

describe('resolveImagePlaceholderColor', () => {
  it('prefers explicit color, then non-blank seed, and falls back to name when seed is blank', () => {
    const name = 'Penne Pasta 500 g';
    const seed = 'SKU-9999';
    const nameColor = getImagePlaceholderColor(name);
    const seedColor = getImagePlaceholderColor(seed);

    expect(seedColor).not.toBe(nameColor);
    expect(resolveImagePlaceholderColor({ color: 'error', name, seed })).toBe(
      'error'
    );
    expect(resolveImagePlaceholderColor({ name, seed })).toBe(seedColor);
    expect(resolveImagePlaceholderColor({ name, seed: '' })).toBe(nameColor);
    expect(resolveImagePlaceholderColor({ name, seed: '   ' })).toBe(nameColor);
  });
});

describe('getImagePlaceholderColor', () => {
  it('deterministically returns a color from the curated 5-color soft palette', () => {
    const firstColor = getImagePlaceholderColor('Penne Pasta 500 g');
    const secondColor = getImagePlaceholderColor('  penne pasta 500 g  ');

    expect(IMAGE_PLACEHOLDER_AUTO_COLORS).toContain(firstColor);
    expect(firstColor).toBe(secondColor);
  });

  it('distributes varied item names across multiple soft palette colors', () => {
    const pickedColors = new Set(
      [
        'Penne Pasta 500 g',
        'Sunflower Oil 1 L',
        'Basmati Rice 1 kg',
        'Dark Chocolate 70%, 100 g',
        'Organic Oats 500 g',
        'Sparkling Water 1.5 L',
        'Roasted Almonds 200 g',
        'Green Tea 100 g',
      ].map((itemName) => getImagePlaceholderColor(itemName))
    );

    expect(pickedColors.size).toBeGreaterThanOrEqual(4);
  });

  it('falls back to neutral for an empty or whitespace seed', () => {
    expect(getImagePlaceholderColor('')).toBe('neutral');
    expect(getImagePlaceholderColor('   ')).toBe('neutral');
  });
});
