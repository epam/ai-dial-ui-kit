/**
 * RFC 6901 JSON Pointer helpers. The renderer keys every field by the pointer
 * of its path segments, so property names containing `.`, `/`, `~` or nothing
 * at all never collide with other fields.
 */

const escapeSegment = (segment: string): string =>
  segment.replaceAll('~', '~0').replaceAll('/', '~1');

const unescapeSegment = (segment: string): string =>
  segment.replaceAll('~1', '/').replaceAll('~0', '~');

/**
 * Appends one segment to a pointer.
 *
 * @param pointer - The parent pointer (`''` for the root)
 * @param segment - A property name or an array index
 */
export const appendPointer = (
  pointer: string,
  segment: string | number,
): string => `${pointer}/${escapeSegment(String(segment))}`;

/**
 * Encodes path segments as an RFC 6901 JSON Pointer; `[]` gives `''`, the root.
 *
 * @param segments - Property names and array indexes from the root value
 */
export const toPointer = (segments: readonly string[]): string =>
  segments.reduce<string>(appendPointer, '');

/**
 * Decodes an RFC 6901 JSON Pointer into its segments; `''` gives `[]`.
 *
 * @param pointer - A pointer such as `/config/announcement.title`
 */
export const fromPointer = (pointer: string): string[] =>
  pointer === '' ? [] : pointer.slice(1).split('/').map(unescapeSegment);

/**
 * Whether `pointer` lies strictly below `ancestor`.
 *
 * @param pointer - The pointer to test
 * @param ancestor - The candidate ancestor (`''` is the ancestor of every other pointer)
 */
export const isDescendantPointer = (
  pointer: string,
  ancestor: string,
): boolean => pointer.startsWith(`${ancestor}/`);
