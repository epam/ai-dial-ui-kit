import { describe, expect, test } from 'vitest';

import type { JsonSchemaDef } from '@/models/json-schema';
import { SchemaWidget } from '@/types/json-schema';
import {
  countCharacters,
  formatCharacterCount,
  getMaxLength,
  isMultilineString,
  schemaExcludesLineBreaks,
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

  describe('isMultilineString with the threshold, on DIAL Chat 1.4.1 strings', () => {
    const threshold = 1000;

    test('announcement description (pattern \\S) is multiline', () => {
      expect(
        isMultilineString(
          { type: 'string', minLength: 1, maxLength: 2000, pattern: '\\S' },
          threshold,
        ),
      ).toBe(true);
    });

    test('announcement item description (no pattern) is multiline', () => {
      expect(
        isMultilineString({ type: 'string', maxLength: 2000 }, threshold),
      ).toBe(true);
    });

    test('announcement link address (anchored URL pattern) is single-line', () => {
      expect(
        isMultilineString(
          { type: 'string', maxLength: 2048, pattern: '^https?://\\S+$' },
          threshold,
        ),
      ).toBe(false);
    });

    test('welcome screen description (pattern \\S) is multiline', () => {
      expect(
        isMultilineString(
          { type: 'string', minLength: 1, maxLength: 1000, pattern: '\\S' },
          threshold,
        ),
      ).toBe(true);
    });
  });

  test('isMultilineString keeps a string with a standard format single-line', () => {
    expect(
      isMultilineString(
        { type: 'string', format: 'uri', maxLength: 2048 },
        1000,
      ),
    ).toBe(false);
    expect(
      isMultilineString(
        { type: 'string', format: 'email', maxLength: 1000 },
        1000,
      ),
    ).toBe(false);
    // a format JSON Schema does not define says nothing about line breaks
    expect(
      isMultilineString(
        { type: 'string', format: 'markdown', maxLength: 4000 },
        1000,
      ),
    ).toBe(true);
  });

  test('isMultilineString lets the annotation win over format and pattern', () => {
    const textarea = { 'dial:widget': SchemaWidget.Textarea };
    expect(
      isMultilineString({ format: 'uri', 'dial:meta': textarea }, 1000),
    ).toBe(true);
    expect(
      isMultilineString({ pattern: '^\\S+$', 'dial:meta': textarea }),
    ).toBe(true);
  });

  test('isMultilineString ignores a malformed format or pattern', () => {
    const malformed = {
      maxLength: 2000,
      format: 1,
      pattern: ['^\\S+$'],
    } as unknown as JsonSchemaDef;
    expect(isMultilineString(malformed, 1000)).toBe(true);
  });

  test('schemaExcludesLineBreaks reads format and pattern', () => {
    expect(schemaExcludesLineBreaks({ format: 'date-time' })).toBe(true);
    expect(schemaExcludesLineBreaks({ pattern: '^https?://\\S+$' })).toBe(true);
    expect(schemaExcludesLineBreaks({ pattern: '\\S' })).toBe(false);
    expect(schemaExcludesLineBreaks({})).toBe(false);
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
