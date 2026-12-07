import { Fragment, type FC, type ReactNode } from 'react';

import { Accordion } from '@/components/New/Accordion/Accordion';
import { AnalyticsBar } from '@/components/New/Analytics/Bar/Bar';
import { ANALYTICS_BAR_VALUE_SKELETON_WIDTH } from '@/components/New/Analytics/Bar/utils';
import { Skeleton } from '@/components/Skeleton/Skeleton';
import { SkeletonShimmer } from '@/components/Skeleton/SkeletonShimmer';
import {
  SKELETON_BAR_CLASS_NAME,
  SKELETON_BAR_HEIGHT,
  SKELETON_BAR_WIDTHS,
  SKELETON_SHORT_BAR_WIDTH,
} from '@/components/Skeleton/constants';
import { Tooltip } from '@/components/New/Tooltip/Tooltip';
import { DIAL_KIT_CLASS } from '@/constants/public-class-names';
import { useSkeletonTiming } from '@/hooks/use-skeleton-timing';
import type { AnalyticsBarColorStop } from '@/models/analytics';
import { SkeletonTone, SkeletonVariant } from '@/types/skeleton';
import { mergeClasses } from '@/utils/merge-classes';

/** Entries drawn while loading when `data` has none to mirror yet. */
const SKELETON_ENTRY_COUNT = 3;

const toneAt = (index: number): SkeletonTone =>
  index % 2 === 0 ? SkeletonTone.Sunken : SkeletonTone.Base;

const TextBar: FC<{ width: string | number; tone: SkeletonTone }> = ({
  width,
  tone,
}) => (
  <Skeleton
    variant={SkeletonVariant.Text}
    width={width}
    height={SKELETON_BAR_HEIGHT}
    tone={tone}
    className={mergeClasses(SKELETON_BAR_CLASS_NAME, 'min-w-0 max-w-full')}
  />
);

/**
 * One `AnalyticsBar` in outline: its title, its value and its track, laid out
 * like the bar (stacked or inline). `titleWidth` `null` leaves the title out.
 */
const BarSkeleton: FC<{
  titleWidth: string | number | null;
  tone: SkeletonTone;
  inline?: boolean;
}> = ({ titleWidth, tone, inline }) => {
  const titleBar =
    titleWidth == null ? null : <TextBar width={titleWidth} tone={tone} />;
  const valueBar = (
    <div className="shrink-0">
      <TextBar width={ANALYTICS_BAR_VALUE_SKELETON_WIDTH} tone={tone} />
    </div>
  );
  const track = (
    <Skeleton
      variant={SkeletonVariant.Rectangular}
      tone={SkeletonTone.Base}
      className={mergeClasses('w-full rounded-xs', inline ? 'h-1' : 'h-2')}
    />
  );

  if (inline) {
    return (
      <div className="flex flex-row items-center gap-2">
        <div className="w-1/2 min-w-0">{titleBar}</div>
        <div className="flex w-1/2 flex-row items-center gap-2">
          <div className="min-w-0 flex-1">{track}</div>
          {valueBar}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-row items-center justify-between gap-2">
        <div className="min-w-0 flex-1">{titleBar}</div>
        {valueBar}
      </div>
      {track}
    </div>
  );
};

export interface AnalyticsBarGroupProps {
  /** Title passed to the accordion header. */
  title: ReactNode;
  /** Tooltip shown when hovering the accordion header title. */
  titleTooltip?: ReactNode;
  /** Description passed to the accordion header. Defaults to the number of entries. */
  description?: ReactNode;
  /**
   * Map of metric name to numeric value. Each entry renders one bar.
   * Pass `null` for a key when there is no data (em dash, no progress bar).
   */
  data: Record<string, number | null>;
  /**
   * When provided, enables compare mode: keys are the union of `data` and
   * `compareData`. Each entry renders two bars and, when both sides are numeric,
   * a delta badge (`compareData[key] - data[key]`, three decimal places). A
   * missing key (or explicit `null`) on either side shows an em dash with no
   * progress bar and no delta. A rounded delta of `0` is omitted.
   */
  compareData?: Record<string, number | null>;
  /**
   * Labels shown next to each of the two bars in compare mode.
   * The first label is for `data`, the second for `compareData`.
   * Has no effect when `compareData` is not set.
   */
  compareLabels?: [ReactNode, ReactNode];
  /** Upper bound passed to every bar. Defaults to the bar's own default (`1`). */
  maxValue?: number;
  /** Color map passed to every bar. */
  colorMap?: AnalyticsBarColorStop[];
  /** Whether the accordion is expanded initially. Defaults to `true`. */
  defaultExpanded?: boolean;
  /**
   * Renders the group permanently expanded: the content is always visible and
   * the accordion header has no toggle or chevron icon.
   */
  nonCollapsible?: boolean;
  /**
   * Renders a skeleton in place of the bars while the data is being fetched:
   * one outline per entry of `data` (three when it has none yet). The
   * accordion header stays.
   */
  isLoading?: boolean;
  /**
   * Announced while the skeleton is shown. Defaults to `'Loading'`; pass `''`
   * when the page announces the load once for all its groups.
   */
  loadingLabel?: string;
  /**
   * Invoked with the entry key and value when a bar is clicked. When set, each
   * bar becomes an interactive button. In compare mode the whole entry (label,
   * delta, both bars) is the click target.
   */
  onBarClick?: (key: string, value: number | null) => void;
  /** Renders every bar on a single row (50% title, 50% bar + value). */
  inline?: boolean;
  /** Additional CSS classes for each bar's title label. */
  barTitleClassName?: string;
  /** Additional CSS classes for each bar's value label. */
  barValueClassName?: string;
  /**
   * Additional CSS classes for each bar's outer container (e.g. for custom hover
   * effects). In compare mode these classes apply to the shared container around
   * both bars (one continuous block), and the entry wrapper is a Tailwind
   * `group` — use `group-hover:` (not `hover:`) for pair hover. When `onBarClick`
   * is set, that container also gets a default accent fill on group hover and
   * `:focus-visible`.
   */
  barClassName?: string;
  /** Map of bar key to tooltip content. When provided, hovering each bar shows its description. */
  barDescriptions?: Record<string, ReactNode>;
  /** Additional CSS classes for the accordion container. */
  className?: string;
}

/**
 * A collapsible group of analytics bars built from a key/value map. Wraps
 * {@link Accordion}: the `title` is shown in the header, the number of entries
 * is shown as the header description, and each entry renders a {@link AnalyticsBar}
 * with the key as its title and the value as its value.
 * aliases: MetricBarGroup|BarList|NumericResults
 * Design system 2.0
 *
 * @example
 * ```tsx
 * <AnalyticsBarGroup
 *   title="Relevance"
 *   data={{ accuracy: 0.82, recall: 0.64, precision: 0.91 }}
 * />
 * ```
 *
 * @param title - Title passed to the accordion header.
 * @param [titleTooltip] - Tooltip shown when hovering the accordion header title.
 * @param [description] - Description passed to the accordion header. Defaults to the number of entries.
 * @param data - Map of metric name to numeric value (or `null` when missing). Each entry renders one bar.
 * @param [compareData] - Enables compare mode: union of keys, delta badge (`compareData − data`) when both sides are numeric and the rounded delta is non-zero, em dash (no bar) when a side is missing.
 * @param [compareLabels] - Labels for the two bars in compare mode: first for `data`, second for `compareData`.
 * @param [maxValue] - Upper bound passed to every bar.
 * @param [colorMap] - Color map passed to every bar.
 * @param [defaultExpanded=true] - Whether the accordion is expanded initially.
 * @param [nonCollapsible] - Renders the group permanently expanded without a toggle or chevron.
 * @param [isLoading] - Renders a skeleton in place of the bars while the data is being fetched, timed by `useSkeletonTiming`.
 * @param [loadingLabel='Loading'] - Announced while the skeleton is shown; `''` announces nothing.
 * @param [onBarClick] - Invoked with the entry key and value when a bar (or, in compare mode, the whole entry) is clicked.
 * @param [inline] - Renders every bar on a single row (50% title, 50% bar + value).
 * @param [barTitleClassName] - Additional CSS classes for each bar's title label.
 * @param [barValueClassName] - Additional CSS classes for each bar's value label.
 * @param [barClassName] - Additional CSS classes for each bar's outer container. In compare mode they apply to the shared pair container (one continuous block); the entry is a Tailwind `group` — use `group-hover:` for pair hover; when `onBarClick` is set that container also gets a default accent fill on hover and `:focus-visible`.
 * @param [barDescriptions] - Map of bar key to tooltip content. Hovering each bar shows its description.
 * @param [className] - Additional CSS classes for the accordion container.
 */
export const AnalyticsBarGroup: FC<AnalyticsBarGroupProps> = ({
  title,
  titleTooltip,
  description,
  data,
  compareData,
  compareLabels,
  maxValue,
  colorMap,
  defaultExpanded = true,
  nonCollapsible,
  isLoading,
  loadingLabel = 'Loading',
  onBarClick,
  inline,
  barTitleClassName,
  barValueClassName,
  barClassName,
  barDescriptions,
  className,
}) => {
  const entries = Object.entries(data);
  const effectiveTitleClass = inline
    ? mergeClasses('text-secondary', barTitleClassName)
    : barTitleClassName;
  const compareLabelClass = compareLabels
    ? 'dial-tiny-text text-secondary'
    : undefined;
  const titleContent = titleTooltip ? (
    <Tooltip tooltip={titleTooltip}>{title}</Tooltip>
  ) : (
    title
  );
  const compareKeys = compareData
    ? [...new Set([...Object.keys(data), ...Object.keys(compareData)])]
    : [];
  const barClickClassName =
    'cursor-pointer rounded-xs text-left focus-visible:outline focus-visible:outline-focus';
  const compareEntryClassName = 'group flex flex-col gap-1.5';
  const compareBarsClassName = mergeClasses(
    'flex flex-col gap-1.5 pl-2',
    onBarClick &&
      'group-hover:bg-accent-primary-alpha group-focus-visible:bg-accent-primary-alpha',
    barClassName,
  );
  const listClassName = mergeClasses(
    'flex flex-col',
    compareData ? 'gap-4' : inline ? 'gap-2' : 'gap-3',
  );
  const {
    showPlaceholder: showBarsSkeleton,
    showSkeleton,
    placeholderClassName,
    contentClassName,
  } = useSkeletonTiming(Boolean(isLoading));
  const skeletonEntryCount =
    (compareData ? compareKeys : entries).length || SKELETON_ENTRY_COUNT;
  const compareLabelWidth = compareLabels ? SKELETON_SHORT_BAR_WIDTH : null;

  const skeleton = (
    <SkeletonShimmer
      label={showSkeleton ? loadingLabel : undefined}
      className={mergeClasses(listClassName, placeholderClassName)}
    >
      {Array.from({ length: skeletonEntryCount }, (_, index) => {
        const width = SKELETON_BAR_WIDTHS[index % SKELETON_BAR_WIDTHS.length];
        return compareData ? (
          <div key={index} className={compareEntryClassName}>
            <TextBar width={width} tone={toneAt(index)} />
            <div className="flex flex-col gap-1.5 pl-2">
              <BarSkeleton
                titleWidth={compareLabelWidth}
                tone={SkeletonTone.Base}
                inline={inline}
              />
              <BarSkeleton
                titleWidth={compareLabelWidth}
                tone={SkeletonTone.Base}
                inline={inline}
              />
            </div>
          </div>
        ) : (
          <BarSkeleton
            key={index}
            titleWidth={width}
            tone={toneAt(index)}
            inline={inline}
          />
        );
      })}
    </SkeletonShimmer>
  );

  return (
    <Accordion
      title={titleContent}
      description={description}
      defaultExpanded={defaultExpanded}
      nonCollapsible={nonCollapsible}
      className={mergeClasses(className, DIAL_KIT_CLASS.analyticsBarGroup)}
    >
      {showBarsSkeleton ? (
        skeleton
      ) : (
        <div className={mergeClasses(listClassName, contentClassName)}>
          {compareData
            ? compareKeys.map((key) => {
                const value = key in data ? data[key] : null;
                const compareValue =
                  key in compareData ? compareData[key] : null;
                const canComputeDelta =
                  typeof value === 'number' && typeof compareValue === 'number';
                const delta = canComputeDelta
                  ? parseFloat((compareValue - value).toFixed(3))
                  : null;
                const showDelta = delta != null && delta !== 0;
                const isPositive = showDelta && delta > 0;
                const deltaLabel = !showDelta
                  ? null
                  : isPositive
                    ? `+${delta}`
                    : String(delta);

                const barDescription = barDescriptions?.[key];
                const barLabel = (
                  <span className="dial-small-text text-secondary">{key}</span>
                );

                const entryContent = (
                  <>
                    <div className="flex items-center gap-2">
                      {barDescription ? (
                        <Tooltip tooltip={barDescription}>{barLabel}</Tooltip>
                      ) : (
                        barLabel
                      )}
                      {deltaLabel != null && (
                        <span
                          className={mergeClasses(
                            'dial-tiny-semi-text rounded-[120px] border border-transparent px-2',
                            isPositive
                              ? 'bg-success text-success'
                              : 'bg-error text-error',
                          )}
                        >
                          {deltaLabel}
                        </span>
                      )}
                    </div>
                    <div className={compareBarsClassName}>
                      <AnalyticsBar
                        title={compareLabels?.[0]}
                        value={value}
                        maxValue={maxValue}
                        colorMap={colorMap}
                        inline={inline}
                        titleClassName={compareLabelClass}
                        ariaLabel={key}
                      />
                      <AnalyticsBar
                        title={compareLabels?.[1]}
                        value={compareValue}
                        maxValue={maxValue}
                        colorMap={colorMap}
                        inline={inline}
                        titleClassName={compareLabelClass}
                        ariaLabel={`${key} compare`}
                      />
                    </div>
                  </>
                );

                if (onBarClick) {
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onBarClick(key, value)}
                      className={mergeClasses(
                        compareEntryClassName,
                        barClickClassName,
                      )}
                    >
                      {entryContent}
                    </button>
                  );
                }

                return (
                  <div key={key} className={compareEntryClassName}>
                    {entryContent}
                  </div>
                );
              })
            : entries.map(([key, value]) => {
                const bar = (
                  <AnalyticsBar
                    title={key}
                    value={value}
                    maxValue={maxValue}
                    colorMap={colorMap}
                    inline={inline}
                    titleClassName={effectiveTitleClass}
                    valueClassName={barValueClassName}
                    className={barClassName}
                  />
                );

                const inner = onBarClick ? (
                  <button
                    type="button"
                    onClick={() => onBarClick(key, value)}
                    className={barClickClassName}
                  >
                    {bar}
                  </button>
                ) : (
                  bar
                );

                const barTooltip = barDescriptions?.[key];

                if (!barTooltip) {
                  return <Fragment key={key}>{inner}</Fragment>;
                }

                return (
                  <Tooltip
                    key={key}
                    tooltip={barTooltip}
                    triggerClassName="flex flex-col"
                  >
                    {inner}
                  </Tooltip>
                );
              })}
        </div>
      )}
    </Accordion>
  );
};
