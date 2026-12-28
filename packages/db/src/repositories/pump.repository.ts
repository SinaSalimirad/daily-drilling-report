import { and, eq, isNull } from "drizzle-orm";
import { db, type Transaction } from "../client";
import { pump, pumpReading, well } from "../schema";

async function current(tx: Transaction, wellId: string) {
  const pumps = await tx
    .select()
    .from(pump)
    .where(eq(pump.well_id, wellId))
    .orderBy(pump.sort_order, pump.id);
  const pumpReadings = await tx
    .select()
    .from(pumpReading)
    .where(
      and(eq(pumpReading.well_id, wellId), isNull(pumpReading.snapshot_id)),
    );
  return { pumps, pumpReadings };
}

export const pumpRepository = {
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
  save(wellId: string, replace: (previous: PumpState) => PumpState) {
    return db.transaction(async (tx) => {
      // Serialize full-grid saves, including concurrent first saves to an empty well.
      const [owner] = await tx
        .select({ id: well.id })
        .from(well)
        .where(eq(well.id, wellId))
        .for("update");
      if (!owner) return;
      const previous = await current(tx, wellId);
      const next = replace(previous);
      const existing = new Set(previous.pumps.map((row) => row.id));
      const retained = new Set(next.pumps.map((row) => row.id));
      const readings = new Map(
        previous.pumpReadings.map((row) => [row.id, row]),
      );
      const retainedReadings = new Set(next.pumpReadings.map((row) => row.id));
      for (const id of readings.keys()) {
        if (!retainedReadings.has(id))
          await tx
            .delete(pumpReading)
            .where(
              and(
                eq(pumpReading.id, id),
                eq(pumpReading.well_id, wellId),
                isNull(pumpReading.snapshot_id),
              ),
            );
      }
      for (const id of existing) {
        if (!retained.has(id))
          await tx
            .delete(pump)
            .where(and(eq(pump.id, id), eq(pump.well_id, wellId)));
      }
      for (const { id, well_id, ...fields } of next.pumps) {
        if (existing.has(id))
          await tx
            .update(pump)
            .set(fields)
            .where(and(eq(pump.id, id), eq(pump.well_id, wellId)));
        else await tx.insert(pump).values({ ...fields, id, well_id: wellId });
      }
      for (const { id, well_id, pump_id, ...fields } of next.pumpReadings) {
        if (readings.has(id))
          await tx
            .update(pumpReading)
            .set(fields)
            .where(
              and(
                eq(pumpReading.id, id),
                eq(pumpReading.pump_id, pump_id),
                eq(pumpReading.well_id, wellId),
                isNull(pumpReading.snapshot_id),
              ),
            );
        else
          await tx
            .insert(pumpReading)
            .values({ ...fields, id, pump_id, well_id: wellId });
      }
      return next;
    });
  },
};

type PumpState = {
  pumps: Omit<typeof pump.$inferSelect, "created_at" | "updated_at">[];
  pumpReadings: Omit<
    typeof pumpReading.$inferSelect,
    "created_at" | "updated_at" | "snapshot_id"
  >[];
};
