import { describe, expect, test } from 'vitest';

import type { JsonSchemaDef } from '@/models/json-schema';
import { getSchemaEnumOptions, isLabelledEnumSchema } from './enum-options';

/** A language map where `JsonSchemaDef` types a string, as exported schemas carry it. */
const localized = (texts: Record<string, string>): string =>
  texts as unknown as string;

const tabs: JsonSchemaDef = {
  type: 'string',
  oneOf: [
    { const: 'my_files', title: 'My files' },
    { const: 'shared', title: 'Shared' },
  ],
};

describe('Dial UI Kit :: SchemaRenderer enum options', () => {
  describe('isLabelledEnumSchema', () => {
    test('accepts a oneOf or anyOf of const branches', () => {
      expect(isLabelledEnumSchema(tabs)).toBe(true);
      expect(isLabelledEnumSchema({ anyOf: tabs.oneOf })).toBe(true);
    });

    test('accepts annotations and type next to const', () => {
      expect(
        isLabelledEnumSchema({
          oneOf: [
            {
              const: 1,
              type: 'integer',
              title: 'Low',
              description: 'Idle only',
              $comment: 'exported',
              'dial:meta': { 'dial:propertyOrder': 1 },
            },
            { const: null },
            { const: true },
          ],
        }),
      ).toBe(true);
    });

    test('rejects a branch with another keyword, an object const or no const', () => {
      expect(
        isLabelledEnumSchema({
          oneOf: [{ const: 'a' }, { const: 'b', enum: ['b'] }],
        }),
      ).toBe(false);
      expect(isLabelledEnumSchema({ oneOf: [{ const: { a: 1 } }] })).toBe(
        false,
      );
      expect(
        isLabelledEnumSchema({ oneOf: [{ const: 'a' }, { type: 'null' }] }),
      ).toBe(false);
      expect(isLabelledEnumSchema({ oneOf: [{ $ref: '#/$defs/a' }] })).toBe(
        false,
      );
    });

    test('rejects an empty oneOf and a schema without one', () => {
      expect(isLabelledEnumSchema({ oneOf: [] })).toBe(false);
      expect(isLabelledEnumSchema({ type: 'string', enum: ['a'] })).toBe(false);
    });
  });

  describe('getSchemaEnumOptions', () => {
    test('labels each branch with its title and keeps the const', () => {
      expect(getSchemaEnumOptions(tabs)).toEqual([
        { value: 'my_files', label: 'My files' },
        { value: 'shared', label: 'Shared' },
      ]);
    });

    test('falls back to the value and keeps its type', () => {
      expect(
        getSchemaEnumOptions({
          oneOf: [{ const: 3 }, { const: false, title: '' }, { const: null }],
        }),
      ).toEqual([
        { value: 3, label: '3' },
        { value: false, label: 'false' },
        { value: null, label: 'null' },
      ]);
    });

    test('shows the en text of a language map, or else its first text', () => {
      expect(
        getSchemaEnumOptions({
          oneOf: [
            {
              const: 'org',
              title: localized({ de: 'Organisation', en: 'Organization' }),
              description: localized({ en: 'Everyone in the organization' }),
            },
            { const: 'mine', title: localized({ de: 'Meine Dateien' }) },
          ],
        }),
      ).toEqual([
        {
          value: 'org',
          label: 'Organization',
          description: 'Everyone in the organization',
        },
        { value: 'mine', label: 'Meine Dateien' },
      ]);
    });

    test('labels an enum entry with its value', () => {
      expect(getSchemaEnumOptions({ enum: ['fast', 2] })).toEqual([
        { value: 'fast', label: 'fast' },
        { value: 2, label: '2' },
      ]);
    });

    test('returns no options for another schema', () => {
      expect(getSchemaEnumOptions({ type: 'string' })).toEqual([]);
      expect(
        getSchemaEnumOptions({ oneOf: [{ type: 'string' }, { type: 'null' }] }),
      ).toEqual([]);
    });
  });
});
