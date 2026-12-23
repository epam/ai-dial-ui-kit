import type { JsonSchemaDef } from '@/models/json-schema';
import { SchemaWidget } from '@/types/json-schema';
import { patternExcludesLineBreaks } from './single-line-pattern';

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
 * The formats JSON Schema 2020-12 defines. Each names a single-line value;
 * a format outside this list may mean anything, so it does not count.
 */
const SINGLE_LINE_FORMATS: ReadonlySet<string> = new Set([
  'date-time',
  'date',
  'time',
  'duration',
  'email',
  'idn-email',
  'hostname',
  'idn-hostname',
  'ipv4',
  'ipv6',
  'uri',
  'uri-reference',
  'iri',
  'iri-reference',
  'uuid',
  'uri-template',
  'json-pointer',
  'relative-json-pointer',
  'regex',
]);

/**
 * Whether the schema itself rules out a line break: it sets a standard
 * JSON Schema `format`, or a `pattern` anchored as `^…$` that cannot match
 * `\n` or `\r` (`^https?://\S+$`). A pattern such as `\S`, which only asks
 * for one non-space character somewhere, does not. This alone does not pick
 * the control: `isMultilineString` also weighs the annotation and the
 * threshold.
 */
export const schemaExcludesLineBreaks = (schema: JsonSchemaDef): boolean => {
  const { format, pattern } = schema;
  if (typeof format === 'string' && SINGLE_LINE_FORMATS.has(format)) {
    return true;
  }
  return typeof pattern === 'string' && patternExcludesLineBreaks(pattern);
};

/**
 * Whether a string field is edited in a multiline text area: its schema asks
 * for one with `"dial:meta": { "dial:widget": "textarea" }`, or its
 * `maxLength` reaches `multilineMinLength` and the schema does not rule out a
 * line break (see `schemaExcludesLineBreaks`). The annotation always wins.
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
    maxLength >= multilineMinLength &&
    !schemaExcludesLineBreaks(schema)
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
