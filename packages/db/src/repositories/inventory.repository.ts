import {
  and,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  sql,
} from "drizzle-orm";
import { db, type Transaction } from "../client";
import {
  inventory,
  metadataProduct,
  product,
  snapshot,
  well,
  wellbore,
} from "../schema";
import { latestMetadata } from "./product.repository";

const currentRows = (wellId: string) =>
  and(eq(inventory.well_id, wellId), isNull(inventory.snapshot_id));

async function current(tx: Transaction, wellId: string) {
  const stock = await tx
    .select({ item: inventory, product })
    .from(inventory)
    .innerJoin(product, eq(product.id, inventory.product_id))
    .where(currentRows(wellId))
    .orderBy(product.name, inventory.id);
  const metadata = await tx
    .select()
    .from(metadataProduct)
    .where(
      inArray(
        metadataProduct.product_id,
        stock.map((r) => r.product.id),
      ),
    )
    .orderBy(...latestMetadata);
  return { stock, metadata };
}

type Counts = Pick<
  typeof inventory.$inferSelect,
  "initial" | "received" | "used" | "returned"
>;
export const inventoryRepository = {
  current,
  find(wellId: string) {
    return db.transaction(
      async (tx) => {
        const [owner] = await tx
          .select({ id: well.id })
          .from(well)
          .where(eq(well.id, wellId));
        if (!owner) return;
        const wellbores = await tx
          .select()
          .from(wellbore)
          .where(eq(wellbore.well_id, wellId));
        return { ...(await current(tx, wellId)), wellbores };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  },
  history(wellId: string, before: string) {
    // Only fetch the relevant fragments of each saved report. The active sheet
    // supplies its own movements, including when previewing a saved date.
    return db
      .select({
        date: snapshot.date,
        inventory: sql<unknown>`${snapshot.document}->'inventory'`,
        wellbores: sql<unknown>`${snapshot.document}->'wellbores'`,
      })
      .from(snapshot)
      .where(
        and(
          eq(snapshot.well_id, wellId),
          lt(snapshot.date, before),
          isNotNull(snapshot.document),
        ),
      )
      .orderBy(desc(snapshot.date));
  },
  async create(well_id: string, product_id: string, values: Counts) {
    const [row] = await db
      .insert(inventory)
      .values({ well_id, product_id, ...values })
      .returning({ id: inventory.id });
    return row;
  },
  async update(wellId: string, id: string, values: Partial<Counts>) {
    const [row] = await db
      .update(inventory)
      .set(values)
      .where(and(currentRows(wellId), eq(inventory.id, id)))
      .returning({ id: inventory.id });
    return row;
  },
  async remove(wellId: string, id: string) {
    const [row] = await db
      .delete(inventory)
      .where(and(currentRows(wellId), eq(inventory.id, id)))
      .returning({ id: inventory.id });
    return row;
  },
};
