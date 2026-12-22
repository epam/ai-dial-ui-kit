import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, test, vi } from 'vitest';

import type { JsonSchema, JsonSchemaDef } from '@/models/json-schema';
import { SchemaRendererVariant } from '@/types/json-schema';
import { SchemaRenderer } from './SchemaRenderer';
import type { SchemaRendererHandle, SchemaRendererProps } from './types';

/** DIAL Chat's `fileManager.availableTabs`, a top-level key with a dot. */
const TABS_KEY = 'fileManager.availableTabs';

const tabsSchema = (overrides: JsonSchemaDef = {}): JsonSchemaDef => ({
  title: 'Available tabs',
  type: 'array',
  minItems: 1,
  maxItems: 4,
  uniqueItems: true,
  items: {
    type: 'string',
    enum: ['all', 'my_files', 'shared', 'organization'],
  },
  ...overrides,
});

const formSchema = (tabs: JsonSchemaDef = tabsSchema()): JsonSchema => ({
  properties: { [TABS_KEY]: tabs },
});

const renderForm = (props: Partial<SchemaRendererProps> = {}) =>
  render(
    <SchemaRenderer
      schema={formSchema()}
      variant={SchemaRendererVariant.Flat}
      {...props}
    />,
  );

const group = () => screen.getByRole('group', { name: 'Available tabs' });
const checkbox = (name: string) => screen.getByRole('checkbox', { name });

const regions = Array.from({ length: 10 }, (_, i) => `region-${i + 1}`);

describe('Dial UI Kit :: SchemaRenderer (2.0) unique enum arrays', () => {
  describe('checkbox group', () => {
    test('a unique array of enum values is one group of checkboxes', () => {
      renderForm({ defaultValue: { [TABS_KEY]: ['all', 'shared'] } });

      expect(
        within(group())
          .getAllByRole('checkbox')
          .map((box) => box.getAttribute('aria-checked')),
      ).toEqual(['true', 'false', 'true', 'false']);
      // no item sections, no add button
      expect(
        screen.queryByRole('button', { name: 'Add Item' }),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    });

    test('the value follows the order of the options, each value once', () => {
      const onPropertyChange = vi.fn();
      renderForm({
        defaultValue: { [TABS_KEY]: ['shared'] },
        onPropertyChange,
      });

      fireEvent.click(checkbox('organization'));
      expect(onPropertyChange).toHaveBeenLastCalledWith(TABS_KEY, [
        'shared',
        'organization',
      ]);

      fireEvent.click(checkbox('all'));
      expect(onPropertyChange).toHaveBeenLastCalledWith(TABS_KEY, [
        'all',
        'shared',
        'organization',
      ]);

      fireEvent.click(checkbox('shared'));
      expect(onPropertyChange).toHaveBeenLastCalledWith(TABS_KEY, [
        'all',
        'organization',
      ]);
    });

    test('labelled const items show their titles and keep their type', () => {
      const onPropertyChange = vi.fn();
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          onPropertyChange={onPropertyChange}
          schema={{
            properties: {
              levels: {
                title: 'Levels',
                type: 'array',
                uniqueItems: true,
                items: {
                  type: 'integer',
                  oneOf: [
                    { const: 1, title: 'Low', description: 'Idle queue only.' },
                    { const: 3, title: 'High' },
                  ],
                },
              },
            },
          }}
        />,
      );

      expect(checkbox('Low')).toHaveAccessibleDescription('Idle queue only.');
      fireEvent.click(checkbox('High'));
      expect(onPropertyChange).toHaveBeenLastCalledWith('levels', [3]);
    });

    test('a value no option holds shows checked and can be cleared', () => {
      const onPropertyChange = vi.fn();
      renderForm({
        defaultValue: { [TABS_KEY]: ['all', 'archive'] },
        onPropertyChange,
      });

      expect(checkbox('archive')).toBeChecked();
      fireEvent.click(checkbox('archive'));

      expect(onPropertyChange).toHaveBeenLastCalledWith(TABS_KEY, ['all']);
      expect(
        screen.queryByRole('checkbox', { name: 'archive' }),
      ).not.toBeInTheDocument();
    });

    test('an array without uniqueItems keeps the list of items', () => {
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          schema={formSchema(tabsSchema({ uniqueItems: undefined }))}
          defaultValue={{ [TABS_KEY]: ['all'] }}
        />,
      );

      expect(
        screen.queryByRole('group', { name: 'Available tabs' }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Add Item' }),
      ).toBeInTheDocument();
    });

    test('a unique array of plain strings keeps the list of items', () => {
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          schema={formSchema(tabsSchema({ items: { type: 'string' } }))}
          defaultValue={{ [TABS_KEY]: ['all'] }}
        />,
      );

      expect(
        screen.queryByRole('group', { name: 'Available tabs' }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('textbox', { name: 'Item 1' }),
      ).toBeInTheDocument();
    });

    test('a $ref to the items is followed', () => {
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          schema={{
            $defs: { Tab: { type: 'string', enum: ['all', 'shared'] } },
            properties: {
              [TABS_KEY]: tabsSchema({ items: { $ref: '#/$defs/Tab' } }),
            },
          }}
          defaultValue={{ [TABS_KEY]: ['shared'] }}
        />,
      );

      expect(checkbox('shared')).toBeChecked();
      expect(checkbox('all')).not.toBeChecked();
    });
  });

  describe('limits', () => {
    test('minItems and maxItems show as a caption that describes the group', () => {
      renderForm({ defaultValue: { [TABS_KEY]: ['all'] } });

      expect(group()).toHaveAccessibleDescription('Select 1 to 4');
    });

    test('the caption comes from texts, and an empty text turns it off', () => {
      const { unmount } = renderForm({
        defaultValue: { [TABS_KEY]: ['all'] },
        texts: { selectionCountRange: 'Choose {min}–{max} tabs' },
      });
      expect(group()).toHaveAccessibleDescription('Choose 1–4 tabs');
      unmount();

      renderForm({
        defaultValue: { [TABS_KEY]: ['all'] },
        texts: { selectionCountRange: '' },
      });
      expect(group()).not.toHaveAccessibleDescription();
    });

    test('choices beyond maxItems are disabled; chosen ones stay enabled', () => {
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          schema={formSchema(tabsSchema({ maxItems: 2 }))}
          defaultValue={{ [TABS_KEY]: ['all', 'shared'] }}
        />,
      );

      expect(checkbox('my_files')).toBeDisabled();
      expect(checkbox('organization')).toBeDisabled();
      expect(checkbox('all')).toBeEnabled();

      fireEvent.click(checkbox('all'));
      expect(checkbox('my_files')).toBeEnabled();
    });

    test('below minItems the field is invalid, but the edit is not blocked', () => {
      const onPropertyChange = vi.fn();
      renderForm({
        defaultValue: { [TABS_KEY]: ['all'] },
        onPropertyChange,
      });
      expect(checkbox('all')).not.toHaveAttribute('aria-invalid');

      fireEvent.click(checkbox('all'));

      expect(onPropertyChange).toHaveBeenLastCalledWith(TABS_KEY, []);
      expect(checkbox('all')).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByText('Select 1 to 4')).toHaveClass('text-error');
    });
  });

  describe('multi-select', () => {
    const regionsSchema = formSchema(
      tabsSchema({
        title: 'Regions',
        maxItems: 2,
        minItems: undefined,
        items: { type: 'string', enum: regions },
      }),
    );

    test('more than eight options are a multi-select in option order', () => {
      const onPropertyChange = vi.fn();
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          schema={regionsSchema}
          defaultValue={{ [TABS_KEY]: ['region-5'] }}
          onPropertyChange={onPropertyChange}
        />,
      );

      expect(
        screen.queryByRole('group', { name: 'Regions' }),
      ).not.toBeInTheDocument();
      const combobox = screen.getByRole('combobox', { name: /^Regions/ });
      expect(combobox).toHaveAccessibleDescription('Select up to 2');

      fireEvent.click(combobox);
      fireEvent.click(screen.getByRole('option', { name: 'region-2' }));

      expect(onPropertyChange).toHaveBeenLastCalledWith(TABS_KEY, [
        'region-2',
        'region-5',
      ]);
    });

    test('once full, the other options are disabled', () => {
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          schema={regionsSchema}
          defaultValue={{ [TABS_KEY]: ['region-1', 'region-2'] }}
        />,
      );

      fireEvent.click(screen.getByRole('combobox', { name: /^Regions/ }));

      expect(screen.getByRole('option', { name: 'region-3' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(
        screen.getByRole('option', { name: 'region-1' }),
      ).not.toHaveAttribute('aria-disabled', 'true');
    });

    test('a read-only form disables the multi-select', () => {
      render(
        <SchemaRenderer
          readonly
          variant={SchemaRendererVariant.Flat}
          schema={regionsSchema}
          defaultValue={{ [TABS_KEY]: ['region-1'] }}
        />,
      );

      expect(screen.getByRole('combobox', { name: /^Regions/ })).toBeDisabled();
      // the tag stays, without a remove button that would change the value
      expect(screen.getByText('region-1')).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /^Remove/ }),
      ).not.toBeInTheDocument();
    });
  });

  describe('ordered', () => {
    const orderedSchema = formSchema(
      tabsSchema({ 'dial:meta': { 'dial:ordered': true } }),
    );

    test('values keep the order they were chosen in', () => {
      const onPropertyChange = vi.fn();
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          schema={orderedSchema}
          defaultValue={{ [TABS_KEY]: ['shared'] }}
          onPropertyChange={onPropertyChange}
        />,
      );

      fireEvent.click(checkbox('all'));

      expect(onPropertyChange).toHaveBeenLastCalledWith(TABS_KEY, [
        'shared',
        'all',
      ]);
      expect(
        within(screen.getByRole('list', { name: 'Order' }))
          .getAllByRole('listitem')
          .map((item) => item.textContent),
      ).toEqual(['1shared', '2all']);
    });

    test('a move reorders the value, keeps focus and is announced', () => {
      const onPropertyChange = vi.fn();
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          schema={orderedSchema}
          defaultValue={{ [TABS_KEY]: ['shared', 'all', 'my_files'] }}
          onPropertyChange={onPropertyChange}
        />,
      );
      expect(
        screen.getByRole('button', { name: 'Move up: shared' }),
      ).toBeDisabled();

      const moveDown = screen.getByRole('button', {
        name: 'Move down: shared',
      });
      moveDown.focus();
      fireEvent.click(moveDown);

      expect(onPropertyChange).toHaveBeenLastCalledWith(TABS_KEY, [
        'all',
        'shared',
        'my_files',
      ]);
      expect(
        screen.getByRole('button', { name: 'Move down: shared' }),
      ).toHaveFocus();
      expect(screen.getByRole('status')).toHaveTextContent(
        'Moved to position 2 of 3',
      );

      // at the last position the same button is disabled: focus moves to the other
      fireEvent.click(
        screen.getByRole('button', { name: 'Move down: shared' }),
      );
      expect(
        screen.getByRole('button', { name: 'Move up: shared' }),
      ).toHaveFocus();
    });

    test('without the annotation there is no order list', () => {
      renderForm({ defaultValue: { [TABS_KEY]: ['shared', 'all'] } });

      expect(screen.queryByRole('list')).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /^Move/ }),
      ).not.toBeInTheDocument();
    });

    test('a read-only form shows the order without move buttons', () => {
      render(
        <SchemaRenderer
          readonly
          variant={SchemaRendererVariant.Flat}
          schema={orderedSchema}
          defaultValue={{ [TABS_KEY]: ['shared', 'all'] }}
        />,
      );

      expect(screen.getByRole('list', { name: 'Order' })).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /^Move/ }),
      ).not.toBeInTheDocument();
    });
  });

  describe('controlled wiring', () => {
    test('a read-only form disables every checkbox', () => {
      renderForm({
        readonly: true,
        defaultValue: { [TABS_KEY]: ['all'] },
      });

      within(group())
        .getAllByRole('checkbox')
        .forEach((box) => expect(box).toBeDisabled());
      expect(checkbox('all')).toBeChecked();
    });

    test("an item's external error shows under the group and describes it", () => {
      renderForm({
        defaultValue: { [TABS_KEY]: ['all', 'shared', 'archive'] },
        errors: { [`/${TABS_KEY}/2`]: ['Unknown tab "archive".'] },
      });

      expect(screen.getByText('Unknown tab "archive".')).toBeVisible();
      expect(group()).toHaveAccessibleDescription(
        'Unknown tab "archive". Select 1 to 4',
      );
      expect(checkbox('all')).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByText('1 error')).toBeInTheDocument();
    });

    test('focusPath to an item focuses the first checked checkbox', async () => {
      const ref = createRef<SchemaRendererHandle>();
      render(
        <SchemaRenderer
          ref={ref}
          schema={formSchema()}
          defaultExpanded={false}
          defaultValue={{ [TABS_KEY]: ['shared', 'organization'] }}
        />,
      );

      let result: boolean | undefined;
      await act(async () => {
        result = await ref.current?.focusPath([TABS_KEY, '1']);
      });

      expect(result).toBe(true);
      expect(checkbox('shared')).toHaveFocus();
    });

    test('a controlled value is followed and written back', () => {
      const Controlled = () => {
        const [value, setValue] = useState<Record<string, unknown>>({
          [TABS_KEY]: ['all'],
        });
        return (
          <>
            <button
              type="button"
              onClick={() => setValue({ [TABS_KEY]: ['organization'] })}
            >
              Reset
            </button>
            <SchemaRenderer
              schema={formSchema()}
              variant={SchemaRendererVariant.Flat}
              value={value}
              onChange={setValue}
            />
          </>
        );
      };
      render(<Controlled />);

      fireEvent.click(checkbox('shared'));
      expect(checkbox('shared')).toBeChecked();
      expect(checkbox('all')).toBeChecked();

      fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
      expect(checkbox('organization')).toBeChecked();
      expect(checkbox('all')).not.toBeChecked();
    });

    test('renderField receives the array field and can wrap the control', () => {
      const renderField = vi.fn(
        (_path: string[], _schema: JsonSchemaDef, element) => element,
      );
      renderForm({ defaultValue: { [TABS_KEY]: ['all'] }, renderField });

      expect(renderField).toHaveBeenCalledWith(
        [TABS_KEY],
        expect.objectContaining({ uniqueItems: true }),
        expect.anything(),
        expect.objectContaining({ value: ['all'] }),
      );
      expect(group()).toBeInTheDocument();
    });
  });
});
