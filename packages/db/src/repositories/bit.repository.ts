import { and, eq, isNull } from "drizzle-orm";
import { db, type Transaction } from "../client";
import { assemblyGrid, bit, nozzle, well } from "../schema";

const currentGrid = (wellId: string) =>
  and(eq(assemblyGrid.well_id, wellId), isNull(assemblyGrid.date));

async function readBit(tx: Transaction, wellId: string) {
  const [row] = await tx
    .select({
      id: bit.id,
      revision: bit.revision,
      bit_type: bit.bit_type,
      diameter_in: bit.diameter_in,
      discharge_coefficient: bit.discharge_coefficient,
      known_tfa_in2: bit.known_tfa_in2,
    })
    .from(bit)
    .innerJoin(assemblyGrid, eq(bit.grid_id, assemblyGrid.id))
    .where(currentGrid(wellId));
  if (!row) return null;
  const nozzles = await tx
    .select({ id: nozzle.id, size: nozzle.size, count: nozzle.count })
    .from(nozzle)
    .where(eq(nozzle.bit_id, row.id))
    .orderBy(nozzle.sort_order);
  return { ...row, nozzles };
}

export const bitRepository = {
  readBit,
  find(wellId: string) {
    return db.transaction(
      async (tx) => {
        const [owner] = await tx
          .select({ id: well.id })
          .from(well)
          .where(eq(well.id, wellId));
        if (!owner) return undefined;
        return readBit(tx, wellId);
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  },
  save(wellId: string, revision: string | null, input: Settings | null) {
    return db.transaction(async (tx) => {
      const [owner] = await tx
        .select({ id: well.id })
        .from(well)
        .where(eq(well.id, wellId))
        .for("key share");
      if (!owner) return "missing" as const;
      // Allow bit entry before the first Assembly save. Concurrent inserts share one grid.
      if (revision === null && input) {
        await tx
          .insert(assemblyGrid)
          .values({ well_id: wellId })
          .onConflictDoNothing();
      }
      const [grid] = await tx
        .select({ id: assemblyGrid.id })
        .from(assemblyGrid)
        .where(currentGrid(wellId))
        .for("update");
      if (!grid) return "conflict" as const;
      const match = and(
        eq(bit.grid_id, grid.id),
        revision ? eq(bit.revision, revision) : undefined,
      );
      if (!input) {
        if (!revision) return "conflict" as const;
        const [removed] = await tx
          .delete(bit)
          .where(match)
          .returning({ id: bit.id });
        if (!removed) return "conflict" as const;
        return null;
      }
      const { nozzles, ...fields } = input;
      const [saved] =
        revision === null
          ? await tx
              .insert(bit)
              .values({ ...fields, grid_id: grid.id })
              .onConflictDoNothing()
              .returning({ id: bit.id })
          : await tx
              .update(bit)
              .set({ ...fields, revision: crypto.randomUUID() })
              .where(match)
              .returning({ id: bit.id });
      if (!saved) return "conflict" as const;
      if (revision) await tx.delete(nozzle).where(eq(nozzle.bit_id, saved.id));
      if (nozzles.length)
        await tx.insert(nozzle).values(
          nozzles.map((group, index) => ({
            bit_id: saved.id,
            sort_order: index + 1,
            size: group.size,
            count: group.count,
          })),
        );
      return readBit(tx, wellId);
    });
  },
};

type Settings = Pick<
  typeof bit.$inferSelect,
  "bit_type" | "diameter_in" | "known_tfa_in2" | "discharge_coefficient"
> & {
  nozzles: Pick<typeof nozzle.$inferSelect, "size" | "count">[];
};
