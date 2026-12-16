import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductGroupDetails } from '@/lib/domain/products/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { ProductVariantsSection } from './ProductVariantsSection';
import type { ProductVariantsSectionProps } from './types';

const replaceBrowserUrl = window.history.replaceState.bind(window.history);

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  usePathname: () => '/products/42',
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const createProductFixture = (
  overrides: Partial<ProductGroupDetails> = {}
): ProductGroupDetails => ({
  id: 42,
  name: 'Classic Cotton Tee',
  description: '280gsm organic cotton',
  status: PRODUCT_STATUS.ACTIVE,
  createdAt: '2026-07-03T07:20:30.291Z',
  category: {
    id: 2,
    name: 'Apparel',
    createdAt: '2026-07-01T07:20:30.291Z',
  },
  productVariants: [
    {
      id: 101,
      name: 'Classic Cotton Tee Navy S',
      description: 'Navy small description',
      status: PRODUCT_STATUS.ACTIVE,
      sku: 'TEE-NVY-S',
      barcode: '5060891240007',
      createdAt: '2026-07-03T07:20:30.291Z',
      productVariantAttributeValues: [
        {
          id: 1,
          attribute: {
            id: 10,
            name: 'Color',
            sortOrder: 1,
            createdAt: '2026-07-01T07:20:30.291Z',
          },
          attributeValue: {
            id: 11,
            name: 'Navy',
            sortOrder: 1,
            createdAt: '2026-07-01T07:20:30.291Z',
          },
        },
      ],
    },
    {
      id: 102,
      name: 'Classic Cotton Tee Olive M',
      description: '',
      status: PRODUCT_STATUS.DRAFT,
      sku: 'TEE-OLV-M',
      barcode: '5060891240014',
      createdAt: '2026-07-03T07:20:30.291Z',
      productVariantAttributeValues: [],
    },
  ],
  ...overrides,
});

const { setup } = prepareStoreSetup<ProductVariantsSectionProps>({
  component: ProductVariantsSection,
  props: {
    product: createProductFixture(),
  },
});

describe('ProductVariantsSection', () => {
  let pushStateSpy: ReturnType<typeof vi.spyOn>;
  let replaceStateSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    replaceBrowserUrl(null, '', '/products/42');
    pushStateSpy = vi.spyOn(window.history, 'pushState');
    replaceStateSpy = vi.spyOn(window.history, 'replaceState');
  });

  afterEach(() => {
    pushStateSpy.mockRestore();
    replaceStateSpy.mockRestore();
    replaceBrowserUrl(null, '', '/');
  });

  it('pushes ?variant when selecting from the list and replaces ?variant when stepping next and previous', async () => {
    const user = userEvent.setup();
    const { renderResult } = setup();

    const variantsRegion = screen.getByRole('region', {
      name: 'Product variants',
    });
    expect(screen.getByText('Variant 1 of 2')).toBeVisible();

    await user.click(
      within(variantsRegion).getByRole('button', {
        name: /Classic Cotton Tee Olive M/i,
      })
    );

    expect(pushStateSpy).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        __orderoProductVariantHistory: {
          depth: 1,
          pathname: '/products/42',
        },
      }),
      '',
      '/products/42?variant=102'
    );
    expect(replaceStateSpy).not.toHaveBeenCalled();

    renderResult.rerender({});

    expect(screen.getByText('Variant 2 of 2')).toBeVisible();

    const nextVariantButton = screen.getByRole('button', {
      name: 'Next variant',
    });
    nextVariantButton.focus();
    await user.keyboard('{Enter}');

    expect(pushStateSpy).toHaveBeenCalledTimes(1);
    expect(replaceStateSpy).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        __orderoProductVariantHistory: {
          depth: 1,
          pathname: '/products/42',
        },
      }),
      '',
      '/products/42?variant=101'
    );

    renderResult.rerender({});

    expect(screen.getByText('Variant 1 of 2')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Next variant' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Previous variant' }));

    expect(pushStateSpy).toHaveBeenCalledTimes(1);
    expect(replaceStateSpy).toHaveBeenCalledTimes(2);
    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        __orderoProductVariantHistory: {
          depth: 1,
          pathname: '/products/42',
        },
      }),
      '',
      '/products/42?variant=102'
    );
  });

  it('replaces ?variant when jumping to a variant from the combobox', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('combobox', { name: 'Jump to variant' }));
    await user.click(
      await screen.findByRole('option', {
        name: 'TEE-OLV-M — Classic Cotton Tee Olive M',
      })
    );

    expect(pushStateSpy).not.toHaveBeenCalled();
    expect(replaceStateSpy).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        __orderoProductVariantHistory: {
          depth: 0,
          pathname: '/products/42',
        },
      }),
      '',
      '/products/42?variant=102'
    );
  });

  it('clears ?variant and preserves other URL parameters when clicking Back to variants', async () => {
    replaceBrowserUrl(null, '', '/products/42?variant=102');
    const user = userEvent.setup();
    setup();

    replaceBrowserUrl(null, '', '/products/42?variant=102&tab=variants');
    await user.click(screen.getByRole('button', { name: /Back to variants/i }));

    expect(pushStateSpy).not.toHaveBeenCalled();
    expect(replaceStateSpy).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        __orderoProductVariantHistory: {
          depth: 0,
          pathname: '/products/42',
        },
      }),
      '',
      '/products/42?tab=variants'
    );
  });

  it('filters variants by search query and status, and resets via Clear filters', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Draft (1)' }));

    const variantsRegion = screen.getByRole('region', {
      name: 'Product variants',
    });

    expect(
      within(variantsRegion).queryByRole('button', {
        name: /Classic Cotton Tee Navy S/i,
      })
    ).not.toBeInTheDocument();
    expect(
      within(variantsRegion).getByRole('button', {
        name: /Classic Cotton Tee Olive M/i,
      })
    ).toBeVisible();

    await user.type(screen.getByLabelText('Search variants'), 'nonexistent');

    expect(
      screen.getByText('No variants match your current search or filter.')
    ).toBeVisible();
    expect(
      screen.getByText('Select a variant to view its details.')
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(
      screen.getByRole('button', { name: /Classic Cotton Tee Navy S/i })
    ).toBeVisible();
  });

  it('falls back to the first filtered variant and steps within filtered variants when ?variant is excluded', async () => {
    replaceBrowserUrl(null, '', '/products/42?variant=101');
    const user = userEvent.setup();
    setup({
      product: createProductFixture({
        productVariants: [
          ...(createProductFixture().productVariants ?? []),
          {
            id: 103,
            name: 'Classic Cotton Tee Sand L',
            description: '',
            status: PRODUCT_STATUS.DRAFT,
            sku: 'TEE-SND-L',
            barcode: '5060891240021',
            createdAt: '2026-07-03T07:20:30.291Z',
            productVariantAttributeValues: [],
          },
        ],
      }),
    });

    await user.click(screen.getByRole('button', { name: 'Draft (2)' }));

    expect(screen.getByText('Variant 1 of 2')).toBeVisible();
    expect(
      screen.queryByText('Classic Cotton Tee Navy S')
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('combobox', { name: 'Jump to variant' })
    ).toHaveValue('TEE-OLV-M — Classic Cotton Tee Olive M');

    await user.click(screen.getByRole('button', { name: 'Next variant' }));

    expect(pushStateSpy).not.toHaveBeenCalled();
    expect(replaceStateSpy).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        __orderoProductVariantHistory: {
          depth: 0,
          pathname: '/products/42',
        },
      }),
      '',
      '/products/42?variant=103'
    );
  });

  it('does not push a duplicate history entry when clicking the already-selected ?variant', async () => {
    replaceBrowserUrl(null, '', '/products/42?variant=101');
    const user = userEvent.setup();
    setup();

    await user.click(
      screen.getByRole('button', { name: /Classic Cotton Tee Navy S/i })
    );

    expect(pushStateSpy).not.toHaveBeenCalled();
    expect(replaceStateSpy).not.toHaveBeenCalled();
  });

  it('shows Draft explanation only for Draft variants and adapts copy when product is Draft', () => {
    replaceBrowserUrl(null, '', '/products/42?variant=101');
    setup();

    expect(screen.queryByRole('note')).not.toBeInTheDocument();
    const variantSummary = within(
      screen.getByRole('region', { name: 'Variant summary' })
    );

    expect(variantSummary.getByText('CC')).toBeVisible();
    expect(variantSummary.getByText('Color:')).toBeVisible();
    expect(variantSummary.getByText('Navy')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Copy SKU' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Copy barcode' })).toBeVisible();
  });

  it('explains that the product must be activated first when both product and variant are Draft', () => {
    replaceBrowserUrl(null, '', '/products/42?variant=102');
    setup({
      product: createProductFixture({ status: PRODUCT_STATUS.DRAFT }),
    });

    expect(
      screen.getByText(
        /Activate the product first before activating this variant/i
      )
    ).toBeVisible();
  });

  it('explains that a Draft variant under an Active product cannot be supplied or sold yet', () => {
    replaceBrowserUrl(null, '', '/products/42?variant=102');
    setup({
      product: createProductFixture({ status: PRODUCT_STATUS.ACTIVE }),
    });

    expect(
      screen.getByText(
        /This variant cannot be supplied or sold until you activate it/i
      )
    ).toBeVisible();
  });

  it('hides the detail pane when the product has no variants', () => {
    setup({
      product: createProductFixture({ productVariants: [] }),
    });

    expect(
      screen.getByText('No variants found for this product.')
    ).toBeVisible();
    expect(
      screen.queryByRole('region', { name: 'Selected variant details' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('Select a variant to view its details.')
    ).not.toBeInTheDocument();
  });
});
