import { Button } from '@ordero/ui';
import { useSelector } from '@tanstack/react-store';
import {
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import { isEntryErrors } from './entryCollection';
import type { SupplyEntriesProps, SupplyTableRow } from './types';

type Props = Pick<SupplyEntriesProps, 'form' | 'disabled'> & {
  bodyRef: RefObject<HTMLTableSectionElement | null>;
  entries: SupplyTableRow[];
  pinRow: (id: string) => void;
};

const invalidControl =
  'input[aria-invalid="true"],textarea[aria-invalid="true"],select[aria-invalid="true"]';

export function EntryErrorSummary({
  form,
  entries,
  disabled,
  pinRow,
  bodyRef,
}: Props) {
  const summary = useRef<HTMLElement>(null);
  const attempts = useSelector(form.store, (state) => state.submissionAttempts);
  const submitting = useSelector(form.store, (state) => state.isSubmitting);
  const client = useSelector(
    form.store,
    (state) => state.fieldMeta.supplyEntries?.errorMap.onChange
  );
  const server = useSelector(
    form.store,
    (state) => state.fieldMeta.supplyEntries?.errorMap.onSubmit
  );
  const invalid = useMemo(() => {
    const ids = new Set<string>();
    for (const errors of [client, server]) {
      if (isEntryErrors(errors)) {
        for (const key of errors.cells.keys())
          ids.add(key.slice(0, key.lastIndexOf('.')));
      }
    }
    return ids.size ? entries.filter((entry) => ids.has(entry.clientId)) : [];
  }, [entries, client, server]);
  const first = invalid[0]?.clientId;
  const notices = useMemo(() => {
    if (!isEntryErrors(server)) return [];
    const messages = [...server.collection];
    if (!server.rows.size) return messages;
    entries.forEach((entry, index) => {
      for (const text of server.rows.get(entry.clientId) ?? []) {
        messages.push(`Row ${index + 1}: ${text}`);
      }
    });
    return [...new Set(messages)];
  }, [entries, server]);
  const hasNotices = notices.length > 0;
  const frame = useRef<number>(0);
  const handled = useRef(0);
  const recover = useCallback(
    (includeHeader: boolean) => {
      const editor = summary.current?.closest('form');
      if (!editor) return;
      cancelAnimationFrame(frame.current);
      const header = includeHeader
        ? editor
            .querySelector('[data-supply-information]')
            ?.querySelector<HTMLElement>(invalidControl)
        : undefined;
      if (!header && !first && !hasNotices) return;
      const findRow = () => {
        const index = form.state.values.supplyEntries.findIndex(
          (entry) => entry.clientId === first
        );
        const body = bodyRef.current;
        return body?.querySelector('tr[data-index]')
          ? body.querySelector(`tr[data-index="${index}"]`)
          : body?.rows[index];
      };
      // Only request a window change for a control that isn't mounted yet.
      if (!header && first && !findRow()) pinRow(first);
      // Focus once after the row mounts and the dialog releases focus.
      const focus = () => {
        const control =
          header ??
          (first
            ? findRow()?.querySelector<HTMLElement>(invalidControl)
            : null);
        control?.focus({ preventScroll: true });
        if (control && document.activeElement === control) {
          control.scrollIntoView?.({ block: 'center', inline: 'nearest' });
        } else {
          summary.current?.focus({ preventScroll: true });
        }
      };
      frame.current = requestAnimationFrame(focus);
    },
    [first, form, pinRow, bodyRef, hasNotices]
  );
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useLayoutEffect(() => {
    if (disabled || submitting || attempts === handled.current) return;
    handled.current = attempts;
    recover(true);
  }, [disabled, submitting, attempts, recover]);
  const show = attempts > 0 && first !== undefined;
  return (
    <div
      hidden={!show && !hasNotices}
      className="flex min-w-0 flex-wrap items-center gap-[var(--space-1)] text-sm"
    >
      <section
        ref={summary}
        aria-label={hasNotices ? 'Product notices' : undefined}
        tabIndex={hasNotices ? 0 : -1}
        className="max-h-[20vh] min-w-0 overflow-y-auto wrap-anywhere text-swap-main-light-error"
      >
        {notices.map((message) => (
          <span className="block" key={message}>
            {message}
          </span>
        ))}
        {/* Keep the full notice list out of repeated live announcements. */}
        <output aria-atomic="true">
          {hasNotices && (
            <span className="sr-only">
              {notices.length}{' '}
              {notices.length === 1 ? 'product notice' : 'product notices'}.{' '}
            </span>
          )}
          {show &&
            hasNotices &&
            `First editable error in row ${entries.indexOf(invalid[0]) + 1}.`}
          {show &&
            !hasNotices &&
            `${invalid.length} ${invalid.length === 1 ? 'product needs' : 'products need'} attention. First error in row ${entries.indexOf(invalid[0]) + 1}.`}
        </output>
      </section>
      {show && (
        <Button
          type="button"
          size="s"
          variant="text"
          disabled={disabled}
          onClick={() => recover(false)}
        >
          Go to first product error
        </Button>
      )}
    </div>
  );
}
