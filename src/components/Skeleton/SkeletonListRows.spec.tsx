import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DIAL_KIT_CLASS } from '@/constants/public-class-names';
import {
  SKELETON_DELAY_MS,
  SKELETON_MIN_DURATION_MS,
  useSkeletonTiming,
} from '@/hooks/use-skeleton-timing';

import { SkeletonListRows } from './SkeletonListRows';
import { SKELETON_BAR_CLASS_NAME, SKELETON_BAR_WIDTHS } from './constants';

const getBusyContainer = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[aria-busy="true"]')!;

const getRows = (container: HTMLElement) =>
  Array.from(
    getBusyContainer(container).querySelectorAll<HTMLElement>(
      `.${DIAL_KIT_CLASS.skeletonListRow}`,
    ),
  );

describe('Dial UI Kit :: SkeletonListRows', () => {
  afterEach(() => vi.useRealTimers());

  it.each([5, 7, 15])(
    'renders %i rows with deterministic widths and tones',
    (rowCount) => {
      const { container } = render(<SkeletonListRows rowCount={rowCount} />);
      const rows = getRows(container);
      expect(rows).toHaveLength(rowCount);

      rows.forEach((row, index) => {
        expect(row).toHaveAttribute('aria-hidden', 'true');
        expect(row.querySelector('.animate-pulse')).toBeNull();
        const bars = row.querySelectorAll<HTMLElement>(
          `.${SKELETON_BAR_CLASS_NAME}`,
        );
        expect(bars).toHaveLength(1);
        expect(bars[0]).toHaveClass(
          index % 2 === 0 ? 'bg-layer-sunken' : 'bg-skeleton-muted',
        );
        expect(bars[0].style.width).toBe(
          SKELETON_BAR_WIDTHS[index % SKELETON_BAR_WIDTHS.length],
        );
      });
    },
  );

  it.each([0, -1, NaN, Infinity])('renders no rows for %s', (rowCount) => {
    const { container } = render(<SkeletonListRows rowCount={rowCount} />);
    expect(getRows(container)).toHaveLength(0);
  });

  it('rounds a fractional row count down', () => {
    const { container } = render(<SkeletonListRows rowCount={2.9} />);
    expect(getRows(container)).toHaveLength(2);
  });

  it('uses one busy shimmer and hides and inerts its placeholder rows', () => {
    const { container } = render(<SkeletonListRows rowCount={5} />);
    const busy = getBusyContainer(container);
    const placeholders = busy.querySelector('.contents');
    expect(container.querySelectorAll('[aria-busy="true"]')).toHaveLength(1);
    expect(busy).toHaveClass('dial-kit-skeleton-shimmer');
    expect(placeholders).toHaveAttribute('aria-hidden', 'true');
    expect(placeholders).toHaveAttribute('inert');
    expect(busy.querySelectorAll('.pointer-events-none')).toHaveLength(1);
    expect(busy.querySelector('.pointer-events-none')).toHaveClass(
      'motion-safe:animate-skeleton-shimmer',
    );
  });

  it('keeps the live region mounted outside the busy container before its label arrives', () => {
    const { container, rerender } = render(<SkeletonListRows rowCount={1} />);
    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();
    expect(getBusyContainer(container)).not.toContainElement(status);
    rerender(<SkeletonListRows rowCount={1} label="Loading models" />);
    expect(screen.getByRole('status')).toBe(status);
    expect(status).toHaveTextContent('Loading models');
  });

  it('forwards layout, timing and native props without allowing busy to be overridden', () => {
    const { container } = render(
      <SkeletonListRows
        rowCount={1}
        className="gap-2 px-4 py-3 invisible"
        id="list-loading"
        aria-busy={false}
      />,
    );
    const busy = getBusyContainer(container);
    expect(busy).toHaveAttribute('id', 'list-loading');
    expect(busy).toHaveClass('gap-2', 'px-4', 'py-3', 'invisible');
    expect(busy).not.toHaveClass('gap-4');
    expect(busy).toHaveAttribute('aria-busy', 'true');
  });

  it('can leave placeholders static', () => {
    const { container } = render(
      <SkeletonListRows rowCount={1} active={false} />,
    );
    expect(
      getBusyContainer(container).querySelector('.pointer-events-none'),
    ).toBeNull();
    expect(container.querySelector('.animate-pulse')).toBeNull();
  });

  it('holds space during the timing delay and announces only the visible skeleton', () => {
    vi.useFakeTimers();
    const TimedList = ({ loading }: { loading: boolean }) => {
      const {
        showPlaceholder,
        showSkeleton,
        placeholderClassName,
        showContent,
      } = useSkeletonTiming(loading);
      return (
        <>
          {showPlaceholder && (
            <SkeletonListRows
              rowCount={5}
              className={placeholderClassName}
              label={showSkeleton ? 'Loading models' : undefined}
            />
          )}
          {showContent && <span>Ready</span>}
        </>
      );
    };
    const { container, rerender } = render(<TimedList loading />);
    expect(getRows(container)).toHaveLength(5);
    expect(getBusyContainer(container)).toHaveClass('invisible');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    act(() => vi.advanceTimersByTime(SKELETON_DELAY_MS));
    expect(getBusyContainer(container)).not.toHaveClass('invisible');
    expect(screen.getByRole('status')).toHaveTextContent('Loading models');

    rerender(<TimedList loading={false} />);
    expect(getRows(container)).toHaveLength(5);
    act(() => vi.advanceTimersByTime(SKELETON_MIN_DURATION_MS));
    expect(screen.getByText('Ready')).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
  });
});
