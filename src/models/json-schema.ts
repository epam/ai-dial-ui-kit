import type {
  SchemaDisplayMode,
  SchemaOrientation,
  SchemaWidget,
} from '@/types/json-schema';

export interface DialMeta {
  'dial:propertyOrder'?: number;
  /**
   * The control a string property is edited with. `textarea` draws a
   * multiline `Textarea`; without it a string is a single-line `Input`.
   */
  'dial:widget'?: SchemaWidget;
  /**
   * On an array of unique enum values: the order of the values matters. The
   * values keep the order they were chosen in, and the field shows them in a
   * list with "Move up" and "Move down" buttons. Without it the value follows
   * the order of the options.
   */
  'dial:ordered'?: boolean;
  [key: string]: unknown;
}

export interface JsonSchemaDef {
  $ref?: string;
  type?: string | string[];
  title?: string;
  description?: string;
  isHidden?: boolean;
  isProtected?: boolean;
  enumDisplay?: SchemaDisplayMode;
  enumOrientation?: SchemaOrientation;
  discriminatorDisplay?: SchemaDisplayMode;
  discriminatorOrientation?: SchemaOrientation;
  default?: unknown;
  const?: unknown;
  enum?: unknown[];
  /**
   * The longest string the schema accepts, in characters (Unicode code
   * points). A string field shows a `used / maxLength` counter under it.
   */
  maxLength?: number;
  /**
   * A JSON Schema format (`uri`, `email`, `date-time`, …). A string with a
   * standard format stays a single-line `Input` under `multilineMinLength`.
   */
  format?: string;
  /**
   * An ECMA-262 regular expression the string matches. One anchored as
   * `^…$` that cannot match a line break keeps the field a single-line
   * `Input` under `multilineMinLength`.
   */
  pattern?: string;
  properties?: Record<string, JsonSchemaDef>;
  required?: string[];
  items?: JsonSchemaDef;
  /**
   * The array holds each value once. With `items` an enum, the field is one
   * control (checkboxes, or a multi-select for many options) that cannot pick
   * a value twice.
   */
  uniqueItems?: boolean;
  /** The fewest items the array accepts; a field with fewer shows as invalid. */
  minItems?: number;
  /** The most items the array accepts; an enum array disables the other choices once it is full. */
  maxItems?: number;
  oneOf?: JsonSchemaDef[];
  anyOf?: JsonSchemaDef[];
  allOf?: JsonSchemaDef[];
  discriminator?: {
    propertyName: string;
    mapping: Record<string, string>;
  };
  'dial:meta'?: DialMeta;
  'dial:resource'?: boolean;
  acceptableResourceTypes?: string[];
  [key: string]: unknown;
}

export interface JsonSchema extends JsonSchemaDef {
  $defs?: Record<string, JsonSchemaDef>;
}

/**
 * One option of an enum field: an `enum` entry, or one `const` branch of a
 * `oneOf` / `anyOf` of labelled constants.
 */
export interface SchemaEnumOption {
  /** The value written to the form, with its JSON type: the `enum` entry or the branch's `const`. */
  value: unknown;
  /** The branch's `title` (the `en` text of a language map), or else the value as text. */
  label: string;
  /** The branch's `description`, shown under the option. */
  description?: string;
}

export interface ValidationError {
  /** RFC 6901 JSON Pointer of the field, from the root value (`/items/0/name`). */
  path: string;
  message: string;
}

export interface SchemaRendererTexts {
  noItemSchema: string;
  noItemsYet: string;
  addItem: string;
  selectTypeToAdd: string;
  noConfigurableProperties: string;
  noFieldsYet: string;
  keyColumnHeader: string;
  valueColumnHeader: string;
  addField: string;
  keyInputPlaceholder: string;
  stringInputPlaceholder: string;
  integerInputPlaceholder: string;
  numberInputPlaceholder: string;
  enumSelectPlaceholder: string;
  selectTypePlaceholder: string;
  removeItemAriaLabel: string;
  /** Accessible name of an array item's "Move up" button; the item title is appended. */
  moveItemUpAriaLabel: string;
  /** Accessible name of an array item's "Move down" button; the item title is appended. */
  moveItemDownAriaLabel: string;
  /**
   * Screen reader announcement after an array item is moved. `{position}` is
   * replaced with the item's new 1-based position, `{total}` with the item count.
   */
  itemMovedAnnouncement: string;
  removeFieldAriaLabel: string;
  typeColumnHeader: string;
  entryTypeString: string;
  entryTypeNumber: string;
  entryTypeBoolean: string;
  entryTypeNull: string;
  entryTypeObject: string;
  entryTypeArray: string;
  entryTypeChangeWarning: string;
  booleanTrueOption: string;
  booleanFalseOption: string;
  invalidJsonError: string;
  /**
   * Counter under a string field whose schema sets `maxLength`. `{count}` is
   * replaced with the characters used, `{max}` with `maxLength`. An empty
   * string turns the counter off.
   */
  characterCount: string;
  /**
   * Caption under an array of unique enum values with both `minItems` and
   * `maxItems`. `{min}` and `{max}` are replaced with the limits. An empty
   * string turns it off, as for the next three keys.
   */
  selectionCountRange: string;
  /** Caption for an enum array with only `minItems` (`{min}`). */
  selectionCountMin: string;
  /** Caption for an enum array with only `maxItems` (`{max}`). */
  selectionCountMax: string;
  /** Caption for an enum array whose `minItems` equals its `maxItems` (`{count}`). */
  selectionCountExact: string;
  /** Visible name of the list that orders the values of a `dial:ordered` enum array. */
  selectionOrderLabel: string;
}
