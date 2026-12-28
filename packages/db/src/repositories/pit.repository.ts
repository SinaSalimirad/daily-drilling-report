import { and, eq, inArray, isNull } from "drizzle-orm";
import { db, type Transaction } from "../client";
import { mud, pit, pitReading, well } from "../schema";

const currentReadings = (wellId: string) =>
  and(eq(pitReading.well_id, wellId), isNull(pitReading.snapshot_id));

async function current(tx: Transaction, wellId: string) {
  const pits = await tx
    .select()
    .from(pit)
    .where(eq(pit.well_id, wellId))
    .orderBy(pit.sort_order, pit.id);
  const pitReadings = await tx
    .select()
    .from(pitReading)
    .where(currentReadings(wellId));
  return { pits, pitReadings };
}

export const pitRepository = {
  current,
  find(wellId: string) {
    return db.transaction(
      async (tx) => {
        const [owner] = await tx
          .select({ id: well.id })
          .from(well)
          .where(eq(well.id, wellId));
        if (!owner) return;
        return current(tx, wellId);
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  },
  save(
    wellId: string,
    replace: (previous: State, muds: { id: string }[]) => State,
  ) {
    return db.transaction(async (tx) => {
      // Mud and pit saves lock the same well before checking references.
      const [owner] = await tx
        .select({ id: well.id })
        .from(well)
        .where(eq(well.id, wellId))
        .for("update");
      if (!owner) return;
      const previous = await current(tx, wellId);
      const muds = await tx
        .select({ id: mud.id })
        .from(mud)
        .where(eq(mud.well_id, wellId));
      const next = replace(previous, muds);
      const existing = new Set(previous.pits.map((row) => row.id));
      const kept = new Set(next.pits.map((row) => row.id));
      const removed = previous.pits
        .filter((row) => !kept.has(row.id))
        .map((row) => row.id);
      const readings = new Set(previous.pitReadings.map((row) => row.id));
      const retained = new Set(next.pitReadings.map((row) => row.id));
      const discarded = previous.pitReadings
        .filter((row) => !retained.has(row.id))
        .map((row) => row.id);
      if (discarded.length)
        await tx
          .delete(pitReading)
          .where(
            and(currentReadings(wellId), inArray(pitReading.id, discarded)),
          );
      if (removed.length)
        await tx
          .delete(pit)
          .where(and(eq(pit.well_id, wellId), inArray(pit.id, removed)));
      for (const { id, well_id, ...fields } of next.pits) {
        if (existing.has(id))
          await tx
            .update(pit)
            .set(fields)
            .where(and(eq(pit.well_id, wellId), eq(pit.id, id)));
        else await tx.insert(pit).values({ ...fields, well_id: wellId, id });
      }
      for (const { id, well_id, pit_id, ...fields } of next.pitReadings) {
        if (readings.has(id))
          await tx
            .update(pitReading)
            .set(fields)
            .where(
              and(
                currentReadings(wellId),
                eq(pitReading.pit_id, pit_id),
                eq(pitReading.id, id),
              ),
            );
        else
          await tx
            .insert(pitReading)
            .values({ ...fields, well_id: wellId, pit_id, id });
      }
      return next;
    });
  },
};
type State = {
  pits: Omit<typeof pit.$inferSelect, "created_at" | "updated_at">[];
  pitReadings: Omit<
    typeof pitReading.$inferSelect,
    "created_at" | "updated_at" | "snapshot_id"
  >[];
};
