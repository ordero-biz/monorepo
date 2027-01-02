import { indexPreviews } from './indexPreviews';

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
