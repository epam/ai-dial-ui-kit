import { IconChevronDown } from '@tabler/icons-react';
import {
  Fragment,
  type FC,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useState,
} from 'react';

import { Dropdown } from '@/components/Dropdown/Dropdown';
import { EllipsisTooltip } from '@/components/EllipsisTooltip/EllipsisTooltip';
import { InteractiveTooltip } from '@/components/InteractiveTooltip/InteractiveTooltip';
import { CaptionText, ErrorText } from '@/components/CaptionText/CaptionText';
import { GhostIconButton } from '@/components/IconButton/IconButtonWrappers';
import { Input } from '@/components/Input/Input';
import { Label, type LabelProps } from '@/components/Label/Label';
import { NoDataContent } from '@/components/NoDataContent/NoDataContent';
import { DIAL_KIT_ICON_STROKE } from '@/components/constants/icon';
import { DIAL_ICON_SIZE } from '@/constants/icon';
import type { SelectOption } from '@/models/select';
import { MenuItem } from '@/components/MenuItem/MenuItem';
import { DropdownOverlayRole } from '@/types/dropdown';
import { MenuItemMark } from '@/types/menu-item';
import { ElementSize } from '@/types/size';
import { useIsMobileScreen } from '@/hooks/use-is-mobile-screen';
import { resolveAccessibleName } from '@/utils/accessible-name';
import { mergeClasses } from '@/utils/merge-classes';
import { CollapsedSelectTags } from './CollapsedSelectTags';
import { MultiSelectTags } from './MultiSelectTags';
import { SelectSubMenuItem } from './SelectSubMenuItem';
import {
  selectOptionsScrollClassName,
  selectCloseIcon,
  selectFieldIconClassName,
  selectListWidthClassName,
  selectOverlayBaseClassName,
  selectSearchIcon,
  selectSearchThreshold,
} from './constants';
import { DIAL_KIT_CLASS } from '@/constants/public-class-names';

export interface SelectProps {
  options: SelectOption[];
  multiple?: boolean;
  id?: string;
  size?: ElementSize;
  value?: string | string[];
  customSelectedValue?: string;
  prefix?: string;
  defaultValue?: string | string[];
  placeholder?: string;
  labelProps?: LabelProps;
  error?: string;
  caption?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  searchable?: boolean;
  searchSize?: ElementSize;
  searchPlaceholder?: string;
  selectAll?: boolean;
  selectAllLabel?: string;
  /**
   * Keeps a multi-select's tags on one row, folding the ones that do not fit
   * into a `+N` counter whose hover panel lists them (as `TagInput` does with
   * the same prop). Without it the tags wrap and the field grows.
   * Ignored with `customMultiSelectTagsRenderer`, and on a mobile screen, where
   * the hover panel is unavailable and the tags wrap instead.
   */
  collapseTagOverflow?: boolean;
  /**
   * How the chosen option is marked in single mode. The design tints the row
   * (`Tint`, the default); `Check` puts a trailing check on it instead, the
   * way a menu marks its rows, and `Highlight` adds the navigation menu's
   * accent label. Multiple mode always uses the checkbox row.
   */
  selectedOptionMark?:
    | MenuItemMark.Tint
    | MenuItemMark.Check
    | MenuItemMark.Highlight;
  emptyStateTitle?: string;
  emptyStateDescription?: string;
  emptyStateIcon?: ReactNode;
  /** Title when the search leaves no options, as "No [entities] found". Falls back to `emptyStateTitle`. */
  filteredEmptyStateTitle?: string;
  /** Description when the search leaves no options. Falls back to `emptyStateDescription`. */
  filteredEmptyStateDescription?: string;
  disabled?: boolean;
  className?: string;
  fieldClassName?: string;
  listClassName?: string;
  closable?: boolean;
  invalid?: boolean;
  header?: ReactNode | (() => ReactNode);
  footer?: ReactNode | (() => ReactNode);
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSearchQueryChange?: (query: string) => void;
  dismissRef?: Ref<unknown>;
  onClose?: (e: MouseEvent<HTMLButtonElement>) => void;
  onChange?: (next: string | string[]) => void;
  onFooterClick?: (e: MouseEvent<HTMLDivElement>) => void;
  customMultiSelectTagsRenderer?: (
    options: SelectOption[],
    selectedValues: string[],
    handleRemoveTag: (
      event: MouseEvent<HTMLButtonElement, globalThis.MouseEvent>,
      val: string,
    ) => void,
  ) => ReactNode;
}

/**
 * A versatile select supporting single and multiple selections.
 * aliases: OptionPicker|ChoiceSelector
 * Design system 2.0
 *
 * A list of **values to choose from**, opened from the field. It is not the
 * control for showing actions or navigation options — that is {@link Dropdown}.
 *
 * The field is an {@link Input}, so it carries the 2.0 field styling, sizes,
 * label, caption and error states, and it exposes the control as a `combobox`
 * whose popup is the option list.
 *
 * Single mode:
 * - The field shows the selected option's leading icon + label.
 * - In the list, the selected option is tinted; `selectedOptionMark` swaps that
 *   for a trailing check or the navigation highlight.
 *
 * Multiple mode uses checkboxes (including Select All with indeterminate state) and
 * renders the selection as removable tags inside the field.
 *
 * The field itself is never typeable: `searchable` puts a search field in the overlay
 * header that filters the options.
 *
 * @example
 * ```tsx
 * <Select options={[{ value: 'option-1', label: 'Option 1' }]} />
 * <Select searchable options={[{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }]} />
 * <Select multiple selectAll options={[{ value: '1', label: 'One' }, { value: '2', label: 'Two' }]} />
 * <Select labelProps={{ label: 'Operator' }} caption="Pick a comparison" options={options} />
 * ```
 *
 * @param options - Array of options to select from.
 * @param [id] - The id of the field, linked to the label.
 * @param [multiple] - Whether multiple selections are allowed.
 * @param [size=ElementSize.Standard] - Field height: standard is 40px, small is 24px.
 * @param [value] - Controlled selected value(s).
 * @param [customSelectedValue] - Custom string to render as the selected value in single mode.
 * @param [prefix] - Prefix for selected value(s).
 * @param [defaultValue] - Uncontrolled initial selected value(s).
 * @param [placeholder="Select..."] - Placeholder text when no selection is made.
 * @param [labelProps] - Props of the {@link Label} rendered above the field.
 * @param [error] - Error message rendered below the field (does not by itself apply error styling, pass `invalid` too).
 * @param [caption] - Helper text rendered below the field when there is no `error`.
 * @param [ariaLabel] - Accessible name for the field; use it when there is no visible label.
 * @param [ariaDescribedBy] - Ids of extra elements describing the field, e.g. an error rendered outside it; the field's own `error`/`caption` are linked automatically.
 * @param [searchable=false] - Show a search field in the overlay header.
 * @param [searchSize=ElementSize.Standard] - Size of the overlay search input when `searchable` is enabled.
 * @param [searchPlaceholder] - Placeholder for the overlay search input.
 * @param [selectAll=false] - Show a "Select All" checkbox in multiple mode.
 * @param [selectAllLabel="Select all"] - Label for the "Select All" checkbox.
 * @param [collapseTagOverflow=false] - Keep a multi-select's tags on one row, folding those that do not fit into a `+N` counter by the width available; the hover panel lists them and removes them.
 * @param [selectedOptionMark=MenuItemMark.Tint] - How the chosen option is marked in single mode.
 * @param [emptyStateTitle="No options available"] - Title text when there are no options.
 * @param [emptyStateDescription] - Description text when there are no options.
 * @param [emptyStateIcon] - Icon to display when there are no options.
 * @param [filteredEmptyStateTitle] - Title when the search leaves no options, as "No [entities] found". Falls back to `emptyStateTitle`; the message is announced.
 * @param [filteredEmptyStateDescription] - Description when the search leaves no options, as "Try a different search term". Falls back to `emptyStateDescription`.
 * @param [invalid] - Whether the select is in an invalid state, affecting styling.
 * @param [disabled=false] - Disable the control.
 * @param [className] - Additional CSS classes for the outer container.
 * @param [fieldClassName] - Additional CSS classes for the field itself.
 * @param [listClassName] - Additional CSS classes for the list dropdown.
 * @param [closable=false] - Show a close button in the dropdown header.
 * @param [header] - Custom node/function rendered above the options.
 * @param [footer] - Custom node/function rendered below the options.
 * @param [open] - Controlled open state of the dropdown. When provided, makes the dropdown controlled.
 * @param [onOpenChange] - Called when the dropdown open state changes.
 * @param [onClose] - Called when the dropdown close button is clicked.
 * @param [onChange] - Called when the selection changes.
 * @param [onSearchQueryChange] - Called when the overlay search query changes, including the reset to `''` on close. Use it to fetch options for the query.
 * @param [onFooterClick] - Called when the footer element is clicked. When provided, automatically closes the dropdown.
 * @param [dismissRef] - Ref object to expose a `dismiss` method to programmatically close the select.
 * @param [customMultiSelectTagsRenderer] - Renders the selected tags of a multi-select in place of the default ones.
 */
export const Select: FC<SelectProps> = ({
  options,
  multiple = false,
  id,
  value,
  defaultValue,
  size = ElementSize.Standard,
  prefix,
  customSelectedValue,
  placeholder = 'Select...',
  labelProps,
  error,
  caption,
  ariaLabel,
  ariaDescribedBy,
  searchable = false,
  searchSize = ElementSize.Standard,
  searchPlaceholder,
  selectAll = false,
  invalid,
  selectAllLabel = 'Select all',
  collapseTagOverflow = false,
  selectedOptionMark = MenuItemMark.Tint,
  emptyStateTitle = 'No options available',
  emptyStateDescription,
  emptyStateIcon,
  filteredEmptyStateTitle,
  filteredEmptyStateDescription,
  disabled = false,
  className,
  fieldClassName,
  listClassName,
  closable = false,
  header,
  footer,
  onClose,
  onChange,
  dismissRef,
  onFooterClick,
  open,
  onOpenChange,
  onSearchQueryChange,
  customMultiSelectTagsRenderer,
}) => {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const listId = `list-${fieldId}`;
  const errorId = error ? `${fieldId}-error` : undefined;
  const captionId = !error && caption ? `${fieldId}-caption` : undefined;
  const isSmall = size === ElementSize.Small;

  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlledOpen = open !== undefined;
  const isOpen = isControlledOpen ? !!open : uncontrolledOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlledOpen) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [isControlledOpen, onOpenChange],
  );

  const [query, setInternalQuery] = useState('');
  const setQuery = useCallback(
    (next?: string) => {
      if (next !== query) {
        setInternalQuery(next || '');
        onSearchQueryChange?.(next || '');
      }
    },
    [onSearchQueryChange, query],
  );

  const isControlled = value !== undefined;
  const [uncontrolled, setUncontrolled] = useState<
    string | string[] | undefined
  >(defaultValue);
  const currentValue = isControlled ? value : uncontrolled;

  const selectedValues: string[] = useMemo(() => {
    if (multiple) return Array.isArray(currentValue) ? currentValue : [];
    return typeof currentValue === 'string' ? [currentValue] : [];
  }, [currentValue, multiple]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  // A closed overlay drops its search, so reopening always starts from the full list.
  useEffect(() => {
    if (!isOpen) setQuery('');
  }, [isOpen, setQuery]);

  const setSelection = useCallback(
    (next: string | string[]) => {
      if (!isControlled) setUncontrolled(next);
      onChange?.(next);
    },
    [isControlled, onChange],
  );

  const handleToggle = useCallback(
    (val: string) => {
      if (multiple) {
        const set = new Set(selectedValues);
        if (set.has(val)) {
          set.delete(val);
        } else {
          set.add(val);
        }
        setSelection(Array.from(set));
        return;
      }
      setSelection(val);
      setOpen(false);
    },
    [multiple, setSelection, setOpen, selectedValues],
  );

  const handleRemoveTag = useCallback(
    (event: MouseEvent<HTMLButtonElement>, val: string) => {
      event.stopPropagation();
      if (!multiple) {
        setSelection('');
        return;
      }
      const next = selectedValues.filter((v) => v !== val);
      setSelection(next);
    },
    [multiple, selectedValues, setSelection],
  );

  const selectableFiltered = useMemo(
    () => filtered.filter((o) => !o.disabled),
    [filtered],
  );

  const selectedInFilteredCount = useMemo(
    () =>
      selectableFiltered.filter((o) => selectedValues.includes(o.value)).length,
    [selectableFiltered, selectedValues],
  );

  const { allSelectedInFiltered, someSelectedInFiltered } = useMemo(() => {
    const all =
      selectableFiltered.length > 0 &&
      selectedInFilteredCount === selectableFiltered.length;
    return {
      allSelectedInFiltered: all,
      someSelectedInFiltered: selectedInFilteredCount > 0 && !all,
    };
  }, [selectableFiltered, selectedInFilteredCount]);

  const toggleSelectAll = useCallback(() => {
    if (!multiple || selectableFiltered.length === 0) return;
    if (allSelectedInFiltered) {
      const filteredIds = new Set(selectableFiltered.map((o) => o.value));
      setSelection(selectedValues.filter((v) => !filteredIds.has(v)));
    } else {
      const union = new Set(selectedValues);
      selectableFiltered.forEach((o) => union.add(o.value));
      setSelection(Array.from(union));
    }
  }, [
    allSelectedInFiltered,
    multiple,
    selectableFiltered,
    selectedValues,
    setSelection,
  ]);

  const hasSelection = selectedValues.length > 0;

  const singleSelectedValue =
    !multiple && hasSelection ? selectedValues[0] : undefined;

  const singleSelectedOption = useMemo(
    () =>
      singleSelectedValue
        ? (options.find((o) => o.value === singleSelectedValue) ??
          options
            .flatMap((o) => o.children ?? [])
            .find((c) => c.value === singleSelectedValue))
        : undefined,
    [options, singleSelectedValue],
  );

  const selectedLabel = singleSelectedOption
    ? prefix
      ? `${prefix} ${singleSelectedOption.label}`
      : singleSelectedOption.label
    : undefined;

  // The `+N` panel opens on hover, which a touch screen does not have.
  const isMobile = useIsMobileScreen();
  const collapseTags =
    multiple &&
    collapseTagOverflow &&
    !customMultiSelectTagsRenderer &&
    !isMobile;

  /**
   * A single-select's display string — the selected label (with `prefix`), a
   * `labelNode`, a description, or `customSelectedValue` when nothing matches —
   * is rendered in the content slot, and the input is collapsed to zero width.
   * A focused `<input>` ignores `text-overflow: ellipsis` and scrolls to the
   * caret, so the string must not live in the input's value. Multi-select tags
   * use the same slot.
   */
  const unmatchedCustomValue =
    !multiple && !singleSelectedOption && customSelectedValue && value
      ? customSelectedValue
      : undefined;

  const fieldContent = useMemo(() => {
    if (multiple) {
      if (!hasSelection) return null;
      if (collapseTags) {
        return (
          <CollapsedSelectTags
            options={options}
            selectedValues={selectedValues}
            handleRemoveTag={handleRemoveTag}
          />
        );
      }
      return (
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {customMultiSelectTagsRenderer?.(
            options,
            selectedValues,
            handleRemoveTag,
          ) ?? (
            <MultiSelectTags
              options={options}
              selectedValues={selectedValues}
              handleRemoveTag={handleRemoveTag}
            />
          )}
        </span>
      );
    }

    if (!singleSelectedOption && !unmatchedCustomValue) return null;

    return (
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <EllipsisTooltip
          text={
            singleSelectedOption
              ? (singleSelectedOption.labelNode ?? selectedLabel)
              : unmatchedCustomValue
          }
        />
        {singleSelectedOption?.description && (
          <span className="truncate text-secondary dial-tiny-text">
            {singleSelectedOption.description}
          </span>
        )}
      </span>
    );
  }, [
    collapseTags,
    customMultiSelectTagsRenderer,
    handleRemoveTag,
    hasSelection,
    multiple,
    options,
    selectedLabel,
    selectedValues,
    singleSelectedOption,
    unmatchedCustomValue,
  ]);

  const labelText =
    typeof labelProps?.label === 'string' ? labelProps.label : undefined;

  /* A combobox announces its value from the input's own value, so a selection
     living in the content slot would never be read out. Fold it into the
     accessible name instead — together with the field's own name, which an
     `aria-label` would otherwise replace. */
  const fieldAriaLabel = fieldContent
    ? [
        resolveAccessibleName(ariaLabel, labelText),
        multiple
          ? selectedValues
              .map((v) => options.find((o) => o.value === v)?.label ?? v)
              .join(', ')
          : (selectedLabel ?? unmatchedCustomValue),
      ]
        .filter(Boolean)
        .join(', ') || undefined
    : resolveAccessibleName(ariaLabel);

  useImperativeHandle(dismissRef, () => ({
    dismiss: () => {
      setOpen(false);
    },
  }));

  const handleFieldKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (disabled) return;
      /* Enter and Space are already handled by the dropdown trigger this field
         is nested in; only the arrow keys need wiring up. */
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!isOpen) setOpen(true);
      }
    },
    [disabled, isOpen, setOpen],
  );

  const renderOptionsList = () => (
    <div
      id={listId}
      role="listbox"
      aria-multiselectable={multiple || undefined}
      className={selectOverlayBaseClassName}
    >
      {header && <>{typeof header === 'function' ? header() : header}</>}

      {(searchable || closable) &&
        (options.length > selectSearchThreshold || !!query) && (
          <div className="flex items-center gap-2 px-2 pt-2">
            {searchable && (
              <Input
                id={`search-${fieldId}`}
                size={searchSize}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder || 'Search options'}
                onChange={(next) => setQuery(next)}
                value={query}
                iconBefore={selectSearchIcon}
                containerClassName="w-full"
              />
            )}
            {closable && (
              <GhostIconButton
                aria-label="Close select"
                className="shrink-0"
                size={ElementSize.Small}
                icon={selectCloseIcon}
                onClick={(e) => {
                  onClose?.(e);
                  setOpen(false);
                }}
              />
            )}
          </div>
        )}

      {multiple && selectAll && selectableFiltered.length > 0 && (
        /*
          A row like the options below it, so the whole 40px rectangle toggles
          — a nested `Checkbox` only took clicks on its box and its text. It
          stays a `checkbox` rather than an `option`: it picks no value of its
          own, and `aria-selected` has no partial state to give it.
        */
        <MenuItem
          id={`${fieldId}-selectAll`}
          role="checkbox"
          aria-checked={
            someSelectedInFiltered ? 'mixed' : allSelectedInFiltered
          }
          mark={MenuItemMark.Checkbox}
          selected={allSelectedInFiltered}
          indeterminate={someSelectedInFiltered}
          label={selectAllLabel}
          className="mt-2"
          onClick={toggleSelectAll}
        />
      )}

      <div role="none" className={selectOptionsScrollClassName}>
        {filtered.length === 0 ? (
          <div className="px-2 py-3">
            {/* A query that leaves nothing is the result of what the user just
                typed, so that message is announced; an empty list is not. */}
            <NoDataContent
              live={!!query}
              icon={emptyStateIcon}
              title={(query && filteredEmptyStateTitle) || emptyStateTitle}
              description={
                (query && filteredEmptyStateDescription) ||
                emptyStateDescription
              }
            />
          </div>
        ) : (
          filtered.map((opt) => {
            const selected = selectedValues.includes(opt.value);

            if (opt.children?.length) {
              return (
                <SelectSubMenuItem
                  key={opt.value}
                  opt={opt}
                  selectedValues={selectedValues}
                  mark={multiple ? MenuItemMark.Checkbox : selectedOptionMark}
                  onSelect={handleToggle}
                />
              );
            }

            const row = multiple ? (
              /*
                The row itself is the control: one `option` whose state rides on
                `aria-selected`, with a decorative box drawing the check. A real
                nested checkbox would give the row two states to announce and
                would leave the rest of the 40px rectangle inert — the design
                has the whole row selecting the option.
              */
              <MenuItem
                id={`${fieldId}-${opt.value}`}
                role="option"
                aria-selected={selected}
                aria-disabled={!!opt.disabled}
                disabled={opt.disabled}
                mark={MenuItemMark.Checkbox}
                selected={selected}
                icon={opt.icon}
                label={opt.labelNode ?? opt.label}
                description={opt.description}
                rightControl={opt.rightControl}
                onClick={() => handleToggle(opt.value)}
              />
            ) : (
              <MenuItem
                role="option"
                aria-selected={selected}
                aria-disabled={!!opt.disabled}
                disabled={opt.disabled}
                mark={selectedOptionMark}
                selected={selected}
                ellipsisLabel
                icon={opt.icon}
                label={opt.labelNode ?? opt.label}
                description={opt.description}
                rightControl={opt.rightControl}
                onClick={() => !opt.disabled && handleToggle(opt.value)}
              />
            );

            return (
              <Fragment key={opt.value}>
                {opt.interactiveTooltip ? (
                  <InteractiveTooltip
                    asChild
                    placement={opt.interactiveTooltip.placement}
                    content={opt.interactiveTooltip.content}
                    contentClassName={opt.interactiveTooltip.contentClassName}
                  >
                    {row}
                  </InteractiveTooltip>
                ) : (
                  row
                )}
              </Fragment>
            );
          })
        )}
      </div>

      {footer && (
        <div
          onClick={(e) => {
            onFooterClick?.(e);
            if (onFooterClick) {
              setOpen(false);
            }
          }}
        >
          {typeof footer === 'function' ? footer() : footer}
        </div>
      )}
    </div>
  );

  return (
    <div
      className={mergeClasses(
        'flex w-full flex-col gap-2',
        className,
        DIAL_KIT_CLASS.select,
      )}
    >
      {labelProps && <Label {...labelProps} htmlFor={fieldId} />}

      <div className="flex flex-col gap-1">
        <Dropdown
          open={isOpen}
          onOpenChange={setOpen}
          disabled={disabled}
          closable={closable}
          onClose={onClose}
          placement="bottom-start"
          allowedPlacements={['bottom-start', 'top-start']}
          listClassName={mergeClasses(selectListWidthClassName, listClassName)}
          className="w-full"
          renderOverlay={renderOptionsList}
          /* The overlay holds the `listbox`; as a `menu` it would contain a
             child a menu may not (axe `aria-required-children`). */
          overlayRole={DropdownOverlayRole.None}
          optionArrowNavigation
        >
          <Input
            id={fieldId}
            size={size}
            disabled={disabled}
            invalid={invalid}
            placeholder={fieldContent ? undefined : placeholder}
            readOnly
            iconBefore={multiple ? undefined : singleSelectedOption?.icon}
            iconAfter={
              <IconChevronDown
                size={isSmall ? DIAL_ICON_SIZE.SM : DIAL_ICON_SIZE.MD}
                stroke={DIAL_KIT_ICON_STROKE}
                aria-hidden="true"
                className={mergeClasses(
                  selectFieldIconClassName,
                  isOpen && 'rotate-180',
                )}
              />
            }
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-controls={listId}
            aria-autocomplete="none"
            aria-label={fieldAriaLabel}
            aria-describedby={
              [ariaDescribedBy, errorId, captionId].filter(Boolean).join(' ') ||
              undefined
            }
            aria-invalid={error || invalid ? true : undefined}
            containerClassName="w-full"
            wrapperClassName={mergeClasses(
              !disabled && 'cursor-pointer',
              multiple &&
                hasSelection &&
                !collapseTags && [
                  '!h-auto flex-wrap py-2',
                  isSmall ? 'min-h-[24px]' : 'min-h-[40px]',
                ],
              fieldClassName,
            )}
            className={mergeClasses(
              'cursor-pointer',
              fieldContent && 'w-0 min-w-0 flex-none p-0',
            )}
            onKeyDown={handleFieldKeyDown}
          >
            {fieldContent}
          </Input>
        </Dropdown>

        <ErrorText id={errorId} text={error} />
        {!error && <CaptionText id={captionId} text={caption} />}
      </div>
    </div>
  );
};
