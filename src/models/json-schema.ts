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
  properties?: Record<string, JsonSchemaDef>;
  required?: string[];
  items?: JsonSchemaDef;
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
}
