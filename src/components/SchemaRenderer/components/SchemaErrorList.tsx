import type { FC } from 'react';

import { ErrorText } from '@/components/CaptionText/CaptionText';

export interface SchemaErrorListProps {
  messages: readonly string[];
  /** Id of the first message; the next ones get `${idPrefix}-2`, `${idPrefix}-3`… */
  idPrefix?: string;
}

/** Id of each message `SchemaErrorList` renders with the same `idPrefix`. */
export const toErrorIds = (
  idPrefix: string,
  messages: readonly string[],
): string[] =>
  messages.map((_, i) => (i === 0 ? idPrefix : `${idPrefix}-${i + 1}`));

/**
 * External error messages shown at a field or at the top of a section, one
 * `ErrorText` each. Renders nothing without messages.
 * aliases: SchemaExternalErrors|SchemaFieldErrors
 * Design system 2.0
 *
 * @example
 * ```tsx
 * <SchemaErrorList messages={['Too long']} idPrefix="name-external-error" />
 * ```
 *
 * @param messages - The messages, already localized by the consumer
 * @param [idPrefix] - Id of the first message, for `aria-describedby` to point at
 */
export const SchemaErrorList: FC<SchemaErrorListProps> = ({
  messages,
  idPrefix,
}) => {
  if (messages.length === 0) return null;
  const ids = idPrefix ? toErrorIds(idPrefix, messages) : [];

  return (
    <div className="flex flex-col gap-1">
      {messages.map((message, i) => (
        <ErrorText key={`${i}-${message}`} id={ids[i]} text={message} />
      ))}
    </div>
  );
};
