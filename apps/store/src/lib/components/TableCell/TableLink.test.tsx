import { screen } from '@testing-library/react';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { TableLink } from './TableLink';
import type { TableLinkProps } from './types';

const { setup } = prepareStoreSetup<TableLinkProps>({
  component: TableLink,
  props: {
    children: 'Running Shoes',
    href: '/products/2',
  },
});

describe('TableLink', () => {
  it('renders a primary semibold link with hover, focus, and touch underline classes', () => {
    setup();

    const link = screen.getByRole('link', { name: 'Running Shoes' });

    expect(link).toHaveAttribute('href', '/products/2');
    expect(link).toHaveClass(
      'font-600',
      'hover:underline',
      'focus-visible:ring-2',
      '[@media(hover:none)]:underline'
    );
  });

  it('omits semibold weight when emphasis is secondary', () => {
    setup({ emphasis: 'secondary' });

    const link = screen.getByRole('link', { name: 'Running Shoes' });

    expect(link).not.toHaveClass('font-600');
    expect(link).toHaveClass('hover:underline', '[@media(hover:none)]:underline');
  });
});
