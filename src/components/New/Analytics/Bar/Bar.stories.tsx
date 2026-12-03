import type { Meta, StoryObj } from '@storybook/react-vite';
import { AnalyticsBar } from './Bar';

const meta: Meta<typeof AnalyticsBar> = {
  title: 'Components_2_0/Analytics/Bar',
  component: AnalyticsBar,
  tags: ['analytics', 'bar', 'meter', 'metric'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'A compact analytics meter: a horizontal bar whose fill width and color reflect a value relative to `maxValue`, with an optional title on the left and value on the right. The fill color is resolved from a `colorMap` keyed by the normalized ratio, so the bar shifts hue as the value grows. `projectedValue` adds a lighter segment after the fill (the fill color at 35% opacity, capped at `maxValue`), for example a forecast of the value at the end of a period; it is decorative and hidden from assistive technology, so state the projection in text as well.',
      },
    },
  },
  argTypes: {
    value: {
      control: { type: 'number', step: 0.05 },
      description: 'Current value used to size and color the bar.',
    },
    maxValue: {
      control: 'number',
      description: 'Upper bound of the scale (defaults to 1).',
    },
    projectedValue: {
      control: { type: 'number', step: 0.05 },
      description:
        'A lighter segment that extends the fill up to this value, capped at `maxValue`. Drawn in the fill color at 35% opacity; hidden at or below `value`, when `value` is null or <= 0, and in the error and loading states. Decorative: state the projection in text.',
    },
    title: { control: 'text', description: 'Label rendered on the left.' },
    valueLabel: {
      control: 'text',
      description: 'Text rendered on the right. Defaults to the raw value.',
    },
    error: {
      control: 'boolean',
      description:
        'Renders the error state: error-colored bar and an error tag instead of the value.',
    },
    isLoading: {
      control: 'boolean',
      description:
        'Renders the loading state: a loader instead of the value and an empty track.',
    },
    inline: {
      control: 'boolean',
      description:
        'Renders the title and bar on a single row (50% title, 50% bar + value).',
    },
    className: { control: 'text' },
    titleClassName: { control: 'text' },
    valueClassName: { control: 'text' },
    ariaLabel: { control: 'text' },
  },
};
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: 'Relevance',
    value: 0.82,
    valueLabel: '82%',
    className: 'w-[280px]',
  },
};

export const Empty: Story = {
  args: {
    title: 'Relevance',
    value: 0,
    valueLabel: '0%',
    className: 'w-[280px]',
  },
};

export const NoValue: Story = {
  args: {
    title: 'Relevance',
    value: null,
    className: 'w-[280px]',
  },
};

export const Full: Story = {
  args: {
    title: 'Relevance',
    value: 1,
    valueLabel: '100%',
    className: 'w-[280px]',
  },
};

export const CustomMaxValue: Story = {
  args: {
    title: 'Score',
    value: 640,
    maxValue: 1000,
    valueLabel: '640 / 1000',
    className: 'w-[280px]',
  },
};

export const Error: Story = {
  args: {
    title: 'Relevance',
    error: true,
    className: 'w-[280px]',
  },
};

export const Loading: Story = {
  args: {
    title: 'Relevance',
    isLoading: true,
    className: 'w-[280px]',
  },
};

export const ColorScale: Story = {
  render: () => (
    <div className="flex w-[280px] flex-col gap-4 text-primary">
      {[0.05, 0.25, 0.45, 0.65, 0.85, 1].map((value) => (
        <AnalyticsBar
          key={value}
          title={`Ratio ${value}`}
          value={value}
          valueLabel={`${Math.round(value * 100)}%`}
        />
      ))}
    </div>
  ),
};

export const Inline: Story = {
  args: {
    title: 'Relevance',
    value: 0.82,
    valueLabel: '82%',
    inline: true,
    className: 'w-[420px]',
  },
};

export const InlineError: Story = {
  render: () => (
    <div className="flex w-[420px] flex-row items-center gap-2">
      <div className="w-1/2 min-w-0">
        <span className="dial-small-text text-primary">Relevance</span>
      </div>
      <span className="dial-small-text text-error">Error</span>
    </div>
  ),
};

export const InlineCustomClasses: Story = {
  args: {
    title: 'Relevance',
    value: 0.82,
    valueLabel: '82%',
    inline: true,
    titleClassName: 'dial-small-semi-text text-secondary',
    valueClassName: 'text-accent-primary',
    className: 'w-[420px]',
  },
};

/**
 * A forecast drawn as a lighter segment after the fill: inside the scale,
 * beyond `maxValue` (capped at the end of the track), inline, and right to
 * left. The projection is repeated in the value label, because the segment is
 * hidden from assistive technology.
 */
export const WithProjection: Story = {
  args: {
    title: 'Spend',
    value: 40,
    maxValue: 100,
    projectedValue: 75,
    valueLabel: '$40 · $75 forecast',
  },
  render: (args) => (
    <div className="flex w-[420px] flex-col gap-4 text-primary">
      <AnalyticsBar {...args} />
      <AnalyticsBar
        title="Spend"
        value={60}
        maxValue={100}
        projectedValue={150}
        valueLabel="$60 · $150 forecast"
      />
      <AnalyticsBar
        title="Spend"
        value={40}
        maxValue={100}
        projectedValue={75}
        valueLabel="$40 · $75"
        inline
      />
      <div dir="rtl" className="flex flex-col gap-4">
        <AnalyticsBar
          title="Spend"
          value={40}
          maxValue={100}
          projectedValue={75}
          valueLabel="$40 · $75"
        />
        <AnalyticsBar
          title="Spend"
          value={60}
          maxValue={100}
          projectedValue={150}
          valueLabel="$60 · $150"
          inline
        />
      </div>
    </div>
  ),
};
