import type { LossEntryFormValues } from '../types';

type MapLossFieldErrorsArgs = {
  fieldErrors?: Record<string, string>;
  submittedEntryIds: readonly string[];
  currentEntries: readonly LossEntryFormValues[];
};

export const mapLossFieldErrors = ({
  fieldErrors,
  submittedEntryIds,
  currentEntries,
}: MapLossFieldErrorsArgs): Record<string, string> => {
  const currentIndexes = new Map(
    currentEntries.map((entry, index) => [entry.clientId, index])
  );
  const mapped: Record<string, string> = {};

  for (const [name, message] of Object.entries(fieldErrors ?? {})) {
    let field = name
      .replace(/^warehouseId$/, 'warehouse')
      .replace(/^lossEntries\.(\d+)(?=\.|$)/, 'lossEntries[$1]');
    const entryPath = /^lossEntries\[(\d+)\](.*)$/.exec(field);

    if (entryPath) {
      const clientId = submittedEntryIds[Number(entryPath[1])];
      const index =
        clientId === undefined ? undefined : currentIndexes.get(clientId);
      // Never attach an unknown or removed row's error to another product.
      if (index === undefined) continue;
      field = `lossEntries[${index}]${entryPath[2]}`.replace(
        /\.(productVariant|unitOfMeasurement)Id$/,
        '.stockItem'
      );
    }

    mapped[field] = message;
  }

  return mapped;
};
