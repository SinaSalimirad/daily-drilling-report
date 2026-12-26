import { desc, eq } from "drizzle-orm";
import { db } from "../client";
import { well } from "../schema/well.schema";

export const wellRepository = {
  async list() {
    return db.select().from(well).orderBy(desc(well.created_at), desc(well.id));
  },

  async find(id: string): Promise<typeof well.$inferSelect | undefined> {
    const [row] = await db.select().from(well).where(eq(well.id, id));
    return row;
  },

  async create(name: string) {
    const [row] = await db.insert(well).values({ name }).returning();
    return row;
  },

  async rename(
    id: string,
    name: string,
  ): Promise<typeof well.$inferSelect | undefined> {
    const [row] = await db
      .update(well)
      .set({ name })
      .where(eq(well.id, id))
      .returning();
    return row;
  },

  async remove(id: string) {
    try {
      const [row] = await db
        .delete(well)
        .where(eq(well.id, id))
        .returning({ id: well.id });
      return row ? "deleted" : "missing";
    } catch (error) {
      // Drizzle wraps PostgreSQL's foreign_key_violation in the query error.
      const cause = error instanceof Error ? error.cause : null;
      if (
        cause &&
        typeof cause === "object" &&
        "code" in cause &&
        cause.code === "23503"
      ) {
        return "in_use";
      }
      throw error;
    }
  },
};
