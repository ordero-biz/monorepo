import { useLocalization } from '@ordero/localization/react';
import { Chip, Typography } from '@ordero/ui';
import type { TransferReceivedDifferenceProps } from './types';

export const TransferReceivedDifference = ({
  difference,
}: TransferReceivedDifferenceProps) => {
  const { formatNumber } = useLocalization();

  if (difference) {
    return (
      <Chip color={difference > 0 ? 'info' : 'warning'} size="s" variant="soft">
        {formatNumber(difference, { signDisplay: 'exceptZero' })}
      </Chip>
    );
  }

  return (
    <Typography color="text-disabled" variant="body2">
      {difference === 0 ? formatNumber(0) : '-'}
    </Typography>
  );
};
