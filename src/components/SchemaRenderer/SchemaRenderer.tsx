import {
  type FC,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
} from 'react';

import { DEFAULT_SCHEMA_TEXTS } from '@/constants/schema-renderer';
import { DIAL_KIT_CLASS } from '@/constants/public-class-names';
import { SchemaRendererVariant } from '@/types/json-schema';
import {
  extractDefaults,
  isMissingRequiredValue,
  resolveRef,
  sortByPropertyOrder,
  toFieldLabel,
  validateRequired,
} from '@/utils/json-schema';
import { mergeClasses } from '@/utils/merge-classes';
import { SchemaErrorList } from './components/SchemaErrorList';
import { SchemaField } from './components/SchemaField';
import { SchemaFieldContent } from './components/SchemaFieldContent';
import { SchemaJsonEditor } from './components/SchemaJsonEditor';
import { SchemaSection } from './components/SchemaSection';
import {
  countErrorsWithin,
  getDisplayedErrors,
  isPathTouched,
  SchemaRendererContext,
} from './context';
import type { SchemaRendererProps } from './types';
import { useSchemaRegistry } from './use-schema-registry';
import { toPointer } from './utils/schema-path';

const flatHeadingClassName = 'dial-small-semi-text text-primary';

/**
 * Renders a JSON Schema as a form, with collapsible sections, required-field
 * validation and default values.
 * aliases: SchemaRenderer|JsonSchemaForm|SchemaForm
 * Design system 2.0
 *
 * Built only from 2.0 controls: `Input`, `Textarea`, `NumberInput`,
 * `PasswordInput`, `Select`, `Switch`, `RadioGroup` and `Checkbox`. A string
 * whose schema sets `"dial:meta": { "dial:widget": "textarea" }` is a
 * multiline `Textarea`, and one with `maxLength` shows a `used / maxLength`
 * counter.
 * An array with `uniqueItems: true` whose items are an enum is one control,
 * `Checkbox`es or a multi-select `Select`, that cannot pick a value twice and
 * shows its `minItems` / `maxItems`.
 * A value the schema does not describe — a key absent from `properties`, or an
 * object with no fixed properties — is edited as raw JSON in a monospace
 * `Textarea`.
 *
 * @example
 * ```tsx
 * <SchemaRenderer
 *   schema={mySchema}
 *   onChange={(v) => console.log(v)}
 *   onDefaultValues={(defaults) => console.log(defaults)}
 * />
 * ```
 *
 * @param schema - The root JSON Schema to render
 * @param [value] - Controlled form value; when set the form shows it, follows every new value and injects no defaults
 * @param [defaultValue] - Initial form value; if omitted, defaults are extracted from schema. Ignored when `value` is set
 * @param [texts] - Override any user-visible strings rendered by the component
 * @param [className] - Additional CSS classes for the root container
 * @param [readonly=false] - When true all inputs are disabled; sections remain collapsible
 * @param [defaultExpanded=true] - Initial expanded state for all collapsible sections
 * @param [inputClassName] - Additional classes for the container of every text, number and select field
 * @param [variant=SchemaRendererVariant.Sections] - `Sections` wraps every top-level property in a collapsible card; `Flat` renders primitives as labelled fields; `FlatSections` puts every property under a plain heading
 * @param [skipUntouched=false] - When true, required-field errors appear only after the user has interacted with a field
 * @param [reorderableArrays=false] - When true, array items get "Move up" and "Move down" buttons; not shown when readonly
 * @param [acceptableResourceTypes] - Live options for properties flagged with `dial:resource: true`, keyed by resource type
 * @param [multilineMinLength] - A string whose `maxLength` reaches this is a multiline `Textarea` without the `dial:widget` annotation, unless a standard `format` or a `^…$` `pattern` that cannot match a line break rules one out; off by default
 * @param [renderField] - Override the rendered control for any field by path; return `defaultElement` to fall back to built-in rendering
 * @param [onChange] - Called with the full form value on every change
 * @param [onPropertyChange] - Called with `(path, value)` for each individual top-level property change
 * @param [onDefaultValues] - Called once on mount with the resolved default values; not called when `value` is set
 * @param [errors] - External messages keyed by RFC 6901 JSON Pointer, shown at their field or its nearest rendered ancestor
 * @param [ref] - Handle whose `focusPath(path)` expands the sections on the way, focuses the field and scrolls it into view
 */
export const SchemaRenderer: FC<SchemaRendererProps> = ({
  schema,
  value: controlledValue,
  defaultValue,
  texts,
  className,
  readonly = false,
  defaultExpanded = true,
  inputClassName,
  variant = SchemaRendererVariant.Sections,
  onChange,
  onPropertyChange,
  onDefaultValues,
  renderField,
  skipUntouched = false,
  reorderableArrays = false,
  acceptableResourceTypes,
  multilineMinLength,
  errors: externalErrors,
  ref,
}) => {
  const mergedTexts = useMemo(
    () => ({ ...DEFAULT_SCHEMA_TEXTS, ...texts }),
    [texts],
  );

  const isControlled = controlledValue !== undefined;

  // computed once: the controlled value, the provided defaultValue, or the defaults the schema declares
  const initialValue = useMemo<Record<string, unknown>>(() => {
    if (controlledValue) return controlledValue;
    if (defaultValue) return defaultValue;
    return (extractDefaults(schema, schema) as Record<string, unknown>) ?? {};
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [value, setValue] = useState<Record<string, unknown>>(initialValue);
  // the last value received from `value` or emitted through `onChange`; a
  // controlled `value` that differs from it came from outside and replaces the state
  const [syncedValue, setSyncedValue] = useState(controlledValue);
  const [touchedPaths, setTouchedPaths] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [touchedSchema, setTouchedSchema] = useState(schema);

  if (isControlled && controlledValue !== syncedValue) {
    setSyncedValue(controlledValue);
    setValue(controlledValue);
  }
  // a controlled form starts over when the consumer passes another schema
  if (isControlled && schema !== touchedSchema) {
    setTouchedSchema(schema);
    setTouchedPaths(new Set());
  }

  const markTouched = useCallback((path: string) => {
    setTouchedPaths((prev) =>
      prev.has(path) ? prev : new Set([...prev, path]),
    );
  }, []);

  // fired once on mount to hand the default values to the parent; a controlled
  // consumer owns its defaults, so none are injected
  useEffect(() => {
    if (!isControlled) onDefaultValues?.(initialValue);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const { registerField, registerSection, isRendered, focusPath } =
    useSchemaRegistry(Object.keys(externalErrors ?? {}).length > 0);
  useImperativeHandle(ref, () => ({ focusPath }), [focusPath]);

  const handlePropertyChange = (key: string, newVal: unknown) => {
    const updated = { ...value, [key]: newVal };
    setValue(updated);
    if (isControlled) setSyncedValue(updated);
    onChange?.(updated);
    onPropertyChange?.(key, newVal);
  };

  const schemaPropertyKeys = new Set(Object.keys(schema.properties ?? {}));
  // keys present in the value but absent from the schema's declared properties
  const additionalPropertyKeys = Object.keys(value).filter(
    (key) => !schemaPropertyKeys.has(key),
  );

  const topLevelProperties = sortByPropertyOrder(
    Object.entries(schema.properties ?? {}).filter(
      ([, propSchema]) => !resolveRef(propSchema, schema).isHidden,
    ),
  );
  const topLevelRequired = schema.required ?? [];

  return (
    <SchemaRendererContext.Provider
      value={{
        rootSchema: schema,
        texts: mergedTexts,
        readonly,
        defaultExpanded,
        inputClassName,
        acceptableResourceTypes,
        multilineMinLength,
        renderField,
        touchedPaths,
        markTouched,
        skipUntouched,
        reorderableArrays,
        errors: externalErrors,
        registerField,
        registerSection,
        isRendered,
      }}
    >
      <div
        className={mergeClasses(
          'flex flex-col gap-4',
          className,
          DIAL_KIT_CLASS.schemaRenderer,
        )}
      >
        <SchemaErrorList
          messages={getDisplayedErrors(externalErrors, '', isRendered)}
        />
        {topLevelProperties.map(([key, propSchema]) => {
          const resolved = resolveRef(propSchema, schema);
          const propLabel =
            resolved.title ?? propSchema.title ?? toFieldLabel(key);
          const isRequired = topLevelRequired.includes(key);
          const propValue = value[key];
          const handleChange = (v: unknown) => handlePropertyChange(key, v);

          if (variant === SchemaRendererVariant.Flat) {
            return (
              <SchemaField
                key={key}
                schema={propSchema}
                value={propValue}
                onChange={handleChange}
                path={[key]}
                level={0}
                required={isRequired}
                label={propLabel}
              />
            );
          }

          if (variant === SchemaRendererVariant.FlatSections) {
            return (
              <section key={key} className="flex flex-col gap-3">
                <h2 className={flatHeadingClassName}>{propLabel}</h2>
                <SchemaFieldContent
                  schema={propSchema}
                  value={propValue}
                  onChange={handleChange}
                  path={[key]}
                  level={0}
                  required={isRequired}
                  ariaLabel={propLabel}
                />
              </section>
            );
          }

          const pointer = toPointer([key]);
          const errors = validateRequired(propValue, resolved, schema, pointer);
          const errorCount =
            isRequired && isMissingRequiredValue(propValue)
              ? Math.max(errors.length, 1)
              : errors.length;

          return (
            <SchemaSection
              key={key}
              title={propLabel}
              description={resolved.description}
              level={0}
              defaultExpanded={defaultExpanded}
              errorCount={
                (isPathTouched(pointer, touchedPaths, skipUntouched, true)
                  ? errorCount
                  : 0) + countErrorsWithin(externalErrors, pointer)
              }
              pointer={pointer}
            >
              <SchemaFieldContent
                schema={propSchema}
                value={propValue}
                onChange={handleChange}
                path={[key]}
                level={1}
                required={isRequired}
                ariaLabel={propLabel}
              />
            </SchemaSection>
          );
        })}

        {additionalPropertyKeys.map((key) => {
          const propLabel = toFieldLabel(key);
          const pointer = toPointer([key]);
          const editor = (
            <>
              <SchemaErrorList
                messages={getDisplayedErrors(
                  externalErrors,
                  pointer,
                  isRendered,
                )}
              />
              <SchemaJsonEditor
                value={value[key]}
                onChange={(v) => handlePropertyChange(key, v)}
                ariaLabel={propLabel}
              />
            </>
          );

          if (variant === SchemaRendererVariant.Sections) {
            return (
              <SchemaSection
                key={key}
                title={propLabel}
                level={0}
                defaultExpanded={defaultExpanded}
                errorCount={countErrorsWithin(externalErrors, pointer)}
                pointer={pointer}
              >
                {editor}
              </SchemaSection>
            );
          }

          return (
            <section key={key} className="flex flex-col gap-3">
              <h2 className={flatHeadingClassName}>{propLabel}</h2>
              {editor}
            </section>
          );
        })}
      </div>
    </SchemaRendererContext.Provider>
  );
};
