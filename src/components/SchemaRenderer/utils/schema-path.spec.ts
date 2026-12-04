import { describe, expect, test } from 'vitest';

import {
  appendPointer,
  fromPointer,
  isDescendantPointer,
  toPointer,
} from './schema-path';

describe('Dial UI Kit :: SchemaRenderer schema-path', () => {
  test('the root is the empty pointer', () => {
    expect(toPointer([])).toBe('');
    expect(fromPointer('')).toEqual([]);
  });

  test('escapes ~ as ~0 and / as ~1', () => {
    expect(toPointer(['a~b', 'c/d'])).toBe('/a~0b/c~1d');
    expect(fromPointer('/a~0b/c~1d')).toEqual(['a~b', 'c/d']);
    // `~01` is an escaped `~` followed by `1`, never a `/`
    expect(fromPointer('/~01')).toEqual(['~1']);
  });

  test('keeps dots, so dotted and nested names differ', () => {
    expect(toPointer(['config', 'a.b'])).toBe('/config/a.b');
    expect(toPointer(['config', 'a', 'b'])).toBe('/config/a/b');
  });

  test('encodes empty names as empty segments', () => {
    expect(toPointer([''])).toBe('/');
    expect(toPointer(['a', ''])).toBe('/a/');
    expect(fromPointer('/')).toEqual(['']);
  });

  test('array indexes are ordinary segments', () => {
    expect(toPointer(['items', '0'])).toBe('/items/0');
    expect(appendPointer('/items', 2)).toBe('/items/2');
  });

  test.each([[[]], [['']], [['a.b', 'c/d', 'e~f', '', '0']], [['~1', '/~0']]])(
    'round-trips %j',
    (segments) => {
      expect(fromPointer(toPointer(segments))).toEqual(segments);
    },
  );

  test('isDescendantPointer tests strict descendants only', () => {
    expect(isDescendantPointer('/a/b', '/a')).toBe(true);
    expect(isDescendantPointer('/a', '')).toBe(true);
    expect(isDescendantPointer('/a', '/a')).toBe(false);
    expect(isDescendantPointer('/ab', '/a')).toBe(false);
    expect(isDescendantPointer('/a.b', '/a')).toBe(false);
  });
});
