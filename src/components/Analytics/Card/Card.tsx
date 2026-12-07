import type { FC, ReactNode } from 'react';

import { DIAL_KIT_CLASS } from '@/constants/public-class-names';
import { Badge } from '@/components/Badge/Badge';
import { BadgeColor, BadgeVariant } from '@/types/badge';
import { EllipsisTooltip } from '@/components/EllipsisTooltip/EllipsisTooltip';
import { Skeleton } from '@/components/Skeleton/Skeleton';
import { SkeletonShimmer } from '@/components/Skeleton/SkeletonShimmer';
import {
  SKELETON_BAR_CLASS_NAME,
  SKELETON_BAR_HEIGHT,
  SKELETON_BAR_WIDTHS,
  SKELETON_SHORT_BAR_WIDTH,
} from '@/components/Skeleton/constants';
import { useSkeletonTiming } from '@/hooks/use-skeleton-timing';
import type { AnalyticsCardCompareItem } from '@/models/analytics';
import { AnalyticsCardVariant } from '@/types/analytics';
import { SkeletonTone, SkeletonVariant } from '@/types/skeleton';
import { mergeClasses } from '@/utils/merge-classes';

export interface AnalyticsCardProps {
  title: ReactNode;
  value?: ReactNode;
  description?: ReactNode;
  variant?: AnalyticsCardVariant;
  /** Renders an error tag in place of the value when the value is unavailable. */
  error?: boolean;
  /**
   * Renders a skeleton in place of the value (each value in compare mode)
   * while it is being fetched. The title and compare titles stay.
   */
  isLoading?: boolean;
  /**
   * Announced while the skeleton is shown. Defaults to `'Loading'`; pass `''`
   * when the page announces the load once for all its cards.
   */
  loadingLabel?: string;
  /** Additional CSS classes for the outer container. */
  className?: string;
  /**
   * When provided, shows a delta badge next to the title.
   * Values ≥ 0 use `bg-success text-success`; negative values use error styles.
   * Positive values are prefixed with `+`.
   */
  delta?: number;
  /**
   * Overrides the automatic sign-based style of the delta badge.
   * Use when a positive delta is semantically bad (e.g. response time went up)
   * or a negative delta is semantically good (e.g. error rate went down).
   * When omitted, `delta ≥ 0` → success, `delta < 0` → error.
   */
  deltaPositive?: boolean;
  /**
   * Suffix appended to the formatted delta with no space (e.g. `"s"` → `+9s`,
   * `-19s`). Any string is valid (`s`, `ms`, `%`).
   */
  deltaUnit?: string;
  /**
   * When provided, enables compare mode: the value area is split 50/50 with a
   * vertical divider and each side shows its own sub-title and value.
   * `value` is ignored when `compareValues` is set.
   */
  compareValues?: [AnalyticsCardCompareItem, AnalyticsCardCompareItem];
}

const variantStyles: Record<
  AnalyticsCardVariant,
  {
    container: string;
    title: string;
    value: string;
    /**
     * The line height of the variant's value type scale. It sizes the compare
     * divider's cell, so the divider is centred on the first line of the values,
     * and the value skeleton, so the card keeps its height while loading.
     */
    valueLineHeight: string;
    /** Skeleton tone that shows on the card's own background. */
    skeletonTone: SkeletonTone;
    showDescription: boolean;
  }
> = {
  [AnalyticsCardVariant.Default]: {
    container: 'bg-layer-sunken',
    title: 'dial-small-text text-secondary',
    value: 'dial-display2-text text-primary',
    valueLineHeight: 'h-10',
    skeletonTone: SkeletonTone.Base,
    showDescription: true,
  },
  [AnalyticsCardVariant.Compact]: {
    container: 'bg-layer-raised',
    title: 'dial-tiny-text text-secondary',
    value: 'dial-body-semi-text text-primary',
    valueLineHeight: 'h-6',
    skeletonTone: SkeletonTone.Sunken,
    showDescription: false,
  },
};

const COMPARE_GRID_CLASS_NAME =
  'grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-x-3';

/** The two compare titles, in the first row of the compare grid. */
const CompareTitles: FC<{
  items: [AnalyticsCardCompareItem, AnalyticsCardCompareItem];
}> = ({ items }) => (
  <>
    <EllipsisTooltip
      text={items[0].title}
      className="col-start-1 dial-tiny-text text-secondary"
    />
    <EllipsisTooltip
      text={items[1].title}
      className="col-start-3 dial-tiny-text text-secondary"
    />
  </>
);

/** The compare divider, centred on the first line of the values. */
const CompareDivider: FC<{ className: string }> = ({ className }) => (
  <div
    aria-hidden="true"
    className={mergeClasses(
      'col-start-2 flex items-center self-start',
      className,
    )}
  >
    <div className="h-4 w-px bg-control-disable-secondary" />
  </div>
);

/** A value bar, vertically centred in the value's line height. */
const ValueSkeleton: FC<{ tone: SkeletonTone; className: string }> = ({
  tone,
  className,
}) => (
  <div className={mergeClasses('flex min-w-0 items-center', className)}>
    <Skeleton
      variant={SkeletonVariant.Text}
      width={SKELETON_SHORT_BAR_WIDTH}
      height={SKELETON_BAR_HEIGHT}
      tone={tone}
      className={mergeClasses(SKELETON_BAR_CLASS_NAME, 'max-w-full')}
    />
  </div>
);

/**
 * A simple analytics summary card that displays a single metric as a title,
 * a prominent value, and an optional description.
 * aliases: MetricCard|StatCard|KpiCard
 * Design system 2.0
 *
 * Two visual variants are available via the {@link AnalyticsCardVariant} enum:
 * - `Default` — `bg-layer-sunken`, large `dial-display2-text` value, supports a description.
 * - `Compact` — denser `bg-layer-raised` card with a `dial-body-semi-text` value and no
 *   description (the `description` prop is ignored in this variant).
 *
 * **Compare mode** — pass `compareValues` to split the value area 50/50 between two
 * metrics, each with its own sub-title. Long sub-titles truncate to a single line and
 * show the full text in a tooltip. Pair with `delta` to show a change badge next
 * to the card title, and `deltaUnit` for a suffix such as `"s"`. The divider is
 * centred on the first line of the two values, so dividers line up across cards
 * whose values differ in height.
 *
 * **Description placement** — when the card is stretched to the height of its row
 * (a grid or flex row with equal-height items), the description sits at the
 * bottom of the card with the free space between it and the value.
 *
 * @example
 * ```tsx
 * <AnalyticsCard
 *   title="Total requests"
 *   value="12,480"
 *   description="+12% vs last week"
 * />
 * ```
 *
 * @example
 * ```tsx
 * <AnalyticsCard
 *   title="Response time"
 *   delta={9}
 *   deltaUnit="s"
 *   deltaPositive={false}
 *   compareValues={[
 *     { title: 'This week', value: '248ms' },
 *     { title: 'Last week', value: '220ms' },
 *   ]}
 * />
 * ```
 *
 * @param title - Short label describing the metric, rendered above the value.
 * @param [value] - The primary metric value. Ignored when `compareValues` is set.
 * @param [description] - Optional supporting text. Ignored when `variant` is `Compact`.
 * @param [variant=AnalyticsCardVariant.Default] - Visual style of the card.
 * @param [error] - Renders an error tag in place of the value. Wins over `isLoading`.
 * @param [isLoading] - Renders a skeleton in place of the value, timed by `useSkeletonTiming`.
 * @param [loadingLabel='Loading'] - Announced while the skeleton is shown; `''` announces nothing.
 * @param [className] - Additional CSS classes for the card container.
 * @param [delta] - Numeric change shown as a badge next to the title. ≥0 = success, <0 = error.
 * @param [deltaPositive] - Overrides sign-based badge colour. Use for lower-is-better metrics.
 * @param [deltaUnit] - Suffix appended to the formatted delta (e.g. `"s"` → `+9s`).
 * @param [compareValues] - Enables compare mode with two side-by-side metrics.
 */
export const AnalyticsCard: FC<AnalyticsCardProps> = ({
  title,
  value,
  description,
  variant = AnalyticsCardVariant.Default,
  error,
  isLoading,
  loadingLabel = 'Loading',
  className,
  delta,
  deltaPositive,
  deltaUnit,
  compareValues,
}) => {
  const styles = variantStyles[variant];
  const {
    showPlaceholder: showValueSkeleton,
    showSkeleton,
    placeholderClassName,
    contentClassName,
  } = useSkeletonTiming(Boolean(isLoading) && !error);
  const hasDescription =
    styles.showDescription && description != null && description !== false;

  // One shimmer over the loading values and the description under them.
  const skeleton = (
    <SkeletonShimmer
      label={showSkeleton ? loadingLabel : undefined}
      className={mergeClasses(
        'flex flex-1 flex-col gap-1',
        placeholderClassName,
      )}
    >
      {compareValues ? (
        <div className={COMPARE_GRID_CLASS_NAME}>
          <ValueSkeleton
            tone={styles.skeletonTone}
            className={mergeClasses('col-start-1', styles.valueLineHeight)}
          />
          <CompareDivider className={styles.valueLineHeight} />
          <ValueSkeleton
            tone={styles.skeletonTone}
            className={mergeClasses('col-start-3', styles.valueLineHeight)}
          />
        </div>
      ) : (
        <ValueSkeleton
          tone={styles.skeletonTone}
          className={styles.valueLineHeight}
        />
      )}
      {hasDescription && (
        // `h-4` is the line height of the description's `dial-tiny-text`.
        <Skeleton
          variant={SkeletonVariant.Text}
          width={SKELETON_BAR_WIDTHS[1]}
          tone={styles.skeletonTone}
          className={mergeClasses(SKELETON_BAR_CLASS_NAME, 'mt-auto h-4')}
        />
      )}
    </SkeletonShimmer>
  );
  const isDeltaPositive =
    deltaPositive !== undefined ? deltaPositive : (delta ?? 0) >= 0;
  const deltaLabel =
    delta === undefined
      ? null
      : `${delta >= 0 ? `+${delta}` : String(delta)}${deltaUnit ?? ''}`;

  return (
    <div
      className={mergeClasses(
        'flex flex-col rounded-lg border border-secondary p-4',
        error ? 'gap-2' : 'gap-1',
        styles.container,
        className,
        DIAL_KIT_CLASS.analyticsCard,
      )}
    >
      {delta !== undefined ? (
        <div className="flex items-center gap-2">
          <span className={styles.title}>{title}</span>
          <span
            className={mergeClasses(
              'dial-tiny-semi-text rounded-[120px] border border-transparent px-2',
              isDeltaPositive
                ? 'bg-success text-success'
                : 'bg-error text-error',
            )}
          >
            {deltaLabel}
          </span>
        </div>
      ) : (
        <span className={styles.title}>{title}</span>
      )}

      {error ? (
        <Badge
          label="Error"
          variant={BadgeVariant.Filled}
          color={BadgeColor.Red}
          textClassName="dial-tiny-semi-text"
          className="self-start"
        />
      ) : showValueSkeleton ? (
        compareValues ? (
          <div className="flex flex-1 flex-col gap-0.5">
            <div className={COMPARE_GRID_CLASS_NAME}>
              <CompareTitles items={compareValues} />
            </div>
            {skeleton}
          </div>
        ) : (
          skeleton
        )
      ) : compareValues ? (
        <div className={mergeClasses(COMPARE_GRID_CLASS_NAME, 'gap-y-0.5')}>
          <CompareTitles items={compareValues} />
          <span
            className={mergeClasses(
              'col-start-1 min-w-0',
              styles.value,
              contentClassName,
            )}
          >
            {compareValues[0].value}
          </span>
          <CompareDivider className={styles.valueLineHeight} />
          <span
            className={mergeClasses(
              'col-start-3 min-w-0',
              styles.value,
              contentClassName,
            )}
          >
            {compareValues[1].value}
          </span>
        </div>
      ) : (
        <span className={mergeClasses(styles.value, contentClassName)}>
          {value}
        </span>
      )}

      {!error && !showValueSkeleton && hasDescription && (
        <span
          className={mergeClasses(
            'mt-auto dial-tiny-text text-secondary',
            contentClassName,
          )}
        >
          {description}
        </span>
      )}
    </div>
  );
};
