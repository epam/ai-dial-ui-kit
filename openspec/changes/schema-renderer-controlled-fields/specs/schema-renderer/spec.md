## Purpose

`SchemaRenderer` renders and edits a JSON value from a JSON Schema the consumer may not own. This capability defines how a consumer drives the form, replaces a field's control, supplies errors, focuses a field, and how paths identify fields.

## ADDED Requirements

### Requirement: Controlled field override

`renderField` SHALL receive, as its fourth argument, a field control with the field's current `value`, an `onChange` callback, a `fieldId`, `ariaInvalid`, `ariaDescribedBy`, `readonly`, and the external `errors` at that exact path. Calling `onChange` SHALL update the form value, mark the path as touched, and emit `onChange` and `onPropertyChange` exactly as a built-in control's change does. A three-parameter override SHALL keep working unchanged. When the renderer draws a label for the field, the label SHALL point at `fieldId`.

#### Scenario: Custom control writes through the renderer

- **WHEN** an override renders its own input for `["settings", "name"]`, bound to `field.value` and `field.onChange`, and the user types "abc"
- **THEN** the input shows "abc", the consumer's `onChange` receives a value with `settings.name` set to "abc", and with `skipUntouched` the path counts as touched

#### Scenario: Accessible custom control

- **WHEN** a labelled field is overridden by a control that sets `id={field.fieldId}`, `aria-describedby={field.ariaDescribedBy}` and `aria-invalid={field.ariaInvalid}`, and the field is required and empty after being touched
- **THEN** the control is named by the field's visible label, is described by the required message, and is marked invalid

#### Scenario: Existing override unchanged

- **WHEN** a consumer passes `(path, schema, element) => element` as before
- **THEN** the form renders and behaves exactly as without the override

### Requirement: Controlled value

`SchemaRenderer` SHALL accept an optional `value`. While `value` is set, the form SHALL show it, SHALL update when a new `value` is passed, and SHALL NOT inject schema defaults or call `onDefaultValues`. Array items SHALL keep their stable keys and expanded state when the same item objects are passed back. Key-value maps and JSON fields SHALL show an externally changed value without discarding input the user is typing, unless the external value differs from the last value they emitted. Without `value`, behavior SHALL be unchanged.

#### Scenario: Reset from outside

- **WHEN** the consumer passes a new `value` with a different `title` after a publish
- **THEN** the title field shows the new value without the consumer changing the component's `key`

#### Scenario: No injected defaults

- **WHEN** the schema has `default: "x"` for `mode` and the controlled `value` has no `mode`
- **THEN** the `mode` field is empty and `onChange` is not called on mount

#### Scenario: Map follows an external change

- **WHEN** a key-value map field's controlled value gains an entry `beta: 1` from outside
- **THEN** the map shows a `beta` row with value 1

#### Scenario: Typing is not overwritten

- **WHEN** the user is typing invalid JSON in a JSON field and the parent re-renders with the same `value`
- **THEN** the typed text stays

### Requirement: External errors by path

`SchemaRenderer` SHALL accept an optional `errors` map from RFC 6901 JSON Pointers (from the root value) to lists of messages. A message for a rendered field SHALL be shown at that field, linked from its control through `aria-describedby`, with the control marked `aria-invalid`. Messages SHALL count in the error badge of every ancestor section, including collapsed ones. A message whose path has no rendered field SHALL be shown at the nearest rendered ancestor. External errors SHALL be shown regardless of `skipUntouched`. Every primitive control, including switches, radio groups and constant inputs, SHALL receive the description and invalid state.

#### Scenario: Error on a dotted property name

- **WHEN** `errors` is `{ "/config/announcement.title": ["Too long"] }` and the schema has a property named `announcement.title` under `config`
- **THEN** "Too long" is shown under that field only, not under a nested `announcement` → `title` field

#### Scenario: Error inside a collapsed section

- **WHEN** an error targets `/items/2/label` while the `items` section is collapsed
- **THEN** the `items` section header counts the error, and the message shows under item 3's label once the section is expanded

#### Scenario: Error at an unknown path

- **WHEN** an error targets `/config/unknownKey` and the schema does not describe `unknownKey`
- **THEN** the message is shown at the `config` section

#### Scenario: Error on a switch

- **WHEN** an error targets a boolean field rendered as a switch
- **THEN** the switch's accessible description includes the message and it is marked invalid

### Requirement: Focus a field by path

`SchemaRenderer` SHALL expose, through its `ref`, a `focusPath(path)` method that expands every collapsed ancestor section, focuses the field's control (or a custom field's element with its `fieldId`), scrolls it into view without animation under reduced motion, and resolves `true`. When the exact field has no rendered target it SHALL focus the nearest rendered ancestor and resolve `true`; when nothing on the path is rendered it SHALL change nothing and resolve `false`. The form SHALL NOT move focus on its own.

#### Scenario: Focus inside collapsed sections

- **WHEN** `focusPath(["features", "usage.limits", "enabled"])` is called while `features` is collapsed
- **THEN** `features` expands, the `enabled` switch receives focus, and the promise resolves `true`

#### Scenario: Custom field focus

- **WHEN** `focusPath` targets a path whose override renders an element with `id={field.fieldId}`
- **THEN** that element receives focus

#### Scenario: Nothing to focus

- **WHEN** `focusPath(["nope"])` is called and no section or field exists on that path
- **THEN** focus does not move and the promise resolves `false`

### Requirement: Unambiguous paths

The renderer SHALL identify fields by their sequence of property names and array indexes, so that properties whose names contain `.`, `/`, `~`, or are empty never share touched, validation, error, or focus state with other fields. Array items SHALL be identified by their index segment in every internal use.

#### Scenario: Dotted and nested names stay apart

- **WHEN** a schema has both `config["a.b"]` and `config.a.b`, `skipUntouched` is set, and the user edits only `config["a.b"]`
- **THEN** only `config["a.b"]` counts as touched and only its required errors appear

#### Scenario: Array required errors

- **WHEN** an array item at index 1 misses a required property
- **THEN** that item's section shows the error count, and no other item's does
