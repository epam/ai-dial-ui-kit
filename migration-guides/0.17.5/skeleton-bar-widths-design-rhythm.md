# Migrating `SKELETON_BAR_WIDTHS` to the design rhythm — v0.17.4 → v0.17.5

## Why this changed

The design's skeleton rules vary bar widths in a rhythm of **40% / 70% / 100%** so a skeleton reads like real text. `SKELETON_BAR_WIDTHS` was `70%, 45%, 60%, 85%, 50%`, which matched neither the values nor the rhythm. It is now exactly the design's three widths.

## What changed

| Before                                                        | After                                                          |
| ------------------------------------------------------------- | -------------------------------------------------------------- |
| `SKELETON_BAR_WIDTHS` = `['70%', '45%', '60%', '85%', '50%']` | `SKELETON_BAR_WIDTHS` = `['40%', '70%', '100%']`               |
| Five entries: `SKELETON_BAR_WIDTHS[3]` and `[4]` compiled     | Three entries: `[3]` and `[4]` are a TypeScript error (TS2493) |
| Cycling skeletons (`SkeletonListRows`, `Grid` loading)        | Same code, new widths: 40 / 70 / 100% per row                  |
| `SkeletonListRow` default `textWidth`: `70%`                  | Unchanged: `70%`                                               |

## Step-by-step migration

### 1. Find all usages

```bash
# Every read of the constant; the fixed-position ones need a look
grep -rn "SKELETON_BAR_WIDTHS\[" src/
```

### 2. Replace fixed positions

A read that cycles the tuple keeps working and only changes width:

```tsx
SKELETON_BAR_WIDTHS[index % SKELETON_BAR_WIDTHS.length];
```

A read of a fixed position past `[2]` no longer compiles. Decide which width the placeholder should have, and either pick it from the three design widths or write the width the layout needs.

**Before:**

```tsx
const DESCRIPTION_LINE_WIDTHS = ['100%', SKELETON_BAR_WIDTHS[3]];
```

**After** — the second line of a paragraph is shorter than the first:

```tsx
const DESCRIPTION_LINE_WIDTHS = ['100%', SKELETON_BAR_WIDTHS[1]];
```

A read of `[0]`, `[1]` or `[2]` still compiles but now returns `40%`, `70%` or `100%` (it returned `70%`, `45%` or `60%`). Check that the width still fits the placeholder.

### 3. Verify

```bash
npm run typecheck
npm run test
```

## Notes

- Tests that mock `@epam/ai-dial-ui-kit` with their own `SKELETON_BAR_WIDTHS` keep their mocked values; update them only if they assert widths.
- A visual snapshot of a skeleton that uses the constant will change.
