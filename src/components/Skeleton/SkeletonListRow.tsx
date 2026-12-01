import type { FC } from 'react';

import { DIAL_KIT_CLASS } from '@/constants/public-class-names';
import { SkeletonTone, SkeletonVariant } from '@/types/skeleton';
import { mergeClasses } from '@/utils/merge-classes';

import { Skeleton } from './Skeleton';
import {
  SKELETON_BAR_CLASS_NAME,
  SKELETON_BAR_HEIGHT,
  SKELETON_BAR_WIDTHS,
  SKELETON_CIRCLE_SIZE_LIST,
  SKELETON_SHORT_BAR_WIDTH,
} from './constants';

/** Props for one decorative icon-and-text placeholder row. */
export interface SkeletonListRowProps {
  /** Diameter of the icon placeholder, in pixels. Defaults to the list size (24). */
  iconSize?: number;
  /** Width of the primary bar. Percentages use the space after the icon; 0 or an empty string leaves it full-width. Defaults to 70%. */
  textWidth?: string | number;
  /** Tone of the primary text bar. Defaults to `SkeletonTone.Sunken`. */
  textTone?: SkeletonTone;
  /** Add a base-tone bar below the primary text, capped at 80% of its width. Defaults to `false`. */
  showSecondaryLine?: boolean;
  /** Additional layout classes for the row. */
  className?: string;
}

/**
 * One decorative icon-and-text skeleton row.
 * aliases: IconTextSkeleton|SkeletonRow
 * Design system 2.0
 *
 * Use inside `SkeletonShimmer`, which supplies the wave, busy state and loading
 * announcement. This row adds no shimmer or live region of its own, so it can
 * also sit alongside other placeholders in a card or panel. Its shapes are
 * static on their own and `aria-hidden`.
 *
 * @example
 * ```tsx
 * <SkeletonShimmer>
 *   <SkeletonListRow
 *     iconSize={SKELETON_CIRCLE_SIZE_CARD}
 *     textWidth="70%"
 *     showSecondaryLine
 *   />
 * </SkeletonShimmer>
 * ```
 *
 * @param [iconSize=24] - Diameter of the icon placeholder, in pixels.
 * @param [textWidth='70%'] - Width of the primary bar; percentages use the space after the icon.
 * @param [textTone=SkeletonTone.Sunken] - Tone of the primary text bar.
 * @param [showSecondaryLine=false] - Add a base-tone bar capped at 80% of the primary width.
 * @param [className] - Additional layout classes for the row.
 */
export const SkeletonListRow: FC<SkeletonListRowProps> = ({
  iconSize = SKELETON_CIRCLE_SIZE_LIST,
  textWidth = SKELETON_BAR_WIDTHS[0],
  textTone = SkeletonTone.Sunken,
  showSecondaryLine = false,
  className,
}) => {
  const primaryBar = (
    <Skeleton
      variant={SkeletonVariant.Text}
      width={showSecondaryLine ? '100%' : textWidth}
      height={SKELETON_BAR_HEIGHT}
      tone={textTone}
      active={false}
      className={mergeClasses(SKELETON_BAR_CLASS_NAME, 'min-w-0 max-w-full')}
    />
  );

  return (
    <div
      aria-hidden="true"
      className={mergeClasses(
        'flex items-center gap-3',
        className,
        DIAL_KIT_CLASS.skeletonListRow,
      )}
    >
      <Skeleton
        variant={SkeletonVariant.Circular}
        width={iconSize}
        height={iconSize}
        tone={SkeletonTone.Sunken}
        active={false}
        className="shrink-0"
      />
      <div className="min-w-0 flex-1">
        {showSecondaryLine ? (
          /* Keep both bars within the caller's primary width. */
          <div
            className="flex max-w-full flex-col gap-3"
            style={{ width: textWidth || undefined }}
          >
            {primaryBar}
            <Skeleton
              variant={SkeletonVariant.Text}
              width={SKELETON_SHORT_BAR_WIDTH}
              height={SKELETON_BAR_HEIGHT}
              tone={SkeletonTone.Base}
              active={false}
              className={mergeClasses(SKELETON_BAR_CLASS_NAME, 'max-w-4/5')}
            />
          </div>
        ) : (
          primaryBar
        )}
      </div>
    </div>
  );
};
