# Migrating off the 1.0 components — v0.17 → v0.18

## Why this changed

Generation 1.0 (`Dial*`) components were superseded by their 2.0 counterparts and
are no longer used by the kit's own components or by the main consumers. They
carried the deprecated colour tokens (see
[remove-deprecated-color-tokens](remove-deprecated-color-tokens.md)), so keeping
them meant keeping a second palette. They are removed together with their legacy
`.dial-*` CSS classes.

## What changed

| Removed (1.0)                                                                                                                        | Use instead (2.0)                                   |
| ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| `DialButton`, `DialPrimaryButton`, `DialNeutralButton`, `DialDangerButton`, `DialGhostButton`, `DialLinkButton`                      | `Button`, `PrimaryButton`, `NeutralButton`, …       |
| `DialIconButton`, `Dial{Primary,Secondary,Tertiary,Neutral,Ghost,Danger,Success}IconButton`, `DialIconButtonProps`                   | `IconButton`, `PrimaryIconButton`, …                |
| `DialCloseButton`, `DialRemoveButton`                                                                                                | `CloseButton`                                       |
| `DialInput`, `DialInputProps`, `DialInputButtonProps`                                                                                | `Input`, `InputProps`                               |
| `DialLabel`, `DialCaptionText`, `DialErrorText`, `DialLabelledText`                                                                  | `Label`, `CaptionText`, `ErrorText`, `LabelledText` |
| `DialAccordion`, `DialAccordionProps`                                                                                                | `Accordion`                                         |
| `DialBreadcrumb`, `DialBreadcrumbItem`, `DialBreadcrumbProps`, `DialBreadcrumbPathItem`                                              | `Breadcrumbs`                                       |
| `DialTabs`                                                                                                                           | `Tabs`                                              |
| `DialTag`                                                                                                                            | `Tag`                                               |
| `DialTooltip`, `DialTooltipProps`, `DialTooltipContainer`, `DialTooltipContent`, `DialTooltipTrigger`, `DialTooltipContainerOptions` | `Tooltip`, `TooltipProps`, `TooltipContainer`, …    |
| `DialDropdown`                                                                                                                       | `Dropdown`                                          |
| `DialEllipsisTooltip`                                                                                                                | `EllipsisTooltip`                                   |
| `DialLoader`                                                                                                                         | `Spinner`                                           |
| `DialNoDataContent`                                                                                                                  | `NoDataContent`                                     |
| `DialLoadFileArea`, `DialLoadFileAreaField`                                                                                          | `FileDropzone`                                      |
| `FlexibleActionsDirection`, `TabView`, `ScreenResolution`                                                                            | none — they only served the removed `DialTabs`      |

`DialNoDataContentProps` stays as a deprecated alias of `NoDataContentProps`.
`DialIcon` stays: 2.0 components still use it.

The `.dial-*-button`, `.dial-icon-button`, `.dial-button-*-disable` and
`.dial-input*` CSS classes are removed too. The `.dial-kit-*` classes are
unchanged.

`FabButton`'s `tooltipProps` now take the 2.0 `TooltipProps`, and the tooltip
trigger is the button itself (`asChild`) instead of a wrapping `<span>`.

## Step-by-step migration

### 1. Find all usages

```bash
grep -rnE "\bDial(Button|PrimaryButton|NeutralButton|DangerButton|GhostButton|LinkButton|IconButton|CloseButton|RemoveButton|Input|Label|CaptionText|ErrorText|LabelledText|Accordion|Breadcrumb|BreadcrumbItem|Tabs|Tag|Tooltip\w*|Dropdown|EllipsisTooltip|Loader|NoDataContent|LoadFileArea\w*)\b" src/
grep -rnE "dial-(base|primary|neutral|danger|success|secondary|tertiary)[a-z-]*-button|dial-icon-button|dial-input" src/
```

### 2. Replace with the 2.0 component

**Before:**

```tsx
import { DialPrimaryButton, DialLoader } from '@epam/ai-dial-ui-kit';

<DialPrimaryButton title="Save" />
<DialLoader size={40} />
```

**After:**

```tsx
import { PrimaryButton, Spinner } from '@epam/ai-dial-ui-kit';

<PrimaryButton label="Save" />
<Spinner size={40} ariaLabel="Loading" />
```

Props differ between generations (`title` → `label`, `Dial*Props` → `*Props`);
check each component's 2.0 props with the MCP `getEntityDetails`.

### 3. Verify

```bash
npm run typecheck && npm run test
```
