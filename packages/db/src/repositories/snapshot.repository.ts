import { and, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { db, type Transaction } from "../client";
import {
  assemblyGrid,
  bit,
  inventory,
  metadataProduct,
  mud,
  mudProperty,
  nozzle,
  pit,
  pitReading,
  product,
  pump,
  pumpReading,
  snapshot,
  well,
} from "../schema";
import { assemblyRepository } from "./assembly.repository";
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

async function current(tx: Transaction, well_id: string) {
  const [owner] = await tx
    .select({ id: well.id, name: well.name })
    .from(well)
    .where(eq(well.id, well_id));
  if (!owner) return;
  const [currentBit] = await tx
    .select({
      id: bit.id,
      bit_type: bit.bit_type,
      diameter_in: bit.diameter_in,
      discharge_coefficient: bit.discharge_coefficient,
      known_tfa_in2: bit.known_tfa_in2,
    })
    .from(bit)
    .innerJoin(assemblyGrid, eq(bit.grid_id, assemblyGrid.id))
    .where(and(eq(assemblyGrid.well_id, well_id), isNull(assemblyGrid.date)));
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
  return {
    well: owner,
    bit: currentBit
      ? {
          ...currentBit,
          nozzles: await tx
            .select({ id: nozzle.id, size: nozzle.size, count: nozzle.count })
            .from(nozzle)
            .where(eq(nozzle.bit_id, currentBit.id))
            .orderBy(nozzle.sort_order),
        }
      : null,
    stock,
    metadata,
    assembly: await assemblyRepository.list({ well_id }, tx),
    wellbores: await wellboreRepository.list(well_id, tx),
    pumps: await tx
      .select()
      .from(pump)
      .where(eq(pump.well_id, well_id))
      .orderBy(pump.sort_order),
    pits: await tx
      .select()
      .from(pit)
      .where(eq(pit.well_id, well_id))
      .orderBy(pit.sort_order),
    muds: await tx.select().from(mud).where(eq(mud.well_id, well_id)),
    pumpReadings: await tx
      .select()
      .from(pumpReading)
      .where(
        and(eq(pumpReading.well_id, well_id), isNull(pumpReading.snapshot_id)),
      ),
    pitReadings: await tx
      .select()
      .from(pitReading)
      .where(
        and(eq(pitReading.well_id, well_id), isNull(pitReading.snapshot_id)),
      ),
    mudProperties: await tx
      .select()
      .from(mudProperty)
      .where(
        and(eq(mudProperty.well_id, well_id), isNull(mudProperty.snapshot_id)),
      )
      .orderBy(mudProperty.sort_order),
  };
}
export type CurrentWell = NonNullable<Awaited<ReturnType<typeof current>>>;
type Header = Pick<
  typeof snapshot.$inferInsert,
  "well_id" | "date" | "report_no"
>;
export const snapshotRepository = {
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
