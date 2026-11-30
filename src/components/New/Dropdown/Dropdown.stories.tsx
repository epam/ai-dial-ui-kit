import type { Placement } from '@floating-ui/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  IconChevronDown,
  IconCopy,
  IconDots,
  IconExternalLink,
  IconFileText,
  IconLogout,
  IconRowRemove,
  IconSettings,
  IconStack,
  IconTrash,
  IconUser,
} from '@tabler/icons-react';
import { useRef, useState, type ReactNode } from 'react';

import { Button } from '@/components/New/Button/Button';
import {
  NeutralButton,
  PrimaryButton,
} from '@/components/New/Button/ButtonWrappers';
import { DIAL_KIT_ICON_STROKE } from '@/components/New/constants/icon';
import { DangerIconButton } from '@/components/New/IconButton/IconButtonWrappers';
import { Tooltip } from '@/components/New/Tooltip/Tooltip';
import { DIAL_ICON_SIZE } from '@/constants/icon';
import { type DropdownItem } from '@/models/dropdown';
import { ButtonAppearance, ButtonVariant } from '@/types/button';
import {
  DropdownItemType,
  DropdownOverlayRole,
  DropdownTrigger,
} from '@/types/dropdown';
import { MenuItemMark } from '@/types/menu-item';
import { ElementSize } from '@/types/size';
import { TooltipPlacement } from '@/types/tooltip';
import { mergeClasses } from '@/utils/merge-classes';
import {
  dropdownDividerClassName,
  dropdownItemBaseClassName,
} from './constants';
import { Dropdown, type DropdownProps } from './Dropdown';

const items: DropdownItem[] = [
  {
    key: 'profile',
    label: 'Profile',
    icon: <IconUser size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />,
  },
  {
    key: 'settings',
    label: 'Settings',
    icon: (
      <IconSettings size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />
    ),
  },
  {
    key: 'disabled',
    label: 'Disabled',
    icon: <IconStack size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />,
    disabled: true,
  },
  {
    key: 'danger',
    label: 'Danger',
    icon: (
      <IconRowRemove size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />
    ),
    danger: true,
  },
  { key: 'd1', type: DropdownItemType.Divider },
  {
    key: 'logout',
    label: 'Logout',
    icon: <IconLogout size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />,
  },
];

const specItems: DropdownItem[] = [
  {
    key: 'open',
    label: 'Open in a new tab',
    icon: (
      <IconExternalLink
        size={DIAL_ICON_SIZE.SM}
        stroke={DIAL_KIT_ICON_STROKE}
      />
    ),
  },
  {
    key: 'dup',
    label: 'Duplicate as a new version',
    icon: <IconCopy size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />,
  },
  { key: 'd2', type: DropdownItemType.Divider },
  {
    key: 'del',
    label: 'Delete',
    icon: <IconTrash size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />,
    danger: true,
  },
];

const TriggerBtn = ({ label = 'Open' }: { label?: ReactNode }) => (
  <PrimaryButton
    iconAfter={
      <IconChevronDown size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />
    }
    label={label}
  />
);

const PLACEMENTS: Placement[] = [
  'top',
  'top-start',
  'top-end',
  'right',
  'right-start',
  'right-end',
  'bottom',
  'bottom-start',
  'bottom-end',
  'left',
  'left-start',
  'left-end',
];

const meta = {
  title: 'Components_2_0/Dropdown',
  component: Dropdown,
  parameters: { layout: 'centered', themes: {} },
  argTypes: {
    trigger: {
      control: { type: 'inline-check' },
      options: [
        DropdownTrigger.Click,
        DropdownTrigger.Hover,
        DropdownTrigger.ContextMenu,
      ],
    },
    placement: { control: { type: 'select' }, options: PLACEMENTS },
    disabled: { control: { type: 'boolean' } },
    closable: { control: { type: 'boolean' } },
    anchorToMouse: { control: { type: 'boolean' } },
    matchReferenceWidth: { control: { type: 'boolean' } },
    className: { control: { type: 'text' } },
    listClassName: { control: { type: 'text' } },
    listStyle: { control: { type: 'object' } },
    open: { control: false },
    defaultOpen: { control: false },
    onOpenChange: { control: false },
    onClose: { control: false },
    items: { control: false },
    onItemClick: { control: false },
    menuHeader: { control: false },
    menuFooter: { control: false },
    renderOverlay: { control: false },
    children: { control: false },
    initialFocus: { control: false },
    returnFocus: { control: { type: 'boolean' } },
    overlayRole: {
      control: { type: 'select' },
      options: Object.values(DropdownOverlayRole),
    },
    overlayAriaLabel: { control: { type: 'text' } },
    overlayAriaLabelledBy: { control: { type: 'text' } },
  },
  args: {
    trigger: [DropdownTrigger.Click],
    disabled: false,
    closable: false,
    anchorToMouse: false,
    matchReferenceWidth: true,
    children: <TriggerBtn />,
    items,
  },
} satisfies Meta<typeof Dropdown>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Basic: Story = {};

export const RightTightGap: Story = {
  args: { placement: 'right-start' },
};

export const HoverTrigger: Story = {
  args: { trigger: [DropdownTrigger.Hover] },
};

export const SpecWidthHugContent: Story = {
  name: 'Width hugs content (spec-like)',
  args: {
    placement: 'bottom-start',
    matchReferenceWidth: false,
    items: specItems,
  },
};

const ControlledExample = (args: DropdownProps) => {
  const [open, setOpen] = useState(false);
  const controllerRef = useRef<HTMLSpanElement>(null);

  return (
    <div className="flex items-center gap-2">
      <span ref={controllerRef}>
        <NeutralButton
          label={open ? 'Close Dropdown' : 'Open Dropdown'}
          onClick={() => setOpen((v) => !v)}
        />
      </span>
      <Dropdown
        {...args}
        trigger={[]}
        open={open}
        onOpenChange={setOpen}
        outsidePressIgnoreRef={controllerRef}
      >
        <TriggerBtn label="Controlled" />
      </Dropdown>
    </div>
  );
};

export const ControlledOpen: Story = {
  args: {},
  render: ControlledExample,
};

const TYPEAHEAD_COMMANDS = [
  { key: 'image', label: '/image — Generate an image' },
  { key: 'code', label: '/code — Write or explain code' },
  { key: 'summarize', label: '/summarize — Summarize the conversation' },
];

const TypeaheadExample = (args: DropdownProps) => {
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const query = value.startsWith('/') ? value.slice(1).toLowerCase() : null;
  const matches =
    query !== null
      ? TYPEAHEAD_COMMANDS.filter((c) => c.key.startsWith(query))
      : [];

  return (
    <div className="w-[360px]">
      <Dropdown
        {...args}
        trigger={[]}
        open={open && matches.length > 0}
        onOpenChange={setOpen}
        initialFocus={-1}
        outsidePressIgnoreRef={textareaRef}
        matchReferenceWidth
        renderOverlay={() => (
          <div role="none" className="py-1">
            {matches.map((c) => (
              <button
                key={c.key}
                type="button"
                role="menuitem"
                className={dropdownItemBaseClassName}
                onClick={() => {
                  setValue(`/${c.key} `);
                  setOpen(false);
                  textareaRef.current?.focus();
                }}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
      >
        <textarea
          ref={textareaRef}
          aria-label="Message"
          className="w-full resize-none rounded border border-secondary bg-layer-base p-2 text-primary outline-hidden"
          rows={3}
          placeholder="Type / for commands…"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(e.target.value.startsWith('/'));
          }}
        />
      </Dropdown>
    </div>
  );
};

/**
 * `initialFocus={-1}` keeps focus in the trigger instead of jumping into the
 * overlay on open — the shape a `/`-command menu needs: the host opens the
 * dropdown from a text field (here, typing `/`) and the caret must stay put
 * so the user can keep typing to filter the list. Rows are still reachable
 * via Tab, and Escape/outside-press still dismiss as usual.
 */
export const TypeaheadCommandMenu: Story = {
  name: 'Typeahead / command menu (initialFocus=-1)',
  args: {},
  render: TypeaheadExample,
};

export const AllPlacements: Story = {
  args: {},
  render: (args) => (
    <div className="flex flex-col gap-2">
      <Dropdown {...args}>
        <TriggerBtn label="Auto (default)" />
      </Dropdown>
      {PLACEMENTS.map((p) => (
        <Dropdown key={p} {...args} placement={p}>
          <TriggerBtn label={p} />
        </Dropdown>
      ))}
    </div>
  ),
};

export const SecondaryEllipsisTrigger: Story = {
  name: 'Secondary trigger (ellipsis)',
  args: {
    children: (
      <NeutralButton
        aria-label="More actions"
        iconBefore={
          <IconDots size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />
        }
      />
    ),
    items: specItems,
    placement: 'bottom-end',
  },
};

export const AllowedPlacements: Story = {
  name: 'Allowed placements',
  render: (args) => (
    <div className="flex flex-col gap-2">
      <span className="text-primary dial-small-text">
        The dropdown below is set to open at bottom-start, but if there is not
        enough space, it can only be placed at top-start or top-end (no right or
        left placements).
      </span>
      <Dropdown
        {...args}
        placement="bottom-start"
        allowedPlacements={['top-start', 'top-end']}
        items={specItems}
      >
        <TriggerBtn label="Allowed Placements" />
      </Dropdown>
    </div>
  ),
};

const timeItems = [
  { key: '15m', label: 'Last 15m' },
  { key: '30m', label: 'Last 30m' },
  { key: '1h', label: 'Last 1h' },
  { key: '3h', label: 'Last 3h' },
  { key: '6h', label: 'Last 6h' },
  { key: '12h', label: 'Last 12h' },
  { key: '24h', label: 'Last 24h' },
  { key: 'd', label: 'Last 2d' },
  { key: '7d', label: 'Last 7d' },
  { key: '30d', label: 'Last 30d' },
].map((i) => ({ key: i.key, label: i.label }));

export const WithCustomHeader: Story = {
  name: 'With custom header',
  args: {
    placement: 'bottom-start',
    items: [{ key: 'divider', type: DropdownItemType.Divider }, ...timeItems],
    menuHeader: (
      <div className="px-3 pt-2">
        <div className="flex items-center justify-between text-secondary">
          <span className="dial-small-text font-medium">Custom Time Range</span>
          <IconChevronDown size={14} stroke={DIAL_KIT_ICON_STROKE} />
        </div>
      </div>
    ),
  },
};

export const WithCustomFooter: Story = {
  name: 'With custom footer',
  args: {
    placement: 'bottom-start',
    items: timeItems,
    menuFooter: (
      <div className="px-3 py-2 border-t">
        <span className="dial-small-text text-primary font-medium">
          Footer content
        </span>
      </div>
    ),
  },
};

export const WithHeaderAndFooter: Story = {
  name: 'With header and footer',
  args: {
    placement: 'bottom-start',
    items: timeItems,
    menuHeader: (
      <div className="px-3 py-2 border-b">
        <span className="dial-small-text text-primary font-medium">
          Select time range
        </span>
      </div>
    ),
    menuFooter: (
      <div className="px-3 py-2 border-t">
        <span className="dial-small-text text-primary font-medium">
          Footer content
        </span>
      </div>
    ),
  },
};

const FooterActionsExample = (args: DropdownProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Dropdown
      {...args}
      trigger={[DropdownTrigger.Click]}
      open={open}
      onOpenChange={setOpen}
      items={timeItems}
      menuFooter={() => (
        <div className="px-2 pb-2 pt-1 border-t border-divider">
          <div className="flex items-center justify-end gap-2">
            <NeutralButton label="Cancel" onClick={() => setOpen(false)} />
            <PrimaryButton label="Apply" onClick={() => setOpen(false)} />
          </div>
        </div>
      )}
    >
      <TriggerBtn label="With footer actions" />
    </Dropdown>
  );
};

export const WithFooterActionsControlled: Story = {
  render: FooterActionsExample,
};

export const ContextMenuAtCursor: Story = {
  name: 'Context menu anchored to cursor',
  args: {
    trigger: [DropdownTrigger.ContextMenu],
    anchorToMouse: true,
    matchReferenceWidth: false,
    items: specItems,
  },
  render: (args) => (
    <Dropdown {...args}>
      <div className="h-48 w-[520px] p-4 text-primary border border-secondary flex items-center justify-center">
        Right-click anywhere in this area
      </div>
    </Dropdown>
  ),
};

export const ClickNearCursor: Story = {
  name: 'Click anchored to cursor',
  args: {
    trigger: [DropdownTrigger.Click],
    anchorToMouse: true,
    matchReferenceWidth: false,
    items: specItems,
  },
  render: (args) => (
    <Dropdown {...args}>
      <PrimaryButton label="Click me (opens near cursor)" />
    </Dropdown>
  ),
};

export const CompareWidthModes: Story = {
  name: 'Compare: matchReferenceWidth=true vs false',
  args: {},
  render: (args) => (
    <div className="flex gap-6">
      <Dropdown {...args} matchReferenceWidth>
        <NeutralButton label="Match trigger width" />
      </Dropdown>
      <Dropdown
        {...args}
        matchReferenceWidth={false}
        renderOverlay={() => (
          <div className="p-3 whitespace-nowrap">
            Very long, unwrapped overlay content that should define its own
            width
          </div>
        )}
      >
        <NeutralButton label="Hug content width" />
      </Dropdown>
    </div>
  ),
};

export const DropdownDynamicButtons: Story = {
  name: 'With dynamic button items and styles',
  render: (args) => {
    const [open, setOpen] = useState(false);
    const [selectedFirstSection, setSelectedFirstSection] = useState<
      string | null
    >('custom');
    const [selectedSecondSection, setSelectedSecondSection] = useState<
      string | null
    >('subsection1');
    const [showSubsection, setShowSubsection] = useState(false);
    const borderCss = 'border-l-2 border-accent pl-2 rounded-l-none';

    const baseItems: DropdownItem[] = [
      {
        key: 'header1',
        type: DropdownItemType.PlainText,
        label: 'First Section',
      },
      {
        key: 'normal',
        label: 'Normal Item',
        className: selectedFirstSection === 'normal' ? borderCss : undefined,
        onClick: () => {
          setSelectedFirstSection('normal');
        },
      },
      {
        key: 'custom',
        label: 'Custom Styled Item',
        className: selectedFirstSection === 'custom' ? borderCss : undefined,
        onClick: () => {
          setSelectedFirstSection('custom');
        },
      },
      {
        key: 'withSubsection',
        label: 'Item with Subsection',
        className:
          selectedFirstSection === 'withSubsection' ? borderCss : undefined,
        onClick: (info) => {
          info.domEvent.preventDefault();
          setSelectedFirstSection('withSubsection');
          setShowSubsection(true);
          setTimeout(() => setOpen(true), 0);
        },
      },
    ];

    const subsectionItems: DropdownItem[] =
      showSubsection && selectedFirstSection === 'withSubsection'
        ? [
            { key: 'd1', type: DropdownItemType.Divider },
            {
              key: 'header2',
              type: DropdownItemType.PlainText,
              label: 'Subsection',
            },
            {
              key: 'subsection1',
              label: 'Subsection Item 1',
              className:
                selectedSecondSection === 'subsection1' ? borderCss : undefined,
              onClick: () => {
                setSelectedSecondSection('subsection1');
              },
            },
            {
              key: 'subsection2',
              label: 'Subsection Item 2',
              className:
                selectedSecondSection === 'subsection2' ? borderCss : undefined,
              onClick: () => {
                setSelectedSecondSection('subsection2');
              },
            },
          ]
        : [];

    const items = [...baseItems, ...subsectionItems];

    return (
      <Dropdown
        {...args}
        open={open}
        onOpenChange={setOpen}
        onClose={() => setOpen(false)}
        placement="bottom"
        items={items}
      >
        <TriggerBtn label="Dynamic items" />
      </Dropdown>
    );
  },
};

export const WithSubMenu: Story = {
  name: 'With sub-menu items',
  render: (args) => (
    <Dropdown
      {...args}
      placement="bottom-start"
      items={[
        {
          key: 'profile',
          label: 'Profile',
          icon: (
            <IconUser size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />
          ),
        },
        {
          key: 'more',
          label: 'More actions',
          icon: (
            <IconStack size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />
          ),
          children: [
            {
              key: 'open',
              label: 'Open in new tab',
              icon: (
                <IconExternalLink
                  size={DIAL_ICON_SIZE.SM}
                  stroke={DIAL_KIT_ICON_STROKE}
                />
              ),
            },
            {
              key: 'copy',
              label: 'Duplicate',
              icon: (
                <IconCopy
                  size={DIAL_ICON_SIZE.SM}
                  stroke={DIAL_KIT_ICON_STROKE}
                />
              ),
            },
            {
              key: 'del',
              label: 'Delete',
              icon: (
                <IconTrash
                  size={DIAL_ICON_SIZE.SM}
                  stroke={DIAL_KIT_ICON_STROKE}
                />
              ),
              danger: true,
            },
          ],
        },
        {
          key: 'logout',
          label: 'Logout',
          icon: (
            <IconLogout
              size={DIAL_ICON_SIZE.SM}
              stroke={DIAL_KIT_ICON_STROKE}
            />
          ),
        },
      ]}
    >
      <TriggerBtn label="Sub-menu" />
    </Dropdown>
  ),
};

type CollectionItem = DropdownItem & { description?: string };

const collectionItems: CollectionItem[] = [
  {
    key: 'roadmap',
    label: 'Product Roadmap',
    icon: (
      <IconFileText size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />
    ),
    description: 'Q3 planning document with feature timelines',
  },
  {
    key: 'notes',
    label: 'Meeting Notes',
    icon: (
      <IconFileText size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />
    ),
    description: 'Notes from the last product sync',
  },
];

const badgedCollectionItems: CollectionItem[] = collectionItems.map((item) => ({
  ...item,
  renderItem: () => (
    <>
      {item.icon}
      <span className="flex-1 truncate text-start">
        <span className="block truncate">{item.label}</span>
        {item.description && (
          <span className="block truncate dial-caption-text text-secondary">
            {item.description}
          </span>
        )}
      </span>
    </>
  ),
}));

export const WithCustomItemRender: Story = {
  name: 'Custom item render (renderItem)',
  render: (args) => (
    <Dropdown
      {...args}
      placement="bottom-start"
      items={[
        {
          key: 'storage',
          label: 'Storage',
          icon: (
            <IconSettings
              size={DIAL_ICON_SIZE.SM}
              stroke={DIAL_KIT_ICON_STROKE}
            />
          ),
          renderItem: (it) => (
            <>
              {it.icon}
              <span className="flex-1 truncate text-start">{it.label}</span>
              <span className="dial-caption-text text-secondary">82%</span>
            </>
          ),
        },
        {
          key: 'collection',
          label: 'My collection',
          icon: (
            <IconStack size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />
          ),
          children: badgedCollectionItems,
        },
        {
          key: 'logout',
          label: 'Logout',
          icon: (
            <IconLogout
              size={DIAL_ICON_SIZE.SM}
              stroke={DIAL_KIT_ICON_STROKE}
            />
          ),
        },
      ]}
    >
      <TriggerBtn label="Custom item render" />
    </Dropdown>
  ),
};

export const WithSubMenuCustomContent: Story = {
  name: 'Sub-menu with fully custom content',
  // Storybook's dynamic "Show code" snippet re-walks the rendered element tree
  // at runtime; combined with the portaled submenu panel it blows the stack
  // (RangeError: Invalid string length) rather than throwing an app error.
  // Static source avoids that runtime tree walk.
  parameters: { docs: { source: { type: 'code' } } },
  render: (args) => (
    <Dropdown
      {...args}
      placement="bottom-start"
      items={[
        {
          key: 'profile',
          label: 'Profile',
          icon: (
            <IconUser size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />
          ),
        },
        {
          key: 'collection',
          label: 'My collection',
          icon: (
            <IconStack size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />
          ),
          children: collectionItems,
          renderSubMenu: () => (
            <>
              <div className="px-3 py-2">
                <span className="dial-small-text font-medium text-secondary">
                  My collection
                </span>
              </div>

              <div role="none" className="py-1">
                {collectionItems.map((collectionItem) => (
                  <div
                    key={collectionItem.key}
                    className={mergeClasses(
                      dropdownItemBaseClassName,
                      'justify-between pr-1',
                    )}
                  >
                    <Tooltip
                      tooltip={collectionItem.description}
                      hideTooltip={!collectionItem.description}
                      placement={TooltipPlacement.Right}
                      triggerClassName="flex-1"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        className="flex w-full items-center gap-2 truncate text-start"
                      >
                        {collectionItem.icon}
                        <span className="flex-1 truncate">
                          {collectionItem.label}
                        </span>
                      </button>
                    </Tooltip>
                    <DangerIconButton
                      aria-label={`Delete ${collectionItem.label}`}
                      icon={
                        <IconTrash
                          size={DIAL_ICON_SIZE.SM}
                          stroke={DIAL_KIT_ICON_STROKE}
                        />
                      }
                      size={ElementSize.Small}
                      onClick={(e) => {
                        e.stopPropagation();
                        window.alert(`Deleted "${collectionItem.label}"`);
                      }}
                    />
                  </div>
                ))}
              </div>

              <div role="separator" className={dropdownDividerClassName} />

              <div className="px-2 pb-2 pt-1">
                <PrimaryButton
                  label="Explore"
                  className="w-full"
                  onClick={() => window.alert('Explore clicked')}
                />
              </div>
            </>
          ),
        },
        {
          key: 'logout',
          label: 'Logout',
          icon: (
            <IconLogout
              size={DIAL_ICON_SIZE.SM}
              stroke={DIAL_KIT_ICON_STROKE}
            />
          ),
        },
      ]}
    >
      <TriggerBtn label="Sub-menu footer" />
    </Dropdown>
  ),
};

export const WithSubMenuHeaderAndFooter: Story = {
  name: 'Sub-menu with header and footer',
  // See the comment on WithSubMenuCustomContent above.
  parameters: { docs: { source: { type: 'code' } } },
  render: (args) => (
    <Dropdown
      {...args}
      placement="bottom-start"
      items={[
        {
          key: 'profile',
          label: 'Profile',
          icon: (
            <IconUser size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />
          ),
        },
        {
          key: 'collection',
          label: 'My collection',
          icon: (
            <IconStack size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} />
          ),
          children: collectionItems,
          menuHeader: (
            <div className="px-3 py-2">
              <span className="dial-small-text font-medium text-secondary">
                My collection
              </span>
            </div>
          ),
          menuFooter: (
            <>
              <div role="separator" className={dropdownDividerClassName} />
              <div className="px-2 pb-2 pt-1">
                <PrimaryButton
                  label="Explore"
                  className="w-full"
                  onClick={() => window.alert('Explore clicked')}
                />
              </div>
            </>
          ),
        },
        {
          key: 'logout',
          label: 'Logout',
          icon: (
            <IconLogout
              size={DIAL_ICON_SIZE.SM}
              stroke={DIAL_KIT_ICON_STROKE}
            />
          ),
        },
      ]}
    >
      <TriggerBtn label="Sub-menu header/footer" />
    </Dropdown>
  ),
};

/**
 * Selectable items turn the menu into a multiselect list: each row is a
 * `menuitemcheckbox` with a checkbox box, a click toggles it without closing the
 * menu, and a plain item alongside them still closes it.
 */
export const MultiselectItems: Story = {
  render: () => {
    const MultiselectExample = () => {
      const [checked, setChecked] = useState<string[]>(['drafts']);

      const toggle = (key: string) =>
        setChecked((prev) =>
          prev.includes(key)
            ? prev.filter((value) => value !== key)
            : [...prev, key],
        );

      return (
        <Dropdown
          placement="bottom-start"
          items={[
            ...[
              { key: 'drafts', label: 'Drafts' },
              { key: 'shared', label: 'Shared with me' },
              { key: 'archived', label: 'Archived' },
              { key: 'deleted', label: 'Deleted', disabled: true },
            ].map((item) => ({
              ...item,
              selectable: true,
              checked: checked.includes(item.key),
              onClick: () => toggle(item.key),
            })),
            { key: 'divider', type: DropdownItemType.Divider },
            {
              key: 'reset',
              label: 'Reset',
              danger: true,
              onClick: () => setChecked([]),
            },
          ]}
        >
          <TriggerBtn label={`Filters (${checked.length})`} />
        </Dropdown>
      );
    };

    return <MultiselectExample />;
  },
};

/**
 * The design draws a menu's single-select and multiselect the same way: a check
 * at the trailing edge of the chosen row. `selectable` is what separates them —
 * it keeps the menu open so several rows can be toggled in a row.
 */
export const MarkedItems: Story = {
  name: 'Marked items (check / navigation)',
  render: () => {
    const MarkedExample = () => {
      const [language, setLanguage] = useState('en');
      const [tools, setTools] = useState<string[]>(['canvas']);
      const [page, setPage] = useState('usage');

      const toggleTool = (key: string) =>
        setTools((prev) =>
          prev.includes(key)
            ? prev.filter((value) => value !== key)
            : [...prev, key],
        );

      return (
        <div className="flex gap-4">
          <Dropdown
            placement="bottom-start"
            items={[
              { key: 'en', label: 'English' },
              { key: 'de', label: 'Deutsch' },
            ].map((item) => ({
              ...item,
              mark: MenuItemMark.Check,
              checked: language === item.key,
              onClick: () => setLanguage(item.key),
            }))}
          >
            <TriggerBtn label="Language" />
          </Dropdown>

          <Dropdown
            placement="bottom-start"
            items={[
              { key: 'canvas', label: 'Canvas' },
              { key: 'research', label: 'Deep Research' },
              { key: 'learn', label: 'Learn' },
            ].map((item) => ({
              ...item,
              // Multiselect: marked with a check like the single-select above,
              // but `selectable` leaves the menu open across toggles.
              selectable: true,
              mark: MenuItemMark.Check,
              checked: tools.includes(item.key),
              onClick: () => toggleTool(item.key),
            }))}
          >
            <TriggerBtn label={`Tools (${tools.length})`} />
          </Dropdown>

          <Dropdown
            placement="bottom-start"
            items={[
              { key: 'usage', label: 'Usage' },
              { key: 'keys', label: 'API keys' },
            ].map((item) => ({
              ...item,
              mark: MenuItemMark.Highlight,
              checked: page === item.key,
              onClick: () => setPage(item.key),
            }))}
          >
            <TriggerBtn label="Navigate" />
          </Dropdown>
        </div>
      );
    };

    return <MarkedExample />;
  },
};

const viewDetailsButton = (
  <Button
    variant={ButtonVariant.Inverted}
    appearance={ButtonAppearance.Link}
    label="View details"
  />
);

/**
 * An item's `interactiveTooltip` opens an {@link InteractiveTooltip} next to
 * its row on hover or focus. Unlike a plain `label`, its content can hold
 * controls of its own — hover "Web Search" (or tab to it) and the panel stays
 * open long enough to reach the "View details" link inside it, and it will
 * not close the menu underneath it while you do.
 */
export const WithInteractiveTooltip: Story = {
  name: 'Item with an interactive tooltip',
  args: {
    placement: 'bottom-start',
    items: [
      {
        key: 'web-search',
        label: 'Web Search',
        interactiveTooltip: {
          content: (
            <div className="flex flex-col gap-3">
              <p>
                Looks things up on the web instead of answering from memory.
                Useful for anything that may have changed since training —
                current events, prices, recent releases.
              </p>
              {viewDetailsButton}
            </div>
          ),
        },
      },
      { key: 'file-reader', label: 'file-reader' },
      { key: 'skill-creator', label: 'skill-creator' },
    ],
  },
};

/**
 * The same `interactiveTooltip` field works on a sub-menu's own items, opened
 * next to a child row instead of a top-level one.
 */
export const WithInteractiveTooltipInSubMenu: Story = {
  name: 'Interactive tooltip on a sub-menu item',
  args: {
    placement: 'bottom-start',
    items: [
      { key: 'file-reader', label: 'file-reader' },
      {
        key: 'productivity',
        label: 'Productivity',
        children: [
          {
            key: 'good-morning-breakfast',
            label: 'good-morning-breakfast',
            interactiveTooltip: {
              content: (
                <div className="flex flex-col gap-3">
                  <p>
                    Puts together a breakfast plan and a morning briefing before
                    you ask for one.
                  </p>
                  {viewDetailsButton}
                </div>
              ),
            },
          },
          { key: 'skill-creator', label: 'skill-creator' },
        ],
      },
    ],
  },
};

/**
 * `searchable` puts a search field above the items. Typing narrows them and
 * highlights the match; a group heading or divider stays only while a row of
 * its group does, and a sub-menu keeps just its matching children. The list
 * scrolls under the field once it passes `maxVisibleItems` rows.
 */
export const Searchable: Story = {
  name: 'Searchable',
  args: {
    placement: 'bottom-end',
    searchable: true,
    maxVisibleItems: 7,
    matchReferenceWidth: false,
    listClassName: 'w-[320px]',
    items: [
      { key: 'prompt', label: 'Prompt' },
      {
        key: 'skill',
        label: 'Skill',
        children: [
          { key: 'skill-write', label: 'Write instructions' },
          { key: 'skill-upload', label: 'Upload file' },
        ],
      },
      { key: 'toolset', label: 'Toolset' },
      { key: 'd1', type: DropdownItemType.Divider },
      { key: 'runners', type: DropdownItemType.PlainText, label: 'Runners' },
      { key: 'code-apps', label: 'CodeApps' },
      { key: 'custom-app', label: 'Custom App' },
      { key: 'debate', label: 'Debate Sentiment' },
      { key: 'dial-loop', label: 'DIAL Loop' },
      { key: 'entity', label: 'EntityExtractor' },
      { key: 'external', label: 'External app' },
      { key: 'ocr', label: 'Ocr' },
    ],
  },
};

const DialogPanelExample = (args: DropdownProps) => (
  <Dropdown
    {...args}
    items={undefined}
    placement="bottom-end"
    matchReferenceWidth={false}
    overlayRole={DropdownOverlayRole.Dialog}
    overlayAriaLabelledBy="dropdown-story-limits-title"
    renderOverlay={() => (
      <div className="flex w-[280px] flex-col gap-2 p-3">
        <h2
          id="dropdown-story-limits-title"
          className="dial-small-paragraph-semi-text text-primary"
        >
          Usage limits
        </h2>
        <p className="dial-small-paragraph-text text-secondary">
          12 of 50 requests used today.
        </p>
        <NeutralButton label="View details" />
      </div>
    )}
  >
    <TriggerBtn label="Limits" />
  </Dropdown>
);

/**
 * A panel of free-form content, not a list of actions: `overlayRole` set to
 * `DropdownOverlayRole.Dialog` makes the overlay a `dialog`, named here by its
 * heading through `overlayAriaLabelledBy`, and the trigger announces
 * `aria-haspopup="dialog"`. Arrow keys are left to the content, and Escape
 * returns focus to the trigger.
 */
export const DialogOverlay: Story = {
  name: 'Dialog overlay (overlayRole=Dialog)',
  args: {},
  render: DialogPanelExample,
};

const NEWS = [
  { title: 'Scheduled maintenance', text: 'Saturday, 02:00–04:00 UTC.' },
  { title: 'New models available', text: 'Two new models are in the catalog.' },
];

const RegionPanelExample = (args: DropdownProps) => (
  <Dropdown
    {...args}
    items={undefined}
    placement="bottom-end"
    matchReferenceWidth={false}
    overlayRole={DropdownOverlayRole.None}
    renderOverlay={() => (
      <section
        aria-label="Announcements"
        tabIndex={0}
        className="flex w-[320px] flex-col p-1"
      >
        <ul className="flex flex-col divide-y divide-tertiary">
          {NEWS.map((entry) => (
            <li key={entry.title} className="px-3 py-2">
              <p className="dial-small-paragraph-semi-text text-primary">
                {entry.title}
              </p>
              <p className="dial-small-paragraph-text text-secondary">
                {entry.text}
              </p>
            </li>
          ))}
        </ul>
      </section>
    )}
  >
    <TriggerBtn label="2 announcements" />
  </Dropdown>
);

/**
 * `DropdownOverlayRole.None` for content that brings its own semantics — here
 * a labelled `<section>` region. The overlay wrapper renders without a role
 * and the trigger drops `aria-haspopup`, keeping `aria-expanded` and
 * `aria-controls` as a disclosure. Escape returns focus to the trigger.
 */
export const RegionOverlay: Story = {
  name: 'Content with its own role (overlayRole=None)',
  args: {},
  render: RegionPanelExample,
};

const ControlledSubmenuExample = () => {
  const [open, setOpen] = useState(true);
  const [checked, setChecked] = useState(false);
  return (
    <Dropdown
      defaultOpen
      items={[
        {
          key: 'tools',
          label: 'Tools',
          subMenuOpen: open,
          onSubMenuOpenChange: setOpen,
          children: [
            {
              key: 'research',
              label: 'Research',
              selectable: true,
              checked,
              onClick: () => setChecked(!checked),
            },
          ],
        },
      ]}
    >
      <Button label="Add" />
    </Dropdown>
  );
};

export const ControlledSubmenu: Story = { render: ControlledSubmenuExample };
