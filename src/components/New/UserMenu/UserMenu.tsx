import type { Placement } from '@floating-ui/react';
import { IconChevronDown, IconLogout, IconSunMoon } from '@tabler/icons-react';
import {
  useId,
  useState,
  type FC,
  type HTMLAttributeAnchorTarget,
  type ReactNode,
  type Ref,
} from 'react';

import { Avatar } from '@/components/New/Avatar/Avatar';
import { GhostButton } from '@/components/New/Button/ButtonWrappers';
import { DIAL_KIT_ICON_STROKE } from '@/components/New/constants/icon';
import { Dropdown } from '@/components/New/Dropdown/Dropdown';
import { DIAL_ICON_SIZE } from '@/constants/icon';
import { DIAL_KIT_CLASS } from '@/constants/public-class-names';
import type { DropdownItem } from '@/models/dropdown';
import { DropdownItemType } from '@/types/dropdown';
import { MenuItemMark } from '@/types/menu-item';
import type { AvatarColorClasses } from '@/utils/avatar';
import { mergeClasses } from '@/utils/merge-classes';

/** One row of a `UserMenu`: a link to another page, or an action of the host. */
export interface UserMenuItem {
  /** Stable id, unique within the menu. */
  id: string;
  /** Visible label; also the row's accessible name. */
  label: string;
  /** Icon before the label, drawn in the secondary text colour. Wins over `iconSrc`. */
  icon?: ReactNode;
  /**
   * URL of a decorative image before the label — a product logo that comes
   * from configuration. A broken image leaves its slot empty.
   */
  iconSrc?: string;
  /** Makes the row a link to this URL. */
  href?: string;
  /** Link target, e.g. `_blank` for a new tab. Only with `href`. */
  target?: HTMLAttributeAnchorTarget;
  /** Called when the row is chosen. A link row still navigates afterwards. */
  onClick?: () => void;
}

/** A group of rows. Groups are divided from each other; an empty one is skipped. */
export interface UserMenuSection {
  /** Stable id, unique within the menu. */
  id: string;
  /** The rows, in display order. */
  items: UserMenuItem[];
}

/** One choice of the Appearance submenu. */
export interface UserMenuAppearanceOption {
  /** Stable id, passed back to `onSelect`. */
  id: string;
  /** Visible label, also shown beside the Appearance row while chosen. */
  label: string;
}

/** The theme choice, offered as an Appearance row with a submenu. */
export interface UserMenuAppearance {
  /** The choices. The row is hidden with fewer than two. */
  options: UserMenuAppearanceOption[];
  /** Id of the current choice: checked in the submenu and named on the row. */
  selectedId: string;
  /** Called with the id of the chosen option. */
  onSelect: (id: string) => void;
  /** Label of the row. Defaults to `Appearance`. */
  label?: string;
}

export interface UserMenuProps {
  /**
   * Display name of the signed-in user: the trigger's text, the header's
   * title and the source of the avatar's initials and colour.
   */
  name: string;
  /** Secondary identity under the name in the header, usually the email. */
  email?: string;
  /** Avatar picture URL. The initials show while it is missing or fails to load. */
  avatarSrc?: string;
  /**
   * Colour pair of the initials avatar, e.g. `AVATAR_PALETTE[AvatarColor.Blue]`;
   * picked from `name` when omitted.
   */
  avatarColor?: AvatarColorClasses;
  /**
   * Groups of rows between the header and the account rows: products, help
   * links, application actions. Which rows exist is the host's configuration,
   * so it can differ by application and environment; an empty group leaves no
   * divider behind.
   */
  sections?: UserMenuSection[];
  /** Theme choice, shown after the sections. Hidden with fewer than two options. */
  appearance?: UserMenuAppearance;
  /** Called when Log out is chosen. The row is hidden without it. */
  onLogout?: () => void;
  /** Label of the Log out row. */
  logoutLabel?: string;
  /**
   * Accessible name of the trigger. Defaults to `name`, which is also what a
   * `compact` trigger is named by. When the trigger shows the name, keep the
   * name in this text (WCAG 2.5.3 Label in Name), e.g. `Account menu, Ada`.
   */
  triggerAriaLabel?: string;
  /** Shows the avatar alone in the trigger, for a collapsed rail. */
  compact?: boolean;
  /** Placement of the menu relative to the trigger, e.g. `top-start` at the foot of a sidebar. */
  placement?: Placement;
  /** Opens the menu on mount. */
  defaultOpen?: boolean;
  /** Ref to the trigger button, e.g. to return focus to it after a confirmation dialog. */
  triggerRef?: Ref<HTMLButtonElement>;
  /** Additional CSS classes for the trigger button. */
  className?: string;
}

const ICON_PROPS = {
  size: DIAL_ICON_SIZE.MD,
  stroke: DIAL_KIT_ICON_STROKE,
  'aria-hidden': true,
} as const;

const chevronIcon = (
  <IconChevronDown
    size={DIAL_ICON_SIZE.SM}
    stroke={DIAL_KIT_ICON_STROKE}
    aria-hidden
    className="shrink-0"
  />
);

/** Tints a node icon the secondary text colour, as the design draws menu icons. */
const SecondaryIcon: FC<{ children: ReactNode }> = ({ children }) => (
  <span className="flex text-secondary">{children}</span>
);

/** A decorative picture icon that keeps its slot when it fails, so labels stay aligned. */
const ImageIcon: FC<{ src: string }> = ({ src }) => {
  const [failedSrc, setFailedSrc] = useState<string>();

  if (failedSrc === src) {
    return <span aria-hidden="true" className="block size-5" />;
  }

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      className="block size-5 object-contain"
      onError={() => setFailedSrc(src)}
    />
  );
};

const renderItemIcon = ({ icon, iconSrc }: UserMenuItem): ReactNode => {
  if (icon) return <SecondaryIcon>{icon}</SecondaryIcon>;
  if (iconSrc) return <ImageIcon src={iconSrc} />;
  return undefined;
};

const toDropdownItem = (item: UserMenuItem): DropdownItem => {
  const { onClick } = item;

  return {
    key: `user-menu-item:${item.id}`,
    label: item.label,
    icon: renderItemIcon(item),
    href: item.href,
    target: item.target,
    onClick: onClick ? () => onClick() : undefined,
  };
};

interface RowGroup {
  key: string;
  items: DropdownItem[];
}

/** Joins the non-empty groups, with one divider between each pair. */
const joinGroups = (groups: RowGroup[]): DropdownItem[] =>
  groups
    .filter((group) => group.items.length > 0)
    .flatMap((group, index) =>
      index === 0
        ? group.items
        : [
            {
              key: `user-menu-divider:${group.key}`,
              type: DropdownItemType.Divider,
            },
            ...group.items,
          ],
    );

const getAppearanceItem = ({
  options,
  selectedId,
  onSelect,
  label = 'Appearance',
}: UserMenuAppearance): DropdownItem => ({
  key: 'user-menu:appearance',
  label,
  icon: (
    <SecondaryIcon>
      <IconSunMoon {...ICON_PROPS} />
    </SecondaryIcon>
  ),
  description: options.find((option) => option.id === selectedId)?.label,
  children: options.map((option) => ({
    key: `user-menu:appearance:${option.id}`,
    label: option.label,
    mark: MenuItemMark.Check,
    checked: option.id === selectedId,
    onClick: () => onSelect(option.id),
  })),
});

/**
 * The account menu shared by DIAL applications: an avatar-and-name trigger
 * that opens the signed-in user's identity, the host's rows and the account
 * rows.
 * aliases: AccountMenu|ProfileMenu|UserDropdown|AppSwitcher
 * Design system 2.0
 *
 * The rows come in `sections` — the other DIAL products, help links,
 * application actions — which differ by application and environment, so the
 * host builds them from its own configuration. A row with `href` is a real
 * link; one with `onClick` is an action. Groups are divided from each other
 * and empty ones are skipped. Appearance (a theme submenu that names the
 * current choice) and Log out close the menu when given.
 *
 * Built on `Dropdown`: the panel is a `menu` named by the header's name and
 * email, arrow keys move between rows and Escape returns focus to the
 * trigger. The trigger is named by `name` unless `triggerAriaLabel` says
 * otherwise. Labels default to English; pass translated ones.
 *
 * @example
 * ```tsx
 * <UserMenu
 *   name="Ada Lovelace"
 *   email="ada@example.com"
 *   sections={[
 *     {
 *       id: 'products',
 *       items: [{ id: 'chat', label: 'DIAL Chat', href: 'https://chat.example.com', iconSrc: '/chat.svg' }],
 *     },
 *     {
 *       id: 'help',
 *       items: [{ id: 'docs', label: 'Documentation', href: 'https://docs.example.com', target: '_blank', icon: <IconBook /> }],
 *     },
 *   ]}
 *   appearance={{ options: themes, selectedId: theme, onSelect: setTheme }}
 *   onLogout={logout}
 * />
 * ```
 *
 * @param name - Display name of the signed-in user
 * @param [email] - Secondary identity under the name in the header
 * @param [avatarSrc] - Avatar picture URL; initials show while it is missing or broken
 * @param [avatarColor] - Colour pair of the initials avatar; picked from `name` when omitted
 * @param [sections=[]] - Groups of rows between the header and the account rows
 * @param [appearance] - Theme choice; hidden with fewer than two options
 * @param [onLogout] - Called when Log out is chosen; the row is hidden without it
 * @param [logoutLabel='Log out'] - Label of the Log out row
 * @param [triggerAriaLabel] - Accessible name of the trigger; defaults to `name`
 * @param [compact=false] - Shows the avatar alone in the trigger
 * @param [placement='bottom-end'] - Placement of the menu relative to the trigger
 * @param [defaultOpen=false] - Opens the menu on mount
 * @param [triggerRef] - Ref to the trigger button
 * @param [className] - Additional CSS classes for the trigger button
 */
export const UserMenu: FC<UserMenuProps> = ({
  name,
  email,
  avatarSrc,
  avatarColor,
  sections = [],
  appearance,
  onLogout,
  logoutLabel = 'Log out',
  triggerAriaLabel,
  compact = false,
  placement = 'bottom-end',
  defaultOpen = false,
  triggerRef,
  className,
}) => {
  const headerId = useId();
  const nameId = `${headerId}-name`;
  const emailId = `${headerId}-email`;

  const accountItems: DropdownItem[] = [];
  if (appearance && appearance.options.length >= 2) {
    accountItems.push(getAppearanceItem(appearance));
  }
  if (onLogout) {
    accountItems.push({
      key: 'user-menu:logout',
      label: logoutLabel,
      icon: (
        <SecondaryIcon>
          <IconLogout {...ICON_PROPS} className="rtl:scale-x-[-1]" />
        </SecondaryIcon>
      ),
      onClick: () => onLogout(),
    });
  }

  const items = joinGroups([
    ...sections.map((section) => ({
      key: `section:${section.id}`,
      items: section.items.map(toDropdownItem),
    })),
    { key: 'account', items: accountItems },
  ]);

  const header = (
    <div className="flex items-center gap-3 px-3 pt-3 pb-2">
      <Avatar
        name={name}
        src={avatarSrc}
        color={avatarColor}
        size={40}
        textClassName="dial-body-semi-text"
      />
      <div className="flex min-w-0 flex-col">
        <span
          id={nameId}
          className="dial-body-semi-text text-primary wrap-anywhere"
        >
          {name}
        </span>
        {email && (
          <span
            id={emailId}
            className="dial-small-text text-secondary wrap-anywhere"
          >
            {email}
          </span>
        )}
      </div>
    </div>
  );

  return (
    <Dropdown
      /* The wrapper is a flex span; without `min-w-0` it keeps the full
         name's width and a long name overflows a narrow container. */
      className="min-w-0 max-w-full"
      placement={placement}
      matchReferenceWidth={false}
      defaultOpen={defaultOpen}
      listClassName={mergeClasses('w-80', DIAL_KIT_CLASS.userMenuPanel)}
      overlayAriaLabelledBy={email ? `${nameId} ${emailId}` : nameId}
      menuHeader={header}
      items={items}
    >
      <GhostButton
        ref={triggerRef}
        aria-label={triggerAriaLabel ?? (compact ? name : undefined)}
        className={mergeClasses(
          'max-w-full min-w-0 px-2',
          className,
          DIAL_KIT_CLASS.userMenu,
        )}
        textClassName="flex min-w-0 items-center gap-2 text-primary"
        iconBefore={
          <Avatar
            name={name}
            src={avatarSrc}
            color={avatarColor}
            size={24}
            textClassName="dial-caption-lead-semi-text"
          />
        }
        label={
          compact ? undefined : (
            <>
              <span className="dial-small-text min-w-0 truncate">{name}</span>
              {chevronIcon}
            </>
          )
        }
      />
    </Dropdown>
  );
};
