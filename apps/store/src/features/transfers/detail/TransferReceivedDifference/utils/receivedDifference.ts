export const getReceivedDifference = (
  sentQuantity: number,
  receivedQuantity: number | undefined
) =>
  receivedQuantity === undefined
    ? undefined
    : Number((receivedQuantity - sentQuantity).toFixed(3));
