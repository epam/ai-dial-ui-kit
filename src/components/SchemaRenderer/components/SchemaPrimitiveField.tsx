import { useId, type FC } from 'react';

import { CaptionText } from '@/components/CaptionText/CaptionText';
import { Input } from '@/components/Input/Input';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import { PasswordInput } from '@/components/PasswordInput/PasswordInput';
import { RadioGroup } from '@/components/RadioGroup/RadioGroup';
import { Select } from '@/components/Select/Select';
import { Switch } from '@/components/Switch/Switch';
import { Textarea, TextareaResize } from '@/components/Textarea/Textarea';
import type { JsonSchemaDef, SchemaEnumOption } from '@/models/json-schema';
import { CaptionType } from '@/types/caption';
import {
  JsonSchemaType,
  SchemaDisplayMode,
  SchemaOrientation,
} from '@/types/json-schema';
import { RadioGroupOrientation } from '@/types/radio-group';
import { mergeClasses } from '@/utils/merge-classes';
import { useSchemaContext } from '../context';
import { getSchemaEnumOptions } from '../utils/enum-options';
import {
  countCharacters,
  formatCharacterCount,
  getMaxLength,
  isMultilineString,
} from '../utils/string-field';

export interface SchemaPrimitiveFieldProps {
  schema: JsonSchemaDef;
  value: unknown;
  onChange: (value: unknown) => void;
  invalid?: boolean;
  id?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
}

const toSingleValue = (next: string | string[]): string | undefined =>
  typeof next === 'string' ? next : next[0];

const toInputValue = (value: unknown): string =>
  value !== undefined && value !== null ? String(value) : '';

const toNumber = (next?: number | string): number | undefined =>
  next !== undefined ? Number(next) : undefined;

/** The key a `Select` or `RadioGroup` knows an enum option by. */
const toOptionKey = (option: SchemaEnumOption): string => String(option.value);

/**
 * The key of the option the value picks: the option equal to it, so a `null`
 * const can be selected, or else its text, as an enum compared it before.
 */
const toSelectedKey = (
  options: SchemaEnumOption[],
  value: unknown,
): string | undefined => {
  const option = options.find((candidate) => candidate.value === value);
  if (option) return toOptionKey(option);
  return value != null ? String(value) : undefined;
};

/** The option's own value, so a number or a boolean keeps its type. */
const toOptionValue = (
  options: SchemaEnumOption[],
  key: string | undefined,
): unknown =>
  key === undefined
    ? undefined
    : (options.find((option) => toOptionKey(option) === key)?.value ?? key);

/*
 * `.dial-kit-input` and `.dial-kit-textarea` are unlayered, so only an
 * `!important` utility beats them: `h-auto` lifts their fixed 40px height so
 * `field-sizing: content` can grow the area with its text up to `max-h-80`,
 * where it scrolls, and `whitespace-pre-wrap` restores the line breaks their
 * `white-space: normal` would collapse. Without `field-sizing` support the area
 * keeps the 120px minimum height, scrolls, and can be resized vertically.
 */
const multilineClassName =
  '!h-auto field-sizing-content max-h-80 !whitespace-pre-wrap';

/*
 * A read-only text area stays focusable, so long text can be scrolled, selected
 * and copied, and keeps full-contrast text; the sunken background matches the
 * disabled controls around it.
 */
const readonlyMultilineClassName = '!bg-layer-sunken';

/**
 * A plain string: a single-line `Input`, or a `Textarea` when the schema asks
 * for one, with a `used / maxLength` counter under it when the schema sets
 * `maxLength` and `texts.characterCount` is not empty. Typing past the limit
 * is allowed; the field turns invalid.
 */
const SchemaStringControl: FC<SchemaPrimitiveFieldProps> = ({
  schema,
  value,
  onChange,
  invalid,
  id,
  ariaLabel,
  ariaDescribedBy,
}) => {
  const {
    texts,
    readonly = false,
    inputClassName,
    multilineMinLength,
  } = useSchemaContext();
  const counterId = useId();
  const text = toInputValue(value);
  const maxLength = getMaxLength(schema);
  const used = countCharacters(text);
  const isOverLimit = maxLength !== undefined && used > maxLength;
  // an empty `texts.characterCount` turns the counter off
  const showsCounter = maxLength !== undefined && texts.characterCount !== '';
  const describedBy =
    [ariaDescribedBy, showsCounter ? counterId : undefined]
      .filter(Boolean)
      .join(' ') || undefined;

  const control = isMultilineString(schema, multilineMinLength) ? (
    <Textarea
      id={id}
      aria-label={ariaLabel}
      aria-describedby={describedBy}
      value={text}
      invalid={invalid || isOverLimit}
      readOnly={readonly}
      onChange={(v) => onChange(v || undefined)}
      placeholder={texts.stringInputPlaceholder}
      resize={TextareaResize.Vertical}
      containerClassName={inputClassName}
      className={mergeClasses(
        multilineClassName,
        readonly && readonlyMultilineClassName,
      )}
    />
  ) : (
    <Input
      id={id}
      aria-label={ariaLabel}
      aria-describedby={describedBy}
      value={text}
      invalid={invalid || isOverLimit}
      disabled={readonly}
      onChange={(v) => onChange(v ?? undefined)}
      placeholder={texts.stringInputPlaceholder}
      containerClassName={inputClassName}
    />
  );

  if (!showsCounter) return control;

  return (
    <div className="flex flex-col gap-1">
      {control}
      <CaptionText
        id={counterId}
        text={formatCharacterCount(texts.characterCount, used, maxLength)}
        variant={isOverLimit ? CaptionType.Error : CaptionType.Description}
        className="self-end tabular-nums"
      />
    </div>
  );
};

/**
 * Renders a single primitive schema field: string, integer, number, boolean, enum, or const.
 * - `dial:resource` with `acceptableResourceTypes` → select over the live resource options
 * - `isProtected: true` → masked password input
 * - `enum` + `enumDisplay: 'radio'` → radio group (`enumOrientation: 'row'` lays it out horizontally)
 * - `enum` without `enumDisplay` → select
 * - a `oneOf` / `anyOf` of `const` branches (see `isLabelledEnumSchema`) →
 *   the same select or radio group, labelled with each branch's `title`
 * - an enum option keeps its JSON type: picking `2` writes the number `2`
 * - `const` → disabled read-only input
 * - `"dial:meta": { "dial:widget": "textarea" }`, or `maxLength` at least the
 *   renderer's `multilineMinLength` → multiline `Textarea`, read-only rather than disabled;
 *   the threshold skips a string with a standard `format` or a `^…$` `pattern`
 *   that cannot match a line break
 * - `maxLength` on a plain string → `used / maxLength` counter under the field,
 *   invalid past the limit without blocking typing
 * aliases: SchemaInputField|PrimitiveSchemaField
 * Design system 2.0
 *
 * @example
 * ```tsx
 * <SchemaPrimitiveField
 *   schema={{ type: 'string', enum: ['a', 'b'], enumDisplay: 'radio', enumOrientation: 'row' }}
 *   value="a"
 *   onChange={(v) => console.log(v)}
 *   ariaLabel="Mode"
 * />
 * ```
 *
 * @param schema - The resolved JSON Schema definition; supports `isProtected`, `enumDisplay`, `enumOrientation`, labelled `const` branches, `maxLength` and `dial:meta` `dial:widget`
 * @param value - Current field value
 * @param onChange - Called with the new value when the field changes
 * @param [invalid] - Whether the field has a validation error (applies error styling)
 * @param [id] - Id of the control, for a visible label to point at
 * @param [ariaLabel] - Accessible name of the control
 * @param [ariaDescribedBy] - Ids of the field's errors, linked to every control
 */
export const SchemaPrimitiveField: FC<SchemaPrimitiveFieldProps> = ({
  schema,
  value,
  onChange,
  invalid,
  id,
  ariaLabel,
  ariaDescribedBy,
}) => {
  const {
    texts,
    readonly = false,
    inputClassName,
    acceptableResourceTypes,
  } = useSchemaContext();
  const isConst = schema.const !== undefined;
  const enumOptions = getSchemaEnumOptions(schema);
  const hasEnum = enumOptions.length > 0;
  const selectedKey = toSelectedKey(enumOptions, value);

  const isResourceField =
    schema['dial:resource'] === true &&
    Array.isArray(schema.acceptableResourceTypes) &&
    schema.acceptableResourceTypes.length > 0;

  if (
    isResourceField &&
    (schema.type === JsonSchemaType.String || schema.type === undefined)
  ) {
    const resourceOptions = (schema.acceptableResourceTypes ?? []).flatMap(
      (resourceType) => {
        const entries = acceptableResourceTypes?.[resourceType];
        return Array.isArray(entries)
          ? entries.map((entry) => {
              const strVal = String(entry);
              return { value: strVal, label: strVal };
            })
          : [];
      },
    );

    return (
      <Select
        id={id}
        ariaLabel={ariaLabel}
        ariaDescribedBy={ariaDescribedBy}
        options={resourceOptions}
        value={value != null ? String(value) : undefined}
        invalid={invalid}
        disabled={readonly}
        onChange={(next) => onChange(toSingleValue(next))}
        placeholder={texts.enumSelectPlaceholder}
        className={inputClassName}
      />
    );
  }

  if (isConst) {
    return (
      <Input
        id={id}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        value={String(schema.const ?? '')}
        invalid={invalid}
        disabled
        containerClassName={inputClassName}
      />
    );
  }

  if (hasEnum && schema.enumDisplay === SchemaDisplayMode.Radio) {
    return (
      <RadioGroup
        id={id}
        ariaLabel={ariaLabel}
        ariaDescribedBy={ariaDescribedBy}
        invalid={invalid}
        items={enumOptions.map((option) => ({
          value: toOptionKey(option),
          label: option.label,
          caption: option.description,
        }))}
        value={selectedKey}
        orientation={
          schema.enumOrientation === SchemaOrientation.Row
            ? RadioGroupOrientation.Row
            : RadioGroupOrientation.Column
        }
        disabled={readonly}
        onChange={(selected) => onChange(toOptionValue(enumOptions, selected))}
      />
    );
  }

  if (hasEnum) {
    return (
      <Select
        id={id}
        ariaLabel={ariaLabel}
        ariaDescribedBy={ariaDescribedBy}
        options={enumOptions.map((option) => ({
          value: toOptionKey(option),
          label: option.label,
          description: option.description,
        }))}
        value={selectedKey}
        invalid={invalid}
        disabled={readonly}
        onChange={(next) =>
          onChange(toOptionValue(enumOptions, toSingleValue(next)))
        }
        placeholder={texts.enumSelectPlaceholder}
        className={inputClassName}
      />
    );
  }

  switch (schema.type) {
    case JsonSchemaType.Boolean:
      return (
        <Switch
          id={id}
          aria-label={ariaLabel}
          aria-describedby={ariaDescribedBy}
          aria-invalid={invalid || undefined}
          isOn={Boolean(value)}
          disabled={readonly}
          onChange={(v) => onChange(v)}
        />
      );
    case JsonSchemaType.Integer:
    case JsonSchemaType.Number:
      return (
        <NumberInput
          id={id}
          aria-label={ariaLabel}
          aria-describedby={ariaDescribedBy}
          integer={schema.type === JsonSchemaType.Integer}
          value={toInputValue(value)}
          invalid={invalid}
          disabled={readonly}
          onChange={(v) => onChange(toNumber(v))}
          placeholder={
            schema.type === JsonSchemaType.Integer
              ? texts.integerInputPlaceholder
              : texts.numberInputPlaceholder
          }
          containerClassName={inputClassName}
        />
      );
    default:
      if (schema.isProtected) {
        return (
          <PasswordInput
            id={id}
            aria-label={ariaLabel}
            aria-describedby={ariaDescribedBy}
            value={toInputValue(value)}
            invalid={invalid}
            disabled={readonly}
            onChange={(v) => onChange(v ?? undefined)}
            placeholder={texts.stringInputPlaceholder}
            containerClassName={inputClassName}
          />
        );
      }
      return (
        <SchemaStringControl
          schema={schema}
          value={value}
          onChange={onChange}
          invalid={invalid}
          id={id}
          ariaLabel={ariaLabel}
          ariaDescribedBy={ariaDescribedBy}
        />
      );
  }
};
