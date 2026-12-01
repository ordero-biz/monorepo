export const getReceivedDifference = (
  sentQuantity: number,
  receivedQuantity: number | undefined
) =>
  receivedQuantity === undefined ? undefined : receivedQuantity - sentQuantity;

export const formatReceivedDifference = (difference: number) =>
  `${difference > 0 ? '+' : '−'}${Math.abs(difference).toLocaleString(
    'en-US'
  )}`;
