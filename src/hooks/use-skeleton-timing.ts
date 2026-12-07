import { useEffect, useRef, useState } from 'react';

/** Show the skeleton only when loading lasts longer than this (ms). */
export const SKELETON_DELAY_MS = 400;
/** Once shown, keep the skeleton at least this long (ms). */
export const SKELETON_MIN_DURATION_MS = 500;
/**
 * How long the content fades in after a skeleton, and with `crossfade` how long
 * the skeleton fades out over it (ms), inside the 150–200 ms the design allows.
 * The `animate-skeleton-reveal` and `animate-skeleton-exit` animations in
 * `theme.scss` use the same duration.
 */
export const SKELETON_REVEAL_DURATION_MS = 180;

/*
 * The leaving skeleton under `crossfade`: laid over the content in the slot,
 * letting clicks through to it, fading out. Reduced motion removes it at once.
 */
const CROSSFADE_PLACEHOLDER_CLASS_NAME =
  'pointer-events-none absolute inset-0 motion-safe:animate-skeleton-exit motion-reduce:hidden';

export interface UseSkeletonTimingOptions {
  /** Wait this long (ms) before showing the skeleton. Default `400`, inside the 300–500 ms the design allows. */
  delay?: number;
  /** Keep a shown skeleton at least this long (ms). Default `500`. */
  minDuration?: number;
  /**
   * Crossfade from the skeleton to the content: keep a shown skeleton mounted
   * for `SKELETON_REVEAL_DURATION_MS` after the content mounts, laid over it
   * (`absolute inset-0`) and fading out while the content fades in. The element
   * that holds both the skeleton and the content must be `relative`. Default
   * `false`: the skeleton is removed the moment the content mounts.
   */
  crossfade?: boolean;
}

export interface UseSkeletonTimingResult {
  /** Render the skeleton. `false` during the delay and after the content is ready. */
  showSkeleton: boolean;
  /** Render the real content: loading is over and the skeleton is gone or leaving. */
  showContent: boolean;
  /**
   * Class for the content wrapper: a `SKELETON_REVEAL_DURATION_MS` fade-in,
   * only when a skeleton was shown and the user has not asked for reduced
   * motion. Empty otherwise.
   */
  contentClassName: string;
  /**
   * Mount the skeleton markup. `true` for the whole load — the delay included —
   * and until a shown skeleton has met its minimum display time; with
   * `crossfade`, also while it fades out over the content. Use this, not
   * `showSkeleton`, to render the skeleton in a container whose height depends
   * on its content: during the delay the container would otherwise be empty
   * and collapse to 0 height.
   */
  showPlaceholder: boolean;
  /**
   * Class for the mounted skeleton: `invisible` during the delay (the space is
   * held, nothing is drawn), empty once the skeleton is shown and, with
   * `crossfade`, the classes that lay it over the content and fade it out.
   */
  placeholderClassName: string;
}

/**
 * A React hook that applies the skeleton timing rules to a loading flag.
 *
 * - Loading that ends within `delay` never shows a skeleton, so a fast response
 *   does not flash a placeholder.
 * - A skeleton that was shown stays for at least `minDuration`, so it does not
 *   blink away.
 * - When the content takes over, `contentClassName` fades it in over
 *   `SKELETON_REVEAL_DURATION_MS`. By default the skeleton is removed at that
 *   moment. With `crossfade` it stays over the content for the same time and
 *   fades out, so the two crossfade; the element that holds both must then be
 *   `relative`, or the leaving skeleton is laid over the wrong box.
 *
 * During the delay both `showSkeleton` and `showContent` are `false`. A
 * container sized by its content (a popup, dropdown, card) must not render
 * nothing then — it would be 0 high. Mount the skeleton with `showPlaceholder`
 * and hide it with `placeholderClassName`: it holds the space without drawing.
 * `invisible` hides only the drawing: a `SkeletonShimmer` `label` is a live
 * region and would be announced on every load, including fast ones that never
 * show a skeleton — so pass `label` only when `showSkeleton` is `true`.
 *
 * @param loading - Whether the data is still loading.
 * @param [options] - `delay` and `minDuration` in milliseconds, and `crossfade`.
 * @returns {UseSkeletonTimingResult} What to render, plus the reveal class.
 *
 * @example
 * const { showPlaceholder, showSkeleton, placeholderClassName, showContent, contentClassName } =
 *   useSkeletonTiming(isLoading);
 * {showPlaceholder && (
 *   <SkeletonShimmer
 *     label={showSkeleton ? 'Loading' : undefined}
 *     className={placeholderClassName}
 *   >…</SkeletonShimmer>
 * )}
 * {showContent && <div className={contentClassName}>{children}</div>}
 *
 * @example
 * // Crossfade: the slot that holds both is `relative`.
 * const timing = useSkeletonTiming(isLoading, { crossfade: true });
 * <div className="relative">
 *   {timing.showPlaceholder && (
 *     <SkeletonShimmer className={timing.placeholderClassName}>…</SkeletonShimmer>
 *   )}
 *   {timing.showContent && <div className={timing.contentClassName}>{children}</div>}
 * </div>
 */
export const useSkeletonTiming = (
  loading: boolean,
  {
    delay = SKELETON_DELAY_MS,
    minDuration = SKELETON_MIN_DURATION_MS,
    crossfade = false,
  }: UseSkeletonTimingOptions = {},
): UseSkeletonTimingResult => {
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    if (loading) {
      if (showSkeleton) return undefined;
      // No skeleton is on screen, so a reveal or fade-out from an earlier load must not replay.
      setRevealed(false);
      setLeaving(false);
      const timer = setTimeout(() => {
        shownAt.current = Date.now();
        setShowSkeleton(true);
      }, delay);
      return () => clearTimeout(timer);
    }
    if (!showSkeleton) return undefined;
    const remaining = Math.max(0, minDuration - (Date.now() - shownAt.current));
    const timer = setTimeout(() => {
      setShowSkeleton(false);
      setRevealed(true);
      setLeaving(crossfade);
    }, remaining);
    return () => clearTimeout(timer);
  }, [loading, showSkeleton, delay, minDuration, crossfade]);

  useEffect(() => {
    if (!leaving) return undefined;
    const timer = setTimeout(
      () => setLeaving(false),
      SKELETON_REVEAL_DURATION_MS,
    );
    return () => clearTimeout(timer);
  }, [leaving]);

  const showContent = !loading && !showSkeleton;
  // A new load ends the fade-out at once, before the effect clears `leaving`.
  const isLeaving = leaving && showContent;
  const hiddenPlaceholderClassName = isLeaving
    ? CROSSFADE_PLACEHOLDER_CLASS_NAME
    : 'invisible';

  return {
    showSkeleton,
    showContent,
    contentClassName:
      showContent && revealed ? 'motion-safe:animate-skeleton-reveal' : '',
    showPlaceholder: loading || showSkeleton || isLeaving,
    placeholderClassName: showSkeleton ? '' : hiddenPlaceholderClassName,
  };
};
