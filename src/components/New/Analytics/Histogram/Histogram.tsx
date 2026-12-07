import type { FC, ReactNode } from 'react';

import { DEFAULT_ANALYTICS_BAR_COLOR_MAP } from '@/components/New/Analytics/Bar/utils';
import { Skeleton } from '@/components/Skeleton/Skeleton';
import { SkeletonShimmer } from '@/components/Skeleton/SkeletonShimmer';
import { SKELETON_BAR_WIDTHS } from '@/components/Skeleton/constants';
import { Tooltip } from '@/components/New/Tooltip/Tooltip';
import { DIAL_KIT_CLASS } from '@/constants/public-class-names';
import { useSkeletonTiming } from '@/hooks/use-skeleton-timing';
import type { AnalyticsBarColorStop } from '@/models/analytics';
import { SkeletonTone, SkeletonVariant } from '@/types/skeleton';
import { TooltipPlacement } from '@/types/tooltip';
import { mergeClasses } from '@/utils/merge-classes';
import {
  buildHistogramColumns,
  formatHistogramColumnLabel,
  getHistogramYMax,
  getHistogramYTicks,
  type AnalyticsHistogramColumn,
} from './utils';

const HISTOGRAM_HEIGHT_PX = 128;

const STRIPE_ANGLE_DEG = 135;
const STRIPE_WIDTH_PX = 1;
// Perpendicular distance between stripe starts, from the design's 16px pattern tile (3 lines per tile at 45°).
const STRIPE_PERIOD_PX = 3.77;

export interface AnalyticsHistogramProps {
  /** Title rendered above the histogram. */
  title: ReactNode;
  /** Values to distribute across the columns. */
  values: number[];
  /**
   * Ordered color bands defining the columns (and their colors), keyed by value.
   * Defaults to {@link DEFAULT_ANALYTICS_BAR_COLOR_MAP}.
   */
  colorMap?: AnalyticsBarColorStop[];
  /** Noun used in the hover tooltip: `"{n} out of {k} {valueTitle}"`. */
  valueTitle?: string;
  /** When `true`, renders each column's count inside its bar. */
  showCount?: boolean;
  /**
   * Renders a skeleton in place of the columns while the data is being
   * fetched: one column per band of `colorMap`. The title and the interval
   * labels, which come from `colorMap`, stay.
   */
  isLoading?: boolean;
  /**
   * Announced while the skeleton is shown. Defaults to `'Loading'`; pass `''`
   * when the page announces the load once for all its charts.
   */
  loadingLabel?: string;
  /** Additional CSS classes for the outer container. */
  className?: string;
  /** Second set of values to overlay in compare mode. Primary bars are striped; compare bars are solid. */
  compareValues?: number[];
  /** Label for the primary values set, shown on the first tooltip line in compare mode. */
  valueSetLabel?: string;
  /** Label for the compare values set, shown on the first tooltip line in compare mode. */
  compareValueSetLabel?: string;
}

const formatScoredBetween = (from: number, to: number): string => {
  const interval = formatHistogramColumnLabel(from, to);
  return from === to ? `scored ${interval}` : `scored between ${interval}`;
};

const buildCompareTooltip = (
  setLabel: string | undefined,
  count: number,
  total: number,
  valueTitle: string,
  column: AnalyticsHistogramColumn,
): ReactNode => (
  <div className="flex flex-col gap-0.5">
    {setLabel && <strong>{setLabel}</strong>}
    <span>
      {count} out of {total} {valueTitle}
    </span>
    <span>{formatScoredBetween(column.from, column.to)}</span>
  </div>
);

/**
 * A histogram that distributes `values` across the bands of a color map and draws a
 * column per band. Each column's height is relative to the Y-axis max (an even
 * ceiling of the dataset size — the "out of N" in the tooltip). Empty columns
 * are outlined, populated columns are filled with their band color. A left
 * Y-axis (count) and horizontal grid lines provide scale; interval labels run
 * along the bottom. Hovering a column reveals a tooltip with its share of the
 * total.
 * aliases: Distribution|ColumnChart|FrequencyChart
 * Design system 2.0
 *
 * @example
 * ```tsx
 * <AnalyticsHistogram
 *   title="Score distribution"
 *   values={[0.1, 0.15, 0.4, 0.42, 0.43, 0.9, 1]}
 *   valueTitle="responses"
 * />
 * ```
 *
 * @param title - Title rendered above the histogram.
 * @param values - Values to distribute across the columns.
 * @param [colorMap=DEFAULT_ANALYTICS_BAR_COLOR_MAP] - Color bands defining the columns.
 * @param [valueTitle='values'] - Noun used in the hover tooltip.
 * @param [showCount] - When `true`, renders each column's count inside its bar.
 * @param [isLoading] - Renders a skeleton in place of the columns while the data is being fetched, timed by `useSkeletonTiming`.
 * @param [loadingLabel='Loading'] - Announced while the skeleton is shown; `''` announces nothing.
 * @param [className] - Additional CSS classes for the outer container.
 * @param [compareValues] - Second set of values; enables compare mode (primary striped, compare solid).
 * @param [valueSetLabel] - Label for the primary values set (compare mode tooltip).
 * @param [compareValueSetLabel] - Label for the compare values set (compare mode tooltip).
 */
export const AnalyticsHistogram: FC<AnalyticsHistogramProps> = ({
  title,
  values,
  colorMap = DEFAULT_ANALYTICS_BAR_COLOR_MAP,
  valueTitle = 'values',
  showCount,
  isLoading,
  loadingLabel = 'Loading',
  className,
  compareValues,
  valueSetLabel,
  compareValueSetLabel,
}) => {
  const {
    showPlaceholder: showChartSkeleton,
    showSkeleton,
    placeholderClassName,
    contentClassName,
  } = useSkeletonTiming(Boolean(isLoading));
  const rawPrimaryColumns = buildHistogramColumns(values, colorMap);
  const rawCompareColumns = compareValues
    ? buildHistogramColumns(compareValues, colorMap)
    : undefined;

  const total = values.length;
  const compareTotal = compareValues?.length ?? 0;
  const scaleTotal = Math.max(total, compareTotal);
  const yMax = getHistogramYMax(scaleTotal);
  const yTicks = getHistogramYTicks(scaleTotal);

  const scaleToYMax = (
    cols: AnalyticsHistogramColumn[],
  ): AnalyticsHistogramColumn[] =>
    cols.map((col) => ({
      ...col,
      ratio: yMax > 0 ? col.count / yMax : 0,
    }));

  const columns = scaleToYMax(rawPrimaryColumns);
  const compareColumns = rawCompareColumns
    ? scaleToYMax(rawCompareColumns)
    : undefined;

  const renderBar = (
    column: AnalyticsHistogramColumn,
    tooltip: ReactNode,
    ariaLabel: string,
    striped: boolean,
  ) => {
    if (column.count === 0) {
      return (
        <div className="flex h-full flex-1 items-end" aria-hidden="true">
          <div
            className="min-h-2 w-full rounded-xs"
            style={{ height: `${column.ratio * 100}%` }}
          />
        </div>
      );
    }

    const stripeStyle = striped
      ? {
          backgroundImage: `repeating-linear-gradient(${STRIPE_ANGLE_DEG}deg, ${column.color} 0px, ${column.color} ${STRIPE_WIDTH_PX}px, transparent ${STRIPE_WIDTH_PX}px, transparent ${STRIPE_PERIOD_PX}px)`,
          borderColor: column.color,
        }
      : { backgroundColor: column.color };

    return (
      <Tooltip
        placement={TooltipPlacement.Bottom}
        tooltip={tooltip}
        triggerClassName="flex h-full flex-1 items-end"
      >
        <div
          role="img"
          aria-label={ariaLabel}
          className={mergeClasses(
            'flex min-h-2 w-full items-center justify-center rounded-xs border',
            !striped && 'border-transparent',
          )}
          style={{ height: `${column.ratio * 100}%`, ...stripeStyle }}
        >
          {showCount && (
            <span className="dial-tiny-semi-text text-primary">
              {column.count}
            </span>
          )}
        </div>
      </Tooltip>
    );
  };

  // The interval labels come from `colorMap`, not from the loaded values, so they stay while loading.
  const xAxis = (
    <div data-histogram-x-axis className="flex gap-1">
      {columns.map((column, index) => (
        <span
          key={index}
          className="dial-caption-text flex-1 text-center text-secondary"
        >
          {formatHistogramColumnLabel(column.from, column.to)}
        </span>
      ))}
    </div>
  );

  return (
    <div
      className={mergeClasses(
        'flex flex-col gap-2',
        className,
        DIAL_KIT_CLASS.analyticsHistogram,
      )}
    >
      <span className="dial-small-text text-primary">{title}</span>

      {showChartSkeleton ? (
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1">
          <div />
          {/* One column per band, heights in the 40 / 70 / 100% rhythm of the bar widths. */}
          <SkeletonShimmer
            label={showSkeleton ? loadingLabel : undefined}
            className={mergeClasses(
              'flex items-end gap-1',
              placeholderClassName,
            )}
            style={{ height: HISTOGRAM_HEIGHT_PX }}
          >
            {columns.map((_, index) => (
              <Skeleton
                key={index}
                variant={SkeletonVariant.Rectangular}
                height={SKELETON_BAR_WIDTHS[index % SKELETON_BAR_WIDTHS.length]}
                tone={index % 2 === 0 ? SkeletonTone.Sunken : SkeletonTone.Base}
                className="min-w-0 flex-1 rounded-xs"
              />
            ))}
          </SkeletonShimmer>
          <div />
          {xAxis}
        </div>
      ) : (
        <div
          className={mergeClasses(
            'grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1',
            contentClassName,
          )}
        >
          <div
            data-histogram-y-axis
            aria-hidden="true"
            className="relative"
            style={{ height: HISTOGRAM_HEIGHT_PX }}
          >
            {yTicks.map((tick, index) => (
              <span
                key={tick}
                className="dial-tiny-text absolute right-0 whitespace-nowrap text-secondary"
                style={{
                  top: `${(index / (yTicks.length - 1)) * 100}%`,
                  transform: 'translateY(-50%)',
                }}
              >
                {tick}
              </span>
            ))}
          </div>

          <div className="relative min-w-0">
            {yTicks.map((tick, index) => (
              <div
                key={tick}
                data-histogram-grid
                className="pointer-events-none absolute inset-x-0 border-t border-primary"
                style={{ top: `${(index / (yTicks.length - 1)) * 100}%` }}
              />
            ))}
            <div
              className="relative flex items-end gap-1"
              style={{ height: HISTOGRAM_HEIGHT_PX }}
            >
              {compareColumns
                ? columns.map((column, index) => {
                    const compareCol = compareColumns[index];
                    const primaryLabel = `${column.count} out of ${total} ${valueTitle}`;
                    const compareLabel = `${compareCol.count} out of ${compareTotal} ${valueTitle}`;
                    return (
                      <div
                        key={index}
                        className="flex h-full flex-1 items-end gap-0.5"
                      >
                        {renderBar(
                          column,
                          buildCompareTooltip(
                            valueSetLabel,
                            column.count,
                            total,
                            valueTitle,
                            column,
                          ),
                          primaryLabel,
                          true,
                        )}
                        {renderBar(
                          compareCol,
                          buildCompareTooltip(
                            compareValueSetLabel,
                            compareCol.count,
                            compareTotal,
                            valueTitle,
                            compareCol,
                          ),
                          compareLabel,
                          false,
                        )}
                      </div>
                    );
                  })
                : columns.map((column, index) => {
                    const label = `${column.count} out of ${total} ${valueTitle}`;

                    if (column.count === 0) {
                      return (
                        <div
                          key={index}
                          className="flex h-full flex-1 items-end"
                          aria-hidden="true"
                        >
                          <div
                            className="min-h-2 w-full rounded-xs"
                            style={{ height: `${column.ratio * 100}%` }}
                          />
                        </div>
                      );
                    }

                    return (
                      <Tooltip
                        key={index}
                        placement={TooltipPlacement.Bottom}
                        tooltip={label}
                        triggerClassName="flex h-full flex-1 items-end"
                      >
                        <div
                          role="img"
                          aria-label={label}
                          className={mergeClasses(
                            'flex min-h-2 w-full items-center justify-center rounded-xs border',
                            'border-transparent',
                          )}
                          style={{
                            height: `${column.ratio * 100}%`,
                            backgroundColor: column.color,
                          }}
                        >
                          {showCount && column.count > 0 && (
                            <span className="dial-tiny-semi-text text-primary">
                              {column.count}
                            </span>
                          )}
                        </div>
                      </Tooltip>
                    );
                  })}
            </div>
          </div>

          <div />
          {xAxis}
        </div>
      )}
    </div>
  );
};
