import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import type { SchemaFieldEntry, SchemaSectionEntry } from './types';
import { toPointer } from './utils/schema-path';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const addEntry = <T>(
  map: Map<string, Set<T>>,
  pointer: string,
  entry: T,
): (() => void) => {
  const entries = map.get(pointer) ?? new Set<T>();
  entries.add(entry);
  map.set(pointer, entries);
  return () => {
    entries.delete(entry);
    if (entries.size === 0 && map.get(pointer) === entries) map.delete(pointer);
  };
};

/** The first element an entry at the pointer offers to focus. */
const findTarget = (
  entries: Iterable<SchemaFieldEntry | SchemaSectionEntry> = [],
): HTMLElement | null => {
  for (const entry of entries) {
    const target = entry.getFocusTarget();
    if (target) return target;
  }
  return null;
};

/**
 * The fields and sections a `SchemaRenderer` has rendered, keyed by pointer:
 * where external errors without a field of their own are shown, and what
 * `focusPath` expands and focuses.
 *
 * @param hasErrors - Whether the form has external errors; only then does a
 *   change in what is rendered re-render the form, to move them
 */
export const useSchemaRegistry = (hasErrors: boolean) => {
  const fields = useRef(new Map<string, Set<SchemaFieldEntry>>());
  const sections = useRef(new Map<string, Set<SchemaSectionEntry>>());
  const hasErrorsRef = useRef(hasErrors);
  const [, setVersion] = useState(0);

  useLayoutEffect(() => {
    hasErrorsRef.current = hasErrors;
  }, [hasErrors]);

  const track = useCallback((unregister: () => void) => {
    const refresh = () => {
      if (hasErrorsRef.current) setVersion((version) => version + 1);
    };
    refresh();
    return () => {
      unregister();
      refresh();
    };
  }, []);

  const registerField = useCallback(
    (pointer: string, entry: SchemaFieldEntry) =>
      track(addEntry(fields.current, pointer, entry)),
    [track],
  );

  const registerSection = useCallback(
    (pointer: string, entry: SchemaSectionEntry) =>
      track(addEntry(sections.current, pointer, entry)),
    [track],
  );

  const isRendered = useCallback(
    (pointer: string) =>
      fields.current.has(pointer) || sections.current.has(pointer),
    [],
  );

  const focusPath = useCallback(async (path: string[]): Promise<boolean> => {
    // expand from the root down; each expansion mounts, and registers, the next level
    for (let length = 1; length < path.length; length++) {
      const collapsed = [
        ...(sections.current.get(toPointer(path.slice(0, length))) ?? []),
      ].filter((section) => !section.isExpanded());
      if (collapsed.length > 0) {
        flushSync(() => collapsed.forEach((section) => section.expand()));
      }
    }

    for (let length = path.length; length > 0; length--) {
      const pointer = toPointer(path.slice(0, length));
      const target =
        findTarget(fields.current.get(pointer)) ??
        findTarget(sections.current.get(pointer));
      if (target) {
        const reduceMotion =
          typeof window.matchMedia === 'function' &&
          window.matchMedia(REDUCED_MOTION_QUERY).matches;
        target.focus({ preventScroll: true });
        target.scrollIntoView?.({
          block: 'nearest',
          behavior: reduceMotion ? 'instant' : 'smooth',
        });
        return true;
      }
    }
    return false;
  }, []);

  return { registerField, registerSection, isRendered, focusPath };
};
