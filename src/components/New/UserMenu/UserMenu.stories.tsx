import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import {
  IconBook,
  IconBug,
  IconRefresh,
  IconSettings,
} from '@tabler/icons-react';
import { useState } from 'react';

import { DIAL_KIT_ICON_STROKE } from '@/components/New/constants/icon';
import { DIAL_ICON_SIZE } from '@/constants/icon';
import { AvatarColor } from '@/types/avatar';
import { AVATAR_PALETTE } from '@/utils/avatar';

import {
  UserMenu,
  type UserMenuItem,
  type UserMenuProps,
  type UserMenuSection,
} from './UserMenu';

const iconProps = { size: DIAL_ICON_SIZE.MD, stroke: DIAL_KIT_ICON_STROKE };

/** A stand-in product logo: a rounded tile with a letter, as a data URI. */
const tile = (letter: string, fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><rect width="20" height="20" rx="5" fill="${fill}"/><text x="10" y="14" font-family="sans-serif" font-size="11" font-weight="600" text-anchor="middle" fill="white">${letter}</text></svg>`,
  )}`;

/*
 * The product catalogue of one environment. Each application drops its own
 * entry, so the same configuration feeds every app's menu.
 */
const products: Record<string, UserMenuItem> = {
  chat: {
    id: 'chat',
    label: 'DIAL Chat',
    href: '#chat',
    iconSrc: tile('C', '#c026d3'),
  },
  garden: {
    id: 'garden',
    label: 'Model Garden',
    href: '#garden',
    iconSrc: tile('G', '#16a34a'),
  },
};

const helpSection: UserMenuSection = {
  id: 'help',
  items: [
    {
      id: 'docs',
      label: 'Documentation',
      href: 'https://docs.dialx.ai',
      target: '_blank',
      icon: <IconBook {...iconProps} />,
    },
    {
      id: 'issue',
      label: 'Report an issue',
      href: '#report-an-issue',
      target: '_blank',
      icon: <IconBug {...iconProps} />,
    },
  ],
};

const themes = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'System' },
];

/** Keeps the Appearance choice in story state, so the check and the row follow it. */
const WithAppearance = (args: UserMenuProps) => {
  const [theme, setTheme] = useState('light');

  return (
    <UserMenu
      {...args}
      appearance={{ options: themes, selectedId: theme, onSelect: setTheme }}
    />
  );
};

/** A page header: the trigger at the top end, the menu opening below it. */
const headerFrame: Decorator = (Story) => (
  <div className="flex h-[560px] items-start justify-end p-4">
    <Story />
  </div>
);

/** The foot of a sidebar: the trigger at the bottom start, the menu opening above it. */
const sidebarFrame: Decorator = (Story) => (
  <div className="flex h-[560px] w-[320px] items-end justify-start p-4">
    <Story />
  </div>
);

const meta = {
  title: 'Components_2_0/UserMenu',
  component: UserMenu,
  tags: ['account', 'user', 'profile', 'menu', 'app-switcher', 'logout'],
  parameters: {
    docs: {
      description: {
        component:
          "The account menu shared by DIAL applications: an avatar-and-name trigger that opens the signed-in identity, the host's rows and the account rows. Rows come in `sections` the host builds from its own configuration, so they differ by application and environment: `href` rows are links, `onClick` rows are actions, empty sections leave no divider. Appearance and Log out close the menu when given.",
      },
    },
  },
  argTypes: {
    name: { control: { type: 'text' } },
    email: { control: { type: 'text' } },
    avatarSrc: { control: { type: 'text' } },
    compact: { control: { type: 'boolean' } },
    placement: { control: { type: 'text' } },
    logoutLabel: { control: { type: 'text' } },
    triggerAriaLabel: { control: { type: 'text' } },
    sections: { control: false },
    appearance: { control: false },
    avatarColor: { control: false },
    triggerRef: { control: false },
  },
  args: {
    name: 'Ada Lovelace',
    email: 'ada.lovelace@example.com',
    onLogout: () => undefined,
  },
} satisfies Meta<UserMenuProps>;

export default meta;
type Story = StoryObj<typeof meta>;

/** In a page header: the other products, help links, then Appearance and Log out. */
export const Header: Story = {
  decorators: [headerFrame],
  args: {
    avatarColor: AVATAR_PALETTE[AvatarColor.Blue],
    sections: [
      {
        id: 'products',
        items: [products.chat, products.garden],
      },
      helpSection,
    ],
  },
  render: (args) => <WithAppearance {...args} />,
};

/**
 * At the foot of a sidebar: the application's own actions first, and the
 * menu opens upward. This application keeps its theme in Settings, so there
 * is no Appearance row.
 */
export const Sidebar: Story = {
  args: {
    name: 'Grace Hopper',
    email: 'grace.hopper@example.com',
    placement: 'top-start',
    sections: [
      {
        id: 'app',
        items: [
          {
            id: 'tour',
            label: 'Reset tour progress',
            icon: <IconRefresh {...iconProps} />,
            onClick: () => undefined,
          },
          {
            id: 'settings',
            label: 'Settings',
            icon: <IconSettings {...iconProps} />,
            onClick: () => undefined,
          },
        ],
      },
      {
        id: 'products',
        items: [products.garden],
      },
      helpSection,
    ],
  },
  decorators: [sidebarFrame],
};

/** An environment without other products or help links: the account rows alone. */
export const AccountOnly: Story = {
  decorators: [headerFrame],
  render: (args) => <WithAppearance {...args} />,
};

/** The collapsed rail: the avatar alone, still named by the user's name. */
export const Compact: Story = {
  decorators: [headerFrame],
  args: {
    compact: true,
    sections: [helpSection],
  },
};

/** A long name and email wrap in the header instead of being cut off. */
export const LongIdentity: Story = {
  decorators: [headerFrame],
  args: {
    name: 'Maximiliana Alexandrovna Konstantinopolskaya-Vasilevskaya',
    email:
      'maximiliana_alexandrovna_konstantinopolskaya-vasilevskaya@example.com',
    sections: [helpSection],
  },
  render: (args) => (
    <div className="w-[320px]">
      <UserMenu {...args} />
    </div>
  ),
};
