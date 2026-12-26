import type { Context, Inventory, Master } from "../types";
import { ordered, sameContext } from "./shared";

/** Match by equipment ID, well and snapshot. Ambiguous readings cannot contribute to totals. */
export function joinInventory<M extends Master, R extends Context>(
  input: Inventory<M, R>,
  key: (reading: R) => string,
) {
  const diagnostics: string[] = [];
  const masters = ordered(
    (input.masters ?? []).filter((m) => m.well_id === input.well_id),
  );
  const ids = new Set(masters.map((m) => m.id));
  const matches = new Map<string, R | null>();
  let complete = !!(
    input.complete &&
    input.masters &&
    input.readings &&
    input.well_id &&
    input.snapshot_id !== undefined
  );
  if (!complete) diagnostics.push("missing:inventory");
  if (ids.size !== masters.length) {
    diagnostics.push("duplicate:master");
    complete = false;
  }
  for (const r of input.readings ?? []) {
    if (!sameContext(input, r)) continue;
    const id = key(r);
    if (!ids.has(id)) {
      diagnostics.push(`unknown:master:${id}`);
      complete = false;
      continue;
    }
    if (matches.has(id)) {
      matches.set(id, null);
      diagnostics.push(`duplicate:reading:${id}`);
    } else matches.set(id, r);
  }
  const rows = masters.map((master) => {
    if (!matches.has(master.id))
      diagnostics.push(`missing:reading:${master.id}`);
    return { master, reading: matches.get(master.id) ?? null };
  });
  return { rows, complete, diagnostics };
}
