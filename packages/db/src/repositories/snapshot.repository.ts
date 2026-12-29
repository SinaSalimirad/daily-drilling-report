import { and, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { db, type Transaction } from "../client";
import { inventory, metadataProduct, product, snapshot, well } from "../schema";
import { assemblyRepository } from "./assembly.repository";
import { bitRepository } from "./bit.repository";
import { hydraulicsRepository } from "./hydraulics.repository";
import { mudRepository } from "./mud.repository";
import { pitRepository } from "./pit.repository";
import { pumpRepository } from "./pump.repository";
import { wellboreRepository } from "./wellbore.repository";

const summary = {
  id: snapshot.id,
  well_id: snapshot.well_id,
  date: snapshot.date,
  report_no: snapshot.report_no,
  available: sql<boolean>`${isNotNull(snapshot.document)}`,
};
const match = (id: string, wellId: string) =>
  and(eq(snapshot.id, id), eq(snapshot.well_id, wellId));

async function currentHydraulics(tx: Transaction, well_id: string) {
  const [owner] = await tx
    .select({ id: well.id, name: well.name })
    .from(well)
    .where(eq(well.id, well_id));
  if (!owner) return;
  return {
    well: owner,
    bit: await bitRepository.readBit(tx, well_id),
    hydraulics: await hydraulicsRepository.find(well_id, tx),
    assembly: await assemblyRepository.list({ well_id }, tx),
    wellbores: await wellboreRepository.list(well_id, tx),
    ...(await pumpRepository.current(tx, well_id)),
    ...(await pitRepository.current(tx, well_id)),
    ...(await mudRepository.current(tx, well_id)),
  };
}

async function current(tx: Transaction, well_id: string) {
  const source = await currentHydraulics(tx, well_id);
  if (!source) return;
  const stock = await tx
    .select({ item: inventory, product })
    .from(inventory)
    .innerJoin(product, eq(product.id, inventory.product_id))
    .where(and(eq(inventory.well_id, well_id), isNull(inventory.snapshot_id)));
  const metadata = await tx
    .select()
    .from(metadataProduct)
    .where(
      inArray(
        metadataProduct.product_id,
        stock.map((r) => r.product.id),
      ),
    );
  return { ...source, stock, metadata };
}
export type CurrentWell = NonNullable<Awaited<ReturnType<typeof current>>>;
type Header = Pick<
  typeof snapshot.$inferInsert,
  "well_id" | "date" | "report_no"
>;
export const snapshotRepository = {
  current,
  currentHydraulics(wellId: string) {
    return db.transaction((tx) => currentHydraulics(tx, wellId), {
      isolationLevel: "repeatable read",
      accessMode: "read only",
    });
  },
  list(wellId: string) {
    return db
      .select(summary)
      .from(snapshot)
      .where(eq(snapshot.well_id, wellId))
      .orderBy(desc(snapshot.date));
  },
  async find(id: string, wellId: string) {
    const [row] = await db.select().from(snapshot).where(match(id, wellId));
    return row;
  },
  create(header: Header, build: (source: CurrentWell) => object) {
    return db.transaction(
      async (tx) => {
        const source = await current(tx, header.well_id);
        if (!source) return "missing" as const;
        const [row] = await tx
          .insert(snapshot)
          .values({ ...header, document: build(source) })
          .onConflictDoNothing()
          .returning(summary);
        if (!row) return "conflict" as const;
        return row;
      },
      { isolationLevel: "repeatable read" },
    );
  },
  edit<T extends object>(
    id: string,
    wellId: string,
    update: (value: unknown) => T,
  ) {
    return db.transaction(async (tx) => {
      const [row] = await tx
        .select({ document: snapshot.document })
        .from(snapshot)
        .where(match(id, wellId))
        .for("update");
      if (!row?.document) return;
      const document = update(row.document);
      await tx.update(snapshot).set({ document }).where(match(id, wellId));
      return document;
    });
  },
};
