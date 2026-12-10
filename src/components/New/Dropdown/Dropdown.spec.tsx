import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { Dropdown } from './Dropdown';
import {
  DropdownItemType,
  DropdownOverlayRole,
  DropdownTrigger,
} from '@/types/dropdown';
import { type DropdownItem } from '@/models/dropdown';
import { MenuItemMark } from '@/types/menu-item';
import { IconCheck } from '@tabler/icons-react';

const items: DropdownItem[] = [
  { key: 'profile', label: 'Profile' },
  { key: 'settings', label: 'Settings' },
  { key: 'd1', type: DropdownItemType.Divider },
  { key: 'error', label: 'Error', danger: true },
  { key: 'logout', label: 'Logout' },
];

const openByClick = () => {
  fireEvent.click(screen.getByRole('button', { name: /open/i }));
};

const readPosition = (el: HTMLElement) =>
  el.style.transform || `${el.style.left}|${el.style.top}`;

describe('Dial UI Kit :: Dropdown', () => {
  test('restores a controlled submenu with focus and a name, and dismisses only that level', async () => {
    const user = userEvent.setup();
    const onSubMenuOpenChange = vi.fn();
    const Harness = () => {
      const [open, setOpen] = useState(true);
      return (
        <Dropdown
          defaultOpen
          items={[
            {
              key: 'tools',
              label: 'Tools',
              subMenuOpen: open,
              onSubMenuOpenChange: (next) => {
                setOpen(next);
                onSubMenuOpenChange(next);
              },
              children: [
                { key: 'a', label: 'Research', selectable: true },
                { key: 'b', label: 'Browse', selectable: true },
              ],
            },
          ]}
        >
          <button>Open</button>
        </Dropdown>
      );
    };
    render(<Harness />);
    const first = await screen.findByRole('menuitemcheckbox', {
      name: 'Research',
    });
    await waitFor(() => expect(first).toHaveFocus());
    expect(screen.getByRole('menu', { name: 'Tools' })).toBeInTheDocument();
    await user.keyboard('{ArrowDown}');
    expect(
      screen.getByRole('menuitemcheckbox', { name: 'Browse' }),
    ).toHaveFocus();
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(
        screen.queryByRole('menu', { name: 'Tools' }),
      ).not.toBeInTheDocument(),
    );
    expect(onSubMenuOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole('menu', { name: 'Open' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Tools' })).toHaveFocus();
  });

  test('does not mutate controlled submenu state and supports custom content without children', async () => {
    const user = userEvent.setup();
    const onSubMenuOpenChange = vi.fn();
    const item = {
      key: 'prompts',
      label: 'Prompts',
      subMenuOpen: false,
      onSubMenuOpenChange,
      renderSubMenu: () => <input aria-label="Find prompt" />,
    };
    const { rerender } = render(
      <Dropdown defaultOpen items={[item]}>
        <button>Open</button>
      </Dropdown>,
    );
    await user.click(screen.getByRole('menuitem', { name: 'Prompts' }));
    expect(onSubMenuOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    rerender(
      <Dropdown defaultOpen items={[{ ...item, subMenuOpen: true }]}>
        <button>Open</button>
      </Dropdown>,
    );
    expect(
      screen.getByRole('textbox', { name: 'Find prompt' }),
    ).toBeInTheDocument();
  });

  test('preserves trailing content and disabled and danger states on item rows', () => {
    const onClick = vi.fn();
    render(
      <Dropdown
        defaultOpen
        items={[
          {
            key: 'delete',
            label: 'Delete',
            iconAfter: <span data-testid="trailing">!</span>,
            disabled: true,
            danger: true,
            onClick,
          },
        ]}
      >
        <button>Open</button>
      </Dropdown>,
    );
    const row = screen.getByRole('menuitem', { name: /Delete/ });
    expect(row).toBeDisabled();
    expect(row).toContainElement(screen.getByTestId('trailing'));
    fireEvent.click(row);
    expect(onClick).not.toHaveBeenCalled();
  });
  test('renders & toggles aria-expanded on open/close', () => {
    const { container } = render(
      <Dropdown items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    const triggerWrapper = container.querySelector('[aria-haspopup="menu"]')!;
    expect(triggerWrapper).toHaveAttribute('aria-expanded', 'false');

    openByClick();
    expect(triggerWrapper).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Profile' }));
    expect(triggerWrapper).toHaveAttribute('aria-expanded', 'false');
  });

  test('fires item click handlers and closes afterwards', () => {
    const onItem = vi.fn();
    const onMenu = vi.fn();
    render(
      <Dropdown
        items={[
          { key: 'a', label: 'A', onClick: onItem },
          { key: 'b', label: 'B' },
        ]}
        onItemClick={onMenu}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();
    fireEvent.click(screen.getByRole('menuitem', { name: 'A' }));
    expect(onItem).toHaveBeenCalledTimes(1);
    expect(onMenu).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('disabled prevents opening', () => {
    render(
      <Dropdown disabled items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();
    expect(
      screen.queryByRole('menuitem', { name: 'Profile' }),
    ).not.toBeInTheDocument();
  });

  test('opens on context menu trigger', () => {
    render(
      <Dropdown trigger={[DropdownTrigger.ContextMenu]} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    fireEvent.contextMenu(screen.getByRole('button', { name: /open/i }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  test('closable overlay shows button and calls onClose', () => {
    const onClose = vi.fn();
    render(
      <Dropdown closable onClose={onClose} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    const closeBtn = screen.getByRole('button', { name: 'Close dropdown' });
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('disabled item does not call handlers or close', () => {
    const onItem = vi.fn();
    const onMenu = vi.fn();
    render(
      <Dropdown
        items={[
          { key: 'x', label: 'X', disabled: true, onClick: onItem },
          { key: 'y', label: 'Y' },
        ]}
        onItemClick={onMenu}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    fireEvent.click(screen.getByRole('menuitem', { name: 'X' }));
    expect(onItem).not.toHaveBeenCalled();
    expect(onMenu).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  test('error item has proper class and overlay width hugs content', () => {
    render(
      <Dropdown items={items} matchReferenceWidth={false}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    const errorItem = screen.getByRole('menuitem', { name: 'Error' });
    expect(errorItem).toHaveClass('text-error');
    const menuEl = screen.getByRole('menu');
    expect(menuEl).toHaveClass('w-max');
  });

  test('renders header item type correctly', () => {
    const itemsWithHeader: DropdownItem[] = [
      { key: 'item1', label: 'Item 1' },
      { key: 'd1', type: DropdownItemType.Divider },
      {
        key: 'h1',
        type: DropdownItemType.PlainText,
        label: <span>Section Title</span>,
      },
      { key: 'item2', label: 'Item 2' },
    ];
    render(
      <Dropdown items={itemsWithHeader}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    expect(screen.getByText('Section Title')).toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: 'Item 1' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: 'Item 2' }),
    ).toBeInTheDocument();
  });

  test('header item does not act as clickable menuitem', () => {
    const onMenu = vi.fn();
    const itemsWithHeader: DropdownItem[] = [
      { key: 'item1', label: 'Item 1' },
      {
        key: 'h1',
        type: DropdownItemType.PlainText,
        label: <span>Section Header</span>,
      },
    ];
    render(
      <Dropdown items={itemsWithHeader} onItemClick={onMenu}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    const headerElement = screen.getByText('Section Header');
    fireEvent.click(headerElement);
    expect(onMenu).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  test('outsideClosable=false keeps menu open on outside press', () => {
    render(
      <Dropdown outsideClosable={false} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    fireEvent.pointerDown(document.body);
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  test('custom renderOverlay path renders when menu is not provided', () => {
    render(
      <Dropdown renderOverlay={() => <div role="none">custom</div>}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    expect(screen.getByText('custom')).toBeInTheDocument();
  });

  test('icon is rendered and inherits state classes (danger/disabled)', () => {
    render(
      <Dropdown
        items={[
          {
            key: 'i1',
            label: 'With Icon Danger',
            danger: true,
            icon: <IconCheck />,
          },
          {
            key: 'i2',
            label: 'With Icon Disabled',
            disabled: true,
            icon: <IconCheck />,
          },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();

    const dangerItem = screen.getByRole('menuitem', {
      name: 'With Icon Danger',
    });
    const dangerIconWrapper = dangerItem.querySelector('span.text-error svg');
    expect(dangerIconWrapper).toBeTruthy();

    const disabledItem = screen.getByRole('menuitem', {
      name: 'With Icon Disabled',
    });
    const disabledIconWrapper = disabledItem.querySelector(
      'span.text-control-disable-primary svg',
    );
    expect(disabledIconWrapper).toBeTruthy();
  });

  test('disabled branch in click handler short-circuits when click is forced', () => {
    const onItem = vi.fn();
    const onMenu = vi.fn();

    render(
      <Dropdown
        items={[
          { key: 'd', label: 'Disabled', disabled: true, onClick: onItem },
        ]}
        onItemClick={onMenu}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();

    const btn = screen.getByRole('menuitem', {
      name: 'Disabled',
    }) as HTMLButtonElement;
    btn.removeAttribute('disabled');
    fireEvent.click(btn);

    expect(onItem).not.toHaveBeenCalled();
    expect(onMenu).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  test('becomes disabled while open -> closes via effect', () => {
    const { rerender } = render(
      <Dropdown disabled={false} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();
    expect(screen.getByRole('menu')).toBeInTheDocument();

    rerender(
      <Dropdown disabled items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('ignores contextmenu when trigger does not include ContextMenu', () => {
    render(
      <Dropdown items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    fireEvent.contextMenu(screen.getByRole('button', { name: /open/i }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('outsidePress closes by default, but ignores clicks inside outsidePressIgnoreRef', () => {
    const ignoreRef: { current: HTMLElement | null } = { current: null };

    const { container } = render(
      <div>
        <div
          ref={(el) => {
            ignoreRef.current = el;
          }}
        >
          <button type="button">Safe Outside</button>
        </div>
        <Dropdown outsidePressIgnoreRef={ignoreRef} items={items}>
          <button type="button">Open</button>
        </Dropdown>
      </div>,
    );

    const trigger = container.querySelector('[aria-haspopup="menu"]')!;
    fireEvent.click(trigger);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Safe Outside' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('explicit placement uses flip middleware path', () => {
    render(
      <Dropdown placement="bottom-end" items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  test('opens on hover when enabled', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Dropdown trigger={[DropdownTrigger.Hover]} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    const triggerWrapper = container.querySelector('[aria-haspopup="menu"]')!;
    await user.hover(triggerWrapper);

    expect(await screen.findByRole('menu')).toBeInTheDocument();

    await user.unhover(triggerWrapper);

    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  test('controlled mode uses the `open` prop (isControlled ? !!open) regardless of defaultOpen or clicks', () => {
    const { container, rerender } = render(
      <Dropdown open={false} defaultOpen={true} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    let triggerWrapper = container.querySelector('[aria-haspopup="menu"]')!;
    expect(triggerWrapper).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /open/i }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    rerender(
      <Dropdown open={true} defaultOpen={true} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    triggerWrapper = container.querySelector('[aria-haspopup="menu"]')!;
    expect(triggerWrapper).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu')).toBeInTheDocument();

    rerender(
      <Dropdown open={false} defaultOpen={true} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    triggerWrapper = container.querySelector('[aria-haspopup="menu"]')!;
    expect(triggerWrapper).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('handleItemClick returns early when item.disabled is true (even if DOM not disabled)', () => {
    const onItem = vi.fn();
    const onMenu = vi.fn();

    render(
      <Dropdown
        items={[
          { key: 'd', label: 'Disabled', disabled: true, onClick: onItem },
        ]}
        onItemClick={onMenu}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    fireEvent.click(screen.getByRole('button', { name: /open/i }));
    const btn = screen.getByRole('menuitem', {
      name: 'Disabled',
    }) as HTMLButtonElement;

    expect(btn).toBeDisabled();
    btn.removeAttribute('disabled');

    fireEvent.click(btn);

    expect(onItem).not.toHaveBeenCalled();
    expect(onMenu).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  test('renders menu.header (function) above items and footer (node) below items', () => {
    const footerText = 'Times are displayed in UTC';
    const headerText = 'Custom Time Range';

    render(
      <Dropdown
        items={items}
        menuHeader={() => <div>{headerText}</div>}
        menuFooter={<div>{footerText}</div>}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();

    const menuEl = screen.getByRole('menu');
    const headerEl = screen.getByText(headerText);
    const firstItem = screen.getByRole('menuitem', { name: 'Profile' });
    const footerEl = screen.getByText(footerText);
    const lastItem = screen.getByRole('menuitem', { name: 'Logout' });

    expect(
      headerEl.compareDocumentPosition(firstItem) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(
      lastItem.compareDocumentPosition(footerEl) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(menuEl).toContainElement(headerEl);
    expect(menuEl).toContainElement(footerEl);
  });

  test('contextmenu does not open when disabled=true even if ContextMenu is in triggers', () => {
    render(
      <Dropdown disabled trigger={[DropdownTrigger.ContextMenu]} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    fireEvent.contextMenu(screen.getByRole('button', { name: /open/i }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
  test('menu.header (function) renders above items and does not close on click', () => {
    const headerText = 'Custom Time Range';
    const simpleItems: DropdownItem[] = [
      { key: 'a', label: 'A' },
      { key: 'b', label: 'B' },
    ];

    render(
      <Dropdown
        items={simpleItems}
        menuHeader={() => <div role="hdr">{headerText}</div>}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();

    const menu = screen.getByRole('menu');
    const headerEl = screen.getByRole('hdr');
    const firstItem = screen.getByRole('menuitem', { name: 'A' });

    expect(menu).toContainElement(headerEl);

    expect(
      headerEl.compareDocumentPosition(firstItem) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(
      screen.queryByRole('menuitem', { name: headerText }),
    ).not.toBeInTheDocument();

    fireEvent.click(headerEl);
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  test('menu.header (ReactNode) renders when provided as a node', () => {
    const headerText = 'Filters';
    render(
      <Dropdown
        items={[
          { key: 'a', label: 'A' },
          { key: 'b', label: 'B' },
        ]}
        menuHeader={<div>{headerText}</div>}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();

    const headerEl = screen.getByText(headerText);
    expect(headerEl).toBeInTheDocument();

    expect(
      screen.queryByRole('menuitem', { name: headerText }),
    ).not.toBeInTheDocument();
  });

  test('menu.footer (function) is invoked and its content renders after items', () => {
    const footerText = 'Times are displayed in UTC';
    const footerFn = vi.fn(() => <div role="footer">{footerText}</div>);

    render(
      <Dropdown
        items={[
          { key: 'a', label: 'A' },
          { key: 'b', label: 'B' },
        ]}
        menuFooter={footerFn}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();

    expect(footerFn.mock.calls.length).toBeGreaterThan(0);

    const footerEl = screen.getByRole('footer');
    expect(footerEl).toBeInTheDocument();
    expect(screen.getByText(footerText)).toBeInTheDocument();

    const lastItem = screen.getByRole('menuitem', { name: 'B' });
    expect(
      lastItem.compareDocumentPosition(footerEl) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  test('anchorToMouse + ContextMenu opens on right click', () => {
    render(
      <Dropdown
        anchorToMouse
        trigger={[DropdownTrigger.ContextMenu]}
        items={items}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    fireEvent.contextMenu(screen.getByRole('button', { name: /open/i }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  test('anchorToMouse + Click opens on left click', () => {
    render(
      <Dropdown anchorToMouse trigger={[DropdownTrigger.Click]} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  test('calls onOpenChange on open and close', () => {
    const onOpenChange = vi.fn();
    render(
      <Dropdown onOpenChange={onOpenChange} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();
    expect(onOpenChange).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('menuitem', { name: 'Profile' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test('matchReferenceWidth=false -> menu has w-max and no inline min-width', () => {
    render(
      <Dropdown matchReferenceWidth={false} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();
    const menuEl = screen.getByRole('menu');
    expect(menuEl).toHaveClass('w-max');
    expect(menuEl.getAttribute('style') || '').not.toMatch(/min-width:/i);
    expect(menuEl.style.minWidth).toBe('');
  });

  test('changes menu position based on clientX/clientY from pointerdown', async () => {
    const { container } = render(
      <Dropdown anchorToMouse trigger={[DropdownTrigger.Click]} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    const wrapper = container.querySelector('[aria-haspopup="menu"]')!;

    fireEvent.mouseDown(wrapper, { clientX: 10, clientY: 20 });
    fireEvent.click(screen.getByRole('button', { name: /open/i }));

    const menu1 = await screen.findByRole('menu');
    await waitFor(() => expect(readPosition(menu1)).not.toBe(''));
    const pos1 = readPosition(menu1);

    fireEvent.click(screen.getByRole('menuitem', { name: 'Profile' }));
    await waitFor(() =>
      expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
    );

    fireEvent.mouseDown(wrapper, { clientX: 150, clientY: 250 });
    fireEvent.click(screen.getByRole('button', { name: /open/i }));

    const menu2 = await screen.findByRole('menu');
    await waitFor(() => expect(readPosition(menu2)).not.toBe(''));
    const pos2 = readPosition(menu2);

    expect(pos1).not.toBe(pos2);
  });

  test('does not change position when anchorToMouse=false (covers early return)', async () => {
    const { container } = render(
      <Dropdown trigger={[DropdownTrigger.Click]} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    const wrapper = container.querySelector('[aria-haspopup="menu"]')!;

    fireEvent.mouseDown(wrapper, { clientX: 10, clientY: 20 });
    fireEvent.click(screen.getByRole('button', { name: /open/i }));
    const menu1 = await screen.findByRole('menu');
    const pos1 = readPosition(menu1);

    fireEvent.click(screen.getByRole('menuitem', { name: 'Profile' }));
    await waitFor(() =>
      expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
    );

    fireEvent.mouseDown(wrapper, { clientX: 200, clientY: 100 });
    fireEvent.click(screen.getByRole('button', { name: /open/i }));
    const menu2 = await screen.findByRole('menu');
    const pos2 = readPosition(menu2);

    expect(pos1).toBe(pos2);
  });

  test('closes menu opened by context-menu trigger on side click', () => {
    const { container } = render(
      <Dropdown
        trigger={[DropdownTrigger.ContextMenu]}
        items={items}
        anchorToMouse
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    const wrapper = container.querySelector('[aria-haspopup="menu"]')!;
    const button = screen.getByRole('button', { name: /open/i });

    fireEvent.contextMenu(button);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.mouseDown(wrapper);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('item with children renders as submenu trigger (no onClick, has aria-haspopup)', () => {
    const itemsWithSub: DropdownItem[] = [
      { key: 'a', label: 'Normal' },
      {
        key: 'sub',
        label: 'More',
        children: [
          { key: 'sub-1', label: 'Sub One' },
          { key: 'sub-2', label: 'Sub Two' },
        ],
      },
    ];
    render(
      <Dropdown items={itemsWithSub}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    const trigger = screen.getByRole('menuitem', { name: /more/i });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    // should not have a direct click handler that closes root
    expect(trigger.tagName).toBe('BUTTON');
  });

  test('submenu opens on hover and child click fires handler + closes root', async () => {
    const user = userEvent.setup();
    const onChild = vi.fn();
    const itemsWithSub: DropdownItem[] = [
      {
        key: 'sub',
        label: 'More',
        children: [
          { key: 'sub-1', label: 'Sub One', onClick: onChild },
          { key: 'sub-2', label: 'Sub Two' },
        ],
      },
    ];
    const { container } = render(
      <Dropdown items={itemsWithSub}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    const subTrigger = screen.getByRole('menuitem', { name: /more/i });
    await user.hover(subTrigger);

    const subOne = await screen.findByRole('menuitem', { name: 'Sub One' });
    expect(subOne).toBeInTheDocument();

    fireEvent.click(subOne);
    expect(onChild).toHaveBeenCalledTimes(1);
    // root dropdown should close
    await waitFor(() =>
      expect(container.querySelector('[aria-haspopup="menu"]')).toHaveAttribute(
        'aria-expanded',
        'false',
      ),
    );
  });

  describe('submenu and scrolling', () => {
    const renderWithSubMenu = () =>
      render(
        <Dropdown
          items={[
            {
              key: 'sub',
              label: 'More',
              children: [{ key: 'sub-1', label: 'Sub One' }],
            },
          ]}
        >
          <button type="button">Open</button>
        </Dropdown>,
      );

    const openSubMenu = async (user: ReturnType<typeof userEvent.setup>) => {
      openByClick();
      await user.hover(screen.getByRole('menuitem', { name: /more/i }));
      return screen.findByRole('menuitem', { name: 'Sub One' });
    };

    test('closes the submenu when an ancestor of its trigger scrolls', async () => {
      const user = userEvent.setup();
      renderWithSubMenu();
      await openSubMenu(user);

      fireEvent.scroll(window);

      await waitFor(() =>
        expect(
          screen.queryByRole('menuitem', { name: 'Sub One' }),
        ).not.toBeInTheDocument(),
      );
      expect(screen.getByRole('menuitem', { name: /more/i })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    });

    test('keeps the submenu open when the submenu itself scrolls', async () => {
      const user = userEvent.setup();
      renderWithSubMenu();
      const subOne = await openSubMenu(user);

      fireEvent.scroll(subOne.closest('[role="menu"]')!);

      expect(
        screen.getByRole('menuitem', { name: 'Sub One' }),
      ).toBeInTheDocument();
    });
  });

  test.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('submenu opens with %s', async (_keyName, key) => {
    const user = userEvent.setup();
    render(
      <Dropdown
        items={[
          {
            key: 'sub',
            label: 'More',
            children: [{ key: 'sub-1', label: 'Sub One' }],
          },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    const subTrigger = screen.getByRole('menuitem', { name: /more/i });
    subTrigger.focus();
    await user.keyboard(key);

    expect(
      await screen.findByRole('menuitem', { name: 'Sub One' }),
    ).toBeInTheDocument();
    expect(subTrigger).toHaveAttribute('aria-expanded', 'true');
  });

  const renderSubMenuDropdown = (
    renderSubMenu?: DropdownItem['renderSubMenu'],
  ) =>
    render(
      <Dropdown
        items={[
          { key: 'first', label: 'First' },
          {
            key: 'sub',
            label: 'More',
            children: [
              { key: 'sub-1', label: 'Sub One' },
              { key: 'sub-2', label: 'Sub Two' },
            ],
            renderSubMenu,
          },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

  /* Opens the root menu and walks to the submenu trigger by keyboard, so the
     root's deferred initial focus has landed before the submenu is driven. */
  const focusSubMenuTrigger = async (
    user: ReturnType<typeof userEvent.setup>,
  ) => {
    openByClick();
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'First' })).toHaveFocus(),
    );
    await user.keyboard('{ArrowDown}');
    const subTrigger = screen.getByRole('menuitem', { name: /more/i });
    expect(subTrigger).toHaveFocus();
    return subTrigger;
  };

  test('ArrowRight on the trigger opens the submenu and focuses its first row', async () => {
    const user = userEvent.setup();
    renderSubMenuDropdown();
    const subTrigger = await focusSubMenuTrigger(user);
    await user.keyboard('{ArrowRight}');

    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Sub One' })).toHaveFocus(),
    );
    expect(subTrigger).toHaveAttribute('aria-expanded', 'true');
  });

  test('Enter focuses the first submenu row so ArrowDown moves inside the submenu', async () => {
    const user = userEvent.setup();
    renderSubMenuDropdown();
    await focusSubMenuTrigger(user);
    await user.keyboard('{Enter}');
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Sub One' })).toHaveFocus(),
    );

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Sub Two' })).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Sub One' })).toHaveFocus();

    await user.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: 'Sub Two' })).toHaveFocus();
  });

  test('ArrowLeft closes the submenu and returns focus to its trigger', async () => {
    const user = userEvent.setup();
    renderSubMenuDropdown();
    const subTrigger = await focusSubMenuTrigger(user);
    await user.keyboard('{ArrowRight}');
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Sub One' })).toHaveFocus(),
    );

    await user.keyboard('{ArrowLeft}');

    await waitFor(() =>
      expect(
        screen.queryByRole('menuitem', { name: 'Sub One' }),
      ).not.toBeInTheDocument(),
    );
    expect(subTrigger).toHaveFocus();
  });

  test('keyboard reaches the menuitem rows of a renderSubMenu panel', async () => {
    const user = userEvent.setup();
    renderSubMenuDropdown(() => (
      <div role="none">
        <div role="menuitem" tabIndex={-1}>
          Custom One
        </div>
        <div role="menuitem" tabIndex={-1}>
          Custom Two
        </div>
      </div>
    ));
    await focusSubMenuTrigger(user);
    await user.keyboard('{ArrowRight}');
    await waitFor(() =>
      expect(
        screen.getByRole('menuitem', { name: 'Custom One' }),
      ).toHaveFocus(),
    );

    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('menuitem', { name: 'Custom Two' })).toHaveFocus();
  });

  test('Escape closes only submenu and returns focus to its trigger', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Dropdown
        items={[
          {
            key: 'sub',
            label: 'More',
            children: [{ key: 'sub-1', label: 'Sub One' }],
          },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    const rootTrigger = container.querySelector('[aria-haspopup="menu"]')!;
    const subTrigger = screen.getByRole('menuitem', { name: /more/i });
    subTrigger.focus();
    await user.keyboard('{Enter}');
    const child = await screen.findByRole('menuitem', { name: 'Sub One' });
    child.focus();

    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(
        screen.queryByRole('menuitem', { name: 'Sub One' }),
      ).not.toBeInTheDocument(),
    );
    expect(rootTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(subTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(subTrigger).toHaveFocus();
  });

  test('disabled submenu trigger does not open submenu', async () => {
    const user = userEvent.setup();
    const itemsWithSub: DropdownItem[] = [
      {
        key: 'sub',
        label: 'More',
        disabled: true,
        children: [{ key: 'sub-1', label: 'Sub One' }],
      },
    ];
    render(
      <Dropdown items={itemsWithSub}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    const subTrigger = screen.getByRole('menuitem', { name: /more/i });
    expect(subTrigger).toBeDisabled();
    await user.hover(subTrigger);
    expect(
      screen.queryByRole('menuitem', { name: 'Sub One' }),
    ).not.toBeInTheDocument();
  });

  test('disabled child in submenu does not call onClick', async () => {
    const user = userEvent.setup();
    const onChild = vi.fn();
    const itemsWithSub: DropdownItem[] = [
      {
        key: 'sub',
        label: 'More',
        children: [
          { key: 'sub-1', label: 'Sub One', disabled: true, onClick: onChild },
        ],
      },
    ];
    render(
      <Dropdown items={itemsWithSub}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    await user.hover(screen.getByRole('menuitem', { name: /more/i }));
    const child = await screen.findByRole('menuitem', { name: 'Sub One' });
    expect(child).toBeDisabled();
    fireEvent.click(child);
    expect(onChild).not.toHaveBeenCalled();
  });

  test('submenu renders item.menuHeader above its children', async () => {
    const user = userEvent.setup();
    const headerText = 'Sub Header';
    const itemsWithSub: DropdownItem[] = [
      {
        key: 'sub',
        label: 'More',
        menuHeader: () => <div>{headerText}</div>,
        children: [{ key: 'sub-1', label: 'Sub One' }],
      },
    ];
    render(
      <Dropdown items={itemsWithSub}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    await user.hover(screen.getByRole('menuitem', { name: /more/i }));

    const subOne = await screen.findByRole('menuitem', { name: 'Sub One' });
    const headerEl = screen.getByText(headerText);

    expect(
      headerEl.compareDocumentPosition(subOne) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  test('submenu renders item.menuFooter below its children', async () => {
    const user = userEvent.setup();
    const footerText = 'Sub Footer';
    const itemsWithSub: DropdownItem[] = [
      {
        key: 'sub',
        label: 'More',
        children: [{ key: 'sub-1', label: 'Sub One' }],
        menuFooter: <div>{footerText}</div>,
      },
    ];
    render(
      <Dropdown items={itemsWithSub}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    await user.hover(screen.getByRole('menuitem', { name: /more/i }));

    const subOne = await screen.findByRole('menuitem', { name: 'Sub One' });
    const footerEl = screen.getByText(footerText);

    expect(
      subOne.compareDocumentPosition(footerEl) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  test('item.renderSubMenu fully replaces children/header/footer', async () => {
    const user = userEvent.setup();
    const onRenderSubMenu = vi.fn(() => (
      <div role="none">Custom submenu content</div>
    ));
    const itemsWithSub: DropdownItem[] = [
      {
        key: 'sub',
        label: 'More',
        menuHeader: <div>Should not render</div>,
        menuFooter: <div>Should not render either</div>,
        children: [{ key: 'sub-1', label: 'Sub One' }],
        renderSubMenu: onRenderSubMenu,
      },
    ];
    render(
      <Dropdown items={itemsWithSub}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    await user.hover(screen.getByRole('menuitem', { name: /more/i }));

    expect(
      await screen.findByText('Custom submenu content'),
    ).toBeInTheDocument();
    expect(onRenderSubMenu).toHaveBeenCalled();
    expect(
      screen.queryByRole('menuitem', { name: 'Sub One' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Should not render')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Should not render either'),
    ).not.toBeInTheDocument();
  });

  test('a submenu of rows carries the list inset; a custom submenu body does not', async () => {
    const user = userEvent.setup();
    const itemsWithSub: DropdownItem[] = [
      {
        key: 'sub',
        label: 'More',
        children: [{ key: 'sub-1', label: 'Sub One' }],
      },
      {
        key: 'custom',
        label: 'Custom',
        children: [{ key: 'custom-1', label: 'Custom One' }],
        renderSubMenu: () => <div role="none">Custom submenu content</div>,
      },
    ];
    render(
      <Dropdown items={itemsWithSub}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    await user.hover(screen.getByRole('menuitem', { name: /more/i }));
    const subOne = await screen.findByRole('menuitem', { name: 'Sub One' });
    expect(subOne.parentElement).toHaveClass('py-2', 'gap-0.5');

    await user.hover(screen.getByRole('menuitem', { name: /custom/i }));
    const custom = await screen.findByText('Custom submenu content');
    expect(custom.parentElement).not.toHaveClass('py-2', 'gap-0.5');
    expect(custom.parentElement).toHaveClass('p-1');
  });

  test('item.renderItem customizes a top-level item while keeping its click handler', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const itemsWithRenderItem: DropdownItem[] = [
      {
        key: 'storage',
        label: 'Storage',
        onClick,
        renderItem: (it) => <span>Custom: {it.label}</span>,
      },
    ];
    render(
      <Dropdown items={itemsWithRenderItem}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    const menuItem = screen.getByRole('menuitem', { name: 'Custom: Storage' });
    expect(menuItem).toBeInTheDocument();
    expect(screen.queryByText('Storage', { exact: true })).toBeNull();

    await user.click(menuItem);
    expect(onClick).toHaveBeenCalled();
  });

  test('item.renderItem customizes a submenu trigger and its children', async () => {
    const user = userEvent.setup();
    const onChildClick = vi.fn();
    const itemsWithSub: DropdownItem[] = [
      {
        key: 'sub',
        label: 'More',
        renderItem: (it) => <span>Trigger: {it.label}</span>,
        children: [
          {
            key: 'sub-1',
            label: 'Sub One',
            onClick: onChildClick,
            renderItem: (it) => <span>Child: {it.label}</span>,
          },
        ],
      },
    ];
    render(
      <Dropdown items={itemsWithSub}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    const trigger = screen.getByRole('menuitem', { name: 'Trigger: More' });
    await user.hover(trigger);

    const child = await screen.findByRole('menuitem', {
      name: 'Child: Sub One',
    });

    await user.click(child);
    expect(onChildClick).toHaveBeenCalled();
  });
});

describe('Dial UI Kit :: Dropdown — overlay keyboard focus', () => {
  test('moves focus to the first item when opened by click', async () => {
    render(
      <Dropdown items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();

    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveFocus();
    });
  });

  test('moves focus to the first control of a custom overlay', async () => {
    render(
      <Dropdown
        renderOverlay={() => (
          <div>
            <span>Not focusable</span>
            <button type="button">Copy link</button>
          </div>
        )}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Copy link' })).toHaveFocus();
    });
  });

  test('leaves focus alone when the menu is opened by hover', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Dropdown trigger={[DropdownTrigger.Hover]} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    await user.hover(container.querySelector('[aria-haspopup="menu"]')!);
    expect(await screen.findByRole('menu')).toBeInTheDocument();

    expect(screen.getByRole('menuitem', { name: 'Profile' })).not.toHaveFocus();
  });

  test('initialFocus=-1 keeps focus in a controlled typeahead trigger, and Escape still dismisses', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    const Harness = () => {
      const [open, setOpen] = useState(false);
      return (
        <Dropdown
          open={open}
          trigger={[]}
          initialFocus={-1}
          onOpenChange={(next: boolean) => {
            setOpen(next);
            onOpenChange(next);
          }}
          renderOverlay={() => <button type="button">Copy link</button>}
        >
          <textarea
            aria-label="command input"
            onChange={(e) => setOpen(e.target.value.startsWith('/'))}
          />
        </Dropdown>
      );
    };

    render(<Harness />);

    const textarea = screen.getByLabelText('command input');
    textarea.focus();
    await user.type(textarea, '/');

    expect(
      await screen.findByRole('button', { name: 'Copy link' }),
    ).toBeInTheDocument();
    expect(textarea).toHaveFocus();

    await user.type(textarea, 'help');
    expect(textarea).toHaveValue('/help');
    expect(textarea).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test('walks the items with the arrow keys, wrapping at both ends', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();
    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveFocus();
    });

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Settings' })).toHaveFocus();

    /* Past the divider, which is not an option and must not take a turn. */
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Error' })).toHaveFocus();

    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('menuitem', { name: 'Settings' })).toHaveFocus();

    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(screen.getByRole('menuitem', { name: 'Logout' })).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveFocus();
  });

  test('jumps to the last and first item with End and Home', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();
    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveFocus();
    });

    await user.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: 'Logout' })).toHaveFocus();

    await user.keyboard('{Home}');
    expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveFocus();
  });

  test('skips a disabled item while navigating', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown
        items={[
          { key: 'a', label: 'A' },
          { key: 'b', label: 'B', disabled: true },
          { key: 'c', label: 'C' },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();
    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'A' })).toHaveFocus();
    });

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'C' })).toHaveFocus();
  });

  describe('selectable items', () => {
    const selectableItems: DropdownItem[] = [
      { key: 'a', label: 'A', selectable: true, checked: true },
      { key: 'b', label: 'B', selectable: true },
      { key: 'c', label: 'C', selectable: true, disabled: true },
    ];

    test('announces a selectable item as a checkbox item, not a plain one', () => {
      render(
        <Dropdown items={selectableItems}>
          <button type="button">Open</button>
        </Dropdown>,
      );

      openByClick();

      expect(
        screen.getByRole('menuitemcheckbox', { name: 'A' }),
      ).toHaveAttribute('aria-checked', 'true');
      expect(
        screen.getByRole('menuitemcheckbox', { name: 'B' }),
      ).toHaveAttribute('aria-checked', 'false');
      expect(
        screen.queryByRole('menuitem', { name: 'A' }),
      ).not.toBeInTheDocument();
    });

    test('draws the box, and hides it from assistive tech', () => {
      render(
        <Dropdown items={selectableItems}>
          <button type="button">Open</button>
        </Dropdown>,
      );

      openByClick();
      const checked = screen.getByRole('menuitemcheckbox', { name: 'A' });

      // The row carries the state; a box announcing its own would be a second
      // control inside the item.
      expect(checked.querySelector('[aria-hidden="true"]')).toBeTruthy();
      expect(checked).toHaveClass('bg-control-accent-alpha');
    });

    test('keeps the menu open across several toggles', () => {
      const onMenu = vi.fn();
      render(
        <Dropdown items={selectableItems} onItemClick={onMenu}>
          <button type="button">Open</button>
        </Dropdown>,
      );

      openByClick();
      fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'B' }));
      fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'A' }));

      expect(onMenu).toHaveBeenCalledTimes(2);
      expect(screen.getByRole('menu')).toBeInTheDocument();
    });

    test('a plain item alongside them still closes the menu', () => {
      render(
        <Dropdown
          items={[...selectableItems, { key: 'apply', label: 'Apply' }]}
        >
          <button type="button">Open</button>
        </Dropdown>,
      );

      openByClick();
      fireEvent.click(screen.getByRole('menuitem', { name: 'Apply' }));

      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    test('leaves a disabled selectable item unselectable', () => {
      const onMenu = vi.fn();
      render(
        <Dropdown items={selectableItems} onItemClick={onMenu}>
          <button type="button">Open</button>
        </Dropdown>,
      );

      openByClick();
      const disabled = screen.getByRole('menuitemcheckbox', { name: 'C' });
      fireEvent.click(disabled);

      expect(onMenu).not.toHaveBeenCalled();
      expect(disabled).toHaveClass(
        'cursor-not-allowed',
        'hover:bg-transparent',
      );
    });

    test('arrow keys walk the checkbox items', async () => {
      const user = userEvent.setup();
      render(
        <Dropdown items={selectableItems}>
          <button type="button">Open</button>
        </Dropdown>,
      );

      openByClick();
      await waitFor(() => {
        expect(
          screen.getByRole('menuitemcheckbox', { name: 'A' }),
        ).toHaveFocus();
      });

      await user.keyboard('{ArrowDown}');

      // 'C' is disabled, so the walk skips it and wraps back to 'A'.
      expect(screen.getByRole('menuitemcheckbox', { name: 'B' })).toHaveFocus();
      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('menuitemcheckbox', { name: 'A' })).toHaveFocus();
    });
  });
});

describe('Dial UI Kit :: Dropdown — marked items', () => {
  test('marks a single choice with a check and announces it as a radio item', () => {
    render(
      <Dropdown
        items={[
          {
            key: 'en',
            label: 'English',
            mark: MenuItemMark.Check,
            checked: true,
          },
          { key: 'de', label: 'Deutsch', mark: MenuItemMark.Check },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();

    const chosen = screen.getByRole('menuitemradio', { name: 'English' });
    expect(chosen).toHaveAttribute('aria-checked', 'true');
    // The design marks the row with a check alone — no tint underneath it.
    expect(chosen.querySelector('.tabler-icon-check')).toBeInTheDocument();
    expect(chosen).not.toHaveClass('bg-control-accent-alpha');

    const other = screen.getByRole('menuitemradio', { name: 'Deutsch' });
    expect(other).toHaveAttribute('aria-checked', 'false');
    expect(other.querySelector('.tabler-icon-check')).not.toBeInTheDocument();
  });

  test('a single choice closes the menu, a selectable one keeps it open', () => {
    const { unmount } = render(
      <Dropdown
        items={[{ key: 'en', label: 'English', mark: MenuItemMark.Check }]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'English' }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    unmount();

    render(
      <Dropdown
        items={[
          {
            key: 'canvas',
            label: 'Canvas',
            selectable: true,
            mark: MenuItemMark.Check,
            checked: true,
          },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();
    const row = screen.getByRole('menuitemcheckbox', { name: 'Canvas' });
    // A menu's multiselect looks exactly like its single-select: a check, not a box.
    expect(row.querySelector('.tabler-icon-check')).toBeInTheDocument();
    fireEvent.click(row);
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  test('marks the current navigation item with the accent tint and aria-current', () => {
    render(
      <Dropdown
        items={[
          {
            key: 'usage',
            label: 'Usage',
            mark: MenuItemMark.Highlight,
            checked: true,
          },
          { key: 'keys', label: 'Keys', mark: MenuItemMark.Highlight },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();

    const current = screen.getByRole('menuitem', { name: 'Usage' });
    expect(current).toHaveAttribute('aria-current', 'true');
    expect(current).toHaveClass('bg-control-accent-alpha', 'text-accent');
    expect(current.querySelector('.tabler-icon-check')).not.toBeInTheDocument();

    const other = screen.getByRole('menuitem', { name: 'Keys' });
    expect(other).not.toHaveAttribute('aria-current');
    expect(other).not.toHaveClass('bg-control-accent-alpha');
  });

  test('greys a disabled submenu row with the disable colour, not the secondary one', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown
        items={[
          {
            key: 'export',
            label: 'Export',
            disabled: true,
            children: [{ key: 'x', label: 'With attachments' }],
          },
          {
            key: 'share',
            label: 'Share',
            children: [{ key: 'y', label: 'Disabled child', disabled: true }],
          },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();

    expect(screen.getByText('Export')).toHaveClass(
      'text-control-disable-primary',
    );

    await user.hover(screen.getByRole('menuitem', { name: /Share/ }));
    const child = await screen.findByText('Disabled child');
    expect(child).toHaveClass('text-control-disable-primary');
  });

  test('keeps a submenu trigger tinted while its panel is open', () => {
    render(
      <Dropdown
        items={[
          {
            key: 'export',
            label: 'Export',
            children: [{ key: 'x', label: 'With attachments' }],
          },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();

    // jsdom does no styling, so the variant itself is what can be asserted:
    // it fires off the aria-expanded the trigger already toggles.
    expect(screen.getByRole('menuitem', { name: /Export/ })).toHaveClass(
      'aria-expanded:bg-control-accent-alpha-hover',
    );
  });

  test('marks a submenu child, and a selectable one keeps both panels open', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(
      <Dropdown
        items={[
          {
            key: 'tools',
            label: 'Tools',
            children: [
              {
                key: 'canvas',
                label: 'Canvas',
                selectable: true,
                mark: MenuItemMark.Check,
                checked: true,
                onClick: onToggle,
              },
              {
                key: 'learn',
                label: 'Learn',
                selectable: true,
                mark: MenuItemMark.Check,
                onClick: onToggle,
              },
            ],
          },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );

    openByClick();
    await user.hover(screen.getByRole('menuitem', { name: /Tools/ }));

    const chosen = await screen.findByRole('menuitemcheckbox', {
      name: 'Canvas',
    });
    expect(chosen).toHaveAttribute('aria-checked', 'true');
    expect(chosen.querySelector('.tabler-icon-check')).toBeInTheDocument();

    const other = screen.getByRole('menuitemcheckbox', { name: 'Learn' });
    expect(other.querySelector('.tabler-icon-check')).not.toBeInTheDocument();

    fireEvent.click(other);
    expect(onToggle).toHaveBeenCalledTimes(1);
    // A plain child closes the whole menu; a selectable one leaves both up.
    expect(screen.getAllByRole('menu')).toHaveLength(2);
  });
});

describe('Dial UI Kit :: Dropdown — interactiveTooltip', () => {
  test('opens next to a top-level item on hover', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown
        items={[
          {
            key: 'web-search',
            label: 'Web Search',
            interactiveTooltip: { content: 'More about Web Search' },
          },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    await user.hover(screen.getByRole('menuitem', { name: 'Web Search' }));

    expect(
      await screen.findByText('More about Web Search'),
    ).toBeInTheDocument();
  });

  test('does not render a panel for an item without interactiveTooltip', () => {
    render(
      <Dropdown items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    expect(screen.queryByText('More about Web Search')).not.toBeInTheDocument();
  });

  test('opens next to a sub-menu child item on hover', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown
        items={[
          {
            key: 'more',
            label: 'More actions',
            children: [
              {
                key: 'archive',
                label: 'Archive',
                interactiveTooltip: { content: 'More about Archive' },
              },
            ],
          },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    await user.hover(screen.getByRole('menuitem', { name: /more actions/i }));
    await user.hover(await screen.findByRole('menuitem', { name: 'Archive' }));

    expect(await screen.findByText('More about Archive')).toBeInTheDocument();
  });

  test('lets a control inside the panel be clicked without firing the item or closing the menu', async () => {
    const user = userEvent.setup();
    const onItemClick = vi.fn();
    const onDetailsClick = vi.fn();
    render(
      <Dropdown
        items={[
          {
            key: 'web-search',
            label: 'Web Search',
            onClick: onItemClick,
            interactiveTooltip: {
              content: <button onClick={onDetailsClick}>View details</button>,
            },
          },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    await user.hover(screen.getByRole('menuitem', { name: 'Web Search' }));
    // `fireEvent.click` rather than `user.click`: the latter moves the
    // pointer there first, and jsdom gives every element a zero-sized rect
    // at the origin, which breaks the real geometry `safePolygon` needs to
    // tell the move was still headed into the panel.
    fireEvent.click(
      await screen.findByRole('button', { name: 'View details' }),
    );

    expect(onDetailsClick).toHaveBeenCalledTimes(1);
    expect(onItemClick).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  test('a control inside a panel nested in a sub-menu can be clicked without closing the sub-menu', async () => {
    const user = userEvent.setup();
    const onDetailsClick = vi.fn();
    render(
      <Dropdown
        items={[
          {
            key: 'more',
            label: 'More actions',
            children: [
              {
                key: 'archive',
                label: 'Archive',
                interactiveTooltip: {
                  content: (
                    <button onClick={onDetailsClick}>View details</button>
                  ),
                },
              },
            ],
          },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    await user.hover(screen.getByRole('menuitem', { name: /more actions/i }));
    await user.hover(await screen.findByRole('menuitem', { name: 'Archive' }));
    fireEvent.click(
      await screen.findByRole('button', { name: 'View details' }),
    );

    expect(onDetailsClick).toHaveBeenCalledTimes(1);
    // Both the root menu and the sub-menu are still open.
    expect(screen.getAllByRole('menu')).toHaveLength(2);
  });
});

describe('Dial UI Kit :: Dropdown — public class names', () => {
  test('stamps the list and every row so a host can style them', () => {
    render(
      <Dropdown items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    const row = screen.getByRole('menuitem', { name: 'Profile' });
    expect(row).toHaveClass('dial-kit-menuitem');
    // The list is the row's own parent — the box that owns their padding,
    // not the floating panel the consumer's `listClassName` lands on.
    expect(row.parentElement).toHaveClass(
      'dial-kit-dropdown-list',
      'flex',
      'flex-col',
      'gap-0.5',
      'py-1',
    );
    expect(screen.getByRole('menuitem', { name: 'Logout' })).toHaveClass(
      'dial-kit-menuitem',
    );
  });

  test('stamps the trailing check of a chosen row', () => {
    render(
      <Dropdown
        items={[
          {
            key: 'en',
            label: 'English',
            mark: MenuItemMark.Check,
            checked: true,
          },
          { key: 'de', label: 'German', mark: MenuItemMark.Check },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    const chosen = screen.getByRole('menuitemradio', { name: 'English' });
    const other = screen.getByRole('menuitemradio', { name: 'German' });
    // Decorative, so there is no role to find it by — the row's aria-checked
    // carries the state.
    expect(
      chosen.querySelector('.dial-kit-menuitem-check'),
    ).toBeInTheDocument();
    expect(
      other.querySelector('.dial-kit-menuitem-check'),
    ).not.toBeInTheDocument();
  });

  test('keeps a consumer overlay class alongside the public one', () => {
    render(
      <Dropdown items={items} overlayContentClassName="host-list">
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    const list = screen.getByRole('menuitem', {
      name: 'Profile',
    }).parentElement;
    expect(list).toHaveClass('dial-kit-dropdown-list', 'host-list');
  });
});

describe('Dial UI Kit :: Dropdown — listStyle', () => {
  test('hands custom properties to the portalled panel', () => {
    render(
      <Dropdown
        items={items}
        listStyle={{ ['--host-row-bg' as string]: 'rgb(1, 2, 3)' }}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    expect(
      screen.getByRole('menu').style.getPropertyValue('--host-row-bg'),
    ).toBe('rgb(1, 2, 3)');
  });

  test('keeps the dropdown in charge of positioning', () => {
    render(
      <Dropdown items={items} listStyle={{ position: 'static', top: '999px' }}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    const panel = screen.getByRole('menu');
    expect(panel.style.position).not.toBe('static');
    expect(panel.style.top).not.toBe('999px');
  });
});

describe('Dial UI Kit :: Dropdown — searchable', () => {
  const searchItems: DropdownItem[] = [
    { key: 'h1', type: DropdownItemType.PlainText, label: 'Create' },
    { key: 'prompt', label: 'Prompt' },
    {
      key: 'skill',
      label: 'Skill',
      children: [
        { key: 'skill-write', label: 'Write instructions' },
        { key: 'skill-upload', label: 'Upload file' },
      ],
    },
    { key: 'd1', type: DropdownItemType.Divider },
    { key: 'h2', type: DropdownItemType.PlainText, label: 'Runners' },
    { key: 'code', label: 'CodeApps' },
    { key: 'custom', label: 'Custom App' },
  ];

  const renderSearchable = (
    props: Partial<Parameters<typeof Dropdown>[0]> = {},
  ) =>
    render(
      <Dropdown searchable items={searchItems} {...props}>
        <button type="button">Open</button>
      </Dropdown>,
    );

  const searchField = () => screen.getByRole('textbox', { name: 'Search' });
  /* jsdom names a row with a <mark> inside as two words ("Cust om App"),
     so a highlighted row is found by its text instead. */
  const rowByText = (text: string) =>
    screen.getAllByRole('menuitem').find((el) => el.textContent === text)!;

  test('focuses the search field on open and narrows the rows as the user types', async () => {
    const user = userEvent.setup();
    renderSearchable();
    await user.click(screen.getByRole('button', { name: 'Open' }));

    await waitFor(() => expect(searchField()).toHaveFocus());
    await user.type(searchField(), 'app');

    expect(screen.getAllByRole('menuitem').map((el) => el.textContent)).toEqual(
      ['CodeApps', 'Custom App'],
    );
    expect(screen.queryByText('Create')).toBeNull();
    expect(screen.getByText('Runners')).toBeInTheDocument();
    expect(screen.queryByRole('separator')).toBeNull();
  });

  test('highlights the match in each remaining label', async () => {
    const user = userEvent.setup();
    renderSearchable();
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.type(searchField(), 'cust');

    expect(rowByText('Custom App').querySelector('mark')).toHaveTextContent(
      'Cust',
    );
  });

  test('keeps a whole submenu when its own label matches and only matching children otherwise', async () => {
    const user = userEvent.setup();
    renderSearchable();
    await user.click(screen.getByRole('button', { name: 'Open' }));

    await user.type(searchField(), 'upload');
    expect(screen.getAllByRole('menuitem').map((el) => el.textContent)).toEqual(
      ['Skill'],
    );

    await user.click(screen.getByRole('menuitem', { name: 'Skill' }));
    expect(
      await screen.findByRole('menuitem', { name: 'Upload file' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('menuitem', { name: 'Write instructions' }),
    ).toBeNull();
  });

  test('announces the no-results text when nothing matches', async () => {
    const user = userEvent.setup();
    renderSearchable({ noResultsLabel: 'Nothing here' });
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.type(searchField(), 'zzz');

    expect(screen.queryAllByRole('menuitem')).toHaveLength(0);
    expect(screen.getByRole('status')).toHaveTextContent('Nothing here');
  });

  test('clears the query when the menu closes', async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    renderSearchable({ onSearchChange });
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.type(searchField(), 'code');
    await user.click(rowByText('CodeApps'));

    expect(onSearchChange).toHaveBeenLastCalledWith('');
    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(searchField()).toHaveValue('');
    expect(screen.getAllByRole('menuitem')).toHaveLength(4);
  });

  test('renders a controlled query and reports edits', async () => {
    const user = userEvent.setup();
    const ControlledHost = () => {
      const [value, setValue] = useState('prom');
      return (
        <Dropdown
          searchable
          items={searchItems}
          searchValue={value}
          onSearchChange={setValue}
        >
          <button type="button">Open</button>
        </Dropdown>
      );
    };
    render(<ControlledHost />);
    await user.click(screen.getByRole('button', { name: 'Open' }));

    expect(searchField()).toHaveValue('prom');
    expect(screen.getAllByRole('menuitem').map((el) => el.textContent)).toEqual(
      ['Prompt'],
    );
  });

  test('matches with a custom filterItem', async () => {
    const user = userEvent.setup();
    renderSearchable({
      filterItem: (item, query) => item.key.startsWith(query),
    });
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.type(searchField(), 'cu');

    expect(screen.getAllByRole('menuitem').map((el) => el.textContent)).toEqual(
      ['Custom App'],
    );
  });

  test('leaves Home and End to the search field caret', async () => {
    const user = userEvent.setup();
    renderSearchable();
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await waitFor(() => expect(searchField()).toHaveFocus());

    await user.keyboard('{End}');
    expect(searchField()).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Prompt' })).toHaveFocus();
  });

  test('caps the item list at maxVisibleItems rows', async () => {
    const user = userEvent.setup();
    renderSearchable({ maxVisibleItems: 3 });
    await user.click(screen.getByRole('button', { name: 'Open' }));

    const list = screen
      .getByRole('menuitem', { name: 'Prompt' })
      .closest<HTMLElement>('[role="none"]')!;
    // 3 rows of 40px, two 2px gaps and the list's 8px inset.
    expect(list.style.maxHeight).toBe('132px');
  });
});

describe('Dial UI Kit :: Dropdown — trigger semantics', () => {
  test('puts the popup state on a button trigger, not on the wrapper', () => {
    const { container } = render(
      <Dropdown items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    const button = screen.getByRole('button', { name: 'Open' });
    const wrapper = container.querySelector('.dial-kit-dropdown')!;

    expect(button).toHaveAttribute('aria-haspopup', 'menu');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(wrapper).not.toHaveAttribute('aria-expanded');
    expect(wrapper).not.toHaveAttribute('aria-haspopup');

    openByClick();
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveAttribute(
      'aria-controls',
      screen.getByRole('menu').id,
    );
  });

  test('points aria-controls at the overlay only while it is open', () => {
    render(
      <Dropdown items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    const button = screen.getByRole('button', { name: 'Open' });

    expect(button).not.toHaveAttribute('aria-controls');

    openByClick();
    expect(button).toHaveAttribute(
      'aria-controls',
      screen.getByRole('menu').id,
    );
  });

  test('omits aria-controls on a closed trigger that passes undefined', () => {
    render(
      <Dropdown items={items}>
        <button type="button" aria-controls={undefined}>
          Open
        </button>
      </Dropdown>,
    );

    expect(screen.getByRole('button', { name: 'Open' })).not.toHaveAttribute(
      'aria-controls',
    );
  });

  test("keeps the trigger's own popup attributes", () => {
    render(
      <Dropdown items={items}>
        <button type="button" aria-haspopup="listbox">
          Open
        </button>
      </Dropdown>,
    );
    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute(
      'aria-haspopup',
      'listbox',
    );
  });

  test('puts the popup state on the trigger of a controlled dropdown with no trigger types', () => {
    const { container } = render(
      <Dropdown items={items} trigger={[]} open>
        <button type="button">Open</button>
      </Dropdown>,
    );
    const button = screen.getByRole('button', { name: 'Open' });
    const wrapper = container.querySelector('.dial-kit-dropdown')!;

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveAttribute(
      'aria-controls',
      screen.getByRole('menu').id,
    );
    expect(wrapper).not.toHaveAttribute('aria-expanded');
    expect(wrapper).not.toHaveAttribute('aria-controls');
  });

  test('keeps aria-haspopup but not aria-expanded on the wrapper for a text trigger', () => {
    const { container } = render(<Dropdown items={items}>Open</Dropdown>);
    const wrapper = container.querySelector('.dial-kit-dropdown')!;
    expect(wrapper).toHaveAttribute('aria-haspopup', 'menu');
    // A role-less element may not carry aria-expanded (axe aria-allowed-attr).
    expect(wrapper).not.toHaveAttribute('aria-expanded');
  });

  test('keeps the popup state on the wrapper for a context-menu trigger', () => {
    const { container } = render(
      <Dropdown items={items} trigger={[DropdownTrigger.ContextMenu]}>
        <div>Cell</div>
      </Dropdown>,
    );
    const wrapper = container.querySelector('.dial-kit-dropdown')!;
    expect(wrapper).toHaveAttribute('aria-haspopup', 'menu');
    expect(wrapper).not.toHaveAttribute('aria-expanded');
    expect(screen.getByText('Cell')).not.toHaveAttribute('aria-expanded');
  });
});

describe('Dial UI Kit :: Dropdown — overlayRole', () => {
  const panel = () => (
    <div>
      <h2 id="panel-title">Usage limits</h2>
      <button type="button">Details</button>
    </div>
  );

  test('defaults to a menu overlay with a matching trigger', () => {
    render(
      <Dropdown renderOverlay={panel}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    const button = screen.getByRole('button', { name: 'Open' });
    expect(button).toHaveAttribute('aria-haspopup', 'menu');

    openByClick();
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('Dialog puts role="dialog" on the overlay and aria-haspopup="dialog" on the trigger', () => {
    render(
      <Dropdown
        overlayRole={DropdownOverlayRole.Dialog}
        overlayAriaLabelledBy="panel-title"
        renderOverlay={panel}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    const button = screen.getByRole('button', { name: 'Open' });
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');

    openByClick();
    const dialog = screen.getByRole('dialog', { name: 'Usage limits' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveAttribute('aria-controls', dialog.id);
  });

  test('Dialog takes its name from overlayAriaLabel', () => {
    render(
      <Dropdown
        overlayRole={DropdownOverlayRole.Dialog}
        overlayAriaLabel="Limits panel"
        renderOverlay={panel}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    expect(
      screen.getByRole('dialog', { name: 'Limits panel' }),
    ).toBeInTheDocument();
  });

  test('an unnamed Dialog is named by its trigger', () => {
    render(
      <Dropdown overlayRole={DropdownOverlayRole.Dialog} renderOverlay={panel}>
        <button type="button">Show limits</button>
      </Dropdown>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Show limits' }));
    expect(
      screen.getByRole('dialog', { name: 'Show limits' }),
    ).toBeInTheDocument();
  });

  test('overlayAriaLabel overrides the trigger name of a menu', () => {
    render(
      <Dropdown overlayAriaLabel="Row actions" items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    expect(
      screen.getByRole('menu', { name: 'Row actions' }),
    ).toBeInTheDocument();
  });

  test('None leaves the overlay role-less and the trigger a disclosure', () => {
    render(
      <Dropdown
        overlayRole={DropdownOverlayRole.None}
        overlayAriaLabel="ignored"
        renderOverlay={() => (
          <section aria-label="Announcements">
            <a href="#news">News</a>
          </section>
        )}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    const button = screen.getByRole('button', { name: 'Open' });
    expect(button).not.toHaveAttribute('aria-haspopup');
    expect(button).toHaveAttribute('aria-expanded', 'false');

    openByClick();
    const region = screen.getByRole('region', { name: 'Announcements' });
    const wrapper = region.parentElement!;
    expect(wrapper).not.toHaveAttribute('role');
    expect(wrapper).not.toHaveAttribute('aria-label');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveAttribute('aria-controls', wrapper.id);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('the items list stays a menu whatever overlayRole says', () => {
    render(
      <Dropdown overlayRole={DropdownOverlayRole.Dialog} items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute(
      'aria-haspopup',
      'menu',
    );
    openByClick();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  test('a menu overlay walks its options with the arrow keys', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown
        renderOverlay={() => (
          <div role="none">
            <div role="menuitem" tabIndex={-1}>
              One
            </div>
            <div role="menuitem" tabIndex={-1}>
              Two
            </div>
          </div>
        )}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    // No tabbable option, so the overlay itself takes the initial focus.
    await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveFocus();
  });

  test.each([DropdownOverlayRole.Dialog, DropdownOverlayRole.None])(
    '%s does not take over the arrow keys of its content',
    async (overlayRole) => {
      const user = userEvent.setup();
      render(
        <Dropdown
          overlayRole={overlayRole}
          renderOverlay={() => (
            <div role="listbox" aria-label="Choices">
              <div role="option" aria-selected="false" tabIndex={0}>
                One
              </div>
              <div role="option" aria-selected="false" tabIndex={-1}>
                Two
              </div>
            </div>
          )}
        >
          <button type="button">Open</button>
        </Dropdown>,
      );
      openByClick();
      const one = await screen.findByRole('option', { name: 'One' });
      await waitFor(() => expect(one).toHaveFocus());
      await user.keyboard('{ArrowDown}');
      expect(one).toHaveFocus();
    },
  );

  test('initialFocus still targets the given element in a dialog', async () => {
    const Harness = () => {
      const ref = useRef<HTMLButtonElement>(null);
      return (
        <Dropdown
          overlayRole={DropdownOverlayRole.Dialog}
          overlayAriaLabel="Panel"
          initialFocus={ref}
          renderOverlay={() => (
            <div>
              <button type="button">First</button>
              <button type="button" ref={ref}>
                Second
              </button>
            </div>
          )}
        >
          <button type="button">Open</button>
        </Dropdown>
      );
    };
    render(<Harness />);
    openByClick();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Second' })).toHaveFocus(),
    );
  });
});

describe('Dial UI Kit :: Dropdown — focus return', () => {
  /* jsdom ignores `focus()` options, so Floating UI concludes `preventScroll`
     is unsupported and skips returning focus after an outside press. Reading
     the option makes jsdom behave like a browser that supports it. */
  const emulatePreventScrollSupport = () => {
    const original = HTMLElement.prototype.focus;
    return vi
      .spyOn(HTMLElement.prototype, 'focus')
      .mockImplementation(function (this: HTMLElement, options) {
        void options?.preventScroll;
        original.call(this, options);
      });
  };

  const openMenuByClick = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveFocus(),
    );
  };

  test('Escape closes a menu and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    await openMenuByClick(user);

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus(),
    );
  });

  test.each([DropdownOverlayRole.Dialog, DropdownOverlayRole.None])(
    'Escape returns focus from a controlled %s overlay to the trigger',
    async (overlayRole) => {
      const user = userEvent.setup();
      const Harness = () => {
        const [open, setOpen] = useState(false);
        return (
          <Dropdown
            open={open}
            onOpenChange={setOpen}
            overlayRole={overlayRole}
            renderOverlay={() => (
              <section aria-label="Announcements" tabIndex={0}>
                <a href="#news">News</a>
              </section>
            )}
          >
            <button type="button">Open</button>
          </Dropdown>
        );
      };
      render(<Harness />);
      await user.click(screen.getByRole('button', { name: 'Open' }));
      await waitFor(() =>
        expect(
          screen.getByRole('region', { name: 'Announcements' }),
        ).toHaveFocus(),
      );

      await user.keyboard('{Escape}');

      expect(screen.queryByRole('region')).not.toBeInTheDocument();
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus(),
      );
    },
  );

  test('choosing an item returns focus to the trigger', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown items={items}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    await openMenuByClick(user);

    await user.keyboard('{Enter}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus(),
    );
  });

  test('the close button returns focus to the trigger', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown
        closable
        overlayRole={DropdownOverlayRole.Dialog}
        renderOverlay={() => <p>Panel</p>}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    await user.click(screen.getByRole('button', { name: 'Open' }));

    await user.click(
      await screen.findByRole('button', { name: 'Close dropdown' }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus(),
    );
  });

  test('returnFocus={false} leaves focus off the trigger after Escape', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown items={items} returnFocus={false}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    await openMenuByClick(user);

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.getByRole('button', { name: 'Open' })).not.toHaveFocus();
  });

  test('an outside press on another control leaves focus on that control', async () => {
    const focusSpy = emulatePreventScrollSupport();
    const user = userEvent.setup();
    render(
      <div>
        <input aria-label="Elsewhere" />
        <Dropdown items={items}>
          <button type="button">Open</button>
        </Dropdown>
      </div>,
    );
    await openMenuByClick(user);
    const input = screen.getByLabelText('Elsewhere');

    /* A browser runs microtasks between `pointerdown` (which dismisses the
       menu) and `mousedown` (whose default action focuses the input);
       user-event dispatches both in one stack, so the sequence is spelled
       out here in browser order. */
    fireEvent.pointerDown(input);
    await new Promise((resolve) => setTimeout(resolve, 0));
    fireEvent.mouseDown(input);
    input.focus();
    fireEvent.pointerUp(input);
    fireEvent.mouseUp(input);
    fireEvent.click(input);

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(input).toHaveFocus();
    focusSpy.mockRestore();
  });

  test('an item that moves focus elsewhere keeps it there', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <input aria-label="Rename field" />
        <Dropdown
          items={[
            {
              key: 'rename',
              label: 'Rename',
              onClick: () => screen.getByLabelText('Rename field').focus(),
            },
          ]}
        >
          <button type="button">Open</button>
        </Dropdown>
      </div>,
    );
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.getByLabelText('Rename field')).toHaveFocus();
  });
});

describe('Dial UI Kit :: Dropdown — Tab order without focus guards', () => {
  /* Floating UI drops its guards only where `inert` is supported, which every
     target browser does and jsdom does not. */
  beforeAll(() => {
    Object.defineProperty(HTMLElement.prototype, 'inert', {
      configurable: true,
      writable: true,
      value: false,
    });
  });
  afterAll(() => {
    delete (HTMLElement.prototype as { inert?: boolean }).inert;
  });

  const renderBetween = (overlay?: () => ReactNode) =>
    render(
      <>
        <button type="button">Before</button>
        <Dropdown
          items={overlay ? undefined : items}
          renderOverlay={overlay}
          overlayRole={overlay ? DropdownOverlayRole.Dialog : undefined}
        >
          <button type="button">Open</button>
        </Dropdown>
        <button type="button">After</button>
      </>,
    );

  test('renders no aria-hidden focus guard and no named role="none" list', async () => {
    const user = userEvent.setup();
    renderBetween();
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await screen.findByRole('menu');

    expect(
      document.querySelectorAll('[data-floating-ui-focus-guard]'),
    ).toHaveLength(0);
    const list = screen
      .getByRole('menuitem', { name: 'Profile' })
      .closest<HTMLElement>('[role="none"]')!;
    expect(list).not.toHaveAttribute('aria-label');
  });

  test('Tab closes a menu and moves focus past the trigger', async () => {
    const user = userEvent.setup();
    renderBetween();
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveFocus(),
    );

    await user.tab();

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus(),
    );
  });

  test('Shift+Tab closes a menu and moves focus before the trigger', async () => {
    const user = userEvent.setup();
    renderBetween();
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveFocus(),
    );

    await user.tab({ shift: true });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus(),
    );
  });

  test('a dialog keeps Tab inside until its last control, then leaves after the trigger', async () => {
    const user = userEvent.setup();
    renderBetween(() => (
      <>
        <button type="button">First</button>
        <button type="button">Last</button>
      </>
    ));
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'First' })).toHaveFocus(),
    );

    await user.tab();
    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus();
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.tab();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus(),
    );
  });
});

describe('Dial UI Kit :: Dropdown — nested in another Dropdown trigger', () => {
  test('a row menu inside a context-menu Dropdown is not a menuitem', () => {
    const { container } = render(
      <div role="tree" aria-label="Folders">
        <Dropdown items={items} trigger={[DropdownTrigger.ContextMenu]}>
          <div role="treeitem" aria-selected={false} tabIndex={0}>
            Row
            <Dropdown items={items} className="row-menu">
              <button type="button">Row actions</button>
            </Dropdown>
          </div>
        </Dropdown>
      </div>,
    );

    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
    expect(container.querySelector('.row-menu')).not.toHaveAttribute('role');
    expect(screen.getByRole('button', { name: 'Row actions' })).toHaveAttribute(
      'aria-haspopup',
      'menu',
    );
  });
});

describe('Dial UI Kit :: Dropdown — link rows and descriptions', () => {
  test('renders an href item as a link that fires onClick and closes the menu', async () => {
    const user = userEvent.setup();
    // jsdom cannot navigate; the test only needs the click to arrive.
    const onDocs = vi.fn(({ domEvent }: { domEvent: MouseEvent }) =>
      domEvent.preventDefault(),
    );
    const onItemClick = vi.fn();
    render(
      <Dropdown
        onItemClick={onItemClick}
        items={[
          {
            key: 'docs',
            label: 'Documentation',
            href: 'https://docs.example.com',
            target: '_blank',
            onClick: onDocs,
          },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    const row = screen.getByRole('menuitem', { name: 'Documentation' });
    expect(row.tagName).toBe('A');
    expect(row).toHaveAttribute('href', 'https://docs.example.com');
    expect(row).toHaveAttribute('target', '_blank');
    expect(row).toHaveAttribute('rel', 'noopener noreferrer');

    await user.click(row);

    expect(onDocs).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'docs' }),
    );
    expect(onItemClick).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'docs' }),
    );
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('renders an href child of a submenu as a link', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown
        items={[
          {
            key: 'apps',
            label: 'Apps',
            children: [
              { key: 'chat', label: 'Chat', href: 'https://chat.example.com' },
            ],
          },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();
    await user.hover(screen.getByRole('menuitem', { name: 'Apps' }));

    const child = await screen.findByRole('menuitem', { name: 'Chat' });
    expect(child.tagName).toBe('A');
    expect(child).toHaveAttribute('href', 'https://chat.example.com');
  });

  test('shows an item description on a leaf row and on a submenu row', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown
        items={[
          { key: 'copy', label: 'Copy', description: 'Ctrl+C' },
          {
            key: 'theme',
            label: 'Appearance',
            description: 'Light',
            children: [
              { key: 'light', label: 'Light', description: 'Default' },
            ],
          },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    openByClick();

    expect(screen.getByRole('menuitem', { name: /Copy/ })).toHaveTextContent(
      'CopyCtrl+C',
    );
    const theme = screen.getByRole('menuitem', { name: /Appearance/ });
    expect(theme).toHaveTextContent('AppearanceLight');

    await user.hover(theme);

    expect(
      await screen.findByRole('menuitem', { name: /Default/ }),
    ).toHaveTextContent('LightDefault');
  });
});
