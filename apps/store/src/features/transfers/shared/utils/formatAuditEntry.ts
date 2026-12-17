import type { Localization } from '@ordero/localization';

type FormatAuditEntryArgs = {
  formatDateTime: Localization['formatDateTime'];
  timestamp: string | null;
  actor: string | null;
};

export const formatAuditEntry = ({
  formatDateTime,
  timestamp,
  actor,
}: FormatAuditEntryArgs) => {
  if (!timestamp) {
    return actor || null;
  }

  const date = new Date(timestamp);
  const formattedDate = Number.isNaN(date.getTime())
    ? timestamp
    : formatDateTime(date, { dateStyle: 'medium', timeStyle: 'short' });

  return [formattedDate, actor].filter(Boolean).join(' · ');
};
