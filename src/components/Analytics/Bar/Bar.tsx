import type { FC, ReactNode } from 'react';

import { Badge } from '@/components/Badge/Badge';
import { Skeleton } from '@/components/Skeleton/Skeleton';
import { SkeletonShimmer } from '@/components/Skeleton/SkeletonShimmer';
import {
  SKELETON_BAR_CLASS_NAME,
  SKELETON_BAR_HEIGHT,
} from '@/components/Skeleton/constants';
import { DIAL_KIT_CLASS } from '@/constants/public-class-names';
import { useSkeletonTiming } from '@/hooks/use-skeleton-timing';
import type { AnalyticsBarColorStop } from '@/models/analytics';
import { BadgeColor, BadgeVariant } from '@/types/badge';
import { SkeletonTone, SkeletonVariant } from '@/types/skeleton';
import { mergeClasses } from '@/utils/merge-classes';
import {
  ANALYTICS_BAR_PROJECTION_OPACITY,
  ANALYTICS_BAR_VALUE_SKELETON_WIDTH,
  DEFAULT_ANALYTICS_BAR_COLOR_MAP,
  getAnalyticsBarColor,
  getAnalyticsBarProjection,
  getAnalyticsBarRatio,
} from './utils';

export interface AnalyticsBarProps {
  /**
   * Current value used to size and color the bar. Pass `null` when there is no
   * data (em dash, no progress bar). Omit it when `error` is set.
   */
  value?: number | null;
  /** Upper bound of the scale. Defaults to `1`. */
  maxValue?: number;
  /**
   * A lighter segment that extends the fill up to this value, on the same scale
   * and capped at `maxValue` — for example a forecast, or a reserved or pending
   * amount. It is drawn in the fill's color at 35% opacity. Nothing is drawn when
   * it is at or below `value`, when `value` is `null` or at or below `0` (an
   * empty fill has no color), or in the `error` and `isLoading` states. The segment is decorative and hidden from assistive
   * technology, so state the projected amount in text as well.
   */
  projectedValue?: number | null;
  /**
   * Renders the error state: the bar fills with the error color and an error tag
   * replaces the value label.
   */
  error?: boolean;
  /**
   * Renders the loading state: a skeleton replaces the value label and the bar
   * shows an empty track while the value is being fetched. The title stays.
   */
  isLoading?: boolean;
  /**
   * Announced while the skeleton is shown. Defaults to `'Loading'`; pass `''`
   * when the page announces the load once for all its bars.
   */
  loadingLabel?: string;
  /** Optional label rendered above the bar, on the left. */
  title?: ReactNode;
  /**
   * Text rendered above the bar, on the right. Defaults to `value`, or an em dash
   * (`—`) when `value` is `null`. Pass a formatted node (e.g. `"85%"`) to override.
   */
  valueLabel?: ReactNode;
  /**
   * Ordered list of color bands keyed by ratio (value / maxValue).
   * Defaults to {@link DEFAULT_ANALYTICS_BAR_COLOR_MAP}.
   */
  colorMap?: AnalyticsBarColorStop[];
  /** Additional CSS classes for the outer container. */
  className?: string;
  /** Additional CSS classes for the title label. */
  titleClassName?: string;
  /** Additional CSS classes for the value label. */
  valueClassName?: string;
  /**
   * Renders the bar on a single row: the title takes the left half and the bar
   * with its value takes the right half. Defaults to the stacked layout.
   */
  inline?: boolean;
  /** Accessible label for the bar. Falls back to the `title` when it is a string. */
  ariaLabel?: string;
}

/**
 * A compact analytics meter: a horizontal bar whose fill width and color reflect a
 * value relative to `maxValue`, with an optional title on the left and value on the right.
 * aliases: MetricBar|Meter|ScoreBar
 * Design system 2.0
 *
 * The fill color is resolved from `colorMap` based on the normalized ratio
 * (`value / maxValue`), so the bar shifts hue as the value grows. An empty bar
 * (value `0`) shows only the `bg-layer-base` track. A missing value (`null`) shows
 * an em dash and no progress bar.
 *
 * `projectedValue` adds a lighter segment after the fill, in the fill's color at
 * 35% opacity, ending at `projectedValue` (capped at `maxValue`). The segment
 * follows the text direction, is `aria-hidden` and does not change
 * `aria-valuenow`, so state the projection in text next to the bar: color alone
 * does not convey it.
 *
 * @example
 * ```tsx
 * <AnalyticsBar title="Relevance" value={0.82} valueLabel="82%" />
 * ```
 *
 * @example
 * ```tsx
 * <AnalyticsBar
 *   title="Spend"
 *   value={40}
 *   maxValue={100}
 *   projectedValue={75}
 *   valueLabel="$40 of $100, $75 forecast"
 * />
 * ```
 *
 * @example
 * ```tsx
 * <AnalyticsBar
 *   title="Score"
 *   value={640}
 *   maxValue={1000}
 *   colorMap={customColorMap}
 * />
 * ```
 *
 * @param [value] - Current value used to size and color the bar. Pass `null` for no data (em dash, no bar). Omit when `error` is set.
 * @param [maxValue=1] - Upper bound of the scale.
 * @param [projectedValue] - A lighter segment that extends the fill up to this value (fill color at 35% opacity, capped at `maxValue`). Hidden at or below `value`, when `value` is null or <= 0, and in the error and loading states. Decorative: state the projection in text.
 * @param [error] - Renders the error state (error-colored bar + error tag). Wins over `isLoading`.
 * @param [isLoading] - Renders the loading state (value skeleton + empty track), timed by `useSkeletonTiming`.
 * @param [loadingLabel='Loading'] - Announced while the skeleton is shown; `''` announces nothing.
 * @param [title] - Optional label rendered above the bar, on the left.
 * @param [valueLabel] - Text rendered above the bar, on the right. Defaults to `value` or `—` when null.
 * @param [colorMap=DEFAULT_ANALYTICS_BAR_COLOR_MAP] - Color bands keyed by ratio.
 * @param [className] - Additional CSS classes for the outer container.
 * @param [titleClassName] - Additional CSS classes for the title label.
 * @param [valueClassName] - Additional CSS classes for the value label.
 * @param [inline] - Renders the title and bar on a single row (50% / 50%).
 * @param [ariaLabel] - Accessible label for the bar.
 */
export const AnalyticsBar: FC<AnalyticsBarProps> = ({
  value,
  maxValue = 1,
  projectedValue,
  error,
  isLoading,
  loadingLabel = 'Loading',
  title,
  valueLabel,
  colorMap = DEFAULT_ANALYTICS_BAR_COLOR_MAP,
  className,
  titleClassName,
  valueClassName,
  inline,
  ariaLabel,
}) => {
  const {
    showPlaceholder: showValueSkeleton,
    showSkeleton,
    placeholderClassName,
    contentClassName,
  } = useSkeletonTiming(Boolean(isLoading) && !error);
  const hasNoValue = value == null;
  const showBar = Boolean(error || showValueSkeleton || !hasNoValue);
  const ratio = getAnalyticsBarRatio(hasNoValue ? 0 : value, maxValue);
  const color = getAnalyticsBarColor(ratio, colorMap);
  const displayValue = valueLabel ?? (hasNoValue ? '—' : value);
  const resolvedAriaLabel =
    ariaLabel ?? (typeof title === 'string' ? title : undefined);
  const hideFill = error || showValueSkeleton;
  const projection =
    hideFill || hasNoValue
      ? null
      : getAnalyticsBarProjection(value, projectedValue, maxValue);

  const valueSlot = error ? (
    <Badge
      label="Error"
      variant={BadgeVariant.Filled}
      color={BadgeColor.Red}
      textClassName="dial-tiny-semi-text"
    />
  ) : showValueSkeleton ? (
    <SkeletonShimmer
      label={showSkeleton ? loadingLabel : undefined}
      className={mergeClasses('shrink-0', placeholderClassName)}
    >
      <Skeleton
        variant={SkeletonVariant.Text}
        width={ANALYTICS_BAR_VALUE_SKELETON_WIDTH}
        height={SKELETON_BAR_HEIGHT}
        tone={SkeletonTone.Sunken}
        className={SKELETON_BAR_CLASS_NAME}
      />
    </SkeletonShimmer>
  ) : (
    <span
      className={mergeClasses(
        'shrink-0 tabular-nums text-end',
        inline
          ? 'dial-small-text min-w-[5ch] text-primary'
          : 'dial-small-semi-text text-primary',
        valueClassName,
        contentClassName,
      )}
    >
      {displayValue}
    </span>
  );

  const barTrack = showBar ? (
    <div
      role="progressbar"
      aria-valuenow={
        error || showValueSkeleton || typeof value !== 'number'
          ? undefined
          : value
      }
      aria-valuemin={0}
      aria-valuemax={maxValue}
      aria-label={resolvedAriaLabel}
      className={mergeClasses(
        'w-full overflow-hidden rounded-xs',
        inline ? 'h-1' : 'h-2',
        error ? 'bg-error' : 'bg-layer-base',
        projection && 'flex flex-row',
      )}
    >
      {!hideFill && (
        <div
          className={mergeClasses(
            'h-full rounded-xs transition-[width] duration-300',
            projection && 'shrink-0 rounded-e-none',
          )}
          style={{ width: `${ratio * 100}%`, backgroundColor: color }}
        />
      )}
      {projection && (
        <div
          aria-hidden="true"
          className="h-full shrink-0 rounded-e-xs transition-[width] duration-300"
          style={{
            width: `${projection.width * 100}%`,
            backgroundColor: color,
            opacity: ANALYTICS_BAR_PROJECTION_OPACITY,
          }}
        />
      )}
    </div>
  ) : null;

  const titleSlot = (
    <span
      className={mergeClasses('dial-small-text text-primary', titleClassName)}
    >
      {title}
    </span>
  );

  if (inline) {
    return (
      <div
        className={mergeClasses(
          'flex flex-row items-center gap-2',
          className,
          DIAL_KIT_CLASS.analyticsBar,
        )}
      >
        <div className="w-1/2 min-w-0">{titleSlot}</div>
        <div className="flex w-1/2 flex-row items-center gap-2">
          <div className="min-w-0 flex-1">{barTrack}</div>
          {valueSlot}
        </div>
      </div>
    );
  }

  return (
    <div
      className={mergeClasses(
        'flex flex-col gap-1',
        className,
        DIAL_KIT_CLASS.analyticsBar,
      )}
    >
      <div className="flex flex-row items-center justify-between gap-2">
        {titleSlot}
        {valueSlot}
      </div>
      {barTrack}
    </div>
  );
};
