import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DIAL_KIT_CLASS } from '@/constants/public-class-names';
import { SkeletonTone, SkeletonVariant } from '@/types/skeleton';

import { Skeleton } from './Skeleton';
import { SkeletonListRow } from './SkeletonListRow';
import { SkeletonShimmer } from './SkeletonShimmer';
import {
  SKELETON_BAR_CLASS_NAME,
  SKELETON_BAR_HEIGHT,
  SKELETON_BAR_WIDTHS,
  SKELETON_CIRCLE_SIZE_CARD,
  SKELETON_CIRCLE_SIZE_LIST,
  SKELETON_SHORT_BAR_WIDTH,
} from './constants';

// Decorative shapes have no accessible roles; select their appearance rather
// than depending on the number or order of layout wrappers.
const getBars = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<HTMLElement>(`.${SKELETON_BAR_CLASS_NAME}`),
  );
const getCircle = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.rounded-full')!;

describe('Dial UI Kit :: SkeletonListRow', () => {
  it('renders a decorative, static one-line row with the default dimensions and tones', () => {
    const { container } = render(<SkeletonListRow />);
    const row = container.firstElementChild as HTMLElement;
    expect(row).toHaveClass(DIAL_KIT_CLASS.skeletonListRow);
    expect(row).toHaveAttribute('aria-hidden', 'true');
    const circle = getCircle(container);
    const bars = getBars(container);
    expect(bars).toHaveLength(1);
    expect(circle).toHaveClass('bg-layer-sunken');
    expect(circle).toHaveStyle({
      width: `${SKELETON_CIRCLE_SIZE_LIST}px`,
      height: `${SKELETON_CIRCLE_SIZE_LIST}px`,
    });
    expect(bars[0]).toHaveClass('bg-layer-sunken');
    expect(bars[0]).toHaveStyle({
      width: SKELETON_BAR_WIDTHS[0],
      height: `${SKELETON_BAR_HEIGHT}px`,
    });
    expect(container.querySelector('.animate-pulse')).toBeNull();
    expect(container.querySelector('[aria-busy]')).toBeNull();
    expect(container.querySelector('.pointer-events-none')).toBeNull();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it.each([
    [SkeletonTone.Sunken, 'bg-layer-sunken'],
    [SkeletonTone.Base, 'bg-layer-base'],
  ])(
    'renders two text bars with %s primary tone and a short base secondary line',
    (textTone, primaryClass) => {
      const { container } = render(
        <SkeletonListRow
          iconSize={SKELETON_CIRCLE_SIZE_CARD}
          textWidth={200}
          textTone={textTone}
          showSecondaryLine
        />,
      );
      const circle = getCircle(container);
      const bars = getBars(container);
      expect(bars).toHaveLength(2);
      const [primary, secondary] = bars;
      expect(circle).toHaveClass('bg-layer-sunken');
      expect(circle).toHaveStyle({
        width: `${SKELETON_CIRCLE_SIZE_CARD}px`,
        height: `${SKELETON_CIRCLE_SIZE_CARD}px`,
      });
      expect(primary.parentElement).toHaveStyle({ width: '200px' });
      expect(primary).toHaveClass(primaryClass);
      expect(primary).toHaveStyle({
        width: '100%',
        height: `${SKELETON_BAR_HEIGHT}px`,
      });
      expect(secondary).toHaveClass('bg-layer-base');
      expect(secondary).toHaveStyle({
        width: `${SKELETON_SHORT_BAR_WIDTH}px`,
        height: `${SKELETON_BAR_HEIGHT}px`,
      });
      expect(container.querySelector('.animate-pulse')).toBeNull();
    },
  );

  it('keeps percentage widths consistent and caps the secondary line relative to the primary', () => {
    const { container, rerender } = render(
      <SkeletonListRow iconSize={SKELETON_CIRCLE_SIZE_CARD} textWidth="45%" />,
    );
    expect(getBars(container)[0]).toHaveStyle({ width: '45%' });
    expect(getBars(container)[0]).toHaveClass('max-w-full');

    rerender(
      <SkeletonListRow
        iconSize={SKELETON_CIRCLE_SIZE_CARD}
        textWidth="45%"
        showSecondaryLine
      />,
    );
    const [primary, secondary] = getBars(container);
    // jsdom has no layout: the group ties both bars to the primary width, and
    // the compiled max-width utility caps the secondary at 80% of that width.
    expect(primary.parentElement).toHaveStyle({ width: '45%' });
    expect(primary.parentElement).toHaveClass('max-w-full');
    expect(primary).toHaveStyle({ width: '100%' });
    expect(primary).toHaveClass('max-w-full');
    expect(secondary.parentElement).toBe(primary.parentElement);
    expect(secondary).toHaveClass('max-w-4/5');
  });

  it.each([0, ''])(
    'leaves text width unconstrained for %j in both layouts',
    (textWidth) => {
      const { container, rerender } = render(
        <SkeletonListRow textWidth={textWidth} />,
      );
      expect(getBars(container)[0].style.width).toBe('');

      rerender(<SkeletonListRow textWidth={textWidth} showSecondaryLine />);
      const [primary, secondary] = getBars(container);
      expect(primary.parentElement!.style.width).toBe('');
      expect(primary).toHaveStyle({ width: '100%' });
      expect(secondary).toHaveClass('max-w-4/5');
    },
  );

  it('uses custom string width and base text tone without changing the circle', () => {
    const { container } = render(
      <SkeletonListRow textWidth="45%" textTone={SkeletonTone.Base} />,
    );
    const bar = getBars(container)[0];
    expect(getCircle(container)).toHaveClass('bg-layer-sunken');
    expect(bar).toHaveClass('bg-layer-base');
    expect(bar).not.toHaveClass('bg-layer-sunken');
    expect(bar).toHaveStyle({ width: '45%' });
  });

  it('shares an existing shimmer with additional card placeholders', () => {
    const { container } = render(
      <SkeletonShimmer>
        <SkeletonListRow
          iconSize={SKELETON_CIRCLE_SIZE_CARD}
          showSecondaryLine
        />
        <Skeleton
          variant={SkeletonVariant.Text}
          width="100%"
          height={SKELETON_BAR_HEIGHT}
        />
      </SkeletonShimmer>,
    );
    const shimmer = container.querySelector('[aria-busy="true"]')!;
    expect(container.querySelectorAll('[aria-busy="true"]')).toHaveLength(1);
    expect(shimmer.querySelectorAll('.pointer-events-none')).toHaveLength(1);
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });

  it('merges the caller className on the public row root', () => {
    const { container } = render(<SkeletonListRow className="gap-2 px-4" />);
    const row = container.firstElementChild as HTMLElement;
    expect(row).toHaveClass(DIAL_KIT_CLASS.skeletonListRow, 'gap-2', 'px-4');
    expect(row).not.toHaveClass('gap-3');
  });
});
