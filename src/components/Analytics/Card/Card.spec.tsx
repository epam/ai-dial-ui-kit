import {
  SKELETON_DELAY_MS,
  SKELETON_MIN_DURATION_MS,
} from '@/hooks/use-skeleton-timing';
import { AnalyticsCardVariant } from '@/types/analytics';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { AnalyticsCard } from './Card';

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

const getBusyRegion = (container: HTMLElement) =>
  container.querySelector('[aria-busy="true"]');

describe('Dial UI Kit :: AnalyticsCard', () => {
  test('renders title, value and description', () => {
    render(
      <AnalyticsCard
        title="Total requests"
        value="12,480"
        description="+12% vs last week"
      />,
    );

    expect(screen.getByText('Total requests')).toBeInTheDocument();
    expect(screen.getByText('12,480')).toBeInTheDocument();
    expect(screen.getByText('+12% vs last week')).toBeInTheDocument();
  });

  test('applies the expected typography and color classes', () => {
    render(<AnalyticsCard title="Users" value="3,201" description="now" />);

    expect(screen.getByText('Users').className).toMatch(
      /dial-small-text.*text-secondary/,
    );
    expect(screen.getByText('3,201').className).toMatch(
      /dial-display2-text.*text-primary/,
    );
    expect(screen.getByText('now').className).toMatch(
      /dial-tiny-text.*text-secondary/,
    );
  });

  test('pins the description to the bottom of a card stretched to its row', () => {
    render(<AnalyticsCard title="Users" value="3,201" description="now" />);

    expect(screen.getByText('now').className).toMatch(/\bmt-auto\b/);
  });

  test('pins the description in compare mode too', () => {
    render(
      <AnalyticsCard
        title="Score"
        description="Based on completed test cases"
        compareValues={[
          { title: 'A', value: '90' },
          { title: 'B', value: '85' },
        ]}
      />,
    );

    expect(screen.getByText('Based on completed test cases').className).toMatch(
      /\bmt-auto\b/,
    );
  });

  test('renders a ReactNode description', () => {
    render(
      <AnalyticsCard
        title="Active users"
        value="3,201"
        description={<span data-testid="custom-desc">+8.4%</span>}
      />,
    );

    expect(screen.getByTestId('custom-desc')).toBeInTheDocument();
    expect(screen.getByText('+8.4%')).toBeInTheDocument();
  });

  test('omits the description node when not provided', () => {
    const { container } = render(<AnalyticsCard title="Errors" value="0" />);

    expect(container.querySelector('.dial-tiny-text')).toBeNull();
  });

  test('merges custom className onto the container', () => {
    const { container } = render(
      <AnalyticsCard title="Errors" value="0" className="u-test w-40" />,
    );

    const card = container.firstChild as HTMLElement;
    expect(card.className).toMatch(/u-test/);
    expect(card.className).toMatch(/w-40/);
    expect(card.className).toMatch(/bg-layer-sunken/);
  });

  describe('compact variant', () => {
    test('applies compact container, title and value styles', () => {
      const { container } = render(
        <AnalyticsCard
          title="Avg. latency"
          value="248ms"
          variant={AnalyticsCardVariant.Compact}
        />,
      );

      const card = container.firstChild as HTMLElement;
      expect(card.className).toMatch(/bg-layer-raised/);
      expect(card.className).not.toMatch(/bg-layer-sunken/);

      expect(screen.getByText('Avg. latency').className).toMatch(
        /dial-tiny-text.*text-secondary/,
      );
      expect(screen.getByText('248ms').className).toMatch(
        /dial-body-semi-text.*text-primary/,
      );
    });

    test('never renders a description, even when provided', () => {
      const { container } = render(
        <AnalyticsCard
          title="Avg. latency"
          value="248ms"
          description="should not show"
          variant={AnalyticsCardVariant.Compact}
        />,
      );

      expect(screen.queryByText('should not show')).toBeNull();
      expect(container.querySelector('.dial-tiny-text')?.textContent).toBe(
        'Avg. latency',
      );
    });
  });

  describe('error state', () => {
    test('renders an error tag in place of the value', () => {
      render(
        <AnalyticsCard
          title="Avg. latency"
          variant={AnalyticsCardVariant.Compact}
          error
        />,
      );

      expect(screen.getByText('Avg. latency')).toBeInTheDocument();
      expect(screen.getByText('Error')).toBeInTheDocument();
    });

    test('hides the description in the error state', () => {
      render(<AnalyticsCard title="Revenue" description="+10%" error />);

      expect(screen.getByText('Error')).toBeInTheDocument();
      expect(screen.queryByText('+10%')).toBeNull();
    });
  });

  describe('compare mode', () => {
    test('renders both values and their sub-titles', () => {
      render(
        <AnalyticsCard
          title="Response time"
          compareValues={[
            { title: 'This week', value: '248ms' },
            { title: 'Last week', value: '220ms' },
          ]}
        />,
      );

      expect(screen.getByText('248ms')).toBeInTheDocument();
      expect(screen.getByText('220ms')).toBeInTheDocument();
      expect(screen.getByText('This week')).toBeInTheDocument();
      expect(screen.getByText('Last week')).toBeInTheDocument();
    });

    test('applies the variant value style to each compare value', () => {
      render(
        <AnalyticsCard
          title="Score"
          compareValues={[
            { title: 'A', value: '90' },
            { title: 'B', value: '85' },
          ]}
        />,
      );

      expect(screen.getByText('90').className).toMatch(
        /dial-display2-text.*text-primary/,
      );
      expect(screen.getByText('85').className).toMatch(
        /dial-display2-text.*text-primary/,
      );
    });

    test('applies compact value style in compact variant', () => {
      render(
        <AnalyticsCard
          title="Score"
          variant={AnalyticsCardVariant.Compact}
          compareValues={[
            { title: 'A', value: '90' },
            { title: 'B', value: '85' },
          ]}
        />,
      );

      expect(screen.getByText('90').className).toMatch(
        /dial-body-semi-text.*text-primary/,
      );
    });

    test('places the sub-titles and values in the outer columns and the divider in the middle one', () => {
      render(
        <AnalyticsCard
          title="Score"
          compareValues={[
            { title: 'A', value: '90' },
            { title: 'B', value: '85' },
          ]}
        />,
      );

      expect(screen.getByText('A').className).toMatch(/col-start-1/);
      expect(screen.getByText('90').className).toMatch(/col-start-1/);
      expect(screen.getByText('B').className).toMatch(/col-start-3/);
      expect(screen.getByText('85').className).toMatch(/col-start-3/);
    });

    test('hides the divider from assistive technology', () => {
      const { container } = render(
        <AnalyticsCard
          title="Score"
          compareValues={[
            { title: 'A', value: '90' },
            { title: 'B', value: '85' },
          ]}
        />,
      );

      const divider = container.querySelector('.w-px');
      expect(divider?.parentElement).toHaveAttribute('aria-hidden', 'true');
    });

    test('sizes the divider cell to the first line of the values so dividers line up across cards', () => {
      const { container, rerender } = render(
        <AnalyticsCard
          title="Score"
          compareValues={[
            { title: 'A', value: '90' },
            { title: 'B', value: '85' },
          ]}
        />,
      );

      const cell = () => container.querySelector('.w-px')?.parentElement;
      expect(cell()?.className).toMatch(/\bh-10\b/);
      expect(cell()?.className).toMatch(/self-start/);

      rerender(
        <AnalyticsCard
          title="Score"
          variant={AnalyticsCardVariant.Compact}
          compareValues={[
            { title: 'A', value: '90' },
            { title: 'B', value: '85' },
          ]}
        />,
      );

      expect(cell()?.className).toMatch(/\bh-6\b/);
    });

    test('keeps the divider on the first line when a value has more lines below it', () => {
      const { container } = render(
        <AnalyticsCard
          title="Cost"
          compareValues={[
            {
              title: 'A',
              value: (
                <>
                  <span>$120</span>
                  <span>Model: $100</span>
                  <span>Metrics: $20</span>
                </>
              ),
            },
            { title: 'B', value: '$110' },
          ]}
        />,
      );

      const cell = container.querySelector('.w-px')?.parentElement;
      expect(cell?.className).toMatch(/self-start/);
      expect(cell?.className).not.toMatch(/self-center|self-stretch/);
    });

    test('renders a positive delta badge with success styles and + prefix', () => {
      render(<AnalyticsCard title="Revenue" delta={12} value="$10K" />);

      const badge = screen.getByText('+12');
      expect(badge.className).toMatch(/bg-success/);
      expect(badge.className).toMatch(/text-success/);
    });

    test('renders a zero delta badge with success styles', () => {
      render(<AnalyticsCard title="Revenue" delta={0} value="$10K" />);

      const badge = screen.getByText('+0');
      expect(badge.className).toMatch(/bg-success/);
    });

    test('renders a negative delta badge with error styles', () => {
      render(<AnalyticsCard title="Revenue" delta={-5} value="$10K" />);

      const badge = screen.getByText('-5');
      expect(badge.className).toMatch(/bg-error/);
      expect(badge.className).toMatch(/text-error/);
    });

    test('deltaPositive=false overrides a positive delta to error styles', () => {
      render(
        <AnalyticsCard
          title="Response time"
          delta={12}
          deltaPositive={false}
          value="248ms"
        />,
      );

      const badge = screen.getByText('+12');
      expect(badge.className).toMatch(/bg-error/);
      expect(badge.className).toMatch(/text-error/);
    });

    test('deltaPositive=true overrides a negative delta to success styles', () => {
      render(
        <AnalyticsCard
          title="Error rate"
          delta={-3}
          deltaPositive={true}
          value="0.4%"
        />,
      );

      const badge = screen.getByText('-3');
      expect(badge.className).toMatch(/bg-success/);
      expect(badge.className).toMatch(/text-success/);
    });

    test('renders the delta badge alongside the title', () => {
      render(<AnalyticsCard title="Revenue" delta={3} value="$10K" />);

      expect(screen.getByText('Revenue')).toBeInTheDocument();
      expect(screen.getByText('+3')).toBeInTheDocument();
    });

    test('appends deltaUnit to a positive time delta with inverted error styles', () => {
      render(
        <AnalyticsCard
          title="Response time"
          delta={9}
          deltaUnit="s"
          deltaPositive={false}
          value="248ms"
        />,
      );

      const badge = screen.getByText('+9s');
      expect(badge.className).toMatch(/bg-error/);
      expect(badge.className).toMatch(/text-error/);
    });

    test('appends deltaUnit to a negative time delta with inverted success styles', () => {
      render(
        <AnalyticsCard
          title="Response time"
          delta={-19}
          deltaUnit="s"
          deltaPositive={true}
          value="201ms"
        />,
      );

      const badge = screen.getByText('-19s');
      expect(badge.className).toMatch(/bg-success/);
      expect(badge.className).toMatch(/text-success/);
    });
  });

  describe('loading state', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    test('renders a skeleton in place of the value and announces it once drawn', () => {
      const { container } = render(
        <AnalyticsCard title="Total requests" value="12,480" isLoading />,
      );

      expect(screen.getByText('Total requests')).toBeInTheDocument();
      expect(screen.queryByText('12,480')).toBeNull();
      expect(getBusyRegion(container)).toHaveClass('invisible');
      expect(screen.getByRole('status')).toHaveTextContent('');

      advance(SKELETON_DELAY_MS);
      expect(getBusyRegion(container)).not.toHaveClass('invisible');
      expect(screen.getByRole('status')).toHaveTextContent('Loading');
    });

    test('announces a translated label, or nothing for an empty one', () => {
      const { rerender } = render(
        <AnalyticsCard
          title="Requests"
          isLoading
          loadingLabel="Loading requests"
        />,
      );
      advance(SKELETON_DELAY_MS);
      expect(screen.getByRole('status')).toHaveTextContent('Loading requests');

      rerender(<AnalyticsCard title="Requests" isLoading loadingLabel="" />);
      expect(screen.getByRole('status')).toHaveTextContent('');
    });

    test('keeps the compare titles while the values load', () => {
      render(
        <AnalyticsCard
          title="Response time"
          isLoading
          compareValues={[
            { title: 'This week', value: '248ms' },
            { title: 'Last week', value: '220ms' },
          ]}
        />,
      );
      advance(SKELETON_DELAY_MS);

      expect(screen.getByText('This week')).toBeInTheDocument();
      expect(screen.getByText('Last week')).toBeInTheDocument();
      expect(screen.queryByText('248ms')).toBeNull();
      expect(screen.queryByText('220ms')).toBeNull();
    });

    test('shows the value once the skeleton has been shown long enough', () => {
      const { rerender } = render(
        <AnalyticsCard title="Total requests" value="12,480" isLoading />,
      );
      advance(SKELETON_DELAY_MS);
      rerender(<AnalyticsCard title="Total requests" value="12,480" />);
      expect(screen.queryByText('12,480')).toBeNull();

      advance(SKELETON_MIN_DURATION_MS);
      expect(screen.getByText('12,480')).toBeInTheDocument();
      expect(screen.queryByRole('status')).toBeNull();
    });

    test('hides the description while loading', () => {
      render(
        <AnalyticsCard
          title="Revenue"
          value="$48.2K"
          description="+10%"
          isLoading
        />,
      );

      expect(screen.getByRole('status')).toBeInTheDocument();
      expect(screen.queryByText('+10%')).toBeNull();
    });

    test('renders the loader in the compact variant', () => {
      render(
        <AnalyticsCard
          title="Avg. latency"
          value="248ms"
          variant={AnalyticsCardVariant.Compact}
          isLoading
        />,
      );

      expect(screen.getByRole('status')).toBeInTheDocument();
      expect(screen.queryByText('248ms')).toBeNull();
    });

    test('prioritizes the error state over the loading state', () => {
      render(<AnalyticsCard title="Errors" isLoading error />);

      expect(screen.getByText('Error')).toBeInTheDocument();
      expect(screen.queryByRole('status')).toBeNull();
    });
  });
});
