import { Button } from '@ordero/ui';
import { useStore } from '@tanstack/react-form';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import { EntryErrors } from './entryCollection';
import type { SupplyEntriesProps, SupplyTableRow } from './types';

type Props = Pick<SupplyEntriesProps, 'form' | 'disabled'> & {
  entries: SupplyTableRow[];
  pinRow: (id: string) => void;
};

const invalidControl =
  'input[aria-invalid="true"],textarea[aria-invalid="true"],select[aria-invalid="true"]';

export function EntryErrorSummary({ form, entries, disabled, pinRow }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const attempts = useStore(form.store, (state) => state.submissionAttempts);
  const submitting = useStore(form.store, (state) => state.isSubmitting);
  const client = useStore(
    form.store,
    (state) => state.fieldMeta.supplyEntries?.errorMap.onChange
  );
  const server = useStore(
    form.store,
    (state) => state.fieldMeta.supplyEntries?.errorMap.onSubmit
  );
  const invalid = useMemo(() => {
    const ids = new Set<string>();
    for (const errors of [client, server]) {
      if (errors instanceof EntryErrors) {
        for (const key of errors.keys())
          ids.add(key.slice(0, key.lastIndexOf('.')));
      }
    }
    return ids.size ? entries.filter((entry) => ids.has(entry.clientId)) : [];
  }, [entries, client, server]);
  const first = invalid[0]?.clientId;
  const frame = useRef<number>(0);
  const handled = useRef(0);
  const recover = useCallback(
    (includeHeader: boolean) => {
      const editor = root.current?.closest('form');
      if (!editor) return;
      cancelAnimationFrame(frame.current);
      const header = includeHeader
        ? Array.from(editor.querySelectorAll<HTMLElement>(invalidControl)).find(
            (el) => !el.closest('table')
          )
        : undefined;
      if (!header && !first) return;
      const findRow = () => {
        const index = form.state.values.supplyEntries.findIndex(
          (entry) => entry.clientId === first
        );
        const body = editor.querySelector('tbody');
        return body?.querySelector('tr[data-index]')
          ? body.querySelector(`tr[data-index="${index}"]`)
          : body?.rows[index];
      };
      // Only request a window change for a control that isn't mounted yet.
      if (!header && first && !findRow()) pinRow(first);
      // Focus once after the row mounts and the dialog releases focus.
      const focus = () => {
        const target =
          header ?? findRow()?.querySelector<HTMLElement>(invalidControl);
        if (!target) return;
        target.focus({ preventScroll: true });
        target.scrollIntoView?.({ block: 'center', inline: 'nearest' });
      };
      frame.current = requestAnimationFrame(focus);
    },
    [first, form, pinRow]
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
      ref={root}
      className="flex flex-wrap items-center gap-[var(--space-1)]"
    >
      <output aria-atomic="true">
        {show &&
          `${invalid.length} ${invalid.length === 1 ? 'product needs' : 'products need'} attention. First error in row ${entries.indexOf(invalid[0]) + 1}.`}
      </output>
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
