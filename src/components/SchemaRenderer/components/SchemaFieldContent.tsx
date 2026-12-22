import {
  useContext,
  useId,
  useLayoutEffect,
  type FC,
  type ReactElement,
} from 'react';

import { ErrorText } from '@/components/CaptionText/CaptionText';
import { JsonSchemaType } from '@/types/json-schema';
import {
  isMissingRequiredValue,
  isObjectType,
  resolveRef,
  toRequiredMessage,
} from '@/utils/json-schema';
import {
  getDisplayedErrors,
  getExactErrors,
  isPathTouched,
  SchemaPointerContext,
  useSchemaContext,
} from '../context';
import type { SchemaFieldContentProps, SchemaFieldControl } from '../types';
import { getUniqueEnumArrayOptions } from '../utils/enum-array';
import { isLabelledEnumSchema } from '../utils/enum-options';
import { toPointer } from '../utils/schema-path';
import { SchemaAnyOfEditor } from './SchemaAnyOfEditor';
import { SchemaArrayEditor } from './SchemaArrayEditor';
import { SchemaEnumArrayField } from './SchemaEnumArrayField';
import { SchemaErrorList, toErrorIds } from './SchemaErrorList';
import { SchemaJsonEditor } from './SchemaJsonEditor';
import { SchemaKeyValueEditor } from './SchemaKeyValueEditor';
import { SchemaObjectEditor } from './SchemaObjectEditor';
import { SchemaOneOfEditor } from './SchemaOneOfEditor';
import { SchemaPrimitiveField } from './SchemaPrimitiveField';

/**
 * The control with `id`, or for a radio or checkbox group, which names its
 * inputs after its id, the first checked input or else the first one.
 */
const findControl = (id: string): HTMLElement | null => {
  const element = document.getElementById(id);
  if (element) return element;
  const inputs = [...document.getElementsByName(id)] as HTMLInputElement[];
  return inputs.find((input) => input.checked) ?? inputs[0] ?? null;
};

/**
 * Routes a resolved schema to the editor that renders it.
 * aliases: SchemaEditorRouter|SchemaContentDispatcher
 * Design system 2.0
 *
 * An array with `uniqueItems: true` whose items are an enum is one
 * {@link SchemaEnumArrayField}, not a list of items; like a primitive, it
 * shows its errors under the control, including those of its items
 * (`/tabs/2`), and links them to it.
 *
 * @example
 * ```tsx
 * <SchemaFieldContent
 *   schema={{ type: 'string' }}
 *   value="hello"
 *   onChange={(v) => console.log(v)}
 *   path={['name']}
 *   level={1}
 *   ariaLabel="Name"
 * />
 * ```
 *
 * @param schema - The JSON Schema definition to render
 * @param value - Current field value
 * @param onChange - Called with the updated value when the field changes
 * @param path - Field path segments used for validation error tracking
 * @param level - Nesting depth passed to child editor components
 * @param [required] - Whether the field is required (passed to primitive fields for error styling)
 * @param [suppressInlineError=false] - Leaves the required error to the caller, which renders it under its own label
 * @param [fieldId] - Id given to the control, for a visible label to point at; generated when omitted
 * @param [ariaLabel] - Accessible name of the control
 * @param [ariaDescribedBy] - Id of an error the caller renders outside the control, linked to a primitive control
 */
export const SchemaFieldContent: FC<SchemaFieldContentProps> = ({
  schema,
  value,
  onChange,
  path,
  level,
  required,
  suppressInlineError = false,
  fieldId,
  ariaLabel,
  ariaDescribedBy,
}) => {
  const inlineErrorId = useId();
  const generatedFieldId = useId();
  const {
    rootSchema,
    renderField,
    markTouched,
    touchedPaths,
    skipUntouched,
    readonly = false,
    errors,
    registerField,
    isRendered,
  } = useSchemaContext();
  const resolved = resolveRef(schema, rootSchema);
  const pathStr = toPointer(path);
  // a oneOf or anyOf variant repeats its parent's path; the outer one owns it
  const isPathOwner = useContext(SchemaPointerContext) !== pathStr;
  const controlId = fieldId ?? generatedFieldId;

  useLayoutEffect(() => {
    if (!isPathOwner || !registerField) return undefined;
    return registerField(pathStr, {
      getFocusTarget: () => findControl(controlId),
    });
  }, [isPathOwner, registerField, pathStr, controlId]);

  const handleChange = (v: unknown) => {
    markTouched?.(pathStr);
    onChange(v);
  };

  const exactErrors = getExactErrors(errors, pathStr);
  const displayedErrors = isPathOwner
    ? getDisplayedErrors(errors, pathStr, isRendered)
    : [];
  const isRequiredInvalid =
    isPathTouched(pathStr, touchedPaths, skipUntouched) &&
    Boolean(required) &&
    isMissingRequiredValue(value);

  const editorProps = {
    schema: resolved,
    value,
    onChange: handleChange,
    path,
    level,
  };

  let defaultElement: ReactElement;
  let isPrimitive = false;
  // a oneOf / anyOf of labelled constants is an enum, not a choice of variants
  const isLabelledEnum = isLabelledEnumSchema(resolved);
  const enumArrayOptions = getUniqueEnumArrayOptions(resolved, rootSchema);

  if (resolved.oneOf && !isLabelledEnum) {
    defaultElement = (
      <SchemaOneOfEditor {...editorProps} ariaLabel={ariaLabel} />
    );
  } else if (
    resolved.anyOf &&
    !isLabelledEnum &&
    resolved.type !== JsonSchemaType.Object
  ) {
    defaultElement = (
      <SchemaAnyOfEditor {...editorProps} ariaLabel={ariaLabel} />
    );
  } else if (isObjectType(resolved)) {
    const hasAdditionalProps =
      resolved.additionalProperties != null &&
      resolved.additionalProperties !== false;
    const hasNoFixedProps =
      !resolved.properties || Object.keys(resolved.properties).length === 0;

    if (hasAdditionalProps && hasNoFixedProps) {
      defaultElement = <SchemaKeyValueEditor {...editorProps} />;
    } else if (hasNoFixedProps && resolved.additionalProperties !== false) {
      defaultElement = (
        <SchemaJsonEditor
          value={value}
          onChange={handleChange}
          id={controlId}
          ariaLabel={ariaLabel}
        />
      );
    } else {
      defaultElement = <SchemaObjectEditor {...editorProps} />;
    }
  } else if (resolved.type === JsonSchemaType.Array && !enumArrayOptions) {
    defaultElement = <SchemaArrayEditor {...editorProps} />;
  } else {
    // a primitive, or an enum array: one control with its errors under it
    isPrimitive = true;
    const primitiveErrorMessage =
      !suppressInlineError && isRequiredInvalid
        ? toRequiredMessage(resolved.title ?? ariaLabel ?? 'Field')
        : undefined;
    // a labelled field draws its external errors under its own label
    const inlineExternalErrors = suppressInlineError ? [] : displayedErrors;
    const externalErrorIdPrefix = `${inlineErrorId}-external`;
    const inlineDescribedBy = [
      primitiveErrorMessage ? inlineErrorId : undefined,
      ...toErrorIds(externalErrorIdPrefix, inlineExternalErrors),
    ]
      .filter(Boolean)
      .join(' ');

    defaultElement = (
      <div className="flex flex-col gap-1">
        {enumArrayOptions ? (
          <SchemaEnumArrayField
            schema={resolved}
            options={enumArrayOptions}
            value={value}
            onChange={handleChange}
            invalid={isRequiredInvalid || displayedErrors.length > 0}
            id={controlId}
            ariaLabel={ariaLabel}
            ariaDescribedBy={inlineDescribedBy || ariaDescribedBy}
          />
        ) : (
          <SchemaPrimitiveField
            schema={resolved}
            value={value}
            onChange={handleChange}
            invalid={isRequiredInvalid || displayedErrors.length > 0}
            id={controlId}
            ariaLabel={ariaLabel}
            ariaDescribedBy={inlineDescribedBy || ariaDescribedBy}
          />
        )}
        <ErrorText id={inlineErrorId} text={primitiveErrorMessage} />
        <SchemaErrorList
          messages={inlineExternalErrors}
          idPrefix={externalErrorIdPrefix}
        />
      </div>
    );
  }

  const field: SchemaFieldControl = {
    value,
    onChange: handleChange,
    fieldId: controlId,
    ariaInvalid: isRequiredInvalid || exactErrors.length > 0,
    ariaDescribedBy: ariaDescribedBy ?? '',
    readonly,
    errors: exactErrors,
  };
  const element = renderField
    ? (renderField(path, resolved, defaultElement, field) as ReactElement)
    : defaultElement;
  // a section shows its external errors at the top of its content; a custom
  // control receives them in `field.errors` and shows them itself. The wrapper
  // stays while the errors come and go, so the section's fields are not
  // remounted and keep focus when a host clears the errors on an edit.
  const showsSectionErrors =
    !isPrimitive && !suppressInlineError && element === defaultElement;

  return (
    <SchemaPointerContext.Provider value={pathStr}>
      {showsSectionErrors ? (
        <div className="flex flex-col gap-3">
          <SchemaErrorList messages={displayedErrors} />
          {element}
        </div>
      ) : (
        element
      )}
    </SchemaPointerContext.Provider>
  );
};
