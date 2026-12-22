import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import type { JsonSchema, JsonSchemaDef } from '@/models/json-schema';
import {
  SchemaDisplayMode,
  SchemaOrientation,
  SchemaRendererVariant,
} from '@/types/json-schema';
import { SchemaRenderer } from './SchemaRenderer';
import type { SchemaRendererProps } from './types';

/** A language map where `JsonSchemaDef` types a string, as exported schemas carry it. */
const localized = (texts: Record<string, string>): string =>
  texts as unknown as string;

const tabOptions: JsonSchemaDef[] = [
  { const: 'all', title: 'All' },
  { const: 'my_files', title: 'My files' },
  {
    const: 'organization',
    title: localized({ de: 'Organisation', en: 'Organization' }),
  },
  { const: 'shared' },
];

const schema: JsonSchema = {
  properties: {
    defaultTab: { title: 'Default tab', type: 'string', oneOf: tabOptions },
    priority: {
      title: 'Priority',
      type: 'integer',
      enumDisplay: SchemaDisplayMode.Radio,
      enumOrientation: SchemaOrientation.Row,
      anyOf: [
        { const: 1, title: 'Low', description: 'Runs when the queue is idle.' },
        { const: 3, title: 'High' },
      ],
    },
  },
};

const renderForm = (props: Partial<SchemaRendererProps> = {}) =>
  render(
    <SchemaRenderer
      schema={schema}
      variant={SchemaRendererVariant.Flat}
      {...props}
    />,
  );

const openCombobox = (name: RegExp) =>
  fireEvent.click(screen.getByRole('combobox', { name }));

describe('Dial UI Kit :: SchemaRenderer (2.0) labelled enums', () => {
  describe('select', () => {
    test('a oneOf of const branches is a select labelled with the titles', () => {
      renderForm({ defaultValue: { defaultTab: 'my_files' } });

      expect(
        screen.getByRole('combobox', { name: 'Default tab, My files' }),
      ).toBeInTheDocument();
      openCombobox(/^Default tab/);
      expect(
        screen.getAllByRole('option').map((option) => option.textContent),
      ).toEqual(['All', 'My files', 'Organization', 'shared']);
      // the variant editor would draw the selected const as a disabled input
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    test('picking a title writes its const', () => {
      const onPropertyChange = vi.fn();
      renderForm({ onPropertyChange });

      openCombobox(/^Default tab/);
      fireEvent.click(screen.getByRole('option', { name: 'Organization' }));

      expect(onPropertyChange).toHaveBeenLastCalledWith(
        'defaultTab',
        'organization',
      );
      expect(
        screen.getByRole('combobox', { name: 'Default tab, Organization' }),
      ).toBeInTheDocument();
    });

    test('a branch without a title shows its value', () => {
      renderForm({ defaultValue: { defaultTab: 'shared' } });

      expect(
        screen.getByRole('combobox', { name: 'Default tab, shared' }),
      ).toBeInTheDocument();
    });

    test('a number or boolean const keeps its type', () => {
      const onPropertyChange = vi.fn();
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          onPropertyChange={onPropertyChange}
          schema={{
            properties: {
              level: {
                title: 'Level',
                type: 'number',
                oneOf: [
                  { const: 0.5, title: 'Half' },
                  { const: 1, title: 'Full' },
                ],
              },
              enabled: {
                title: 'Enabled',
                type: 'boolean',
                oneOf: [
                  { const: true, title: 'On' },
                  { const: false, title: 'Off' },
                ],
              },
            },
          }}
        />,
      );

      openCombobox(/^Level/);
      fireEvent.click(screen.getByRole('option', { name: 'Half' }));
      expect(onPropertyChange).toHaveBeenLastCalledWith('level', 0.5);

      openCombobox(/^Enabled/);
      fireEvent.click(screen.getByRole('option', { name: 'Off' }));
      expect(onPropertyChange).toHaveBeenLastCalledWith('enabled', false);
    });

    test('a null const can be the selected option', () => {
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          defaultValue={{ region: null }}
          schema={{
            properties: {
              region: {
                title: 'Region',
                oneOf: [
                  { const: 'eu', title: 'Europe' },
                  { const: null, title: 'Any region' },
                ],
              },
            },
          }}
        />,
      );

      expect(
        screen.getByRole('combobox', { name: 'Region, Any region' }),
      ).toBeInTheDocument();
    });

    test('a number enum keeps its type', () => {
      const onPropertyChange = vi.fn();
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          onPropertyChange={onPropertyChange}
          schema={{
            properties: {
              retries: { title: 'Retries', type: 'integer', enum: [1, 3] },
            },
          }}
        />,
      );

      openCombobox(/^Retries/);
      fireEvent.click(screen.getByRole('option', { name: '3' }));

      expect(onPropertyChange).toHaveBeenLastCalledWith('retries', 3);
    });

    test('a oneOf with a branch that is not a const keeps the variant editor', () => {
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          defaultValue={{ alias: 'main' }}
          schema={{
            properties: {
              alias: {
                title: 'Alias',
                oneOf: [{ const: 'main', title: 'Main' }, { type: 'string' }],
              },
            },
          }}
        />,
      );

      openCombobox(/^Alias/);
      expect(
        screen.getAllByRole('option').map((option) => option.textContent),
      ).toEqual(['Main', 'string']);
      expect(screen.getByRole('textbox', { name: 'Alias' })).toHaveValue(
        'main',
      );
    });
  });

  describe('radio group', () => {
    test('enumDisplay radio names the radios by title and keeps a number', () => {
      const onPropertyChange = vi.fn();
      renderForm({ defaultValue: { priority: 1 }, onPropertyChange });

      const group = screen.getByRole('radiogroup', { name: 'Priority' });
      expect(within(group).getByRole('radio', { name: 'Low' })).toBeChecked();
      expect(screen.getByText('Runs when the queue is idle.')).toBeVisible();

      fireEvent.click(within(group).getByRole('radio', { name: 'High' }));

      expect(onPropertyChange).toHaveBeenLastCalledWith('priority', 3);
    });
  });

  describe('arrays and maps', () => {
    test('array items with a labelled enum schema get the labelled select', () => {
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          defaultValue={{ tabs: ['organization'] }}
          schema={{
            properties: {
              tabs: {
                title: 'Tabs',
                type: 'array',
                items: { type: 'string', oneOf: tabOptions },
              },
            },
          }}
        />,
      );

      expect(
        screen.getByRole('combobox', { name: /Organization$/ }),
      ).toBeInTheDocument();
    });

    test('a map of labelled enum values edits each value inline', () => {
      render(
        <SchemaRenderer
          variant={SchemaRendererVariant.Flat}
          defaultValue={{ tabsByRole: { admin: 'all' } }}
          schema={{
            properties: {
              tabsByRole: {
                title: 'Tabs by role',
                type: 'object',
                additionalProperties: { type: 'string', oneOf: tabOptions },
              },
            },
          }}
        />,
      );

      expect(
        screen.getByRole('combobox', { name: 'admin, All' }),
      ).toBeInTheDocument();
    });
  });

  describe('errors and read-only', () => {
    test('an external error by pointer shows under the field and describes it', () => {
      renderForm({
        defaultValue: { defaultTab: 'all', priority: 1 },
        errors: {
          '/defaultTab': ['This tab is turned off.'],
          '/priority': ['Needs a quota.'],
        },
      });

      expect(
        screen.getByRole('combobox', { name: 'Default tab, All' }),
      ).toHaveAccessibleDescription('This tab is turned off.');
      expect(
        screen.getByRole('radiogroup', { name: 'Priority' }),
      ).toHaveAccessibleDescription('Needs a quota.');
    });

    test('a read-only form disables the select and the radios', () => {
      renderForm({
        readonly: true,
        defaultValue: { defaultTab: 'my_files', priority: 3 },
      });

      expect(
        screen.getByRole('combobox', { name: 'Default tab, My files' }),
      ).toBeDisabled();
      expect(screen.getByRole('radio', { name: 'High' })).toBeChecked();
      expect(screen.getByRole('radio', { name: 'High' })).toBeDisabled();
      expect(screen.getByRole('radio', { name: 'Low' })).toBeDisabled();
    });
  });
});
