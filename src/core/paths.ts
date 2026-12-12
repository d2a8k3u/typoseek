const MAX_KEY_PATH_SEGMENTS = 5;

export const KEY_PATH_RULE = `a dotted path of 1 to ${String(MAX_KEY_PATH_SEGMENTS)} non-empty segments, none of them __proto__, constructor or prototype`;

const FORBIDDEN_PROPERTY_NAMES: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);

export function isForbiddenPropertyName(name: string): boolean {
  return FORBIDDEN_PROPERTY_NAMES.has(name);
}

function isAcceptedSegment(segment: string): boolean {
  return segment !== '' && !isForbiddenPropertyName(segment);
}

export function parseKeyPath(path: string): readonly string[] | undefined {
  const segments = path.split('.', MAX_KEY_PATH_SEGMENTS + 1);
  if (segments.length > MAX_KEY_PATH_SEGMENTS || !segments.every(isAcceptedSegment)) {
    return undefined;
  }
  return Object.freeze(segments);
}

export function isObjectRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isArray(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}

interface ArrayCursor {
  readonly array: readonly unknown[];
  readonly length: number;
  readonly depth: number;
  nextIndex: number;
}

type ArrayLengthCharge = (arrayLength: number) => void;

const CHARGE_NOTHING: ArrayLengthCharge = () => undefined;

function walkLeavesUntil(
  record: unknown,
  segments: readonly string[],
  stopsAt: (leaf: unknown) => boolean,
  chargeArrayLength: ArrayLengthCharge = CHARGE_NOTHING,
): boolean {
  let visitedArrays: Set<readonly unknown[]> | undefined;
  let cursors: ArrayCursor[] | undefined;
  const visit = (value: unknown, depth: number): boolean => {
    let current = value;
    let level = depth;
    for (let segment = segments[level]; segment !== undefined && !isArray(current); segment = segments[level]) {
      if (!isObjectRecord(current) || !Object.hasOwn(current, segment)) {
        return false;
      }
      current = current[segment];
      level += 1;
    }
    if (!isArray(current)) {
      return stopsAt(current);
    }
    visitedArrays ??= new Set();
    cursors ??= [];
    if (!visitedArrays.has(current)) {
      visitedArrays.add(current);
      const { length } = current;
      chargeArrayLength(length);
      cursors.push({ array: current, length, depth: level, nextIndex: 0 });
    }
    return false;
  };
  if (visit(record, 0)) {
    return true;
  }
  const stack = cursors;
  if (stack === undefined) {
    return false;
  }
  for (let cursor = stack.at(-1); cursor !== undefined; cursor = stack.at(-1)) {
    const index = cursor.nextIndex;
    if (index >= cursor.length) {
      stack.pop();
    } else {
      cursor.nextIndex = index + 1;
      if (Object.hasOwn(cursor.array, index) && visit(cursor.array[index], cursor.depth)) {
        return true;
      }
    }
  }
  return false;
}

function toText(value: unknown): string | undefined {
  if (typeof value === 'string') {
    return value;
  }
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : undefined;
}

export function resolveText(
  record: unknown,
  segments: readonly string[],
  chargeArrayLength?: ArrayLengthCharge,
): readonly string[] {
  const texts: string[] = [];
  walkLeavesUntil(
    record,
    segments,
    (leaf) => {
      const text = toText(leaf);
      if (text !== undefined) {
        texts.push(text);
      }
      return false;
    },
    chargeArrayLength,
  );
  return texts;
}

export type ComparableValue = string | number | boolean | null | { readonly dateMs: number };

function isDate(value: unknown): value is Date {
  return (
    typeof value === 'object' &&
    value !== null &&
    !(Symbol.toStringTag in value) &&
    Object.prototype.toString.call(value) === '[object Date]'
  );
}

export function toComparableValue(value: unknown): ComparableValue | undefined {
  if (typeof value === 'string' || typeof value === 'boolean' || value === null) {
    return value;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (!isDate(value)) {
    return undefined;
  }
  const dateMs = Date.prototype.getTime.call(value);
  return Number.isFinite(dateMs) ? { dateMs } : undefined;
}

export function someValue(
  record: unknown,
  segments: readonly string[],
  predicate: (value: ComparableValue) => boolean,
): boolean {
  return walkLeavesUntil(record, segments, (leaf) => {
    const value = toComparableValue(leaf);
    return value !== undefined && predicate(value);
  });
}

export function firstValue(record: unknown, segments: readonly string[]): ComparableValue | undefined {
  let first: ComparableValue | undefined;
  someValue(record, segments, (value) => {
    first = value;
    return true;
  });
  return first;
}
