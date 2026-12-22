import type { JsonSchemaDef } from '@/models/json-schema';
import { SchemaWidget } from '@/types/json-schema';

/** The schema's `maxLength` when it is a usable limit: a non-negative integer. */
export const getMaxLength = (schema: JsonSchemaDef): number | undefined => {
  const { maxLength } = schema;
  return typeof maxLength === 'number' &&
    Number.isInteger(maxLength) &&
    maxLength >= 0
    ? maxLength
    : undefined;
};

/**
 * Whether a string field is edited in a multiline text area: its schema asks
 * for one with `"dial:meta": { "dial:widget": "textarea" }`, or its
 * `maxLength` reaches `multilineMinLength`.
 */
export const isMultilineString = (
  schema: JsonSchemaDef,
  multilineMinLength?: number,
): boolean => {
  if (schema['dial:meta']?.['dial:widget'] === SchemaWidget.Textarea) {
    return true;
  }
  const maxLength = getMaxLength(schema);
  return (
    multilineMinLength !== undefined &&
    maxLength !== undefined &&
    maxLength >= multilineMinLength
  );
};

/**
 * The length JSON Schema's `maxLength` limits: Unicode code points, not
 * UTF-16 units, so an emoji counts as one character, as a validator counts it.
 */
export const countCharacters = (text: string): number =>
  Array.from(text).length;

/** The counter text: `template` with `{count}` and `{max}` filled in. */
export const formatCharacterCount = (
  template: string,
  count: number,
  max: number,
): string =>
  template
    .replaceAll('{count}', String(count))
    .replaceAll('{max}', String(max));
