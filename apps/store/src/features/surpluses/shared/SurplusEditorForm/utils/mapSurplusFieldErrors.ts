import type { SurplusEntryFormValues } from '../types';

type MapSurplusFieldErrorsArgs = {
  fieldErrors?: Record<string, string>;
  submittedEntryIds: readonly string[];
  currentEntries: readonly SurplusEntryFormValues[];
};

export const mapSurplusFieldErrors = ({
  fieldErrors,
  submittedEntryIds,
  currentEntries,
}: MapSurplusFieldErrorsArgs): Record<string, string> => {
  const currentIndexes = new Map(
    currentEntries.map((entry, index) => [entry.clientId, index])
  );
  const mapped: Record<string, string> = {};

  for (const [name, message] of Object.entries(fieldErrors ?? {})) {
    let field = name
      .replace(/^warehouseId$/, 'warehouse')
      .replace(/^surplusEntries\.(\d+)(?=\.|$)/, 'surplusEntries[$1]');
    const entryPath = /^surplusEntries\[(\d+)\](.*)$/.exec(field);

    if (entryPath) {
      const clientId = submittedEntryIds[Number(entryPath[1])];
      const index =
        clientId === undefined ? undefined : currentIndexes.get(clientId);
      // Never attach an unknown or removed row's error to another product.
      if (index === undefined) continue;
      field = `surplusEntries[${index}]${entryPath[2]}`.replace(
        /\.(productVariant|unitOfMeasurement)Id$/,
        '.$1'
      );
    }

    mapped[field] = message;
  }

  return mapped;
};
