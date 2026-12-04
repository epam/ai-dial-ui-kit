Paths are under `src/components/SchemaRenderer/` unless stated. Focused checks: `npx vitest run src/components/SchemaRenderer`. Every group ends with `npm run typecheck && npm run lint` green.

## 1. Segment paths (K2), riskiest internal change first

- [ ] 1.1 Add `utils/schema-path.ts` (`toPointer`, `fromPointer`, `isDescendantPointer`) with `utils/schema-path.spec.ts` covering the root `""`, `~0`/`~1` escaping, empty names, dots, and round trips. Verify with `npx vitest run src/components/SchemaRenderer/utils`.
- [ ] 1.2 Switch the touched set, `markTouched`, `isPathTouched` (`context.tsx:19-30`), the `SchemaField`/`SchemaFieldContent` checks, and `validateRequired` (`src/utils/json-schema.ts:181-307`) to pointer keys. Array indexes become segments. Move the key-value key-input touched state to a set keyed by `pair.id`. Add spec cases for "Dotted and nested names stay apart" and "Array required errors". Verify that the existing `SchemaRenderer.spec.tsx` stays green unchanged and the new cases pass.

## 2. Controlled value (K1), the state-model risk

- [ ] 2.1 Add `value` to `SchemaRendererProps` (`types.ts:16-62`), and sync root state from it in `SchemaRenderer.tsx` (D3): no defaults and no `onDefaultValues` when controlled. Add spec cases "Reset from outside" and "No injected defaults". Verify with the focused run.
- [ ] 2.2 Make `SchemaKeyValueEditor` (pairs, `KeyValueRow` draft and type), `SchemaJsonEditor` (text) and `SchemaArrayEditor` (item keys by identity) follow an external value without clobbering in-progress input (D3). Add spec cases "Map follows an external change", "Typing is not overwritten", and an array case where the same items passed back keep their expanded state. Verify with the focused run, and confirm the existing reorder tests (`describe('reorderable arrays')`) still pass.

## 3. Controlled field override and errors (K1)

- [ ] 3.1 Export `SchemaFieldControl` from `types.ts` and `src/index.ts`, extend `SchemaRenderField` with the fourth argument, and build it in `SchemaFieldContent.tsx` around the existing `handleChange` (D2). Rewrite the renderField spec (`SchemaRenderer.spec.tsx:1110-1130`) with "Custom control writes through the renderer", "Accessible custom control" and "Existing override unchanged". Verify with the focused run.
- [ ] 3.2 Add `errors` (D4): render messages at fields with `ErrorText` and linked ids, count them in section badges, fall back to the nearest ancestor, pass them in `field.errors`, and wire `aria-describedby`/`invalid` into Switch, RadioGroup and the const Input in `SchemaPrimitiveField.tsx`. Add spec cases "Error on a dotted property name", "Error inside a collapsed section", "Error at an unknown path" and "Error on a switch", with role and `toHaveAccessibleDescription` queries. Verify with the focused run.

## 4. Focus by path (K1)

- [ ] 4.1 Add the section and field registry to the context, `expand()` in `SchemaSection.tsx`, and the `ref` handle `SchemaRendererHandle.focusPath` in `SchemaRenderer.tsx` (D5). Export `SchemaRendererHandle` from `src/index.ts`. Add spec cases "Focus inside collapsed sections", "Custom field focus" and "Nothing to focus" (with `toHaveFocus`, awaiting the promise), plus a reduced-motion case asserting `scrollIntoView` is called with instant behavior. Verify with the focused run.

## 5. Stories, docs and release notes

- [ ] 5.1 In `SchemaRenderer.stories.tsx`, rewrite `CustomRenderField` on the controlled contract, and add `ControlledValue` (a reset button), `ExternalErrors`, `FocusPath` (buttons focusing deep fields) and `DottedPropertyNames`. Verify with `npm run build-storybook` exiting 0.
- [ ] 5.2 Add `### Added` entries (`renderField` field control, `value`, `errors`, `ref` `focusPath`; "Requested in [#1028]") and `### Fixed` entries (dotted-name collisions; descriptions on Switch, RadioGroup and the const Input) to the `[0.18.0]` section of `CHANGELOG.md`, in the existing entry style. Verify with `npm run lint` (Prettier) and by checking that no migration guide is required: every addition is optional.

## 6. Verification

- [ ] 6.1 Run `npm run typecheck && npm run lint && npm run test && npm run build` and record the results, including coverage staying at or above 70% for the changed files.
- [ ] 6.2 Consumer check, temporary and reversible: pack the kit (`npm pack`), install the tarball in a scratch copy of Config Studio, and confirm `apps/config-studio` typechecks and its editor tests pass unchanged (the backward-compatibility claim). Record it. Land nothing in Studio from this task.
