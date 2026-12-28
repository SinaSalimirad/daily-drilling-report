import { and, eq, ne, type SQL } from "drizzle-orm";
import { db, type Transaction } from "../client";
import { plannedWellbore, well, wellbore } from "../schema";

type Section = typeof wellbore.$inferInsert;
type Plan = Pick<
  typeof plannedWellbore.$inferInsert,
  "section_size" | "casing_size" | "section_td"
>;
type WithPlan = { planned?: Plan | null };

function sections(connection: typeof db | Transaction, condition: SQL) {
  return connection
    .select({ section: wellbore, planned: plannedWellbore })
    .from(wellbore)
    .leftJoin(
      plannedWellbore,
      eq(wellbore.planned_wellbore_id, plannedWellbore.id),
    )
    .where(condition);
}

async function find(connection: typeof db | Transaction, id: string) {
  const [row] = await sections(connection, eq(wellbore.id, id));
  return row;
}

async function createPlan(tx: Transaction, input: Plan) {
  const [plan] = await tx
    .insert(plannedWellbore)
    .values(input)
    .returning({ id: plannedWellbore.id });
  return plan.id;
}

async function editPlan(
  tx: Transaction,
  sectionId: string,
  planId: string,
  changes: Plan,
) {
  const [current] = await tx
    .select()
    .from(plannedWellbore)
    .where(eq(plannedWellbore.id, planId))
    .for("update");
  const [other] = await tx
    .select({ id: wellbore.id })
    .from(wellbore)
    .where(
      and(eq(wellbore.planned_wellbore_id, planId), ne(wellbore.id, sectionId)),
    )
    .limit(1);
  // A nested edit applies only to this section, even when plans are shared.
  if (other) {
    return createPlan(tx, {
      section_size: current.section_size,
      casing_size: current.casing_size,
      section_td: current.section_td,
      ...changes,
    });
  }
  await tx
    .update(plannedWellbore)
    .set(changes)
    .where(eq(plannedWellbore.id, planId));
  return planId;
}

async function insertSection(
  tx: Transaction,
  { planned, ...section }: Section & WithPlan,
) {
  if (planned) section.planned_wellbore_id = await createPlan(tx, planned);
  const [row] = await tx
    .insert(wellbore)
    .values(section)
    .returning({ id: wellbore.id });
  return find(tx, row.id);
}

async function updateSection(
  tx: Transaction,
  id: string,
  { planned, ...changes }: Partial<Omit<Section, "well_id" | "id">> & WithPlan,
) {
  const [current] = await tx
    .select()
    .from(wellbore)
    .where(eq(wellbore.id, id))
    .for("update");
  if (!current) return;
  if (planned) {
    changes.planned_wellbore_id = current.planned_wellbore_id
      ? await editPlan(tx, id, current.planned_wellbore_id, planned)
      : await createPlan(tx, planned);
  } else if (planned === null && changes.planned_wellbore_id === undefined) {
    changes.planned_wellbore_id = null;
  }
  await tx.update(wellbore).set(changes).where(eq(wellbore.id, id));
  return find(tx, id);
}

export const wellboreRepository = {
  list(wellId: string, connection: typeof db | Transaction = db) {
    return sections(connection, eq(wellbore.well_id, wellId)).orderBy(
      wellbore.sort_order,
      wellbore.id,
    );
  },

  find(id: string) {
    return find(db, id);
  },

  create(input: Section & WithPlan) {
    return db.transaction((tx) => insertSection(tx, input));
  },
  update(
    id: string,
    changes: Partial<Omit<Section, "well_id" | "id">> & WithPlan,
  ) {
    return db.transaction((tx) => updateSection(tx, id, changes));
  },

  saveGrid(
    wellId: string,
    versions: Record<string, string>,
    rows: (Omit<Section, "well_id" | "sort_order"> & WithPlan)[],
  ) {
    return db.transaction(async (tx) => {
      const [parent] = await tx
        .select({ id: well.id })
        .from(well)
        .where(eq(well.id, wellId))
        .for("update");
      if (!parent) return "missing";
      const existing = await tx
        .select()
        .from(wellbore)
        .where(eq(wellbore.well_id, wellId))
        .for("update");
      const remaining = new Map(existing.map((row) => [row.id, row]));
      if (
        existing.length !== Object.keys(versions).length ||
        existing.some(
          (row) => versions[row.id] !== row.updated_at.toISOString(),
        )
      )
        return "conflict";
      for (const [index, { id, ...fields }] of rows.entries()) {
        const sort_order = index + 1;
        if (!id)
          await insertSection(tx, { ...fields, well_id: wellId, sort_order });
        else {
          const old = remaining.get(id);
          if (!old) throw new Error("Invalid section ID");
          remaining.delete(id);
          const changes = { ...fields, sort_order };
          if (
            Object.entries(changes).some(
              ([key, value]) => value !== old[key as keyof typeof old],
            )
          )
            await updateSection(tx, id, changes);
        }
      }
      for (const id of remaining.keys())
        await tx.delete(wellbore).where(eq(wellbore.id, id));
      return sections(tx, eq(wellbore.well_id, wellId)).orderBy(
        wellbore.sort_order,
      );
    });
  },

  async remove(id: string) {
    const [row] = await db
      .delete(wellbore)
      .where(eq(wellbore.id, id))
      .returning({ id: wellbore.id });
    return Boolean(row);
  },
};
