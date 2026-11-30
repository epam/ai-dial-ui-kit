import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DIAL_KIT_CLASS } from '@/constants/public-class-names';
import { SkeletonTone, SkeletonVariant } from '@/types/skeleton';

import { Skeleton } from './Skeleton';
import { SkeletonListRow } from './SkeletonListRow';
import { SkeletonShimmer } from './SkeletonShimmer';
import {
  SKELETON_BAR_HEIGHT,
  SKELETON_BAR_WIDTHS,
  SKELETON_CIRCLE_SIZE_CARD,
  SKELETON_CIRCLE_SIZE_LIST,
  SKELETON_SHORT_BAR_WIDTH,
} from './constants';

describe('Dial UI Kit :: SkeletonListRow', () => {
  it('renders a decorative, static one-line row with the default dimensions and tones', () => {
    const { container } = render(<SkeletonListRow />);
    const row = container.firstElementChild as HTMLElement;
    expect(row).toHaveClass(
      'flex',
      'items-center',
      'gap-3',
      DIAL_KIT_CLASS.skeletonListRow,
    );
    expect(row).toHaveAttribute('aria-hidden', 'true');
    expect(row.children).toHaveLength(2);
    const [circle, textColumn] = Array.from(row.children) as HTMLElement[];
    expect(textColumn).toHaveClass('min-w-0', 'flex-1');
    expect(textColumn.children).toHaveLength(1);
    const bar = textColumn.firstElementChild as HTMLElement;
    expect(circle).toHaveClass('rounded-full', 'bg-layer-sunken', 'shrink-0');
    expect(circle).toHaveStyle({
      width: `${SKELETON_CIRCLE_SIZE_LIST}px`,
      height: `${SKELETON_CIRCLE_SIZE_LIST}px`,
    });
    expect(bar).toHaveClass('rounded-xl', 'bg-layer-sunken', 'min-w-0');
    expect(bar).toHaveStyle({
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
    'renders two text siblings with %s primary tone and a short base secondary line',
    (textTone, primaryClass) => {
      const { container } = render(
        <SkeletonListRow
          iconSize={SKELETON_CIRCLE_SIZE_CARD}
          textWidth={200}
          textTone={textTone}
          showSecondaryLine
        />,
      );
      const row = container.firstElementChild as HTMLElement;
      expect(row.children).toHaveLength(2);
      const [circle, textColumn] = Array.from(row.children) as HTMLElement[];
      expect(circle).toHaveClass('rounded-full', 'bg-layer-sunken', 'shrink-0');
      expect(circle).toHaveStyle({ width: '48px', height: '48px' });
      expect(textColumn).toHaveClass('min-w-0', 'flex-1');
      expect(textColumn.children).toHaveLength(1);
      const textGroup = textColumn.firstElementChild as HTMLElement;
      expect(textGroup).toHaveClass('flex', 'max-w-full', 'flex-col', 'gap-3');
      expect(textGroup).toHaveStyle({ width: '200px' });
      expect(textGroup.children).toHaveLength(2);
      const [primary, secondary] = Array.from(
        textGroup.children,
      ) as HTMLElement[];
      expect(primary).toHaveClass('rounded-xl', 'max-w-full', primaryClass);
      expect(primary).toHaveStyle({
        width: '100%',
        height: `${SKELETON_BAR_HEIGHT}px`,
      });
      expect(secondary).toHaveClass('rounded-xl', 'max-w-4/5', 'bg-layer-base');
      expect(secondary).toHaveStyle({
        width: `${SKELETON_SHORT_BAR_WIDTH}px`,
        height: `${SKELETON_BAR_HEIGHT}px`,
      });
      expect(container.querySelector('.animate-pulse')).toBeNull();
    },
  );

  it('measures the primary width against the same text column in both layouts', () => {
    const { container, rerender } = render(
      <SkeletonListRow iconSize={SKELETON_CIRCLE_SIZE_CARD} textWidth="45%" />,
    );
    const row = container.firstElementChild as HTMLElement;
    const textColumn = row.children[1] as HTMLElement;
    expect(textColumn).toHaveClass('min-w-0', 'flex-1');
    expect(textColumn.firstElementChild).toHaveStyle({ width: '45%' });
    expect(textColumn.firstElementChild).toHaveClass('max-w-full');

    rerender(
      <SkeletonListRow
        iconSize={SKELETON_CIRCLE_SIZE_CARD}
        textWidth="45%"
        showSecondaryLine
      />,
    );
    expect(row.children[1]).toBe(textColumn);
    const textGroup = textColumn.firstElementChild as HTMLElement;
    expect(textGroup).toHaveStyle({ width: '45%' });
    expect(textGroup).toHaveClass('max-w-full');
    expect(textGroup.firstElementChild).toHaveStyle({ width: '100%' });
    expect(textGroup.firstElementChild).toHaveClass('max-w-full');
  });

  it('caps the secondary line relative to the primary in a narrow card', () => {
    const { container } = render(
      <div style={{ width: 288 }}>
        <SkeletonListRow
          iconSize={SKELETON_CIRCLE_SIZE_CARD}
          textWidth="45%"
          showSecondaryLine
        />
      </div>,
    );
    const row = container.firstElementChild!.firstElementChild as HTMLElement;
    const textGroup = row.children[1].firstElementChild as HTMLElement;
    const [primary, secondary] = Array.from(
      textGroup.children,
    ) as HTMLElement[];

    // jsdom has no layout: the group ties both bars to the primary width, and
    // the compiled max-width utility caps the secondary at 80% of that width.
    expect(textGroup).toHaveStyle({ width: '45%' });
    expect(textGroup).toHaveClass('max-w-full');
    expect(primary).toHaveStyle({ width: '100%' });
    expect(secondary).toHaveStyle({ width: `${SKELETON_SHORT_BAR_WIDTH}px` });
    expect(secondary).toHaveClass('max-w-4/5');
  });

  it('uses custom string width and base text tone without changing the circle', () => {
    const { container } = render(
      <SkeletonListRow textWidth="45%" textTone={SkeletonTone.Base} />,
    );
    const [circle, textColumn] = Array.from(
      container.firstElementChild!.children,
    ) as HTMLElement[];
    const bar = textColumn.firstElementChild as HTMLElement;
    expect(circle).toHaveClass('bg-layer-sunken');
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
    expect(shimmer.querySelector('.contents')?.children).toHaveLength(2);
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });

  it('merges the caller className on the public row root', () => {
    const { container } = render(<SkeletonListRow className="gap-2 px-4" />);
    const row = container.firstElementChild as HTMLElement;
    expect(row).toHaveClass(
      DIAL_KIT_CLASS.skeletonListRow,
      'flex',
      'items-center',
      'gap-2',
      'px-4',
    );
    expect(row).not.toHaveClass('gap-3');
  });
});
