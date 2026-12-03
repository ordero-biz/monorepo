import { formatDateTime } from '@/lib/utils/formatDate';

export const formatAuditEntry = (
  timestamp: string | null,
  actor: string | null
) => {
  if (!timestamp) {
    return actor || null;
  }

  return [formatDateTime(timestamp), actor].filter(Boolean).join(' · ');
};
