import { IconBook, IconRefresh } from '@tabler/icons-react';
import { createRef } from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { DIAL_KIT_CLASS } from '@/constants/public-class-names';

import { UserMenu, type UserMenuSection } from './UserMenu';

const NAME = 'Ada Lovelace';
const EMAIL = 'ada@example.com';

const sections: UserMenuSection[] = [
  {
    id: 'products',
    items: [
      {
        id: 'chat',
        label: 'DIAL Chat',
        href: 'https://chat.example.com',
        iconSrc: '/chat.svg',
      },
      {
        id: 'garden',
        label: 'Model Garden',
        href: 'https://garden.example.com',
      },
    ],
  },
  { id: 'empty', items: [] },
  {
    id: 'help',
    items: [
      {
        id: 'docs',
        label: 'Documentation',
        href: 'https://docs.example.com',
        target: '_blank',
        icon: <IconBook aria-hidden="true" />,
      },
    ],
  },
];

const themes = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];

/** The rows and dividers of the open menu, in order; a divider reads `---`. */
const readRows = (menu: HTMLElement) =>
  Array.from(
    menu.querySelectorAll('[role^="menuitem"], [role="separator"]'),
  ).map((row) =>
    row.getAttribute('role') === 'separator' ? '---' : row.textContent,
  );

describe('Dial UI Kit :: UserMenu', () => {
  test('names the trigger by the visible name and reports the menu state', async () => {
    const user = userEvent.setup();
    render(<UserMenu name={NAME} />);

    const trigger = screen.getByRole('button', { name: NAME });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveClass(DIAL_KIT_CLASS.userMenu);

    await user.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  test('names a compact trigger by the name, or by triggerAriaLabel', () => {
    const { rerender } = render(<UserMenu name={NAME} compact />);

    expect(screen.getByRole('button', { name: NAME })).toBeInTheDocument();
    expect(screen.queryByText(NAME)).not.toBeInTheDocument();

    rerender(
      <UserMenu
        name={NAME}
        compact
        triggerAriaLabel={`Account menu, ${NAME}`}
      />,
    );

    expect(
      screen.getByRole('button', { name: `Account menu, ${NAME}` }),
    ).toBeInTheDocument();
  });

  test('heads the menu with the identity and names the menu by it', async () => {
    const user = userEvent.setup();
    render(<UserMenu name={NAME} email={EMAIL} />);

    await user.click(screen.getByRole('button', { name: NAME }));

    const menu = screen.getByRole('menu', { name: `${NAME} ${EMAIL}` });
    expect(within(menu).getByText(EMAIL)).toBeInTheDocument();
    expect(menu).toHaveClass(DIAL_KIT_CLASS.userMenuPanel);
  });

  test('names the menu by the name alone without an email', async () => {
    const user = userEvent.setup();
    render(<UserMenu name={NAME} />);

    await user.click(screen.getByRole('button', { name: NAME }));

    expect(screen.getByRole('menu', { name: NAME })).toBeInTheDocument();
  });

  test('divides the non-empty sections and the account rows, skipping empty ones', async () => {
    const user = userEvent.setup();
    render(
      <UserMenu
        name={NAME}
        sections={sections}
        appearance={{ options: themes, selectedId: 'light', onSelect: vi.fn() }}
        onLogout={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: NAME }));

    expect(readRows(screen.getByRole('menu'))).toEqual([
      'DIAL Chat',
      'Model Garden',
      '---',
      'Documentation',
      '---',
      'AppearanceLight',
      'Log out',
    ]);
  });

  test('leaves no divider behind when only empty sections are given', async () => {
    const user = userEvent.setup();
    render(
      <UserMenu
        name={NAME}
        sections={[{ id: 'products', items: [] }]}
        onLogout={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: NAME }));

    expect(readRows(screen.getByRole('menu'))).toEqual(['Log out']);
  });

  test('renders an href row as a link, severing the opener of a new tab', async () => {
    const user = userEvent.setup();
    render(<UserMenu name={NAME} sections={sections} />);

    await user.click(screen.getByRole('button', { name: NAME }));

    const docs = screen.getByRole('menuitem', { name: 'Documentation' });
    expect(docs.tagName).toBe('A');
    expect(docs).toHaveAttribute('href', 'https://docs.example.com');
    expect(docs).toHaveAttribute('target', '_blank');
    expect(docs).toHaveAttribute('rel', 'noopener noreferrer');

    const chat = screen.getByRole('menuitem', { name: 'DIAL Chat' });
    expect(chat).toHaveAttribute('href', 'https://chat.example.com');
    expect(chat).not.toHaveAttribute('target');
    expect(chat).not.toHaveAttribute('rel');
  });

  test('moves between link rows with the arrow keys', async () => {
    const user = userEvent.setup();
    render(<UserMenu name={NAME} sections={sections} />);

    screen.getByRole('button', { name: NAME }).focus();
    await user.keyboard('{Enter}');

    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'DIAL Chat' })).toHaveFocus(),
    );

    await user.keyboard('{ArrowDown}');

    expect(
      screen.getByRole('menuitem', { name: 'Model Garden' }),
    ).toHaveFocus();
  });

  test('runs an action row and closes the menu', async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();
    render(
      <UserMenu
        name={NAME}
        sections={[
          {
            id: 'app',
            items: [
              {
                id: 'tour',
                label: 'Reset tour progress',
                icon: <IconRefresh aria-hidden="true" />,
                onClick: onReset,
              },
            ],
          },
        ]}
      />,
    );

    await user.click(screen.getByRole('button', { name: NAME }));
    const row = screen.getByRole('menuitem', { name: 'Reset tour progress' });
    expect(row.tagName).toBe('BUTTON');

    await user.click(row);

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('hides the Appearance row with fewer than two options', async () => {
    const user = userEvent.setup();
    render(
      <UserMenu
        name={NAME}
        appearance={{
          options: [themes[0]],
          selectedId: 'light',
          onSelect: vi.fn(),
        }}
        onLogout={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: NAME }));

    expect(readRows(screen.getByRole('menu'))).toEqual(['Log out']);
  });

  test('names the current appearance on its row and checks it in the submenu', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <UserMenu
        name={NAME}
        appearance={{
          options: themes,
          selectedId: 'light',
          onSelect,
          label: 'Darstellung',
        }}
      />,
    );

    await user.click(screen.getByRole('button', { name: NAME }));
    const row = screen.getByRole('menuitem', { name: /Darstellung\s*Light/ });
    expect(row).toHaveAttribute('aria-haspopup', 'menu');

    await user.hover(row);

    expect(
      await screen.findByRole('menuitemradio', { name: 'Light' }),
    ).toHaveAttribute('aria-checked', 'true');
    const dark = screen.getByRole('menuitemradio', { name: 'Dark' });
    expect(dark).toHaveAttribute('aria-checked', 'false');

    await user.click(dark);

    expect(onSelect).toHaveBeenCalledWith('dark');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('calls onLogout from a translated Log out row, and hides the row without it', async () => {
    const user = userEvent.setup();
    const onLogout = vi.fn();
    const { rerender } = render(
      <UserMenu name={NAME} onLogout={onLogout} logoutLabel="Abmelden" />,
    );

    await user.click(screen.getByRole('button', { name: NAME }));
    await user.click(screen.getByRole('menuitem', { name: 'Abmelden' }));

    expect(onLogout).toHaveBeenCalledTimes(1);

    rerender(<UserMenu name={NAME} />);
    await user.click(screen.getByRole('button', { name: NAME }));

    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
  });

  test('keeps the slot of a product logo that fails to load', async () => {
    const user = userEvent.setup();
    render(<UserMenu name={NAME} sections={sections} />);

    await user.click(screen.getByRole('button', { name: NAME }));
    const chat = screen.getByRole('menuitem', { name: 'DIAL Chat' });
    const logo = chat.querySelector('img');
    expect(logo).toHaveAttribute('src', '/chat.svg');
    expect(logo).toHaveAttribute('alt', '');

    fireEvent.error(logo!);

    expect(chat.querySelector('img')).not.toBeInTheDocument();
    expect(chat.querySelector('span.size-5')).toBeInTheDocument();
  });

  test('hands the trigger button to triggerRef', () => {
    const ref = createRef<HTMLButtonElement>();
    render(<UserMenu name={NAME} triggerRef={ref} />);

    expect(ref.current).toBe(screen.getByRole('button', { name: NAME }));
  });
});
