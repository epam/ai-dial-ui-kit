import { describe, expect, test } from 'vitest';

import { patternExcludesLineBreaks } from './single-line-pattern';

describe('Dial UI Kit :: SchemaRenderer patternExcludesLineBreaks', () => {
  // [pattern, what it shows, a value the pattern accepts]
  const singleLine: Array<[string, string, string]> = [
    ['^https?://\\S+$', 'a URL', 'https://example.com'],
    ['^[a-z0-9-]+$', 'a slug', 'my-slug-1'],
    ['^\\d{4}-\\d{2}-\\d{2}$', 'a date', '2026-12-23'],
    ['^.+$', 'any characters but line breaks', 'one line'],
    ['^[^\\s@]+@[^\\s@]+$', 'a negated class that excludes \\s', 'a@b'],
    [
      '^[^\\r\\n]*$',
      'a negated class that excludes both line breaks',
      'one line',
    ],
    ['^(https?|ftp)://\\S+$', 'an alternation inside a group', 'ftp://host'],
    ['^(?:[a-z]+\\.)*[a-z]+$', 'a non-capturing group', 'docs.example'],
    ['^(?<scheme>https?)://\\S+$', 'a named group', 'http://host'],
    ['^[ -~]+$', 'a printable ASCII range', 'Hello, world!'],
    ['^[\\w.\\-]+$', 'an escaped syntax character in a class', 'file-name.txt'],
    ['^[😀-😎 ]+$', 'a range of astral characters', '😀 😎'],
    ['^\\$\\d+(\\.\\d{2})?$', 'an escaped dollar sign', '$12.50'],
    ['^\\w+(?=\\.)\\.\\w+$', 'a lookahead', 'file.txt'],
    ['^$', 'only the empty string', ''],
  ];

  test.each(singleLine)('%s (%s) excludes line breaks', (pattern) => {
    expect(patternExcludesLineBreaks(pattern)).toBe(true);
  });

  test.each(singleLine)(
    '%s (%s) rejects its value with a line break anywhere',
    (pattern, _shows, value) => {
      const regex = new RegExp(pattern, 'u');
      expect(regex.test(value)).toBe(true);
      const characters = Array.from(value);
      for (let at = 0; at <= characters.length; at += 1) {
        for (const lineBreak of ['\n', '\r', '\r\n']) {
          const broken = [
            ...characters.slice(0, at),
            lineBreak,
            ...characters.slice(at),
          ].join('');
          expect(regex.test(broken)).toBe(false);
        }
      }
    },
  );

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
});
