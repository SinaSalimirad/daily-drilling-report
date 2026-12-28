import { and, eq } from "drizzle-orm";
import { db, type Transaction } from "../client";
import { hydraulics, well } from "../schema";

type RecordRow = typeof hydraulics.$inferSelect;
type Settings = Omit<
  RecordRow,
  "well_id" | "revision" | "created_at" | "updated_at"
>;

function serialize({
  well_id,
  revision,
  created_at,
  updated_at,
  ...settings
}: RecordRow) {
  return { revision, settings };
}

export const hydraulicsRepository = {
  async find(wellId: string, connection: typeof db | Transaction = db) {
    const [result] = await connection
      .select({ inputs: hydraulics })
      .from(well)
      .leftJoin(hydraulics, eq(hydraulics.well_id, well.id))
      .where(eq(well.id, wellId));
    if (!result) return undefined;
    return result.inputs ? serialize(result.inputs) : null;
  },
  save(wellId: string, revision: string | null, settings: Settings | null) {
    return db.transaction(async (tx) => {
      const [owner] = await tx
        .select({ id: well.id })
        .from(well)
        .where(eq(well.id, wellId))
        .for("key share");
      if (!owner) return "missing" as const;
      if (!settings) {
        if (!revision) return "conflict" as const;
        const [removed] = await tx
          .delete(hydraulics)
          .where(
            and(
              eq(hydraulics.well_id, wellId),
              eq(hydraulics.revision, revision),
            ),
          )
          .returning({ id: hydraulics.well_id });
        if (!removed) return "conflict" as const;
        return null;
      }
      const [row] =
        revision === null
          ? await tx
              .insert(hydraulics)
              .values({ ...settings, well_id: wellId })
              .onConflictDoNothing()
              .returning()
          : await tx
              .update(hydraulics)
              .set({ ...settings, revision: crypto.randomUUID() })
              .where(
                and(
                  eq(hydraulics.well_id, wellId),
                  eq(hydraulics.revision, revision),
                ),
              )
              .returning();
      if (!row) return "conflict" as const;
      return serialize(row);
    });
  },
};
