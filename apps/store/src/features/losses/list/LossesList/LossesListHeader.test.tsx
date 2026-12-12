import { screen, within } from '@testing-library/react';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { LossesListHeader } from './LossesListHeader';

const { setup } = prepareStoreSetup({
  component: LossesListHeader,
});

describe('LossesListHeader', () => {
  it('renders the losses title and breadcrumb', () => {
    setup();

    expect(screen.getByRole('heading', { name: 'Losses list' })).toBeVisible();
    expect(
      within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByText(
        'Losses'
      )
    ).toHaveAttribute('aria-current', 'page');
  });
});
