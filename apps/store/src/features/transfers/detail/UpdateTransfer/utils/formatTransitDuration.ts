const HOUR_IN_MS = 60 * 60 * 1000;
const DAY_IN_MS = 24 * HOUR_IN_MS;

export const formatTransitDuration = (
  startedAt: string | null | undefined,
  now: Date = new Date(),
  suffix = 'in transit'
): string | null => {
  if (!startedAt) {
    return null;
  }

  const startedTime = new Date(startedAt).getTime();
  const currentTime = now.getTime();

  if (Number.isNaN(startedTime) || Number.isNaN(currentTime)) {
    return null;
  }

  const elapsedMs = Math.max(0, currentTime - startedTime);

  if (elapsedMs < HOUR_IN_MS) {
    return `< 1h ${suffix}`;
  }

  if (elapsedMs < DAY_IN_MS) {
    const hours = Math.floor(elapsedMs / HOUR_IN_MS);
    return `${hours}h ${suffix}`;
  }

  const days = Math.floor(elapsedMs / DAY_IN_MS);
  return days === 1 ? `1 day ${suffix}` : `${days} days ${suffix}`;
};
