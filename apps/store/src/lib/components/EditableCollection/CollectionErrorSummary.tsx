import { Button } from '@ordero/ui';
import { useCollectionErrorRecovery } from './hooks/useCollectionErrorRecovery';
import type { EditorState, RecoveryOptions } from './types';

// Subscribe here so correcting one error never wakes the whole table.
export const CollectionErrorSummary = <State extends EditorState>({
  itemLabel,
  ...options
}: RecoveryOptions<State> & { itemLabel: string }) => {
  const { summary, show, notices, rowNumber, count, disabled, goToFirstError } =
    useCollectionErrorRecovery(options);
  const hasNotices = notices.length > 0;
  return (
    <div
      hidden={!show && !hasNotices}
      className="flex min-w-0 flex-wrap items-center gap-[var(--space-1)] text-sm"
    >
      <section
        ref={summary}
        aria-label={hasNotices ? `${itemLabel} notices` : undefined}
        tabIndex={hasNotices ? 0 : -1}
        className="max-h-[20vh] min-w-0 overflow-y-auto wrap-anywhere text-swap-main-light-error"
      >
        {notices.map(({ rowNumber, message }) => (
          <span className="block" key={`${rowNumber ?? 0}:${message}`}>
            {rowNumber !== undefined && `Row ${rowNumber}: `}
            {message}
          </span>
        ))}
        {/* Keep the full notice list out of repeated live announcements. */}
        <output aria-atomic="true">
          {hasNotices && (
            <span className="sr-only">
              {notices.length} {itemLabel.toLowerCase()}{' '}
              {notices.length === 1 ? 'notice' : 'notices'}.{' '}
            </span>
          )}
          {show && hasNotices && `First editable error in row ${rowNumber}.`}
          {show &&
            !hasNotices &&
            `${count} ${itemLabel.toLowerCase()}${count === 1 ? ' needs' : 's need'} attention. First error in row ${rowNumber}.`}
        </output>
      </section>
      {show && (
        <Button
          type="button"
          size="s"
          variant="text"
          disabled={disabled}
          onClick={goToFirstError}
        >
          Go to first {itemLabel.toLowerCase()} error
        </Button>
      )}
    </div>
  );
};
