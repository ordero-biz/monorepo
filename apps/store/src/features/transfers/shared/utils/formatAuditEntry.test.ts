import { formatAuditEntry } from './formatAuditEntry';

describe('formatAuditEntry', () => {
  it('joins the date and the actor', () => {
    expect(formatAuditEntry('2026-11-17T10:00:00Z', 'owner@example.test')).toBe(
      '17 Nov 2026, 10:00 · owner@example.test'
    );
  });

  it('returns only the date when the actor is missing', () => {
    expect(formatAuditEntry('2026-11-17T10:00:00Z', null)).toBe(
      '17 Nov 2026, 10:00'
    );
  });

  it('returns only the actor when the date is missing', () => {
    expect(formatAuditEntry(null, 'owner@example.test')).toBe(
      'owner@example.test'
    );
  });

  it('returns null when both are missing', () => {
    expect(formatAuditEntry(null, null)).toBeNull();
    expect(formatAuditEntry(null, '')).toBeNull();
  });
});
