import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { OutlinedButton } from '@/components/Button/ButtonWrappers';
import { useSkeletonTiming } from '@/hooks/use-skeleton-timing';

import { SkeletonListRows } from './SkeletonListRows';

const meta = {
  title: 'Components_2_0/SkeletonListRows',
  component: SkeletonListRows,
  tags: ['autodocs'],
  parameters: { layout: 'centered' },
  argTypes: {
    rowCount: { control: { type: 'number', min: 0, step: 1 } },
    active: { control: 'boolean' },
    label: { control: 'text' },
  },
  args: { rowCount: 5, className: 'p-3' },
  render: (args) => (
    <div className="w-72 max-w-full bg-layer-raised">
      <SkeletonListRows {...args} />
    </div>
  ),
} satisfies Meta<typeof SkeletonListRows>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PopupList: Story = {};

export const ModelList: Story = {
  args: { rowCount: 7, className: 'px-4 py-3' },
};

export const ConversationList: Story = {
  args: { rowCount: 15, className: 'px-2 py-3' },
};

/** The caller keeps the list's slot and controls the loading announcement. */
const TimingExample = () => {
  const [loading, setLoading] = useState(false);
  const {
    showPlaceholder,
    showSkeleton,
    placeholderClassName,
    showContent,
    contentClassName,
  } = useSkeletonTiming(loading);

  return (
    <div className="flex w-72 max-w-full flex-col gap-4">
      <div className="flex gap-2">
        <OutlinedButton
          label="Start loading"
          onClick={() => setLoading(true)}
        />
        <OutlinedButton label="Finish" onClick={() => setLoading(false)} />
      </div>
      <div className="bg-layer-raised">
        {showPlaceholder && (
          <SkeletonListRows
            rowCount={5}
            className={`p-3 ${placeholderClassName}`}
            label={showSkeleton ? 'Loading models' : undefined}
          />
        )}
        {showContent && (
          <div className={contentClassName}>Models are ready.</div>
        )}
      </div>
    </div>
  );
};

export const WithTiming: Story = {
  render: () => <TimingExample />,
};
