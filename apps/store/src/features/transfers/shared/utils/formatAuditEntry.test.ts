import { createLocalization } from '@ordero/localization';
import { formatAuditEntry } from './formatAuditEntry';

const { formatDateTime } = createLocalization({ locale: 'en-US' });

describe('formatAuditEntry', () => {
  it('joins the date and the actor', () => {
    expect(
      formatAuditEntry(
        formatDateTime,
        '2026-11-17T10:00:00Z',
        'owner@example.test'
      )
    ).toBe('Nov 17, 2026, 10:00 AM · owner@example.test');
  });

  it('returns only the date when the actor is missing', () => {
    expect(formatAuditEntry(formatDateTime, '2026-11-17T10:00:00Z', null)).toBe(
      'Nov 17, 2026, 10:00 AM'
    );
  });

  it('keeps an unparsable timestamp as is', () => {
    expect(formatAuditEntry(formatDateTime, 'not-a-date', 'owner')).toBe(
      'not-a-date · owner'
    );
  });

  it('returns only the actor when the date is missing', () => {
    expect(formatAuditEntry(formatDateTime, null, 'owner@example.test')).toBe(
      'owner@example.test'
    );
  });

  it('returns null when both are missing', () => {
    expect(formatAuditEntry(formatDateTime, null, null)).toBeNull();
    expect(formatAuditEntry(formatDateTime, null, '')).toBeNull();
  });
});
