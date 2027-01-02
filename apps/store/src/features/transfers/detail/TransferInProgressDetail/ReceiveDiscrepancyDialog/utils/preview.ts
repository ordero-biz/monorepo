// Keep the first match, as the original per-row search did.
export const indexPreviews = <T extends { transferEntryId: number }>(
  previews: readonly T[] = []
) => {
  const byId = new Map<number, T>();
  for (const preview of previews) {
    if (!byId.has(preview.transferEntryId))
      byId.set(preview.transferEntryId, preview);
  }
  return byId;
};

export const getSurplusAmount = (
  unitCost: number | undefined,
  difference: number
) => (unitCost ?? 0) * difference;
