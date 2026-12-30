import { sql } from "drizzle-orm";
import { buildDocument } from "../../../apps/api/src/modules/snapshot/document";
import { closeDb, db, type Transaction } from "../src/client";
import { snapshotRepository } from "../src/repositories";
import { snapshot, well } from "../src/schema";
import {
  chemicals,
  type DemoWell,
  fluids,
  geometry,
  pumps,
  wells,
} from "./wells";

async function reports(tx: Transaction, w: DemoWell) {
  const speed = w.speed;
  const source = await snapshotRepository.current(tx, w.id);
  if (!source) throw Error("Missing demo well.");
  const history = speed === null ? [1] : [2, 1];
  for (const daysAgo of history) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - daysAgo);
    const document = buildDocument({
      ...source,
      pumpReadings: source.pumpReadings.map((r) => ({
        ...r,
        spm: r.spm && speed !== null ? speed - daysAgo * 5 : r.spm,
      })),
      pitReadings: source.pitReadings.map((r) => ({
        ...r,
        volume: r.is_onloop && r.volume ? r.volume - daysAgo * 10 : r.volume,
      })),
      // Each demo day uses the same quantity and carries its closing stock forward.
      stock: source.stock.map(({ item, product }) => ({
        product,
        item: { ...item, initial: item.initial + daysAgo * item.used },
      })),
    });
    await tx.insert(snapshot).values({
      well_id: w.id,
      report_no: history.length + 1 - daysAgo,
      date: date.toISOString().slice(0, 10),
      document,
    });
  }
}
async function seed() {
  if (!process.env.DATABASE_URL)
    throw Error("Set DATABASE_URL before running db:seed.");
  console.warn(
    "Resetting all application data, including users, wells and daily reports.",
  );
  await db.transaction(async (tx) => {
    // Explicit scope keeps migration history and unrelated tables intact.
    // Avoid CASCADE so unexpected dependencies fail the transaction.
    await tx.execute(sql`
      TRUNCATE TABLE
        "user", organization, project, product, metadata_product, inventory,
        well, wellbore, planned_wellbore, snapshot,
        assembly_grid, assembly, assembly_section, bit, nozzle, hydraulics,
        pump, pump_reading, mud, mud_property, pit, pit_reading
      RESTART IDENTITY
    `);
    for (const w of wells) {
      await tx.insert(well).values({ id: w.id, name: w.name });
      await geometry(tx, w);
      await pumps(tx, w);
      await fluids(tx, w);
      if (w.id === wells[0].id) await chemicals(tx, w.id);
      await reports(tx, w);
    }
  });
  for (const w of wells) console.log("Created", w.name);
}

try {
  await seed();
} catch (error) {
  const cause = error instanceof Error ? error.cause : null;
  console.error(
    "Seed failed. No changes were committed.",
    cause instanceof Error
      ? cause.message
      : error instanceof Error
        ? error.message
        : "Unknown error",
  );
  if (
    cause instanceof Error &&
    "code" in cause &&
    (cause.code === "42P01" || cause.code === "42703")
  ) {
    console.error(
      "Apply the project migrations with bun run db:migrate before seeding.",
    );
  }
  process.exitCode = 1;
} finally {
  await closeDb();
}
