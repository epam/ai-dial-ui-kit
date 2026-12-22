import type {
  JsonSchema,
  JsonSchemaDef,
  SchemaEnumOption,
  SchemaRendererTexts,
} from '@/models/json-schema';
import { JsonSchemaType } from '@/types/json-schema';
import { resolveRef } from '@/utils/json-schema';
import { getSchemaEnumOptions } from './enum-options';

/**
 * The most options an array of unique enum values lists as checkboxes; with
 * more it is a multi-select, which can also be searched.
 */
export const SCHEMA_CHECKBOX_GROUP_MAX_OPTIONS = 8;

const isPrimitive = (value: unknown): boolean =>
  value === null || ['string', 'number', 'boolean'].includes(typeof value);

/**
 * The options of an array of unique enum values: an array schema with
 * `uniqueItems: true` whose `items` is an `enum` of strings, numbers, booleans
 * or `null`, or a `oneOf` / `anyOf` of labelled constants (see
 * `getSchemaEnumOptions`); an option listed twice is kept once. `undefined`
 * for any other schema, including an enum of objects or arrays, which keeps
 * the list of items. Pass a resolved array schema; a `$ref` in `items` is
 * followed.
 */
export const getUniqueEnumArrayOptions = (
  schema: JsonSchemaDef,
  rootSchema: JsonSchema,
): SchemaEnumOption[] | undefined => {
  if (
    schema.type !== JsonSchemaType.Array ||
    schema.uniqueItems !== true ||
    !schema.items
  ) {
    return undefined;
  }
  const options = getSchemaEnumOptions(
    resolveRef(schema.items, rootSchema),
  ).filter(
    (option, index, all) =>
      all.findIndex((other) => other.value === option.value) === index,
  );
  return options.length > 0 &&
    options.every((option) => isPrimitive(option.value))
    ? options
    : undefined;
};

/** Whether the array sets `"dial:meta": { "dial:ordered": true }`. */
export const isOrderedArraySchema = (schema: JsonSchemaDef): boolean =>
  schema['dial:meta']?.['dial:ordered'] === true;

/** The array's values, each once, in the order they first appear. */
export const toUniqueValues = (value: unknown): unknown[] =>
  Array.isArray(value) ? [...new Set<unknown>(value)] : [];

const toValueLabel = (value: unknown): string =>
  typeof value === 'string' ? value : JSON.stringify(value);

/**
 * The choices the field offers: the options, then every value of the array
 * that no option holds, labelled with its text. A value the schema does not
 * allow stays visible, so it can be cleared.
 */
export const toEnumArrayChoices = (
  options: SchemaEnumOption[],
  values: readonly unknown[],
): SchemaEnumOption[] => [
  ...options,
  ...values
    .filter((value) => !options.some((option) => option.value === value))
    .map((value) => ({ value, label: toValueLabel(value) })),
];

/**
 * The new value of the array once `chosen` is what is selected, each value
 * once. Without `ordered` it follows the order of `choices`. With `ordered`
 * the values already selected keep their order and the new ones go last.
 *
 * @example
 * ```ts
 * const choices = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
 * toEnumArrayValue(['b'], choices, ['b', 'a'], false); // ['a', 'b']
 * toEnumArrayValue(['b'], choices, ['b', 'a'], true); // ['b', 'a']
 * ```
 */
export const toEnumArrayValue = (
  current: readonly unknown[],
  choices: readonly SchemaEnumOption[],
  chosen: readonly unknown[],
  ordered: boolean,
): unknown[] => {
  const selected = new Set(chosen);
  if (!ordered) {
    return choices
      .map((choice) => choice.value)
      .filter((value) => selected.has(value));
  }
  const kept = toUniqueValues(current).filter((value) => selected.has(value));
  const added = toUniqueValues(chosen).filter((value) => !kept.includes(value));
  return [...kept, ...added];
};

/** The `minItems` and `maxItems` that limit anything; `minItems: 0` does not. */
export interface ItemLimits {
  min?: number;
  max?: number;
}

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

/** The array's `minItems` and `maxItems`, without the ones that limit nothing. */
export const getItemLimits = (schema: JsonSchemaDef): ItemLimits => ({
  ...(isCount(schema.minItems) && schema.minItems > 0
    ? { min: schema.minItems }
    : {}),
  ...(isCount(schema.maxItems) ? { max: schema.maxItems } : {}),
});

/** Whether `count` values are fewer than `minItems` or more than `maxItems`. */
export const isOutsideItemLimits = (
  count: number,
  { min, max }: ItemLimits,
): boolean =>
  (min !== undefined && count < min) || (max !== undefined && count > max);

/**
 * The caption that states the limits, from `texts`: `selectionCountRange`,
 * `selectionCountExact`, `selectionCountMin` or `selectionCountMax`. `''`
 * without limits, or when that text is empty.
 */
export const formatItemLimits = (
  texts: Pick<
    SchemaRendererTexts,
    | 'selectionCountRange'
    | 'selectionCountMin'
    | 'selectionCountMax'
    | 'selectionCountExact'
  >,
  { min, max }: ItemLimits,
): string => {
  if (min !== undefined && max !== undefined) {
    return min === max
      ? texts.selectionCountExact.replaceAll('{count}', String(min))
      : texts.selectionCountRange
          .replaceAll('{min}', String(min))
          .replaceAll('{max}', String(max));
  }
  if (min !== undefined) {
    return texts.selectionCountMin.replaceAll('{min}', String(min));
  }
  if (max !== undefined) {
    return texts.selectionCountMax.replaceAll('{max}', String(max));
  }
  return '';
};
