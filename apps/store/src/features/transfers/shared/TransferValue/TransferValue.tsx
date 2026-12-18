import { Typography } from '@ordero/ui';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import type { TransferValueProps } from './types';

// Mirrors the card title and description; the term stays first for assistive technology.
export const TransferValue = ({ label, value }: TransferValueProps) => (
  <dl className="flex shrink-0 flex-col-reverse items-end gap-[var(--space-0-5)] text-right">
    <dt>
      <Typography color="text-secondary" variant="caption">
        {label} · at cost
      </Typography>
    </dt>
    <dd className="tabular-nums">
      <Typography variant="subtitle1">
        <span className="font-700">
          {typeof value === 'number' && Number.isFinite(value) ? (
            <CurrencyValue currency="USD" value={value} />
          ) : (
            '-'
          )}
        </span>
      </Typography>
    </dd>
  </dl>
);
