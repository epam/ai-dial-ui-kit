import { type FC, useEffect, useId, useRef, useState } from 'react';
import { IconArrowDown, IconArrowUp } from '@tabler/icons-react';

import { CaptionText } from '@/components/CaptionText/CaptionText';
import { Checkbox } from '@/components/Checkbox/Checkbox';
import { DIAL_KIT_ICON_STROKE } from '@/components/constants/icon';
import { GhostIconButton } from '@/components/IconButton/IconButtonWrappers';
import { LiveRegion } from '@/components/LiveRegion/LiveRegion';
import { MultiSelectTags } from '@/components/Select/MultiSelectTags';
import { Select } from '@/components/Select/Select';
import { DIAL_ICON_SIZE } from '@/constants/icon';
import type { JsonSchemaDef, SchemaEnumOption } from '@/models/json-schema';
import { CaptionType } from '@/types/caption';
import { SchemaOrientation } from '@/types/json-schema';
import { ElementSize } from '@/types/size';
import { mergeClasses } from '@/utils/merge-classes';
import { useSchemaContext } from '../context';
import {
  formatItemLimits,
  getItemLimits,
  isOrderedArraySchema,
  isOutsideItemLimits,
  SCHEMA_CHECKBOX_GROUP_MAX_OPTIONS,
  toEnumArrayChoices,
  toEnumArrayValue,
  toUniqueValues,
} from '../utils/enum-array';

type MoveDirection = 'up' | 'down';

export interface SchemaEnumArrayFieldProps {
  /** The resolved array schema; reads `minItems`, `maxItems`, `enumOrientation` and `dial:meta` `dial:ordered`. */
  schema: JsonSchemaDef;
  /** The options of its items, from `getUniqueEnumArrayOptions`. */
  options: SchemaEnumOption[];
  value: unknown;
  onChange: (value: unknown[]) => void;
  invalid?: boolean;
  id?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
}

/**
 * Edits an array of unique enum values as one control that cannot hold a
 * value twice.
 * aliases: SchemaEnumSetField|SchemaMultiEnumField
 * Design system 2.0
 *
 * - Up to `SCHEMA_CHECKBOX_GROUP_MAX_OPTIONS` (8) options → a group of
 *   `Checkbox`es, laid out in a row with `enumOrientation: 'row'`; more → a
 *   searchable multi-select `Select`
 * - `minItems` / `maxItems` → a caption under the control from `texts`; once
 *   `maxItems` values are chosen the other choices are disabled; fewer than
 *   `minItems` turns the field invalid without blocking the edit
 * - The value follows the order of the options. With
 *   `"dial:meta": { "dial:ordered": true }` it keeps the order the values were
 *   chosen in, shown in a list with "Move up" and "Move down" buttons; a move
 *   keeps focus on the moved value and is announced
 * - A value no option holds shows as a chosen value labelled with its text,
 *   so it can be cleared
 *
 * The checkboxes share the field id as their `name`, so `focusPath` reaches
 * the first checked one, as for a radio group.
 *
 * @example
 * ```tsx
 * <SchemaEnumArrayField
 *   schema={{ type: 'array', uniqueItems: true, maxItems: 2, items: { enum: ['a', 'b', 'c'] } }}
 *   options={[{ value: 'a', label: 'a' }, { value: 'b', label: 'b' }, { value: 'c', label: 'c' }]}
 *   value={['a']}
 *   onChange={(v) => console.log(v)}
 *   ariaLabel="Tabs"
 * />
 * ```
 *
 * @param schema - The resolved array schema
 * @param options - The options of its items
 * @param value - Current array value
 * @param onChange - Called with the new array, each value once
 * @param [invalid] - Whether the field has an error shown outside it
 * @param [id] - Id of the multi-select, or the `name` of the checkboxes
 * @param [ariaLabel] - Accessible name of the group or the multi-select
 * @param [ariaDescribedBy] - Ids of the field's errors, linked to the group or the multi-select
 */
export const SchemaEnumArrayField: FC<SchemaEnumArrayFieldProps> = ({
  schema,
  options,
  value,
  onChange,
  invalid,
  id,
  ariaLabel,
  ariaDescribedBy,
}) => {
  const { texts, readonly = false, inputClassName } = useSchemaContext();
  const captionId = useId();
  const orderLabelId = useId();
  const [announcement, setAnnouncement] = useState({ id: 0, text: '' });
  const moveButtons = useRef(new Map<string, HTMLButtonElement>());
  const pendingFocus = useRef<{ key: string; up: boolean } | null>(null);

  const selected = toUniqueValues(value);
  const choices = toEnumArrayChoices(options, selected);
  const isOrdered = isOrderedArraySchema(schema);
  const limits = getItemLimits(schema);
  const isFull = limits.max !== undefined && selected.length >= limits.max;
  // an absent value is left to the required check; only a list is counted
  const isOutsideLimits =
    Array.isArray(value) && isOutsideItemLimits(selected.length, limits);
  const isInvalid = Boolean(invalid) || isOutsideLimits;
  const caption = formatItemLimits(texts, limits);
  const describedBy =
    [ariaDescribedBy, caption ? captionId : undefined]
      .filter(Boolean)
      .join(' ') || undefined;

  const isSelected = (choice: SchemaEnumOption) =>
    selected.includes(choice.value);
  // a choice is known by its position, so values of any type never collide
  const toKey = (choiceValue: unknown) =>
    String(choices.findIndex((choice) => choice.value === choiceValue));
  const emit = (chosen: unknown[]) =>
    onChange(toEnumArrayValue(selected, choices, chosen, isOrdered));

  // after a move, keep focus on the moved value: on the same button unless it
  // is now disabled at the first or last position, then on the other one
  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    pendingFocus.current = null;

    const buttons = moveButtons.current;
    const same = buttons.get(`${pending.key}-${pending.up ? 'up' : 'down'}`);
    const other = buttons.get(`${pending.key}-${pending.up ? 'down' : 'up'}`);
    (same && !same.disabled ? same : other)?.focus();
  });

  const setMoveButton =
    (key: string, direction: MoveDirection) =>
    (element: HTMLButtonElement | null) => {
      if (element) moveButtons.current.set(`${key}-${direction}`, element);
      else moveButtons.current.delete(`${key}-${direction}`);
    };

  const handleMove = (from: number, to: number) => {
    pendingFocus.current = { key: toKey(selected[from]), up: to < from };
    setAnnouncement((prev) => ({
      id: prev.id + 1,
      text: texts.itemMovedAnnouncement
        .replaceAll('{position}', String(to + 1))
        .replaceAll('{total}', String(selected.length)),
    }));
    const next = [...selected];
    [next[from], next[to]] = [next[to], next[from]];
    onChange(next);
  };

  const control =
    options.length <= SCHEMA_CHECKBOX_GROUP_MAX_OPTIONS ? (
      <div
        role="group"
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        className={mergeClasses(
          'flex gap-2',
          schema.enumOrientation === SchemaOrientation.Row
            ? 'flex-row flex-wrap gap-x-4'
            : 'flex-col',
        )}
      >
        {choices.map((choice) => (
          <Checkbox
            key={toKey(choice.value)}
            name={id}
            labelProps={{ label: choice.label }}
            caption={choice.description}
            isSelected={isSelected(choice)}
            invalid={isInvalid}
            disabled={readonly || (isFull && !isSelected(choice))}
            onChange={(checked) =>
              emit(
                checked
                  ? [...selected, choice.value]
                  : selected.filter((item) => item !== choice.value),
              )
            }
          />
        ))}
      </div>
    ) : (
      <Select
        multiple
        searchable
        id={id}
        ariaLabel={ariaLabel}
        ariaDescribedBy={describedBy}
        options={choices.map((choice) => ({
          value: toKey(choice.value),
          label: choice.label,
          description: choice.description,
          disabled: isFull && !isSelected(choice),
        }))}
        value={selected.map(toKey)}
        invalid={isInvalid}
        disabled={readonly}
        onChange={(next) =>
          emit(
            (Array.isArray(next) ? next : [next]).flatMap((key) => {
              const choice = choices[Number(key)];
              return choice ? [choice.value] : [];
            }),
          )
        }
        placeholder={texts.enumSelectPlaceholder}
        className={inputClassName}
        // a disabled Select still draws removable tags: read-only ones have no ×
        {...(readonly && {
          customMultiSelectTagsRenderer: (tagOptions, selectedKeys) => (
            <MultiSelectTags
              options={tagOptions}
              selectedValues={selectedKeys}
            />
          ),
        })}
      />
    );

  return (
    <div className="flex flex-col gap-2">
      {control}

      {caption && (
        <CaptionText
          id={captionId}
          text={caption}
          variant={
            isOutsideLimits ? CaptionType.Error : CaptionType.Description
          }
        />
      )}

      {isOrdered && selected.length > 0 && (
        <div className="flex flex-col gap-1">
          <span id={orderLabelId} className="dial-tiny-text text-secondary">
            {texts.selectionOrderLabel}
          </span>
          <ol aria-labelledby={orderLabelId} className="flex flex-col gap-1">
            {selected.map((item, i) => {
              const key = toKey(item);
              const label =
                choices.find((choice) => choice.value === item)?.label ?? '';
              return (
                <li
                  key={key}
                  className="flex min-h-8 items-center gap-2 rounded-lg border border-tertiary px-3 py-1"
                >
                  <span
                    aria-hidden="true"
                    className="dial-tiny-text tabular-nums text-secondary"
                  >
                    {i + 1}
                  </span>
                  <span
                    title={label}
                    className="dial-small-text min-w-0 flex-1 truncate text-primary"
                  >
                    {label}
                  </span>
                  {!readonly && (
                    <>
                      <GhostIconButton
                        ref={setMoveButton(key, 'up')}
                        size={ElementSize.Small}
                        icon={
                          <IconArrowUp
                            size={DIAL_ICON_SIZE.SM}
                            stroke={DIAL_KIT_ICON_STROKE}
                            aria-hidden="true"
                          />
                        }
                        aria-label={`${texts.moveItemUpAriaLabel}: ${label}`}
                        disabled={i === 0}
                        onClick={() => handleMove(i, i - 1)}
                        className="shrink-0"
                      />
                      <GhostIconButton
                        ref={setMoveButton(key, 'down')}
                        size={ElementSize.Small}
                        icon={
                          <IconArrowDown
                            size={DIAL_ICON_SIZE.SM}
                            stroke={DIAL_KIT_ICON_STROKE}
                            aria-hidden="true"
                          />
                        }
                        aria-label={`${texts.moveItemDownAriaLabel}: ${label}`}
                        disabled={i === selected.length - 1}
                        onClick={() => handleMove(i, i + 1)}
                        className="shrink-0"
                      />
                    </>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {isOrdered && !readonly && (
        <LiveRegion visuallyHidden>
          {announcement.text && (
            <span key={announcement.id}>{announcement.text}</span>
          )}
        </LiveRegion>
      )}
    </div>
  );
};
