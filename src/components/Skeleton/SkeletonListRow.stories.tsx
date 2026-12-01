import type { Meta, StoryObj } from '@storybook/react-vite';

import { SkeletonTone } from '@/types/skeleton';

import { SkeletonListRow } from './SkeletonListRow';
import { SkeletonShimmer } from './SkeletonShimmer';
import { SKELETON_CIRCLE_SIZE_CARD } from './constants';

const meta = {
  title: 'Components_2_0/SkeletonListRow',
  component: SkeletonListRow,
  tags: ['autodocs'],
  parameters: { layout: 'centered' },
  argTypes: {
    iconSize: { control: { type: 'number', min: 0 } },
    textWidth: { control: 'text' },
    textTone: { control: 'select', options: Object.values(SkeletonTone) },
    showSecondaryLine: { control: 'boolean' },
  },
  render: (args) => (
    <SkeletonShimmer className="w-72 max-w-full bg-layer-raised p-3">
      <SkeletonListRow {...args} />
    </SkeletonShimmer>
  ),
} satisfies Meta<typeof SkeletonListRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OneLine: Story = {};

export const TwoLines: Story = {
  args: { iconSize: SKELETON_CIRCLE_SIZE_CARD, showSecondaryLine: true },
};

/** A zero or empty textWidth leaves the primary bar full-width in either layout. */
export const FullWidthFallback: Story = {
  args: { textWidth: 0, showSecondaryLine: true },
};

/** The secondary bar stays shorter when the primary width is narrow. */
export const NarrowCard: Story = {
  args: {
    iconSize: SKELETON_CIRCLE_SIZE_CARD,
    textWidth: '45%',
    showSecondaryLine: true,
  },
};

/** Both rows measure textWidth from the space remaining after the icon. */
export const ConsistentTextWidth: Story = {
  render: () => (
    <SkeletonShimmer className="flex w-72 max-w-full flex-col gap-4 bg-layer-raised p-3">
      <SkeletonListRow iconSize={SKELETON_CIRCLE_SIZE_CARD} textWidth="45%" />
      <SkeletonListRow
        iconSize={SKELETON_CIRCLE_SIZE_CARD}
        textWidth="45%"
        showSecondaryLine
      />
    </SkeletonShimmer>
  ),
};
