import { useSelector } from '@tanstack/react-store';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import type { EditorState, RecoveryOptions } from '../types';
import { isEntryErrors } from '../utils/collectionErrors';

const invalidControl =
  'input[aria-invalid="true"],textarea[aria-invalid="true"],select[aria-invalid="true"]';

export const useCollectionErrorRecovery = <State extends EditorState>({
  handledAttempt,
  store,
  selectErrors,
  entries,
  disabled,
  pinRow,
  bodyRef,
}: RecoveryOptions<State>) => {
  const summary = useRef<HTMLElement>(null);
  const attempts = useSelector(store, (state) => state.submissionAttempts);
  const submitting = useSelector(store, (state) => state.isSubmitting);
  const client = useSelector(store, (state) => selectErrors(state)?.onChange);
  const server = useSelector(store, (state) => selectErrors(state)?.onSubmit);
  const { count, first, rowNumber } = useMemo(() => {
    const ids = new Set<string>();
    for (const errors of [client, server]) {
      if (isEntryErrors(errors)) {
        for (const key of errors.cells.keys())
          ids.add(key.slice(0, key.lastIndexOf('.')));
      }
    }
    let count = 0;
    let firstIndex = -1;
    for (let i = 0; i < entries.length && count < ids.size; i++) {
      if (!ids.has(entries[i].clientId)) continue;
      if (count === 0) firstIndex = i;
      count++;
    }
    return {
      count,
      first: entries[firstIndex]?.clientId,
      rowNumber: firstIndex + 1,
    };
  }, [entries, client, server]);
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
  const recover = useCallback(
    (includeHeader: boolean) => {
      const editor = summary.current?.closest('form');
      if (!editor) return;
      cancelAnimationFrame(frame.current);
      const header = includeHeader
        ? editor
            .querySelector('[data-entry-information]')
            ?.querySelector<HTMLElement>(invalidControl)
        : undefined;
      if (!header && !first && !hasNotices) return;
      const findRow = () => {
        const index = entries.findIndex((entry) => entry.clientId === first);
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
    [first, entries, pinRow, bodyRef, hasNotices]
  );
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useLayoutEffect(() => {
    if (disabled || submitting || attempts === handledAttempt.current) return;
    handledAttempt.current = attempts;
    recover(true);
  }, [disabled, submitting, attempts, recover, handledAttempt]);
  const show = attempts > 0 && first !== undefined;
  return {
    summary,
    show,
    notices,
    rowNumber,
    count,
    disabled,
    goToFirstError: () => recover(false),
  };
};
