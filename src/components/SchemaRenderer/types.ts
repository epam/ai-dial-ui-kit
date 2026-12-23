import type { ReactElement, ReactNode, Ref } from 'react';

import type {
  JsonSchema,
  JsonSchemaDef,
  SchemaRendererTexts,
} from '@/models/json-schema';
import type { SchemaRendererVariant } from '@/types/json-schema';

/**
 * The field a `renderField` override draws. Bind a custom control to it and it
 * behaves like a built-in one.
 */
export interface SchemaFieldControl {
  /** The field's current value. */
  value: unknown;
  /**
   * Writes a new value through the renderer, exactly as a built-in control
   * does: it updates the form value, marks the path touched, and emits
   * `onChange` and `onPropertyChange`.
   */
  onChange: (value: unknown) => void;
  /** Id for the control; the field's label points at it when the renderer draws one. */
  fieldId: string;
  /** Whether the field has a required error or an external error. */
  ariaInvalid: boolean;
  /** Ids of the field's own error and description; '' when none. */
  ariaDescribedBy: string;
  /** Whether the form is read-only. */
  readonly: boolean;
  /** External messages at this exact path, already localized by the consumer. */
  errors: readonly string[];
}

export type SchemaRenderField = (
  path: string[],
  schema: JsonSchemaDef,
  defaultElement: ReactElement,
  field: SchemaFieldControl,
) => ReactNode;

/** Imperative handle of a `SchemaRenderer`, reached through its `ref`. */
export interface SchemaRendererHandle {
  /**
   * Expands the sections on the way, focuses the field (or, without one, its
   * nearest rendered ancestor) and scrolls it into view. Resolves `false`,
   * changing nothing, when nothing on the path is rendered.
   */
  focusPath: (path: string[]) => Promise<boolean>;
}

export interface SchemaRendererProps {
  schema: JsonSchema;
  /**
   * Controlled form value. When set, the form shows it and follows every new
   * value passed in, so the consumer can reset it without remounting.
   * `defaultValue` and the schema defaults are ignored, and `onDefaultValues`
   * is not called. Pass back what `onChange` emitted to keep editing.
   */
  value?: Record<string, unknown>;
  defaultValue?: Record<string, unknown>;
  texts?: Partial<SchemaRendererTexts>;
  className?: string;
  readonly?: boolean;
  defaultExpanded?: boolean;
  /** Additional classes for the container of every text, number and select field. */
  inputClassName?: string;
  /**
   * `Sections` (default) — every top-level property is a collapsible section card.
   * `Flat` — primitive top-level properties render as labelled fields; object and
   * array properties still use collapsible sections.
   * `FlatSections` — every top-level property renders under a plain heading.
   */
  variant?: SchemaRendererVariant;
  /**
   * When `true`, required-field errors are only shown after the user has interacted
   * with a field. When `false` (default), all unfilled required fields are highlighted immediately.
   */
  skipUntouched?: boolean;
  /**
   * When `true`, every array item gets "Move up" and "Move down" buttons next to
   * its remove button, so the order of items can be changed. Off by default.
   * Hidden in a `readonly` form and for an array with one item.
   */
  reorderableArrays?: boolean;
  /**
   * Live resource options for schema properties flagged with `dial:resource: true`.
   * Keyed by the resource type name referenced in a property's `acceptableResourceTypes`
   * array; each value provides the selectable entries for that resource type (a string
   * array for string-typed properties).
   */
  acceptableResourceTypes?: Record<string, unknown>;
  /**
   * A string whose `maxLength` is at least this many characters is edited in
   * a multiline `Textarea`, as if its schema set
   * `"dial:meta": { "dial:widget": "textarea" }`. Off by default: only that
   * annotation selects the text area.
   *
   * A string whose schema rules out a line break stays a single-line `Input`
   * however long its `maxLength`: one with a standard JSON Schema `format`
   * (`uri`, `email`, `date-time`, …), or with a `pattern` anchored as `^…$`
   * that cannot match `\n` or `\r`, such as `^https?://\S+$`. A pattern like
   * `\S`, which asks only for one non-space character, does not count. The
   * annotation still wins.
   */
  multilineMinLength?: number;
  onChange?: (value: Record<string, unknown>) => void;
  onPropertyChange?: (path: string, value: unknown) => void;
  onDefaultValues?: (value: Record<string, unknown>) => void;
  /**
   * Override the rendered element for any field by path. The field's label and
   * error stay outside the element, so an override replaces the control only.
   * Return `defaultElement` to fall back to the built-in renderer.
   *
   * A custom control binds to `field`: `value` and `onChange` write through the
   * renderer like a built-in control, and `id={field.fieldId}`,
   * `aria-describedby={field.ariaDescribedBy}` and
   * `aria-invalid={field.ariaInvalid}` link it to the label and the errors the
   * renderer draws around it. An override with three parameters keeps working.
   * @param path - Array of schema property keys leading to this field (e.g. ['connection', 'token'])
   * @param schema - The resolved JSON Schema definition for this field
   * @param defaultElement - The element that would be rendered without customization
   * @param field - The field's value, change callback, ids, error state and external errors
   */
  renderField?: SchemaRenderField;
  /**
   * External error messages, keyed by the RFC 6901 JSON Pointer of the field
   * from the root value (`''` for the root, `/config/announcement.title`).
   * Messages are shown at their field, linked to its control, and counted in
   * the error badge of every section above it; a pointer with no rendered field
   * shows at its nearest rendered ancestor. Shown regardless of `skipUntouched`.
   * Messages are not translated: pass them localized.
   */
  errors?: Readonly<Record<string, readonly string[]>>;
  /** Handle with `focusPath`, which expands, focuses and scrolls to a field. */
  ref?: Ref<SchemaRendererHandle>;
}

export interface SchemaFieldContentProps {
  schema: JsonSchemaDef;
  value: unknown;
  onChange: (value: unknown) => void;
  path: string[];
  level: number;
  required?: boolean;
  suppressInlineError?: boolean;
  /** The id given to a primitive control, so a visible label can point at it. */
  fieldId?: string;
  /**
   * Accessible name for the control. Sections, array items and key-value rows
   * have no visible label next to their control, so this is what names it.
   */
  ariaLabel?: string;
  /** Id of an error the caller renders outside the control, linked to a primitive control as its description. */
  ariaDescribedBy?: string;
}

export interface SchemaFieldProps extends Omit<
  SchemaFieldContentProps,
  'fieldId' | 'ariaLabel' | 'ariaDescribedBy' | 'suppressInlineError'
> {
  label?: string;
}

export interface SchemaRendererContextValue {
  rootSchema: JsonSchema;
  texts: SchemaRendererTexts;
  readonly?: boolean;
  defaultExpanded?: boolean;
  inputClassName?: string;
  acceptableResourceTypes?: Record<string, unknown>;
  multilineMinLength?: number;
  renderField?: SchemaRenderField;
  touchedPaths?: ReadonlySet<string>;
  markTouched?: (path: string) => void;
  skipUntouched?: boolean;
  reorderableArrays?: boolean;
  errors?: Readonly<Record<string, readonly string[]>>;
  /** Registers a rendered field under its pointer; returns the unregister call. */
  registerField?: (pointer: string, entry: SchemaFieldEntry) => () => void;
  /** Registers a rendered section under its pointer; returns the unregister call. */
  registerSection?: (pointer: string, entry: SchemaSectionEntry) => () => void;
  /** Whether a field or a section is rendered at the pointer. */
  isRendered?: (pointer: string) => boolean;
}

/** A rendered field, as `focusPath` reaches it. */
export interface SchemaFieldEntry {
  /** Returns the element to focus, or `null` when there is none. */
  getFocusTarget: () => HTMLElement | null;
}

/** A rendered section, as `focusPath` reaches it. */
export interface SchemaSectionEntry {
  isExpanded: () => boolean;
  expand: () => void;
  /** Returns the section's toggle button. */
  getFocusTarget: () => HTMLElement | null;
}
