import { screen, within } from '@testing-library/react';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { SurplusesListHeader } from './SurplusesListHeader';

const { setup } = prepareStoreSetup({
  component: SurplusesListHeader,
});

describe('SurplusesListHeader', () => {
  it('renders the surpluses title and breadcrumb', () => {
    setup();

    expect(
      screen.getByRole('heading', { name: 'Surpluses list' })
    ).toBeVisible();
    expect(
      within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByText(
        'Surpluses'
      )
    ).toHaveAttribute('aria-current', 'page');
  });
});
