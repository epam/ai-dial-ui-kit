import { describe, expect, test } from 'vitest';

import { patternExcludesLineBreaks } from './single-line-pattern';

describe('Dial UI Kit :: SchemaRenderer patternExcludesLineBreaks', () => {
  test.each([
    ['^https?://\\S+$', 'a URL'],
    ['^[a-z0-9-]+$', 'a slug'],
    ['^\\d{4}-\\d{2}-\\d{2}$', 'a date'],
    ['^.+$', 'any characters but line breaks'],
    ['^[^\\s@]+@[^\\s@]+$', 'a negated class that excludes \\s'],
    ['^[^\\r\\n]*$', 'a negated class that excludes both line breaks'],
    ['^(https?|ftp)://\\S+$', 'an alternation inside a group'],
    ['^(?:[a-z]+\\.)*[a-z]+$', 'a non-capturing group'],
    ['^(?<scheme>https?)://\\S+$', 'a named group'],
    ['^[ -~]+$', 'a printable ASCII range'],
    ['^[\\w.\\-]+$', 'an escaped syntax character in a class'],
    ['^[😀-😎 ]+$', 'a range of astral characters'],
    ['^\\$\\d+(\\.\\d{2})?$', 'an escaped dollar sign'],
    ['^\\w+(?=\\.)\\.\\w+$', 'a lookahead'],
    ['^$', 'only the empty string'],
  ])('%s (%s) excludes line breaks', (pattern) => {
    expect(patternExcludesLineBreaks(pattern)).toBe(true);
  });

  test.each([
    ['\\S', 'one non-space character anywhere'],
    ['^\\S', 'anchored at the start only'],
    ['\\S$', 'anchored at the end only'],
    ['^https?://\\S+\\$', 'a trailing escaped dollar sign, not an anchor'],
    ['^[\\s\\S]+$', 'a class with \\s'],
    ['^[^a]+$', 'a negated class that keeps line breaks'],
    ['^[^\\n]+$', 'a negated class that keeps \\r'],
    ['^[\\t-\\r]+$', 'a range that spans line breaks'],
    ['^\\s+$', '\\s'],
    ['^\\D+$', '\\D'],
    ['^\\W+$', '\\W'],
    ['^a\\nb$', 'an escaped line feed'],
    ['^a\nb$', 'a literal line feed'],
    ['^[\\n]$', 'a class with \\n'],
    ['^[\\D]+$', 'a class with \\D'],
    ['^[a-z\\u00e9]+$', 'a class with an escape it does not read'],
    ['^a|b$', 'a top-level alternation'],
    ['^(a$)', 'an end anchor inside a group'],
    ['^\\u0041+$', 'a Unicode escape it does not read'],
    ['^\\p{L}+$', 'a property escape it does not read'],
    ['^(?s:.)+$', 'an inline modifier'],
    ['^(?<a>x)\\k<a>$', 'a named backreference it does not read'],
    ['^[a-', 'a pattern that does not compile'],
    ['', 'an empty pattern'],
  ])('%s (%s) may match a line break', (pattern) => {
    expect(patternExcludesLineBreaks(pattern)).toBe(false);
  });

  test('every pattern it accepts rejects a value with a line break', () => {
    const cases: Array<[string, string]> = [
      ['^https?://\\S+$', 'https://example.com'],
      ['^.+$', 'one line'],
      ['^[^\\r\\n]*$', 'one line'],
      ['^[ -~]+$', 'one line'],
    ];
    for (const [pattern, line] of cases) {
      const regex = new RegExp(pattern, 'u');
      expect(regex.test(line)).toBe(true);
      expect(regex.test(`${line}\nmore`)).toBe(false);
      expect(regex.test(`${line}\r\nmore`)).toBe(false);
    }
  });
});
