## Context

See proposal.md for motivation and the cited baseline. This design covers the state model of `SchemaRenderer` (`src/components/SchemaRenderer/`). It changes no module or export layout, no dependency classification, no CSS build and no dynamic-import boundary: `SchemaJsonEditor` keeps its current editor, and `LazyDialJsonEditor` / `LazyMarkdownEditor` are untouched. So the build and export checklist in `openspec/config.yaml` has nothing to evaluate beyond "new named types in `src/index.ts`".

Facts below are cited. Anything not cited is a decision of this design.

## Goals / Non-Goals

**Goals:** a custom field that behaves like a built-in one; a renderer that can be driven by its consumer; external errors shown and announced at fields; focus to any field by path; no path ambiguity.

**Non-Goals:** #1028 items 2–4 (multiline control, enum titles, enum-set and tag arrays: K3, K4, K10 in Studio's roadmap), schema-wide validation beyond "required", and controlled expansion state as props.

## Decisions

### D1. One internal path key: the RFC 6901 pointer of the segment array

Add `utils/schema-path.ts`:

- `toPointer(segments: readonly string[]): string` escapes `~` as `~0` and `/` as `~1`, prefixes each segment with `/`, and gives `""` for the root;
- `fromPointer(pointer: string): string[]`;
- `isDescendantPointer(pointer, ancestor)` tests the prefix `ancestor + '/'`.

Every internal key becomes `toPointer(path)`:

- touched paths;
- `validateRequired` paths;
- the descendant test (`context.tsx:28`);
- section registration (D5);
- error lookup (D4).

Array indexes are ordinary segments (`/items/0`), which removes the `a.0` versus `a[0]` split (`SchemaArrayEditor.tsx:207,234`). The key-value editor's touched path for a key input no longer embeds the random `pair.id` among real names (`SchemaKeyValueEditor.tsx:109`). It uses a separate set keyed by `pair.id`, because a key being typed has no stable name yet.

- Why pointers rather than `string[]` everywhere: sets and maps need a string key, and a pointer is the standard reversible encoding. Public APIs that take a path take `string[]` (`renderField`, `focusPath`). `errors` is a map, so its keys are pointers (D4).
- Rejected: `JSON.stringify(path)` keys. They are unambiguous but non-standard, and consumers would have to produce them for `errors`.

### D2. `renderField` gets a fourth argument

```ts
export interface SchemaFieldControl {
  value: unknown;
  onChange: (value: unknown) => void;
  /** Id for the control; the field's label points at it when the renderer draws one. */
  fieldId: string;
  ariaInvalid: boolean;
  /** Ids of the field's own error and description; '' when none. */
  ariaDescribedBy: string;
  readonly: boolean;
  /** External messages at this exact path (D4), already localized by the consumer. */
  errors: readonly string[];
}
export type SchemaRenderField = (
  path: string[],
  schema: JsonSchemaDef,
  defaultElement: ReactElement,
  field: SchemaFieldControl,
) => ReactNode;
```

`SchemaFieldContent` already holds `value`, its `onChange` with `markTouched` (`SchemaFieldContent.tsx:65-70`), `fieldId` and `ariaDescribedBy` (`types.ts:64-81`). It builds `field` from them:

- `fieldId` falls back to a `useId()` when the caller passed none, so every node has one;
- `ariaInvalid` is the required error or any external error at this path;
- `field.onChange` is the same `handleChange` the default element uses, so a custom control updates the value, marks the path touched, and emits `onChange` and `onPropertyChange` exactly like a built-in one.

The renderer still draws the label and the error text around the override when the node is a labelled field (`SchemaField.tsx:98-126`). The override draws only the control and links it with `id={field.fieldId}`, `aria-describedby={field.ariaDescribedBy}` and `aria-invalid={field.ariaInvalid}`.

A TypeScript function with fewer parameters is assignable to this type, so existing overrides compile and run unchanged.

Repeated calls for the same path also stay as they are: a oneOf or anyOf node and its selected variant (`SchemaOneOfEditor.tsx` ~215/~243, `SchemaAnyOfEditor.tsx:108`). Each receives a `field` for its own subtree.

### D3. Controlled `value`

`value?: Record<string, unknown>` joins `defaultValue`, following React's controlled-input pattern:

- with `value`, the root state mirrors it: an effect, or render-time sync against the last emitted value, replaces internal state when the prop differs from what the renderer last emitted (by reference);
- `defaultValue` and `extractDefaults` are ignored;
- `onDefaultValues` does not fire, because a controlled consumer owns defaults and must not get injected ones (Studio relies on this today: `ConfigForm.tsx:82-91`).

Leaf editors that seed local state once are made to follow their prop the same way, re-seeding only when the incoming value is not the one they last emitted:

- `SchemaKeyValueEditor` pairs (`:332-336`), keeping pair ids for keys that still exist;
- `KeyValueRow` key draft and entry type (`:95-98`);
- `SchemaJsonEditor` text (`SchemaJsonEditor.tsx:50-52`). While its text is invalid JSON (not emitted), an external change replaces the text only if it differs from the last valid value.

`SchemaArrayEditor` keys (`:96-107`) reconcile on length today. On an external value they reconcile by item identity: kept items keep their keys and their expanded state; on a length or order change that cannot be matched, the keys are rebuilt. Internal moves keep the existing swap logic (`handleMove`, `:110-133`).

Touched state survives a controlled update whose structure does not change. It resets when the consumer passes a new `schema`; a component `key` change still resets everything, as React always does.

Rejected: a `resetKey` prop. It is the remount the consumer already does, under another name.

### D4. External `errors`

`errors?: Record<string, readonly string[]>`, where the key is an RFC 6901 pointer from the root value (`""` for the root) and the value is a list of messages already localized by the consumer.

- **At a rendered field:** messages show under the field with `ErrorText` (no live role, per the 0.16 `ErrorText` contract), linked through `aria-describedby`, with `aria-invalid` on the control. A labelled field shows them after its required message, using the same id scheme (`${fieldId}-error`, `SchemaField.tsx:124-126`).
- **At a section:** an object, array or array item with errors shows them at the top of its content, and its header error count includes every external error at or below it. The count already exists for required errors (`SchemaRenderer.tsx:187-203`, `SchemaField.tsx:69-82`, `SchemaArrayEditor.tsx:203-216`).
- **No rendered field:** an error under a key the schema does not describe, or deeper than a JSON editor, goes to the nearest rendered ancestor.
- **Custom fields:** `renderField` receives its exact-path messages in `field.errors`. The renderer still draws them around a labelled field. A custom control that shows them itself sets nothing extra, because the renderer skips drawing when the node is not labelled.
- **Interaction with touched paths:** external errors ignore `skipUntouched`. The consumer decides when they apply, for example clearing them after an edit, as Studio does.

The missing `aria-describedby` and `invalid` wiring on Switch, RadioGroup and the const Input (`SchemaPrimitiveField.tsx:121-181`) is added, so an error on any primitive is linked and announced by the control.

### D5. Focus and expand by path

`SchemaRenderer` accepts `ref?: Ref<SchemaRendererHandle>` (React 19 passes `ref` as a prop; no `forwardRef` needed):

```ts
export interface SchemaRendererHandle {
  /** Expands the sections on the way, focuses the field, scrolls it into view. Resolves false when no rendered target exists. */
  focusPath: (path: string[]) => Promise<boolean>;
}
```

The context gains a registry:

- each `SchemaSection` registers `{ pointer, expand() }` on mount;
- each focusable field registers `{ pointer, focus() }` on mount (the control's element, or for a custom field the element with `id={field.fieldId}`, else the field's wrapper).

`focusPath` expands every registered ancestor section from the root down. Each expansion mounts the next level, so it awaits one animation frame per level, bounded by the path length. It then focuses the exact target, or the nearest registered ancestor, scrolls with `scrollIntoView({ block: 'nearest' })` (instant under `prefers-reduced-motion`), and resolves true. If neither exists, nothing changes and it resolves false.

Section state stays local (`SchemaSection.tsx:92`): `expand()` sets it to open, and user toggles still work.

- Rejected: a declarative `focusRequest` prop. Focus is an event, not state, and a prop would need its own reset protocol.

### D6. Accessibility contract

- The labelled custom field keeps the renderer's label and points it at `field.fieldId`, so the accessible name comes from the visible label.
- Errors are linked through `aria-describedby`, and state through `aria-invalid`.
- No new interactive control is added, so target size is unchanged.
- `focusPath` moves focus only when called and never steals it on render.
- Error badges keep their existing accessible text.

This meets WCAG 2.2 AA (1.3.1, 3.3.1, 4.1.2) for the touched parts.

## Consumer evidence: Config Studio (master `dff19e0`, kit `0.17.1`)

The workarounds this change retires:

- **Value copy and patching.** Studio keeps the candidate itself and passes it as `defaultValue` (`apps/config-studio/src/editor/ConfigForm.tsx:245-255`).
  - Its `renderField` replaces recognized feature policies with `FeaturePolicyField`. That component reads the value from Studio's copy and writes outside the renderer: `emit.current(withValueAt(latest.current, path, next))` (`ConfigForm.tsx:163-180`).
  - Every renderer emission is then re-patched with `overlayPolicies` (`editor/policy/policy-paths.ts:37-45`), because the renderer's copy of policy paths is stale.
- **Remount key.** `<ConfigForm key={`${sha256}:${generation}`}>` (`editor/EditorPage.tsx:739`). `generation` is bumped by draft load, migration confirm, refresh to the publication, and import (`useEditor.ts:618,719,761,1080`); publish and rollback do not remount.
- **Issues and focus.**
  - A wrapper `div` with `id="field:<pointer>"` is added only while an issue exists at that exact pointer (`ConfigForm.tsx:183-204`).
  - The issue list focuses it with `document.getElementById` (`editor/IssueList.tsx:47-48`).
  - A field inside a collapsed section, or an issue with no exact field, has no target.
- **Paths.** Studio already converts `string[]` paths to escaped pointers (`editor/json-pointer.ts:7-21`). K2 changes nothing on Studio's side; it removes the collision inside the kit's touched and required state.

What Studio's S7 can delete after a release with this change:

- `overlayPolicies` and `withValueAt`;
- the `latest` and `emit` refs that serve them;
- `defaultValue` and the `sha256:generation` key on `ConfigForm` (plus `generation` bumps used only for the form; `generation` stays as `checkMigration`'s staleness guard);
- the issue wrapper `div` and `field-id.ts` for generic fields;
- the `getElementById` focus, replaced by `focusPath`.

What stays in Studio:

- policy recognition, `FeaturePolicyField` and `BoundaryInput`, and their sub-field ids;
- `withRequiredObjects`, a separate kit gap: empty objects are dropped;
- `json-pointer.ts`, `IssueList`, `RawJsonEditor`, and semantic constraints.

## Risks / Trade-offs

- [Re-seeding leaf editors from a controlled value could reset in-progress input, such as a half-typed JSON value or a key draft] → Re-seed only when the incoming value differs from the editor's last emitted value. Tests cover typing while a parent re-renders with the same value.
- [`focusPath` across lazily mounted sections is asynchronous] → It resolves a promise after the target mounts, bounded by the path depth. Tests use real expansion.
- [Array identity matching for external values is heuristic] → Exact reference matches keep keys; anything else rebuilds keys and closes nothing that was open by index. This is documented.
- [Error placement on unknown paths could hide messages] → The nearest rendered ancestor always shows them, and the section badge counts them.

## Migration Plan

Additive and released in the next minor. Consumers adopt the props one at a time. Rollback is a revert.

## Open Questions

- Whether `errors` should also accept `string[]` paths for consumers without pointers. It can be added later as a helper, `toSchemaPointer`, exported from `utils/schema-path.ts`, without changing the prop.
