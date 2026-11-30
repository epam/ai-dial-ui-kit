# Migrating off the deprecated colour tokens — v0.17 → v0.18

## Why this changed

`src/styles/theme.scss` kept three blocks marked deprecated
(`backgroundsColorsToRemove`, `borderColorsToRemove`, `textColorsToRemove`) next
to the 2.0 palette. Nothing in the kit uses them any more, so they are removed
and the kit has one token set.

A Tailwind class built on a removed token (`bg-layer-2`) now emits **no CSS**. It
does not fail the build; the colour just disappears.

## What changed

| Removed class                                                            | Use instead                                              |
| ------------------------------------------------------------------------ | -------------------------------------------------------- |
| `bg-layer-0`, `bg-layer-2`                                               | `bg-layer-raised`                                        |
| `bg-layer-1`                                                             | `bg-layer-base`                                          |
| `bg-layer-3`                                                             | `bg-layer-sunken`                                        |
| `bg-layer-4`                                                             | `bg-control-neutral-hover-muted`                         |
| `bg-blackout`                                                            | `bg-backdrop`                                            |
| `bg-neutral`, `bg-controls-enable-primary`                               | `bg-control-neutral`                                     |
| `bg-accent-primary`, `bg-controls-accent-primary`                        | `bg-control-accent`                                      |
| `bg-controls-accent-primary-hover`                                       | `bg-control-accent-hover`                                |
| `bg-accent-primary-alpha`                                                | `bg-control-accent-alpha`                                |
| `bg-controls-accent-primary-alpha-active`                                | `bg-control-accent-alpha-active`                         |
| `bg-accent-secondary`                                                    | `bg-green-1`                                             |
| `bg-accent-secondary-alpha`, `bg-controls-accent-success-alpha-*`        | `bg-success`                                             |
| `bg-accent-tertiary-alpha`                                               | `bg-violet-2`                                            |
| `bg-red-400`                                                             | `bg-control-error-active`                                |
| `bg-controls-error`, `-hover`, `-active`, `-alpha-active`                | `bg-control-error`, `-hover`, `-active`, `-alpha-active` |
| `bg-controls-disable`                                                    | `bg-control-disable-primary`                             |
| `bg-controls-disable-accent`                                             | `bg-control-disable-secondary`                           |
| `bg-controls-neutral-hover`                                              | `bg-control-neutral-hover-muted`                         |
| `bg-controls-neutral-active`                                             | `bg-control-neutral-active`                              |
| `border-accent-primary`, `border-controls-accent`                        | `border-accent`                                          |
| `border-accent-secondary`                                                | `border-success`                                         |
| `border-hover`                                                           | `border-primary`                                         |
| `border-red-900`                                                         | `border-error`                                           |
| `text-accent-primary`                                                    | `text-accent`                                            |
| `text-accent-secondary`                                                  | `text-green-2`                                           |
| `text-accent-tertiary`                                                   | `text-violet-1`                                          |
| `text-controls-permanent`                                                | `text-control-permanent`                                 |
| `text-controls-accent-primary-hover`, `-active`                          | `text-control-accent-hover`, `-active`                   |
| `text-controls-accent-disable`, `-primary-disable`, `-secondary-disable` | `text-control-disable-primary` / `-secondary`            |
| `text-controls-neutral`                                                  | `text-primary`                                           |

The replacements are the nearest 2.0 token, not the same shade: surfaces move
slightly (`bg-layer-1` `#e0e6f0` → `bg-layer-base` `#f5f7fa`). The host theme
variables (`--bg-layer-0` … `--bg-layer-4`, `--bg-accent-*`, `--text-accent-*`,
`--controls-*`) are no longer read by the kit; set the 2.0 variables
(`--bg-layer-base`, `--bg-control-accent`, …) instead.

In the kit itself, `Analytics` `Bar`, `BarGroup` and `Card` moved to the 2.0
tokens, so their track, hover and card backgrounds are a shade different.

## Step-by-step migration

### 1. Find all usages

```bash
grep -rnE "(bg|text|border)-(layer-[0-4]|blackout|neutral|accent-(primary|secondary|tertiary)(-alpha)?|red-(400|900)|hover|controls-[a-z-]+)\b" src/
grep -rnE "var\(--(bg-layer-[0-4]|bg-accent-|controls-(bg|text)-|text-accent-(primary|secondary|tertiary))" src/
```

### 2. Replace with the 2.0 token

**Before:**

```tsx
<div className="bg-layer-2 text-accent-primary hover:bg-accent-primary-alpha" />
```

**After:**

```tsx
<div className="bg-layer-raised text-accent hover:bg-control-accent-alpha" />
```

### 3. Verify

```bash
npm run typecheck && npm run test
```
