import { getSurplusAmount, indexPreviews } from './preview';

it('keeps the first preview per transfer entry and leaves absent entries unset', () => {
  const first = { transferEntryId: 20, suggestedUnitCost: 0 };
  const other = { transferEntryId: 10, suggestedUnitCost: 4 };
  const previews = indexPreviews([
    first,
    other,
    { ...first, suggestedUnitCost: 6 },
  ]);
  expect(previews.get(10)).toBe(other);
  expect(previews.get(20)).toBe(first);
  expect(previews.has(30)).toBe(false);
  expect(indexPreviews(undefined).size).toBe(0);
});

it('uses the extra quantity for the amount and previews an empty price as zero', () => {
  expect(getSurplusAmount(1.85, 5)).toBe(9.25);
  expect(getSurplusAmount(0, 5)).toBe(0);
  expect(getSurplusAmount(undefined, 5)).toBe(0);
});
