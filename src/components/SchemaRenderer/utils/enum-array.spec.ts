import { describe, expect, test } from 'vitest';

import { DEFAULT_SCHEMA_TEXTS } from '@/constants/schema-renderer';
import type { JsonSchema } from '@/models/json-schema';
import {
  formatItemLimits,
  getItemLimits,
  getUniqueEnumArrayOptions,
  isOrderedArraySchema,
  isOutsideItemLimits,
  toEnumArrayChoices,
  toEnumArrayValue,
  toUniqueValues,
} from './enum-array';

const root: JsonSchema = {
  $defs: { Tab: { type: 'string', enum: ['all', 'shared'] } },
};

const choices = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
  { value: 'c', label: 'C' },
];

describe('Dial UI Kit :: SchemaRenderer enum-array utils', () => {
  describe('getUniqueEnumArrayOptions', () => {
    test('returns the options of a unique array of enum values', () => {
      expect(
        getUniqueEnumArrayOptions(
          { type: 'array', uniqueItems: true, items: { enum: ['x', 'y'] } },
          root,
        ),
      ).toEqual([
        { value: 'x', label: 'x' },
        { value: 'y', label: 'y' },
      ]);
    });

    test('reads labelled const items and follows a $ref', () => {
      expect(
        getUniqueEnumArrayOptions(
          {
            type: 'array',
            uniqueItems: true,
            items: { oneOf: [{ const: 1, title: 'One' }] },
          },
          root,
        ),
      ).toEqual([{ value: 1, label: 'One' }]);
      expect(
        getUniqueEnumArrayOptions(
          {
            type: 'array',
            uniqueItems: true,
            items: { $ref: '#/$defs/Tab' },
          },
          root,
        ),
      ).toHaveLength(2);
    });

    test('keeps a repeated option once', () => {
      expect(
        getUniqueEnumArrayOptions(
          { type: 'array', uniqueItems: true, items: { enum: ['x', 'x'] } },
          root,
        ),
      ).toEqual([{ value: 'x', label: 'x' }]);
    });

    test('returns undefined for an enum of objects', () => {
      expect(
        getUniqueEnumArrayOptions(
          { type: 'array', uniqueItems: true, items: { enum: [{ a: 1 }] } },
          root,
        ),
      ).toBeUndefined();
    });

    test('returns undefined without uniqueItems, an enum, items or the array type', () => {
      expect(
        getUniqueEnumArrayOptions(
          { type: 'array', items: { enum: ['x'] } },
          root,
        ),
      ).toBeUndefined();
      expect(
        getUniqueEnumArrayOptions(
          { type: 'array', uniqueItems: true, items: { type: 'string' } },
          root,
        ),
      ).toBeUndefined();
      expect(
        getUniqueEnumArrayOptions({ type: 'array', uniqueItems: true }, root),
      ).toBeUndefined();
      expect(
        getUniqueEnumArrayOptions({ type: 'string', enum: ['x'] }, root),
      ).toBeUndefined();
    });
  });

  test('isOrderedArraySchema reads dial:meta dial:ordered', () => {
    expect(
      isOrderedArraySchema({ 'dial:meta': { 'dial:ordered': true } }),
    ).toBe(true);
    expect(isOrderedArraySchema({ 'dial:meta': {} })).toBe(false);
    expect(isOrderedArraySchema({})).toBe(false);
  });

  test('toUniqueValues drops repeats and anything that is not an array', () => {
    expect(toUniqueValues(['a', 'b', 'a'])).toEqual(['a', 'b']);
    expect(toUniqueValues(undefined)).toEqual([]);
    expect(toUniqueValues('a')).toEqual([]);
  });

  test('toEnumArrayChoices appends the values no option holds', () => {
    expect(toEnumArrayChoices(choices, ['b', 'legacy', 7])).toEqual([
      ...choices,
      { value: 'legacy', label: 'legacy' },
      { value: 7, label: '7' },
    ]);
  });

  describe('toEnumArrayValue', () => {
    test('follows the order of the choices without ordered', () => {
      expect(toEnumArrayValue(['c'], choices, ['c', 'a'], false)).toEqual([
        'a',
        'c',
      ]);
    });

    test('keeps the selection order with ordered and appends new values', () => {
      expect(
        toEnumArrayValue(['c', 'a'], choices, ['a', 'c', 'b'], true),
      ).toEqual(['c', 'a', 'b']);
      expect(toEnumArrayValue(['c', 'a'], choices, ['a'], true)).toEqual(['a']);
    });

    test('never holds a value twice', () => {
      expect(toEnumArrayValue(['a', 'a'], choices, ['a', 'a'], true)).toEqual([
        'a',
      ]);
      expect(toEnumArrayValue([], choices, ['b', 'b'], false)).toEqual(['b']);
    });
  });

  describe('limits', () => {
    test('getItemLimits ignores minItems 0 and values that are not counts', () => {
      expect(getItemLimits({ minItems: 1, maxItems: 4 })).toEqual({
        min: 1,
        max: 4,
      });
      expect(getItemLimits({ minItems: 0 })).toEqual({});
      expect(getItemLimits({ minItems: -1, maxItems: 1.5 })).toEqual({});
    });

    test('isOutsideItemLimits is true below min and above max', () => {
      expect(isOutsideItemLimits(0, { min: 1 })).toBe(true);
      expect(isOutsideItemLimits(3, { max: 2 })).toBe(true);
      expect(isOutsideItemLimits(2, { min: 1, max: 2 })).toBe(false);
      expect(isOutsideItemLimits(0, {})).toBe(false);
    });

    test('formatItemLimits picks the text for the limits it has', () => {
      expect(formatItemLimits(DEFAULT_SCHEMA_TEXTS, { min: 1, max: 4 })).toBe(
        'Select 1 to 4',
      );
      expect(formatItemLimits(DEFAULT_SCHEMA_TEXTS, { min: 2, max: 2 })).toBe(
        'Select 2',
      );
      expect(formatItemLimits(DEFAULT_SCHEMA_TEXTS, { min: 1 })).toBe(
        'Select at least 1',
      );
      expect(formatItemLimits(DEFAULT_SCHEMA_TEXTS, { max: 3 })).toBe(
        'Select up to 3',
      );
      expect(formatItemLimits(DEFAULT_SCHEMA_TEXTS, {})).toBe('');
    });
  });
});
