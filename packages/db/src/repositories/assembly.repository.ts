import { and, eq, isNull } from "drizzle-orm";
import { db, type Transaction } from "../client";
import { assembly, assemblyGrid, assemblySection, well } from "../schema";

type Scope = Pick<typeof assemblyGrid.$inferSelect, "well_id">;
type Tool = Omit<typeof assembly.$inferInsert, "grid_id">;
type Component = typeof assemblySection.$inferInsert;

export const assemblyRepository = {
  list({ well_id }: Scope, connection: typeof db | Transaction = db) {
    // One statement keeps the revision, tools and sections on the same snapshot.
    return connection
      .select({
        revision: assemblyGrid.revision,
        operating: assemblyGrid.operating,
        tool: assembly,
        section: assemblySection,
      })
      .from(well)
      .leftJoin(
        assemblyGrid,
        and(eq(assemblyGrid.well_id, well.id), isNull(assemblyGrid.date)),
      )
      .leftJoin(assembly, eq(assembly.grid_id, assemblyGrid.id))
      .leftJoin(assemblySection, eq(assemblySection.assembly_id, assembly.id))
      .where(eq(well.id, well_id))
      .orderBy(assembly.sort_order, assemblySection.sort_order);
  },

  save(
    scope: Scope,
    revision: string | null,
    tools: Tool[],
    sections: Component[],
    operating: object | null,
  ) {
    return db.transaction(async (tx) => {
      const [parent] = await tx
        .select({ id: well.id })
        .from(well)
        .where(eq(well.id, scope.well_id))
        .for("key share");
      if (!parent) return "missing" as const;
      const fields = { id: assemblyGrid.id, revision: assemblyGrid.revision };
      // Claim the expected revision before replacing any rows, including an empty grid.
      const [grid] =
        revision === null
          ? await tx
              .insert(assemblyGrid)
              .values({ ...scope, operating })
              .onConflictDoNothing()
              .returning(fields)
          : await tx
              .update(assemblyGrid)
              .set({ operating, revision: crypto.randomUUID() })
              .where(
                and(
                  eq(assemblyGrid.well_id, scope.well_id),
                  isNull(assemblyGrid.date),
                  eq(assemblyGrid.revision, revision),
                ),
              )
              .returning(fields);
      if (!grid) return "conflict" as const;
      await tx.delete(assembly).where(eq(assembly.grid_id, grid.id));
      if (tools.length)
        await tx
          .insert(assembly)
          .values(tools.map((tool) => ({ ...tool, grid_id: grid.id })));
      if (sections.length) await tx.insert(assemblySection).values(sections);
      return grid;
    });
  },
};
