import type { Context, Ordered } from "./shared.type";
// Use the full equipment list effective at the selected snapshot, including stopped pumps.
export type Inventory<M, R> = Context & {
  complete: boolean;
  masters: readonly M[] | null;
  readings: readonly R[] | null;
};
export type Master = Ordered & { well_id: string };
