import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DIAL_KIT_CLASS } from '@/constants/public-class-names';
import { useSkeletonTiming } from '@/hooks/use-skeleton-timing';

import { SkeletonListRows } from './SkeletonListRows';
import {
  SKELETON_BAR_HEIGHT,
  SKELETON_BAR_WIDTHS,
  SKELETON_CIRCLE_SIZE_LIST,
} from './constants';

const getBusyContainer = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[aria-busy="true"]')!;

const getRows = (container: HTMLElement) => {
  const placeholders = getBusyContainer(container).querySelector('.contents')!;
  return Array.from(placeholders.children) as HTMLElement[];
};

describe('Dial UI Kit :: SkeletonListRows', () => {
  afterEach(() => vi.useRealTimers());

  it.each([5, 7, 15])(
    'renders %i rows with shared dimensions and deterministic tones',
    (rowCount) => {
      const { container } = render(<SkeletonListRows rowCount={rowCount} />);
      const rows = getRows(container);
      expect(rows).toHaveLength(rowCount);

      rows.forEach((row, index) => {
        expect(row).toHaveClass(
          'flex',
          'items-center',
          'gap-3',
          DIAL_KIT_CLASS.skeletonListRow,
        );
        expect(row).toHaveAttribute('aria-hidden', 'true');
        expect(row.querySelector('.animate-pulse')).toBeNull();
        expect(row.children).toHaveLength(2);
        const [circle, textColumn] = Array.from(row.children) as HTMLElement[];
        expect(textColumn).toHaveClass('min-w-0', 'flex-1');
        const bar = textColumn.firstElementChild as HTMLElement;
        expect(circle).toHaveClass(
          'rounded-full',
          'bg-layer-sunken',
          'shrink-0',
        );
        expect(circle).toHaveStyle({
          width: `${SKELETON_CIRCLE_SIZE_LIST}px`,
          height: `${SKELETON_CIRCLE_SIZE_LIST}px`,
        });
        expect(bar).toHaveClass('rounded-xl', 'min-w-0');
        expect(bar).toHaveClass(
          index % 2 === 0 ? 'bg-layer-sunken' : 'bg-layer-base',
        );
        expect(bar.style.width).toBe(
          SKELETON_BAR_WIDTHS[index % SKELETON_BAR_WIDTHS.length],
        );
        expect(bar.style.height).toBe(`${SKELETON_BAR_HEIGHT}px`);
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
        data-testid="list-loading"
        aria-busy={false}
      />,
    );
    const busy = screen.getByTestId('list-loading');
    expect(busy).toBe(getBusyContainer(container));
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

    act(() => vi.advanceTimersByTime(400));
    expect(getBusyContainer(container)).not.toHaveClass('invisible');
    expect(screen.getByRole('status')).toHaveTextContent('Loading models');

    rerender(<TimedList loading={false} />);
    expect(getRows(container)).toHaveLength(5);
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByText('Ready')).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
  });
});
