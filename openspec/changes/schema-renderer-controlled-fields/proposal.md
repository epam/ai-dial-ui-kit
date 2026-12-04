## Why

`SchemaRenderer` cannot host a consumer's own control or be driven from outside, which issue #1028 calls the blocker (item 1), and it keys touched and validation state by dot-joined path strings that collide when a property name contains a dot (item 5). DIAL Config Studio edits schemas it does not own: DIAL Chat's `chat-ui` keys look like `config["announcement.title"]`. To compensate, Studio keeps a second copy of the value, patches it after every emission, remounts the form with a new `key` to reset it, and wraps fields in its own `div`s to show and focus server issues. This change gives the renderer the controlled field contract, a controlled value, path-keyed errors and focus-by-path, and switches its path keys to unambiguous segment arrays.

## Current behavior (re-checked on `development` `1ad1f9c`)

- **`renderField`.** `SchemaRenderField` is `(path: string[], schema, defaultElement) => ReactNode` (`src/components/SchemaRenderer/types.ts:10-14`), called once, from `SchemaFieldContent.tsx:141-143`, for every node that passes through `SchemaFieldContent`. The override gets no value, no change callback, no id, and no error state. The only test and story match `path.join('.') === 'name'` (`SchemaRenderer.spec.tsx:1110-1130`, `SchemaRenderer.stories.tsx:398-414`).
- **Value.** It is seeded once from `defaultValue` or `extractDefaults` (`SchemaRenderer.tsx:83-88`); later prop changes are ignored. `onPropertyChange(key, value)` only ever receives a top-level key (`SchemaRenderer.tsx:104-109`).
- **Errors.** Only "required" is computed (`validateRequired`, `src/utils/json-schema.ts:181-307`), and only its count is used. There is no way to pass external errors. `aria-describedby` is missing on Switch, RadioGroup and the const Input (`SchemaPrimitiveField.tsx:121-181`).
- **Paths.** Strings are built in these places:
  - `path.join('.')`: `SchemaField.tsx:66`, `SchemaFieldContent.tsx:65,68,115`, `SchemaArrayEditor.tsx:207`, `SchemaKeyValueEditor.tsx:109,252`;
  - `${path}[${i}]` and `${path}.${key}`: `utils/json-schema.ts:237,257,271,294`;
  - a prefix test with `path + '.'`: `context.tsx:28`.

  Array indexes have two forms: `a.0` in the touched set, `a[0]` in validation. `["config","announcement.title"]` and `["config","announcement","title"]` produce the same string.

- **Focus and expand.** Every collapsible is a `SchemaSection` with local `useState(defaultExpanded)` (`SchemaSection.tsx:92`), and its children are unmounted while collapsed (`:216-226`). There is no ref API or registry. Ids come from `useId` (`SchemaField.tsx:58`), not from paths.
- **Obstacles to a controlled value:**
  - `SchemaArrayEditor` reconciles item keys only by length (`:96-107`);
  - `SchemaKeyValueEditor` seeds its pairs once (`:332-336`), and `KeyValueRow` its key draft (`:95-98`);
  - `SchemaJsonEditor` seeds its text once (`SchemaJsonEditor.tsx:50-52`).

## What Changes

- **K1, controlled field contract.**
  - `renderField` receives a fourth argument: `{ value, onChange, fieldId, ariaInvalid, ariaDescribedBy, readonly, errors }`.
  - Its `onChange` writes through the renderer exactly as a built-in control does: it updates the value, marks the path touched, and emits `onChange`/`onPropertyChange`.
  - Existing three-argument overrides keep working.
- **K1, controlled value.** A new optional `value` prop. When it is set, the renderer shows that value and re-reads it on change. Arrays, maps and JSON fields follow an external value, keeping stable item keys and expanded state where the identity is clear. Without `value`, behavior is unchanged.
- **K1, external errors.** A new optional `errors` prop: messages keyed by RFC 6901 JSON Pointer. Each message is shown at its field with `ErrorText`, linked through `aria-describedby`, with `aria-invalid` on the control. It is counted in every collapsed ancestor section's error badge, and handed to `renderField` in `field.errors`. An error at a path with no rendered field shows at the nearest rendered ancestor.
- **K1, focus by path.** A `ref` handle, `SchemaRendererHandle.focusPath(path)`, expands every ancestor section, waits for the field to mount, scrolls it into view, focuses its control (or the custom field's root), and reports whether a target was found.
- **K2, segment paths.** Touched paths, validation paths, the descendant test and section bookkeeping use the segment array, internally encoded as an RFC 6901 pointer. Dots, slashes, `~` and empty names no longer collide. `ValidationError.path` becomes a pointer. The renderer never emits it, and `validateRequired` is not exported, so only the documented meaning changes.
- **Accessibility fixes found on the way.** `aria-describedby` and `aria-invalid` reach Switch, RadioGroup and the const Input, so external errors are announced on every primitive.
- Stories (`ControlledValue`, `ExternalErrors`, `FocusPath`, `CustomRenderField` rewritten on the controlled contract, `DottedPropertyNames`) and spec coverage for each.

**Not breaking.** Every new prop and argument is optional, and the default behavior and DOM are the same. `onPropertyChange(key: string, …)` keeps its single top-level key; the dotted form was never public, so nothing is deprecated. CHANGELOG gets "Added" and "Fixed" entries under the next release (`[0.18.0]` on `development`); no migration guide is needed.

## Alternatives

- **Conservative baseline: only pass `{ value, onChange }` to `renderField`.** It unblocks custom controls but leaves the `key` remount, the wrapper `div`s and the collisions. Rejected as incomplete; #1028 lists the rest as related.
- **Errors keyed by dotted strings, or by `string[]` in an array of tuples.** Dotted strings repeat the bug. Tuples are awkward to build and compare. A pointer map is a plain object, matches what servers and JSON Schema validators already emit, and escaping makes it unambiguous. Chosen.
- **Controlled expansion as props (`expandedPaths` and `onExpandedChange`).** It is more state for every consumer to own, and focus would still need a ref. The imperative `focusPath` covers the actual use (jump to an issue). A controlled-expansion prop can be added later without conflict. Chosen: the ref handle.
- **A new `renderControl` prop instead of extending `renderField`.** Two overlapping overrides. Rejected: a fourth argument is backward compatible, and TypeScript accepts the older three-parameter functions.

## Impact

- **Code:** `src/components/SchemaRenderer/`:
  - `SchemaRenderer.tsx`, `types.ts`, `context.tsx`;
  - components: `SchemaFieldContent`, `SchemaField`, `SchemaSection`, `SchemaArrayEditor`, `SchemaKeyValueEditor`, `SchemaJsonEditor`, `SchemaPrimitiveField`, `SchemaObjectEditor`, `SchemaOneOfEditor`, `SchemaAnyOfEditor`;
  - a new `utils/schema-path.ts`;
  - `src/utils/json-schema.ts` (`validateRequired` paths);
  - new public types in `src/index.ts`.
- **Docs:** `CHANGELOG.md` (`[0.18.0]` Added and Fixed), stories, and the MCP component manifest regenerated by `npm run build`.
- **Consumers:** none have to change. Config Studio can then delete its workarounds (its step S7; see design.md "Consumer evidence").
- **Rollback:** revert the PR. Consumers that adopted the new props would go back to their workarounds; no stored data or CSS changes.
