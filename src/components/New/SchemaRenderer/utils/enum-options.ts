import type { JsonSchemaDef, SchemaEnumOption } from '@/models/json-schema';

/** The text of a name that is a plain string or a locale -> text map. */
const toDisplayText = (value: unknown): string | undefined => {
  if (typeof value === 'string') return value || undefined;
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const map = value as Record<string, unknown>;
    const preferred = map.en;
    if (typeof preferred === 'string' && preferred) return preferred;
    return Object.values(map).find(
      (text): text is string => typeof text === 'string' && text !== '',
    );
  }
  return undefined;
};

/**
 * Keys a labelled constant branch may carry besides `const`: annotations, and
 * `type`, which generators such as zod-to-json-schema and pydantic emit next
 * to `const`. Any other keyword makes the branch a real variant.
 */
const CONST_BRANCH_KEYS = new Set([
  'const',
  'title',
  'description',
  'type',
  '$comment',
  'dial:meta',
]);

type ConstValue = string | number | boolean | null;

const isConstValue = (value: unknown): value is ConstValue =>
  value === null ||
  typeof value === 'string' ||
  typeof value === 'number' ||
  typeof value === 'boolean';

const isConstBranch = (branch: JsonSchemaDef): boolean =>
  typeof branch === 'object' &&
  branch !== null &&
  'const' in branch &&
  isConstValue(branch.const) &&
  Object.keys(branch).every((key) => CONST_BRANCH_KEYS.has(key));

/** The `oneOf`, or else the `anyOf`, when every branch is a labelled constant. */
const getConstBranches = (
  schema: JsonSchemaDef,
): JsonSchemaDef[] | undefined => {
  const branches = schema.oneOf ?? schema.anyOf;
  return Array.isArray(branches) &&
    branches.length > 0 &&
    branches.every(isConstBranch)
    ? branches
    : undefined;
};

/**
 * Whether a schema is an enum of labelled constants: a `oneOf` (or `anyOf`)
 * whose every branch has a string, number, boolean or `null` `const` and
 * nothing else but `title`, `description`, `type`, `$comment` and `dial:meta`.
 * `SchemaRenderer` draws such a schema with the enum `Select` or radio group,
 * not the variant editor.
 *
 * @example
 * ```ts
 * isLabelledEnumSchema({
 *   type: 'string',
 *   oneOf: [
 *     { const: 'my_files', title: 'My files' },
 *     { const: 'shared', title: 'Shared' },
 *   ],
 * }); // true
 * ```
 */
export const isLabelledEnumSchema = (schema: JsonSchemaDef): boolean =>
  getConstBranches(schema) !== undefined;

/**
 * The options of an enum field, in schema order: one per `enum` entry,
 * labelled with its value, or one per branch of a labelled-constant `oneOf` /
 * `anyOf` (see {@link isLabelledEnumSchema}), labelled with its `title`. A
 * `title` that is a language map shows its `en` text, or else its first one; a
 * branch without a `title` shows its value. Returns `[]` for any other schema.
 * Pass a resolved schema: a `$ref` is not followed.
 *
 * @example
 * ```ts
 * getSchemaEnumOptions({
 *   type: 'integer',
 *   oneOf: [{ const: 1, title: 'Low' }, { const: 3 }],
 * });
 * // [{ value: 1, label: 'Low' }, { value: 3, label: '3' }]
 * ```
 */
export const getSchemaEnumOptions = (
  schema: JsonSchemaDef,
): SchemaEnumOption[] => {
  const branches = getConstBranches(schema);
  if (branches) {
    return branches.map((branch) => {
      const description = toDisplayText(branch.description);
      return {
        value: branch.const,
        label: toDisplayText(branch.title) ?? String(branch.const),
        ...(description ? { description } : {}),
      };
    });
  }
  return Array.isArray(schema.enum)
    ? schema.enum.map((value) => ({ value, label: String(value) }))
    : [];
};
