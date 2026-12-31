import { Skeleton } from '@/ui/components/Skeleton';
import { cn } from '@/ui/lib/utils';

const INITIAL_SKELETON_WIDTHS = [
  '72%',
  '54%',
  '82%',
  '60%',
  '48%',
  '76%',
  '64%',
  '52%',
] as const;

const LOAD_MORE_SKELETON_WIDTHS = ['66%', '46%'] as const;

const skeletonListClassName =
  'flex shrink-0 flex-col gap-[var(--menu-list-spacing)]';

const skeletonRowClassName = 'cursor-default hover:bg-transparent';

type ComboboxSkeletonRowsProps = {
  mode: 'initial' | 'more';
  hasPrecedingOptions: boolean;
  rowClassName: string;
};

export const ComboboxSkeletonRows = ({
  mode,
  hasPrecedingOptions,
  rowClassName,
}: ComboboxSkeletonRowsProps) => {
  const widths =
    mode === 'initial' ? INITIAL_SKELETON_WIDTHS : LOAD_MORE_SKELETON_WIDTHS;

  return (
    <div
      aria-hidden="true"
      className={cn(
        skeletonListClassName,
        hasPrecedingOptions && 'mt-[var(--menu-list-spacing)]'
      )}
      data-slot="combobox-skeletons"
    >
      {widths.map((width) => (
        <div
          className={cn(rowClassName, skeletonRowClassName)}
          data-slot="combobox-skeleton-row"
          key={width}
        >
          <Skeleton width={width} />
        </div>
      ))}
    </div>
  );
};
