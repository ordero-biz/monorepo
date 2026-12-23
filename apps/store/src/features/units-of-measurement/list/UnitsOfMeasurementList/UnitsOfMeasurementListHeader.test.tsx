import { screen } from '@testing-library/react';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { UnitsOfMeasurementListHeader } from './UnitsOfMeasurementListHeader';

vi.mock('../CreateUnitOfMeasurement', () => ({
  CreateUnitOfMeasurementDialogTrigger: () => (
    <button type="button">Add unit of measurement</button>
  ),
}));

const { setup } = prepareStoreSetup({
  component: UnitsOfMeasurementListHeader,
});

describe('UnitsOfMeasurementListHeader', () => {
  it('renders the units of measurement title and create action', () => {
    setup();

    expect(
      screen.getByRole('heading', { name: 'Units of measurement' })
    ).toBeVisible();
    expect(
      screen.queryByRole('navigation', { name: 'Breadcrumb' })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Add unit of measurement' })
    ).toBeVisible();
  });
});
