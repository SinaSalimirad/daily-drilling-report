import { and, eq, inArray, isNull } from "drizzle-orm";
import { db, type Transaction } from "../client";
import { mud, mudProperty, pitReading, well } from "../schema";

const currentSamples = (wellId: string) =>
  and(eq(mudProperty.well_id, wellId), isNull(mudProperty.snapshot_id));

async function current(tx: Transaction, wellId: string) {
  const muds = await tx
    .select()
    .from(mud)
    .where(eq(mud.well_id, wellId))
    .orderBy(mud.sort_order, mud.created_at, mud.id);
  const mudProperties = await tx
    .select()
    .from(mudProperty)
    .where(currentSamples(wellId))
    .orderBy(mudProperty.sort_order, mudProperty.id);
  return { muds, mudProperties };
}

export const mudRepository = {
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
    replace: (previous: Awaited<ReturnType<typeof current>>) => MudState,
  ) {
    return db.transaction(async (tx) => {
      const [owner] = await tx
        .select({ id: well.id })
        .from(well)
        .where(eq(well.id, wellId))
        .for("update");
      if (!owner) return;
      const previous = await current(tx, wellId);
      const next = replace(previous);
      const existing = new Set(previous.muds.map((row) => row.id));
      const retained = new Set(next.muds.map((row) => row.id));
      const created = new Map(
        previous.mudProperties.map((row) => [row.id, row.created_at]),
      );
      // Only the current samples are replaced. Pit readings reference the stable mud ID.
      await tx.delete(mudProperty).where(currentSamples(wellId));
      const removed = [...existing].filter((id) => !retained.has(id));
      if (removed.length) {
        await tx
          .update(pitReading)
          .set({ mud_id: null })
          .where(
            and(
              eq(pitReading.well_id, wellId),
              isNull(pitReading.snapshot_id),
              inArray(pitReading.mud_id, removed),
            ),
          );
        await tx
          .delete(mud)
          .where(and(eq(mud.well_id, wellId), inArray(mud.id, removed)));
      }
      for (const row of next.muds) {
        const { id, mud_type, sort_order, revision } = row;
        if (existing.has(id)) {
          await tx
            .update(mud)
            .set({ mud_type, sort_order, revision })
            .where(and(eq(mud.id, id), eq(mud.well_id, wellId)));
        } else {
          await tx.insert(mud).values({ ...row, well_id: wellId });
        }
      }
      if (next.mudProperties.length) {
        await tx.insert(mudProperty).values(
          next.mudProperties.map((row) => ({
            ...row,
            well_id: wellId,
            snapshot_id: null,
            created_at: created.get(row.id),
          })),
        );
      }
      return current(tx, wellId);
    });
  },
};

type MudState = {
  muds: Omit<typeof mud.$inferSelect, "created_at" | "updated_at">[];
  mudProperties: (Omit<typeof mudProperty.$inferInsert, "snapshot_id"> & {
    id: string;
  })[];
};
