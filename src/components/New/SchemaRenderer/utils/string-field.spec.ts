import { describe, expect, test } from 'vitest';

import type { JsonSchemaDef } from '@/models/json-schema';
import { SchemaWidget } from '@/types/json-schema';
import {
  countCharacters,
  formatCharacterCount,
  getMaxLength,
  isMultilineString,
} from './string-field';

describe('Dial UI Kit :: SchemaRenderer string-field utils', () => {
  test('getMaxLength reads only a non-negative integer', () => {
    expect(getMaxLength({ maxLength: 2000 })).toBe(2000);
    expect(getMaxLength({ maxLength: 0 })).toBe(0);
    expect(getMaxLength({})).toBeUndefined();
    expect(getMaxLength({ maxLength: -1 })).toBeUndefined();
    expect(getMaxLength({ maxLength: 1.5 })).toBeUndefined();
    // a malformed schema from the wire
    expect(
      getMaxLength({ maxLength: '2000' } as unknown as JsonSchemaDef),
    ).toBeUndefined();
  });

  test('isMultilineString follows the annotation', () => {
    expect(
      isMultilineString({
        'dial:meta': { 'dial:widget': SchemaWidget.Textarea },
      }),
    ).toBe(true);
    // a widget the kit does not know, as a schema from a newer producer may carry
    expect(
      isMultilineString({
        'dial:meta': { 'dial:widget': 'markdown' as SchemaWidget },
      }),
    ).toBe(false);
    expect(isMultilineString({ maxLength: 2000 })).toBe(false);
  });

  test('isMultilineString follows the threshold once it is set', () => {
    expect(isMultilineString({ maxLength: 1000 }, 1000)).toBe(true);
    expect(isMultilineString({ maxLength: 999 }, 1000)).toBe(false);
    expect(isMultilineString({}, 1000)).toBe(false);
    expect(isMultilineString({ maxLength: 0 }, 0)).toBe(true);
  });

  test('countCharacters counts code points, not UTF-16 units', () => {
    expect(countCharacters('')).toBe(0);
    expect(countCharacters('héllo')).toBe(5);
    expect(countCharacters('👋🏽 hi')).toBe(5);
  });

  test('formatCharacterCount fills every placeholder', () => {
    expect(formatCharacterCount('{count} / {max}', 12, 2000)).toBe('12 / 2000');
    expect(formatCharacterCount('{count} of {max} ({count} used)', 3, 10)).toBe(
      '3 of 10 (3 used)',
    );
  });
});
