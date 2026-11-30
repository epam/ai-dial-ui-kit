import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ElementSize } from '@/types/size';
import { Select, type SelectProps } from './Select';
import { MenuItemMark } from '@/types/menu-item';

const baseOptions = [
  { value: 'opt-1', label: 'Option 1' },
  { value: 'opt-2', label: 'Option 2' },
  { value: 'opt-3', label: 'Option 3' },
  { value: 'opt-4', label: 'Option 4' },
  { value: 'opt-5', label: 'Option 5' },
  { value: 'opt-6', label: 'Option 6' },
  { value: 'opt-7', label: 'Option 7' },
  { value: 'opt-8', label: 'Option 8' },
  { value: 'disabled', label: 'Disabled option', disabled: true },
];

const renderSelect = (props: Partial<SelectProps> = {}) => {
  const defaultProps: SelectProps = {
    options: baseOptions,
    placeholder: 'Select...',
    ariaLabel: 'Operator',
  };
  return render(<Select {...defaultProps} {...props} />);
};

const getField = () => screen.getByRole('combobox', { name: /operator/i });

const openSelect = () => {
  fireEvent.click(getField());
};

describe('Dial UI Kit :: Select', () => {
  test('renders placeholder and toggles aria-expanded on open/close', () => {
    renderSelect();

    const field = getField();
    expect(field).toHaveAttribute('aria-expanded', 'false');
    expect(field).toHaveAttribute('placeholder', 'Select...');
    expect(field).toHaveAttribute('readonly');

    openSelect();
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(field).toHaveAttribute('aria-expanded', 'true');
    expect(field).toHaveAttribute(
      'aria-controls',
      screen.getByRole('listbox').id,
    );

    fireEvent.click(screen.getByRole('option', { name: 'Option 1' }));
    expect(field).toHaveAttribute('aria-expanded', 'false');

    // The label is drawn in the content slot. The input stays empty so focus
    // cannot scroll a long value to its tail.
    expect(field).toHaveValue('');
    expect(field).not.toHaveAttribute('placeholder');
    expect(field.parentElement).toHaveTextContent('Option 1');
    expect(field).toHaveAccessibleName('Operator, Option 1');
  });

  test('renders the field through the 2.0 Input', () => {
    renderSelect({ size: ElementSize.Small, invalid: true });

    const wrapper = screen.getByLabelText('input-container');
    expect(wrapper).toHaveClass('dial-kit-input', 'dial-kit-input-small');
    expect(wrapper).toHaveClass('dial-kit-input-error');
    expect(getField()).toHaveAttribute('aria-haspopup', 'listbox');
  });

  test('holds the option list to the field width, and lets listClassName win', () => {
    const { rerender } = renderSelect();

    openSelect();
    // The list is the dropdown's floating element — the listbox's parent.
    const list = screen.getByRole('listbox').parentElement!;
    expect(list).toHaveClass('!max-w-[var(--reference-width)]');

    rerender(
      <Select
        options={baseOptions}
        ariaLabel="Operator"
        open
        listClassName="!max-w-[500px]"
      />,
    );
    const widened = screen.getByRole('listbox').parentElement!;
    expect(widened).toHaveClass('!max-w-[500px]');
    expect(widened).not.toHaveClass('!max-w-[var(--reference-width)]');
  });

  test('opens on ArrowDown and Enter', () => {
    renderSelect();
    const field = getField();

    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    fireEvent.keyDown(field, { key: 'Enter' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    fireEvent.keyDown(field, { key: 'Enter' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  test('fires onChange in single mode and closes afterwards', () => {
    const onChange = vi.fn();
    renderSelect({ onChange });

    openSelect();
    fireEvent.click(screen.getByRole('option', { name: 'Option 2' }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('opt-2');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  test('respects defaultValue in uncontrolled single mode', () => {
    renderSelect({ defaultValue: 'opt-1' });
    const field = getField();
    expect(field).toHaveValue('');
    expect(field.parentElement).toHaveTextContent('Option 1');
    expect(screen.getByText('Option 1')).toHaveClass('truncate', 'text-start');
    expect(field).toHaveAccessibleName('Operator, Option 1');
  });

  test('prefixes the selected value when prefix is given', () => {
    renderSelect({ defaultValue: 'opt-1', prefix: 'Filter:' });
    const field = getField();
    expect(field).toHaveValue('');
    expect(field.parentElement).toHaveTextContent('Filter: Option 1');
    expect(field).toHaveAccessibleName('Operator, Filter: Option 1');
  });

  test('tints the selected option, which is how a select list marks it', () => {
    renderSelect({ defaultValue: 'opt-1' });

    openSelect();

    const selected = screen.getByRole('option', { name: 'Option 1' });
    expect(selected).toHaveAttribute('aria-selected', 'true');
    expect(selected).toHaveClass('bg-control-accent-alpha');
    // A menu marks its rows with a check; a select list does not.
    expect(
      selected.querySelector('.tabler-icon-check'),
    ).not.toBeInTheDocument();

    expect(screen.getByRole('option', { name: 'Option 2' })).not.toHaveClass(
      'bg-control-accent-alpha',
    );
  });

  test('marks the selected option with a check when asked to', () => {
    renderSelect({
      defaultValue: 'opt-1',
      selectedOptionMark: MenuItemMark.Check,
    });

    openSelect();

    const selected = screen.getByRole('option', { name: 'Option 1' });
    // The icon is decorative, so it is queried structurally rather than by role.
    expect(selected.querySelector('.tabler-icon-check')).toBeInTheDocument();
    expect(selected).not.toHaveClass('bg-control-accent-alpha');

    expect(
      screen
        .getByRole('option', { name: 'Option 2' })
        .querySelector('.tabler-icon-check'),
    ).not.toBeInTheDocument();
  });

  test('disabled option is not selectable in single mode', () => {
    const onChange = vi.fn();
    renderSelect({ onChange });

    openSelect();
    const disabledOpt = screen.getByRole('option', { name: 'Disabled option' });
    expect(disabledOpt).toHaveAttribute('aria-disabled', 'true');

    fireEvent.click(disabledOpt);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  describe('label, caption and error', () => {
    test('labels the field through the Label component', () => {
      renderSelect({
        id: 'operator',
        ariaLabel: undefined,
        labelProps: { label: 'Operator' },
      });

      expect(
        screen.getByRole('combobox', { name: 'Operator' }),
      ).toBeInTheDocument();
      expect(screen.getByText('Operator').closest('label')).toHaveAttribute(
        'for',
        'operator',
      );
    });

    test('shows the caption, and replaces it with the error', () => {
      const { rerender } = renderSelect({ caption: 'Helper text' });
      expect(screen.getByText('Helper text')).toBeInTheDocument();

      rerender(
        <Select
          options={baseOptions}
          ariaLabel="Operator"
          caption="Helper text"
          error="Required"
        />,
      );
      expect(screen.getByText('Required')).toBeInTheDocument();
      expect(screen.queryByText('Helper text')).not.toBeInTheDocument();
    });
  });

  describe('multiple mode', () => {
    test('selectAll toggles all filtered and shows indeterminate when partially selected', () => {
      renderSelect({ multiple: true, selectAll: true });

      openSelect();

      const selectAll = screen.getByRole('checkbox', { name: /select all/i });
      expect(selectAll).toHaveAttribute('aria-checked', 'false');

      fireEvent.click(selectAll);
      expect(selectAll).toHaveAttribute('aria-checked', 'true');

      const cb1 = screen.getByRole('option', { name: 'Option 1' });
      fireEvent.click(cb1);
      expect(selectAll).toHaveAttribute('aria-checked', 'mixed');
    });

    test('selectAll is a whole row, like the options, not a checkbox inside one', () => {
      // A nested `Checkbox` only took clicks on its box and its text, leaving
      // the rest of the hover-tinted 40px row inert (issue #769). jsdom has no
      // layout, so assert the structure: the named control *is* the row.
      renderSelect({ multiple: true, selectAll: true });

      openSelect();

      const selectAll = screen.getByRole('checkbox', { name: /select all/i });
      expect(selectAll.tagName).toBe('BUTTON');
      expect(selectAll).toHaveClass('w-full', 'h-[40px]');
      expect(selectAll.querySelector('input')).not.toBeInTheDocument();
    });

    test('selectAll draws a dash while partial and a check once all are chosen', () => {
      renderSelect({ multiple: true, selectAll: true });

      openSelect();

      const selectAll = screen.getByRole('checkbox', { name: /select all/i });

      fireEvent.click(screen.getByRole('option', { name: 'Option 1' }));
      expect(selectAll.querySelector('.tabler-icon-minus')).toBeInTheDocument();

      fireEvent.click(selectAll);
      expect(
        selectAll.querySelector('.tabler-icon-minus'),
      ).not.toBeInTheDocument();
      expect(selectAll.querySelector('.tabler-icon-check')).toBeInTheDocument();

      fireEvent.click(selectAll);
      expect(selectAll).toHaveAttribute('aria-checked', 'false');
      expect(screen.getByRole('option', { name: 'Option 1' })).toHaveAttribute(
        'aria-selected',
        'false',
      );
    });

    describe('collapseTagOverflow', () => {
      const selected = ['opt-1', 'opt-2', 'opt-3'];

      beforeEach(() => {
        vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(
          300,
        );
        vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(
          100,
        );
      });

      afterEach(() => vi.restoreAllMocks());

      test('wraps every tag by default', () => {
        renderSelect({ multiple: true, defaultValue: selected });

        expect(screen.getAllByRole('button', { name: /^Remove/ })).toHaveLength(
          3,
        );
        expect(
          screen.queryByRole('button', { name: /more selected/ }),
        ).not.toBeInTheDocument();
      });

      test('collapses the tags that do not fit into a +N counter', () => {
        renderSelect({
          multiple: true,
          defaultValue: selected,
          collapseTagOverflow: true,
        });

        expect(screen.getAllByRole('button', { name: /^Remove/ })).toHaveLength(
          1,
        );
        expect(
          screen.getByRole('button', {
            name: '2 more selected: Option 2, Option 3',
          }),
        ).toBeInTheDocument();
      });

      test('leaves the tags to customMultiSelectTagsRenderer', () => {
        renderSelect({
          multiple: true,
          defaultValue: selected,
          collapseTagOverflow: true,
          customMultiSelectTagsRenderer: () => <span>custom tags</span>,
        });

        expect(screen.getByText('custom tags')).toBeInTheDocument();
        expect(
          screen.queryByRole('button', { name: /more selected/ }),
        ).not.toBeInTheDocument();
      });
    });

    test('an option row is one control, selected through aria-selected', () => {
      renderSelect({ multiple: true, defaultValue: ['opt-1'] });

      openSelect();

      // The box is decorative, so the row has a single state to announce
      // rather than an option's `aria-selected` and a checkbox's `aria-checked`.
      expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'Option 1' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(screen.getByRole('option', { name: 'Option 2' })).toHaveAttribute(
        'aria-selected',
        'false',
      );
    });

    test('tints the selected row and leaves the others untinted', () => {
      renderSelect({ multiple: true, defaultValue: ['opt-1'] });

      openSelect();

      expect(screen.getByRole('option', { name: 'Option 1' })).toHaveClass(
        'bg-control-accent-alpha',
      );
      expect(screen.getByRole('option', { name: 'Option 2' })).not.toHaveClass(
        'bg-control-accent-alpha',
      );
    });

    test('toggles an option from anywhere on its row', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderSelect({ multiple: true, onChange });

      openSelect();
      await user.click(screen.getByRole('option', { name: 'Option 2' }));

      expect(onChange).toHaveBeenCalledWith(['opt-2']);
    });

    test('toggles an option with Enter and with Space', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderSelect({ multiple: true, onChange });

      openSelect();
      const option = screen.getByRole('option', { name: 'Option 2' });
      option.focus();

      await user.keyboard('{Enter}');
      expect(onChange).toHaveBeenLastCalledWith(['opt-2']);

      await user.keyboard(' ');
      expect(onChange).toHaveBeenCalledTimes(2);
    });

    test('leaves a disabled option unselectable and untinted on hover', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderSelect({ multiple: true, onChange });

      openSelect();
      const option = screen.getByRole('option', { name: 'Disabled option' });

      await user.click(option);

      expect(onChange).not.toHaveBeenCalled();
      expect(option).toHaveAttribute('aria-disabled', 'true');
      expect(option).toHaveClass('cursor-not-allowed', 'hover:bg-transparent');
    });

    test('a11y: listbox has aria-multiselectable', () => {
      renderSelect({ multiple: true });
      openSelect();
      expect(screen.getByRole('listbox')).toHaveAttribute(
        'aria-multiselectable',
        'true',
      );
    });

    test('renders the selection as tags and folds it into the accessible name', () => {
      renderSelect({ multiple: true, defaultValue: ['opt-1', 'opt-2'] });

      // The tags live in the field's content slot, so the input itself is empty
      // and the selection has to be announced through the name.
      const field = screen.getByRole('combobox', {
        name: 'Operator, Option 1, Option 2',
      });
      expect(field).toHaveValue('');
      expect(screen.getByText('Option 1')).toBeInTheDocument();
      expect(screen.getByText('Option 2')).toBeInTheDocument();
    });

    test('removing a tag deselects it without opening the overlay', () => {
      const onChange = vi.fn();
      renderSelect({
        multiple: true,
        defaultValue: ['opt-1', 'opt-2'],
        onChange,
      });

      // The 2.0 `Tag` names its own remove button after the tag it removes, so
      // the target can be addressed instead of taken by position.
      fireEvent.click(screen.getByRole('button', { name: 'Remove Option 1' }));

      expect(onChange).toHaveBeenCalledWith(['opt-2']);
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('searchable', () => {
    test('filters options by label', () => {
      renderSelect({ searchable: true });

      openSelect();
      const search = screen.getByRole('textbox', { name: 'Search options' });
      fireEvent.change(search, { target: { value: 'Option 2' } });

      expect(
        screen.getByRole('option', { name: 'Option 2' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('option', { name: 'Option 1' }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('option', { name: 'Disabled option' }),
      ).not.toBeInTheDocument();
    });

    test('searchSize Small applies the compact Input sizing', () => {
      renderSelect({ searchable: true, searchSize: ElementSize.Small });

      openSelect();
      const search = screen.getByRole('textbox', { name: 'Search options' });

      expect(search.closest('.dial-kit-input-small')).toBeInTheDocument();
    });

    test('reports the query, and resets it when the overlay closes', () => {
      const onSearchQueryChange = vi.fn();
      renderSelect({ searchable: true, onSearchQueryChange });

      openSelect();
      fireEvent.change(
        screen.getByRole('textbox', { name: 'Search options' }),
        { target: { value: 'Option 2' } },
      );
      expect(onSearchQueryChange).toHaveBeenLastCalledWith('Option 2');

      openSelect();
      expect(onSearchQueryChange).toHaveBeenLastCalledWith('');
    });

    test('keeps the search row when the option list shrinks below the threshold', () => {
      const { rerender } = renderSelect({ searchable: true, open: true });

      fireEvent.change(
        screen.getByRole('textbox', { name: 'Search options' }),
        { target: { value: 'Option 2' } },
      );

      // A consumer fetching options for the query swaps in a short list — the
      // search row must survive it instead of vanishing under the cursor.
      rerender(
        <Select
          options={[{ value: 'opt-2', label: 'Option 2' }]}
          ariaLabel="Operator"
          searchable
          open
        />,
      );

      expect(
        screen.getByRole('textbox', { name: 'Search options' }),
      ).toBeInTheDocument();
    });

    test('empty state is shown when nothing matches', () => {
      renderSelect({ searchable: true, emptyStateTitle: 'Nothing here' });

      openSelect();
      fireEvent.change(
        screen.getByRole('textbox', { name: 'Search options' }),
        {
          target: { value: 'zzz' },
        },
      );

      expect(screen.getByRole('status')).toHaveTextContent('Nothing here');
    });

    test('shows the filtered copy when the search leaves no options', () => {
      renderSelect({
        searchable: true,
        emptyStateTitle: 'No fruits yet',
        filteredEmptyStateTitle: 'No fruits found',
        filteredEmptyStateDescription: 'Try a different search term.',
      });

      openSelect();
      fireEvent.change(
        screen.getByRole('textbox', { name: 'Search options' }),
        { target: { value: 'zzz' } },
      );

      const emptyState = screen.getByRole('status');

      expect(emptyState).toHaveTextContent('No fruits found');
      expect(emptyState).toHaveTextContent('Try a different search term.');
      expect(screen.queryByText('No fruits yet')).not.toBeInTheDocument();
    });
  });

  test('closable overlay shows button and calls onClose', () => {
    const onClose = vi.fn();
    renderSelect({ closable: true, onClose });

    openSelect();
    const closeBtn = screen.getByRole('button', { name: 'Close select' });
    fireEvent.click(closeBtn);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  describe('rich single value', () => {
    test('a labelNode is rendered in the content slot and named on the field', () => {
      renderSelect({
        options: [
          {
            value: 'dotted',
            label: 'someValue.withOption',
            labelNode: <span>someValue.withOption</span>,
          },
        ],
        defaultValue: 'dotted',
      });

      // The input cannot hold the node, so it stays empty and the value is
      // announced through the accessible name instead.
      const field = screen.getByRole('combobox', {
        name: 'Operator, someValue.withOption',
      });
      expect(field).toHaveValue('');
      expect(screen.getByText('someValue.withOption')).toBeInTheDocument();
    });

    test('an option description is rendered next to the value', () => {
      renderSelect({
        options: [
          { value: 'opt-1', label: 'Option 1', description: 'The first one' },
        ],
        defaultValue: 'opt-1',
      });

      expect(screen.getByText('The first one')).toBeInTheDocument();
      expect(
        screen.getByRole('combobox', { name: 'Operator, Option 1' }),
      ).toHaveValue('');
    });

    test('a long label is clipped in the content slot and named in full', () => {
      render(
        <div className="w-[120px]">
          <Select
            ariaLabel="Operator"
            value="long"
            options={[{ value: 'long', label: 'Test case name' }]}
          />
        </div>,
      );

      const field = screen.getByRole('combobox', {
        name: 'Operator, Test case name',
      });
      expect(field).toHaveValue('');
      expect(field).toHaveClass('w-0', 'min-w-0', 'flex-none', 'p-0');
      expect(screen.getByText('Test case name')).toHaveClass(
        'truncate',
        'text-start',
      );
    });

    test('a custom selected value is shown when no option matches', () => {
      renderSelect({
        value: 'missing',
        customSelectedValue: 'Custom Selected Value',
      });

      const field = screen.getByRole('combobox', {
        name: 'Operator, Custom Selected Value',
      });
      expect(field).toHaveValue('');
      expect(field.parentElement).toHaveTextContent('Custom Selected Value');
    });
  });

  describe('sub-menu options', () => {
    test('option with children renders as submenu trigger (aria-haspopup, not selectable directly)', () => {
      renderSelect({
        options: [
          { value: 'a', label: 'Alpha' },
          {
            value: 'grp',
            label: 'Group',
            children: [
              { value: 'g1', label: 'G One' },
              { value: 'g2', label: 'G Two' },
            ],
          },
        ],
      });
      openSelect();
      const trigger = screen.getByText('Group').closest('button')!;
      expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger.tagName).toBe('BUTTON');
    });

    test('submenu opens on hover and child click selects value + closes dropdown', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderSelect({
        onChange,
        options: [
          {
            value: 'grp',
            label: 'Group',
            children: [
              { value: 'g1', label: 'G One' },
              { value: 'g2', label: 'G Two' },
            ],
          },
        ],
      });
      openSelect();
      await user.hover(screen.getByText('Group').closest('button')!);
      const child = await screen.findByText('G One');
      fireEvent.click(child.closest('button')!);
      expect(onChange).toHaveBeenCalledWith('g1');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    test('the submenu panel carries the same vertical inset as the option list', async () => {
      const user = userEvent.setup();
      renderSelect({
        options: [
          {
            value: 'grp',
            label: 'Group',
            children: [{ value: 'g1', label: 'G One' }],
          },
        ],
      });
      openSelect();
      await user.hover(screen.getByText('Group').closest('button')!);
      const child = await screen.findByRole('option', { name: 'G One' });
      expect(child.parentElement).toHaveClass('py-2', 'gap-0.5');
    });

    test('selected child value is shown in the field', async () => {
      const user = userEvent.setup();
      renderSelect({
        options: [
          {
            value: 'grp',
            label: 'Group',
            children: [{ value: 'g1', label: 'G One' }],
          },
        ],
      });
      openSelect();
      await user.hover(screen.getByText('Group').closest('button')!);
      fireEvent.click((await screen.findByText('G One')).closest('button')!);
      const field = getField();
      expect(field).toHaveValue('');
      expect(field.parentElement).toHaveTextContent('G One');
      expect(field).toHaveAccessibleName('Operator, G One');
    });

    test('parent trigger shows selected state when a child is selected', async () => {
      const user = userEvent.setup();
      renderSelect({
        options: [
          {
            value: 'grp',
            label: 'Group',
            children: [{ value: 'g1', label: 'G One' }],
          },
        ],
      });
      openSelect();
      await user.hover(screen.getByText('Group').closest('button')!);
      fireEvent.click((await screen.findByText('G One')).closest('button')!);
      openSelect();
      const parentTrigger = screen.getByText('Group').closest('button')!;
      expect(parentTrigger).toHaveAttribute('aria-selected', 'true');
    });

    test('selected child is tinted, and marked with a check when asked to', async () => {
      const user = userEvent.setup();
      renderSelect({
        defaultValue: 'g1',
        options: [
          {
            value: 'grp',
            label: 'Group',
            children: [
              { value: 'g1', label: 'G One' },
              { value: 'g2', label: 'G Two' },
            ],
          },
        ],
      });
      openSelect();
      await user.hover(screen.getByText('Group').closest('button')!);

      const selectedChild = await screen.findByRole('option', {
        name: 'G One',
      });
      expect(selectedChild).toHaveClass('bg-control-accent-alpha');
      expect(screen.getByText('G Two').closest('button')!).not.toHaveClass(
        'bg-control-accent-alpha',
      );
    });

    test('selected child takes a check when the list is marked that way', async () => {
      const user = userEvent.setup();
      renderSelect({
        defaultValue: 'g1',
        selectedOptionMark: MenuItemMark.Check,
        options: [
          {
            value: 'grp',
            label: 'Group',
            children: [
              { value: 'g1', label: 'G One' },
              { value: 'g2', label: 'G Two' },
            ],
          },
        ],
      });
      openSelect();
      await user.hover(screen.getByText('Group').closest('button')!);

      expect(
        (await screen.findByRole('option', { name: 'G One' })).querySelector(
          '.tabler-icon-check',
        ),
      ).toBeInTheDocument();
    });

    test('nests a multiselect list too, with checkbox rows that keep it open', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderSelect({
        multiple: true,
        onChange,
        defaultValue: ['g1'],
        options: [
          {
            value: 'grp',
            label: 'Group',
            children: [
              { value: 'g1', label: 'G One' },
              { value: 'g2', label: 'G Two' },
            ],
          },
        ],
      });
      openSelect();
      await user.hover(screen.getByText('Group').closest('button')!);

      const child = (await screen.findByText('G Two')).closest('button')!;
      // A multiselect row draws the box in front of the label.
      expect(child.querySelector('[aria-hidden="true"]')).toBeTruthy();

      fireEvent.click(child);
      expect(onChange).toHaveBeenCalledWith(['g1', 'g2']);
      // Both panels stay up: a multiselect is toggled several times in a row.
      expect(screen.getAllByRole('listbox')).toHaveLength(2);
    });

    test('disabled submenu trigger does not open submenu on hover', async () => {
      const user = userEvent.setup();
      renderSelect({
        options: [
          {
            value: 'grp',
            label: 'Group',
            disabled: true,
            children: [{ value: 'g1', label: 'G One' }],
          },
        ],
      });
      openSelect();
      const trigger = screen.getByText('Group').closest('button')!;
      expect(trigger).toBeDisabled();
      await user.hover(trigger);
      expect(screen.queryByText('G One')).not.toBeInTheDocument();
    });

    test('disabled child in submenu is not selectable', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      renderSelect({
        onChange,
        options: [
          {
            value: 'grp',
            label: 'Group',
            children: [{ value: 'g1', label: 'G One', disabled: true }],
          },
        ],
      });
      openSelect();
      await user.hover(screen.getByText('Group').closest('button')!);
      const childEl = await screen.findByText('G One');
      const childBtn = childEl.closest('button')!;
      expect(childBtn).toBeDisabled();
      fireEvent.click(childBtn);
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('interactiveTooltip', () => {
    test('opens next to a top-level option on hover', async () => {
      const user = userEvent.setup();
      renderSelect({
        options: [
          {
            value: 'opt-1',
            label: 'Option 1',
            interactiveTooltip: { content: 'More about Option 1' },
          },
        ],
      });
      openSelect();

      await user.hover(screen.getByRole('option', { name: 'Option 1' }));

      expect(
        await screen.findByText('More about Option 1'),
      ).toBeInTheDocument();
    });

    test('does not render a panel for an option without interactiveTooltip', () => {
      renderSelect();
      openSelect();

      expect(screen.queryByText('More about Option 1')).not.toBeInTheDocument();
    });

    test('opens next to a sub-menu child option on hover', async () => {
      const user = userEvent.setup();
      renderSelect({
        options: [
          {
            value: 'grp',
            label: 'Group',
            children: [
              {
                value: 'g1',
                label: 'G One',
                interactiveTooltip: { content: 'More about G One' },
              },
            ],
          },
        ],
      });
      openSelect();

      await user.hover(screen.getByText('Group').closest('button')!);
      await user.hover((await screen.findByText('G One')).closest('button')!);

      expect(await screen.findByText('More about G One')).toBeInTheDocument();
    });

    test('lets a control inside the panel be clicked without selecting the option', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const onDetailsClick = vi.fn();
      renderSelect({
        onChange,
        options: [
          {
            value: 'opt-1',
            label: 'Option 1',
            interactiveTooltip: {
              content: <button onClick={onDetailsClick}>View details</button>,
            },
          },
        ],
      });
      openSelect();

      await user.hover(screen.getByRole('option', { name: 'Option 1' }));
      // `fireEvent.click` rather than `user.click`: the latter moves the
      // pointer there first, and jsdom gives every element a zero-sized rect
      // at the origin, which breaks the real geometry `safePolygon` needs to
      // tell the move was still headed into the panel.
      fireEvent.click(
        await screen.findByRole('button', { name: 'View details' }),
      );

      expect(onDetailsClick).toHaveBeenCalledTimes(1);
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  test('disabled select does not open', () => {
    renderSelect({ disabled: true });

    openSelect();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(getField()).toBeDisabled();
  });
});

describe('Dial UI Kit :: Select — selectedOptionMark', () => {
  test('gives the chosen option the navigation highlight instead of a check', () => {
    renderSelect({
      defaultValue: 'opt-1',
      selectedOptionMark: MenuItemMark.Highlight,
    });

    openSelect();

    const chosen = screen.getByRole('option', { name: 'Option 1' });
    expect(chosen).toHaveClass('bg-control-accent-alpha', 'text-accent');
    expect(chosen.querySelector('.tabler-icon-check')).not.toBeInTheDocument();

    expect(screen.getByRole('option', { name: 'Option 2' })).not.toHaveClass(
      'bg-control-accent-alpha',
    );
  });
});

describe('Dial UI Kit :: Select — list layout', () => {
  test('scrolls the options at the design list length, leaving the search pinned', () => {
    renderSelect({ searchable: true });

    openSelect();

    const scrollBox = screen.getByRole('option', {
      name: 'Option 1',
    }).parentElement!;
    expect(scrollBox).toHaveClass(
      'max-h-[344px]',
      'overflow-y-auto',
      'py-1',
      'gap-0.5',
    );
    // The search row sits outside the box, so the list moves under it.
    expect(
      scrollBox.contains(screen.getByRole('textbox', { name: /search/i })),
    ).toBe(false);
  });

  test('renders the right control of an option as a button of its own', async () => {
    const user = userEvent.setup();
    const onFavourite = vi.fn();
    const onChange = vi.fn();
    renderSelect({
      onChange,
      options: [
        {
          value: 'opt-1',
          label: 'Option 1',
          rightControl: (
            <button
              type="button"
              aria-label="Favourite Option 1"
              onClick={onFavourite}
            />
          ),
        },
      ],
    });

    openSelect();
    await user.click(
      screen.getByRole('button', { name: 'Favourite Option 1' }),
    );

    expect(onFavourite).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Dial UI Kit :: Select — error and caption description', () => {
  test('describes the combobox by its error and marks it invalid', () => {
    renderSelect({ error: 'Pick an operator', caption: 'Comparison' });
    expect(getField()).toHaveAccessibleDescription('Pick an operator');
    expect(getField()).toHaveAttribute('aria-invalid', 'true');
  });

  test('describes the combobox by its caption and an external id', () => {
    render(
      <>
        <span id="outside">Outside</span>
        <Select
          options={baseOptions}
          ariaLabel="Operator"
          caption="Comparison"
          ariaDescribedBy="outside"
        />
      </>,
    );
    expect(getField()).toHaveAccessibleDescription('Outside Comparison');
  });
});

describe('Dial UI Kit :: Select — overlay semantics', () => {
  test('renders the listbox in a role-less overlay, not inside a menu', () => {
    renderSelect();
    openSelect();

    // A listbox is not a child a `menu` may contain (axe aria-required-children).
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('moves between options with the arrow keys', async () => {
    const user = userEvent.setup();
    renderSelect();
    await user.click(getField());
    const first = await screen.findByRole('option', { name: 'Option 1' });
    first.focus();

    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('option', { name: 'Option 2' })).toHaveFocus();
  });
});
