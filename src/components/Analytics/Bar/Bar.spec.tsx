import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  SKELETON_DELAY_MS,
  SKELETON_MIN_DURATION_MS,
} from '@/hooks/use-skeleton-timing';
import { AnalyticsBar } from './Bar';

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

describe('Dial UI Kit :: AnalyticsBar', () => {
  test('renders title and value labels', () => {
    render(<AnalyticsBar title="Relevance" value={0.82} valueLabel="82%" />);

    expect(screen.getByText('Relevance')).toBeInTheDocument();
    expect(screen.getByText('82%')).toBeInTheDocument();
  });

  test('defaults the value label to the raw value', () => {
    render(<AnalyticsBar title="Score" value={0.5} />);
    expect(screen.getByText('0.5')).toBeInTheDocument();
  });

  test('exposes progressbar a11y attributes', () => {
    render(<AnalyticsBar title="Score" value={250} maxValue={1000} />);

    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '250');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '1000');
    expect(bar).toHaveAttribute('aria-label', 'Score');
  });

  test('sizes and colors the fill from the value', () => {
    const { container } = render(<AnalyticsBar title="Score" value={0.25} />);

    const fill = container.querySelector('[style]') as HTMLElement;
    expect(fill.style.width).toBe('25%');
    // ratio 0.25 -> band (0.2, 0.3]
    expect(fill.style.backgroundColor).toBe('rgb(224, 140, 63)');
  });

  test('leaves the fill empty (no color) when value is 0', () => {
    const { container } = render(<AnalyticsBar title="Score" value={0} />);

    const fill = container.querySelector('[style]') as HTMLElement;
    expect(fill.style.width).toBe('0%');
    expect(fill.style.backgroundColor).toBe('');
  });

  test('shows an em dash and no progress bar when value is null', () => {
    render(<AnalyticsBar title="Score" value={null} />);

    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText('0')).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  test('prefers an explicit valueLabel over the em dash when value is null', () => {
    render(<AnalyticsBar title="Score" value={null} valueLabel="n/a" />);

    expect(screen.getByText('n/a')).toBeInTheDocument();
    expect(screen.queryByText('—')).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  test('reserves a fixed value column width in inline mode so tracks stay aligned', () => {
    render(
      <>
        <AnalyticsBar title="A" value={0.82} inline />
        <AnalyticsBar title="B" value={null} inline />
      </>,
    );

    expect(screen.getByText('0.82').className).toMatch(/min-w-\[5ch]/);
    expect(screen.getByText('—').className).toMatch(/min-w-\[5ch]/);
    expect(screen.getAllByRole('progressbar')).toHaveLength(1);
  });

  test('clamps values above maxValue and uses the full color', () => {
    const { container } = render(
      <AnalyticsBar title="Score" value={5} maxValue={1} />,
    );

    const fill = container.querySelector('[style]') as HTMLElement;
    expect(fill.style.width).toBe('100%');
    expect(fill.style.backgroundColor).toBe('rgb(48, 224, 112)');
  });

  test('prefers an explicit ariaLabel over the title', () => {
    render(
      <AnalyticsBar title="Score" value={0.5} ariaLabel="Quality score" />,
    );
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-label',
      'Quality score',
    );
  });

  describe('error state', () => {
    test('shows an error tag instead of the value and colors the bar', () => {
      const { container } = render(<AnalyticsBar title="Score" error />);

      expect(screen.getByText('Error')).toBeInTheDocument();

      const bar = screen.getByRole('progressbar');
      expect(bar.className).toMatch(/bg-error/);
      expect(bar).not.toHaveAttribute('aria-valuenow');
      // no colored fill element is rendered inside the track
      expect(bar.querySelector('[style]')).toBeNull();
    });

    test('does not require a value', () => {
      render(<AnalyticsBar title="Score" error />);
      expect(screen.queryByText('NaN')).toBeNull();
      expect(screen.getByText('Error')).toBeInTheDocument();
    });
  });

  describe('loading state', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    test('shows a value skeleton, the title and an empty track', () => {
      render(<AnalyticsBar title="Score" value={0.5} isLoading />);

      expect(screen.getByText('Score')).toBeInTheDocument();
      expect(screen.queryByText('0.5')).toBeNull();
      expect(screen.getByRole('status')).toHaveTextContent('');
      advance(SKELETON_DELAY_MS);
      expect(screen.getByRole('status')).toHaveTextContent('Loading');

      const bar = screen.getByRole('progressbar');
      expect(bar).not.toHaveAttribute('aria-valuenow');
      // no colored fill element is rendered inside the track
      expect(bar.querySelector('[style]')).toBeNull();
    });

    test('announces a translated label, or nothing for an empty one', () => {
      const { rerender } = render(
        <AnalyticsBar title="Score" isLoading loadingLabel="Loading score" />,
      );
      advance(SKELETON_DELAY_MS);
      expect(screen.getByRole('status')).toHaveTextContent('Loading score');

      rerender(<AnalyticsBar title="Score" isLoading loadingLabel="" />);
      expect(screen.getByRole('status')).toHaveTextContent('');
    });

    test('fills the track and shows the value once the skeleton has been shown long enough', () => {
      const { rerender } = render(
        <AnalyticsBar title="Score" value={0.5} isLoading />,
      );
      advance(SKELETON_DELAY_MS);
      rerender(<AnalyticsBar title="Score" value={0.5} />);
      expect(screen.getByRole('progressbar')).not.toHaveAttribute(
        'aria-valuenow',
      );

      advance(SKELETON_MIN_DURATION_MS);
      expect(screen.getByText('0.5')).toBeInTheDocument();
      expect(screen.getByRole('progressbar')).toHaveAttribute(
        'aria-valuenow',
        '0.5',
      );
      expect(screen.queryByRole('status')).toBeNull();
    });

    test('prioritizes the error state over the loading state', () => {
      render(<AnalyticsBar title="Score" isLoading error />);

      expect(screen.getByText('Error')).toBeInTheDocument();
      expect(screen.queryByRole('status')).toBeNull();
    });
  });

  describe('projected segment', () => {
    const FILL_CLASS = 'h-full rounded-xs transition-[width] duration-300';
    const getSegments = (track: HTMLElement) =>
      Array.from(track.children) as HTMLElement[];

    test('renders only the fill and the existing markup without projectedValue', () => {
      render(<AnalyticsBar title="Spend" value={40} maxValue={100} />);

      const track = screen.getByRole('progressbar');
      expect(track.className).toBe(
        'w-full overflow-hidden rounded-xs h-2 bg-layer-base',
      );
      const [fill, ...rest] = getSegments(track);
      expect(rest).toHaveLength(0);
      expect(fill.className).toBe(FILL_CLASS);
      expect(fill.getAttribute('style')).toBe(
        'width: 40%; background-color: rgb(217, 166, 56);',
      );
    });

    test('renders only the fill when projectedValue is null', () => {
      render(
        <AnalyticsBar
          title="Spend"
          value={40}
          maxValue={100}
          projectedValue={null}
        />,
      );

      expect(getSegments(screen.getByRole('progressbar'))).toHaveLength(1);
    });

    test('renders no segment at or below the value', () => {
      const { rerender } = render(
        <AnalyticsBar
          title="Spend"
          value={40}
          maxValue={100}
          projectedValue={40}
        />,
      );
      expect(getSegments(screen.getByRole('progressbar'))).toHaveLength(1);

      rerender(
        <AnalyticsBar
          title="Spend"
          value={40}
          maxValue={100}
          projectedValue={20}
        />,
      );
      const track = screen.getByRole('progressbar');
      expect(getSegments(track)).toHaveLength(1);
      expect(track.className).not.toMatch(/\bflex\b/);
    });

    test('extends the fill up to a projection inside maxValue', () => {
      render(
        <AnalyticsBar
          title="Spend"
          value={40}
          maxValue={100}
          projectedValue={75}
        />,
      );

      const track = screen.getByRole('progressbar');
      expect(track.className).toMatch(/\bflex flex-row\b/);

      const [fill, segment] = getSegments(track);
      expect(fill.style.width).toBe('40%');
      expect(fill.className).toMatch(/rounded-e-none/);
      expect(segment.style.width).toBe('35%');
      // same color as the fill (ratio 0.4 -> band (0.3, 0.4]), lighter
      expect(segment.style.backgroundColor).toBe(fill.style.backgroundColor);
      expect(segment.style.backgroundColor).toBe('rgb(217, 166, 56)');
      expect(segment.style.opacity).toBe('0.35');
      expect(segment.className).toMatch(/transition-\[width] duration-300/);
    });

    test('caps a projection beyond maxValue at the end of the track', () => {
      render(
        <AnalyticsBar
          title="Spend"
          value={60}
          maxValue={100}
          projectedValue={150}
        />,
      );

      const [fill, segment] = getSegments(screen.getByRole('progressbar'));
      expect(fill.style.width).toBe('60%');
      expect(segment.style.width).toBe('40%');
    });

    test('colors the segment from the value, not from the projection', () => {
      render(
        <AnalyticsBar
          title="Spend"
          value={0.25}
          projectedValue={1}
          colorMap={[
            { from: 0, to: 0.5, color: 'var(--low, red)' },
            { from: 0.5, to: 1, color: 'green' },
          ]}
        />,
      );

      const [fill, segment] = getSegments(screen.getByRole('progressbar'));
      expect(fill.style.backgroundColor).toBe('var(--low, red)');
      expect(segment.style.backgroundColor).toBe('var(--low, red)');
    });

    test.each([
      ['error', { error: true }],
      ['loading', { value: 40, isLoading: true }],
    ])('renders no segment in the %s state', (_, props) => {
      render(
        <AnalyticsBar
          title="Spend"
          maxValue={100}
          projectedValue={75}
          {...props}
        />,
      );

      const track = screen.getByRole('progressbar');
      expect(track.children).toHaveLength(0);
      expect(track.querySelector('[style]')).toBeNull();
    });

    test('renders no segment for an empty fill', () => {
      render(
        <AnalyticsBar
          title="Spend"
          value={0}
          maxValue={100}
          projectedValue={30}
        />,
      );

      const track = screen.getByRole('progressbar');
      const [fill, ...rest] = Array.from(track.children) as HTMLElement[];
      expect(rest).toHaveLength(0);
      expect(fill.style.width).toBe('0%');
      expect(track.className).not.toMatch(/\bflex\b/);
    });

    test('renders no bar or segment when value is null', () => {
      const { container } = render(
        <AnalyticsBar title="Spend" value={null} projectedValue={75} />,
      );

      expect(screen.queryByRole('progressbar')).toBeNull();
      expect(container.querySelector('[style]')).toBeNull();
    });

    test('keeps the progressbar value and name and hides the segment from assistive technology', () => {
      render(
        <AnalyticsBar
          title="Spend"
          value={40}
          maxValue={100}
          projectedValue={75}
        />,
      );

      const track = screen.getByRole('progressbar', { name: 'Spend' });
      expect(track).toHaveAttribute('aria-valuenow', '40');
      expect(track).toHaveAttribute('aria-valuemin', '0');
      expect(track).toHaveAttribute('aria-valuemax', '100');
      expect(track).toHaveAccessibleName('Spend');

      const [fill, segment] = getSegments(track);
      expect(fill).not.toHaveAttribute('aria-hidden');
      expect(segment).toHaveAttribute('aria-hidden', 'true');
    });

    test('places the segment after the fill in a right-to-left container', () => {
      render(
        <div dir="rtl">
          <AnalyticsBar
            title="Spend"
            value={40}
            maxValue={100}
            projectedValue={75}
          />
        </div>,
      );

      const track = screen.getByRole('progressbar');
      const [fill, segment] = getSegments(track);
      // a flex row in document order mirrors with the text direction; no
      // physical offset pins the segment to the left
      expect(track.className).toMatch(/\bflex-row\b/);
      expect(fill.nextElementSibling).toBe(segment);
      expect(segment.style.left).toBe('');
      expect(segment.style.right).toBe('');
      expect(segment.style.marginLeft).toBe('');
      expect(segment.className).toMatch(/rounded-e-xs/);
      expect(fill.className).toMatch(/rounded-e-none/);
    });

    test('draws the segment in the inline layout', () => {
      render(
        <AnalyticsBar
          title="Spend"
          value={40}
          maxValue={100}
          projectedValue={150}
          inline
        />,
      );

      const track = screen.getByRole('progressbar', { name: 'Spend' });
      expect(track.className).toMatch(/\bh-1\b/);
      expect(track).toHaveAttribute('aria-valuenow', '40');

      const [fill, segment] = getSegments(track);
      expect(fill.style.width).toBe('40%');
      expect(segment.style.width).toBe('60%');
      expect(segment).toHaveAttribute('aria-hidden', 'true');
    });
  });
});
