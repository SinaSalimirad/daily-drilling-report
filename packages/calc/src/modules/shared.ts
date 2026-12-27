import type { Context, Input, Ordered, Value } from "../types";

export function finite(n: Input): Value {
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

/** An empty known set totals zero. Any unknown or non-finite contribution invalidates the sum. */
export function sum(values: readonly Input[]): Value {
  let total = 0;
  for (const n of values) {
    if (n == null || !Number.isFinite(n)) return null;
    total += n;
  }
  return finite(total);
}

export function difference(a: Input, b: Input): Value {
  return a == null || b == null ? null : finite(a - b);
}

export function magnitude(
  n: Input,
  field: string,
  diagnostics: string[],
  positive = false,
): Value {
  if (n == null) diagnostics.push(`missing:${field}`);
  else if (!Number.isFinite(n) || n < 0 || (positive && n === 0))
    diagnostics.push(`invalid:${field}`);
  else return n;
  return null;
}

export function sameContext(a: Context, b: Context) {
  return (
    !!a.well_id &&
    a.well_id === b.well_id &&
    a.snapshot_id !== undefined &&
    a.snapshot_id === b.snapshot_id
  );
}

export function ordered<T extends Ordered>(rows: readonly T[]) {
  return [...rows].sort(
    (a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id),
  );
}

export function round4(value: number) {
  return Number(value.toFixed(4));
}

export function positive(value: Input): value is number {
  return value != null && Number.isFinite(value) && value > 0;
}
