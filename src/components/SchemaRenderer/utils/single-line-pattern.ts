/*
 * Whether a JSON Schema `pattern` rules out a line break, read statically so a
 * string such as a URL (`^https?://\S+$`) is not offered a text area only
 * because its `maxLength` is long.
 *
 * A line break is `\n` or `\r`, what Enter types in a text area. The pattern
 * must be anchored at both ends (`^…$`, no top-level `|`), so the whole value
 * has to match it, and nothing in it may consume a line break. The reading is
 * deliberately conservative: any construct it does not know (`\p{…}`, `\u…`,
 * `\k<…>`, inline modifiers such as `(?s:…)`) counts as one that might match a
 * line break, which keeps the field multiline as before. JSON Schema patterns
 * are ECMA-262 expressions without the `s` flag, so `.` never matches one.
 */

const LINE_FEED = 0x0a;
const CARRIAGE_RETURN = 0x0d;

/** Characters an identity escape can name in a `u`-mode expression. */
const SYNTAX_CHARACTERS = '^$\\.*+?()[]{}|/-';

/** Escapes outside a class that never consume a line break. */
const SAFE_ESCAPES = 'dwSbB0123456789tfv';

/** Escapes that stand for one character inside a class. */
const CLASS_CHARACTER_ESCAPES: Record<string, number> = {
  b: 0x08,
  t: 0x09,
  n: LINE_FEED,
  v: 0x0b,
  f: 0x0c,
  r: CARRIAGE_RETURN,
};

/** The group openings whose contents are an ordinary expression. */
const KNOWN_GROUP_PREFIX = /^\(\?(?::|=|!|<=|<!|<[A-Za-z_$])/;

const isLineBreak = (code: number): boolean =>
  code === LINE_FEED || code === CARRIAGE_RETURN;

const compiles = (pattern: string): boolean => {
  try {
    new RegExp(pattern, 'u');
    return true;
  } catch {
    return false;
  }
};

/** One member of a character class: a single character, or a class escape. */
interface ClassAtom {
  /** The character's code point; absent for a class escape such as `\d`. */
  code?: number;
  /** The atom matches both `\n` and `\r` (`\s`). */
  coversLineBreaks?: boolean;
  next: number;
}

const readClassAtom = (pattern: string, index: number): ClassAtom | null => {
  if (pattern[index] !== '\\') {
    const code = pattern.codePointAt(index) ?? 0;
    return { code, next: index + (code > 0xffff ? 2 : 1) };
  }
  const escape = pattern[index + 1] ?? '';
  const next = index + 2;
  if (escape === 's') return { coversLineBreaks: true, next };
  if (escape === 'd' || escape === 'w' || escape === 'S') return { next };
  if (escape in CLASS_CHARACTER_ESCAPES) {
    return { code: CLASS_CHARACTER_ESCAPES[escape], next };
  }
  if (escape !== '' && SYNTAX_CHARACTERS.includes(escape)) {
    return { code: escape.codePointAt(0), next };
  }
  // `\D`, `\W`, `\u…`, `\x…`, `\c…`, `\p{…}`: not read, so possibly a line break
  return null;
};

/**
 * Reads the class that opens at `start` (`[`). Returns the index of its
 * closing `]` when the class cannot match a line break, or `-1`.
 */
const readSafeClass = (pattern: string, start: number): number => {
  let index = start + 1;
  const negated = pattern[index] === '^';
  if (negated) index += 1;
  let hasLineFeed = false;
  let hasCarriageReturn = false;

  const include = (low: number, high: number) => {
    if (low <= LINE_FEED && LINE_FEED <= high) hasLineFeed = true;
    if (low <= CARRIAGE_RETURN && CARRIAGE_RETURN <= high) {
      hasCarriageReturn = true;
    }
  };

  while (index < pattern.length && pattern[index] !== ']') {
    const atom = readClassAtom(pattern, index);
    if (!atom) return -1;
    index = atom.next;
    if (atom.coversLineBreaks) {
      hasLineFeed = true;
      hasCarriageReturn = true;
      continue;
    }
    if (atom.code === undefined) continue;
    const isRange =
      pattern[index] === '-' &&
      index + 1 < pattern.length &&
      pattern[index + 1] !== ']';
    if (!isRange) {
      include(atom.code, atom.code);
      continue;
    }
    const upper = readClassAtom(pattern, index + 1);
    if (!upper || upper.code === undefined) return -1;
    include(atom.code, upper.code);
    index = upper.next;
  }
  if (index >= pattern.length) return -1;

  // a negated class is safe only when it excludes both line breaks
  const safe = negated
    ? hasLineFeed && hasCarriageReturn
    : !hasLineFeed && !hasCarriageReturn;
  return safe ? index : -1;
};

/**
 * Whether every string `pattern` accepts is free of line breaks: the pattern
 * is anchored as `^…$` and nothing in it can consume `\n` or `\r`. A pattern
 * that does not compile, or uses a construct this reading does not know,
 * returns `false`.
 */
export const patternExcludesLineBreaks = (pattern: string): boolean => {
  if (!pattern.startsWith('^') || !compiles(pattern)) return false;

  let depth = 0;
  let endsAnchored = false;
  for (let index = 1; index < pattern.length; index += 1) {
    const char = pattern[index];
    endsAnchored = false;

    if (char === '\\') {
      const escaped = pattern[index + 1] ?? '';
      const known =
        escaped !== '' &&
        (SAFE_ESCAPES.includes(escaped) || SYNTAX_CHARACTERS.includes(escaped));
      if (!known) return false;
      index += 1;
    } else if (char === '[') {
      const end = readSafeClass(pattern, index);
      if (end < 0) return false;
      index = end;
    } else if (char === '(') {
      if (
        pattern[index + 1] === '?' &&
        !KNOWN_GROUP_PREFIX.test(pattern.slice(index))
      ) {
        return false;
      }
      depth += 1;
    } else if (char === ')') {
      depth -= 1;
    } else if (char === '|') {
      if (depth === 0) return false;
    } else if (char === '$') {
      endsAnchored = depth === 0;
    } else if (isLineBreak(char.charCodeAt(0))) {
      return false;
    }
  }
  return endsAnchored;
};
