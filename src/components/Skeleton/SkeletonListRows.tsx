import type { FC } from 'react';

import { SkeletonTone } from '@/types/skeleton';
import { mergeClasses } from '@/utils/merge-classes';

import { SkeletonListRow } from './SkeletonListRow';
import { SkeletonShimmer, type SkeletonShimmerProps } from './SkeletonShimmer';
import { SKELETON_BAR_WIDTHS } from './constants';

/** Props for repeating icon-and-text skeleton rows under one shimmer. */
export interface SkeletonListRowsProps extends Omit<
  SkeletonShimmerProps,
  'children'
> {
  /** Number of placeholder rows. Non-finite and negative values render no rows. */
  rowCount: number;
}

/**
 * Repeated icon-and-text skeleton rows under one shimmer wave.
 * aliases: LoadingListRows|ListSkeleton
 * Design system 2.0
 *
 * The caller owns the row count, padding and timing. Widths cycle through the
 * kit scale and the text tones alternate. Use `SkeletonListRow` directly inside
 * an existing shimmer when a card or panel needs additional placeholders.
 *
 * Mount from `showPlaceholder` with `placeholderClassName` and add `label` only
 * when `showSkeleton` is true, so the live region exists before its message.
 * Omit `label` if the surrounding component already announces loading or use an
 * already-mounted external `LiveRegion` if the message must be present immediately.
 * `SkeletonShimmer` keeps its live region beside the busy container and its
 * placeholders hidden and inert.
 *
 * @example
 * ```tsx
 * const ModelPlaceholder = ({ isLoading }: { isLoading: boolean }) => {
 *   const { showPlaceholder, showSkeleton, placeholderClassName } = useSkeletonTiming(isLoading);
 *   return showPlaceholder ? (
 *     <SkeletonListRows
 *       rowCount={7}
 *       className={`px-4 py-3 ${placeholderClassName}`}
 *       label={showSkeleton ? 'Loading models' : undefined}
 *     />
 *   ) : null;
 * };
 * ```
 *
 * @param rowCount - Number of placeholder rows.
 * @param [className] - Layout, padding and timing classes for the shimmer container.
 * @param [label] - Localised loading announcement.
 * @param [active=true] - Run the shimmer wave; `false` leaves static placeholders.
 */
export const SkeletonListRows: FC<SkeletonListRowsProps> = ({
  rowCount,
  className,
  ...props
}) => {
  const count = Number.isFinite(rowCount)
    ? Math.max(0, Math.floor(rowCount))
    : 0;

  return (
    <SkeletonShimmer
      {...props}
      className={mergeClasses('flex flex-col gap-4', className)}
    >
      {Array.from({ length: count }, (_, index) => (
        <SkeletonListRow
          key={index}
          textWidth={SKELETON_BAR_WIDTHS[index % SKELETON_BAR_WIDTHS.length]}
          textTone={index % 2 === 0 ? SkeletonTone.Sunken : SkeletonTone.Base}
        />
      ))}
    </SkeletonShimmer>
  );
};
