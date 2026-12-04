import { createContext, useContext } from 'react';

import type { SchemaRendererContextValue } from './types';
import {
  fromPointer,
  isDescendantPointer,
  toPointer,
} from './utils/schema-path';

export const SchemaRendererContext =
  createContext<SchemaRendererContextValue | null>(null);

export const useSchemaContext = (): SchemaRendererContextValue => {
  const ctx = useContext(SchemaRendererContext);
  if (!ctx)
    throw new Error('useSchemaContext must be used inside SchemaRenderer');
  return ctx;
};

/**
 * Whether a path, or any path under it, has been touched. Every field counts as
 * touched while `skipUntouched` is off, so errors show from the first render.
 * `pointer` and the touched set hold RFC 6901 pointers (see `utils/schema-path`).
 */
export const isPathTouched = (
  pointer: string,
  touchedPaths: ReadonlySet<string> = new Set(),
  skipUntouched = false,
  includeDescendants = false,
): boolean => {
  if (!skipUntouched || touchedPaths.has(pointer)) return true;
  if (!includeDescendants) return false;

  return [...touchedPaths].some((p) => isDescendantPointer(p, pointer));
};

/**
 * The pointer of the closest `SchemaFieldContent` above. A oneOf or anyOf
 * variant renders a second `SchemaFieldContent` for the same path; it finds
 * its own pointer here and leaves registration and errors to the outer one.
 */
export const SchemaPointerContext = createContext<string | null>(null);

type ExternalErrors = Readonly<Record<string, readonly string[]>> | undefined;

const NO_ERRORS: readonly string[] = [];

/** The external messages at exactly `pointer`. */
export const getExactErrors = (
  errors: ExternalErrors,
  pointer: string,
): readonly string[] => errors?.[pointer] ?? NO_ERRORS;

/** The number of external messages at `pointer` or anywhere under it, for a section badge. */
export const countErrorsWithin = (
  errors: ExternalErrors,
  pointer: string,
): number =>
  Object.entries(errors ?? {}).reduce(
    (count, [p, messages]) =>
      p === pointer || isDescendantPointer(p, pointer)
        ? count + messages.length
        : count,
    0,
  );

/**
 * The rendered node that shows the messages for `pointer`: the field itself
 * when it is rendered, otherwise its nearest rendered ancestor, or the root.
 */
const findDisplayPointer = (
  pointer: string,
  isRendered: (pointer: string) => boolean,
): string => {
  const segments = fromPointer(pointer);
  for (let length = segments.length; length > 0; length--) {
    const candidate = toPointer(segments.slice(0, length));
    if (isRendered(candidate)) return candidate;
  }
  return '';
};

/**
 * The external messages a node at `pointer` shows: its own, and those of every
 * path under it that has no rendered field of its own nearer than this node.
 */
export const getDisplayedErrors = (
  errors: ExternalErrors,
  pointer: string,
  isRendered: (pointer: string) => boolean = () => false,
): readonly string[] => {
  if (!errors) return NO_ERRORS;
  const messages = Object.entries(errors).flatMap(([p, list]) =>
    (p === pointer || isDescendantPointer(p, pointer)) &&
    findDisplayPointer(p, isRendered) === pointer
      ? list
      : [],
  );
  return messages.length > 0 ? messages : NO_ERRORS;
};
