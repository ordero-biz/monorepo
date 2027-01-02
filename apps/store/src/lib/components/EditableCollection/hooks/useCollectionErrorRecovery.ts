import { useSelector } from '@tanstack/react-store';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import type { EditorState, RecoveryOptions } from '../types';
import { getCollectionErrorSummary } from '../utils/getCollectionErrorSummary';

const invalidControl =
  ':is(input,textarea,select)[aria-invalid="true"]:not(:disabled,[aria-disabled="true"])';

export const useCollectionErrorRecovery = <State extends EditorState>({
  handledAttempt,
  blurredFields,
  store,
  selectErrors,
  entries,
  disabled,
  prerequisiteRef,
  revealInvalidCell,
  scrollToRow,
  pinRow,
  bodyRef,
}: RecoveryOptions<State>) => {
  const summary = useRef<HTMLElement>(null);
  const attempts = useSelector(store, (state) => state.submissionAttempts);
  const submitting = useSelector(store, (state) => state.isSubmitting);
  const interaction = useSelector(blurredFields, (state) =>
    state.submittedIds ? state : undefined
  );
  const client = useSelector(store, (state) => selectErrors(state)?.onChange);
  const server = useSelector(store, (state) => selectErrors(state)?.onSubmit);
  const { count, first, rowNumber, notices } = useMemo(
    () =>
      getCollectionErrorSummary({
        entries,
        interaction,
        onChange: client,
        onSubmit: server,
      }),
    [entries, client, server, interaction]
  );
  const hasNotices = notices.length > 0;
  const frame = useRef<number>(0);
  const recover = useCallback(
    (includeHeader: boolean) => {
      const editor = summary.current?.closest('form, [data-entry-editor]');
      if (!editor) return;
      cancelAnimationFrame(frame.current);
      const header = includeHeader
        ? editor.querySelector('[data-entry-information]')
        : null;
      if (!header && !first && !hasNotices) return;
      const findRow = () => {
        const index = entries.findIndex((entry) => entry.clientId === first);
        const body = bodyRef.current;
        return body?.querySelector('tr[data-index]')
          ? body.querySelector(`tr[data-index="${index}"]`)
          : body?.rows[index];
      };
      // Only request a window change for a control that isn't mounted yet.
      const resolveCell = first ? revealInvalidCell?.(first) : undefined;
      if (first && !resolveCell && !findRow()) pinRow(first);
      // Focus once after the row mounts and the dialog releases focus.
      const focus = () => {
        // Comboboxes may still be disabled during the submit layout effect.
        // Check eligibility after they have applied the new pending state.
        const prerequisite = first ? prerequisiteRef?.current : null;
        const control =
          header?.querySelector<HTMLElement>(invalidControl) ??
          (prerequisite?.matches(':disabled,[aria-disabled="true"]')
            ? null
            : prerequisite) ??
          (resolveCell
            ? resolveCell()
            : first
              ? findRow()?.querySelector<HTMLElement>(invalidControl)
              : null);
        if (!control && !first && !hasNotices) return;
        control?.focus({ preventScroll: true });
        if (control && document.activeElement === control) {
          control.scrollIntoView?.({ block: 'center', inline: 'nearest' });
          // Keep the target visible as newly mounted rows replace their estimated heights.
          if (scrollToRow && first && bodyRef.current?.contains(control))
            scrollToRow(rowNumber - 1);
        } else {
          summary.current?.focus({ preventScroll: true });
        }
      };
      frame.current = requestAnimationFrame(focus);
    },
    [
      first,
      scrollToRow,
      rowNumber,
      revealInvalidCell,
      entries,
      pinRow,
      bodyRef,
      hasNotices,
      prerequisiteRef,
    ]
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
