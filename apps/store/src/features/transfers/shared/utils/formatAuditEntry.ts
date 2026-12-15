import type { Localization } from '@ordero/localization';

export const formatAuditEntry = (
  formatDateTime: Localization['formatDateTime'],
  timestamp: string | null,
  actor: string | null
) => {
  if (!timestamp) {
    return actor || null;
  }

  const date = new Date(timestamp);
  const formattedDate = Number.isNaN(date.getTime())
    ? timestamp
    : formatDateTime(date, { dateStyle: 'medium', timeStyle: 'short' });

  return [formattedDate, actor].filter(Boolean).join(' · ');
};
