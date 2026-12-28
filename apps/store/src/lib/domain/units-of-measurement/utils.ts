type UnitOfMeasurementLabelInput = {
  name: string;
  symbol?: string | null;
};

export const getUnitOfMeasurementLabel = (unit: UnitOfMeasurementLabelInput) =>
  unit.symbol ? `${unit.name} (${unit.symbol})` : unit.name;

export const getUnitOfMeasurementShortLabel = (
  unit: UnitOfMeasurementLabelInput
) => unit.symbol || unit.name;
