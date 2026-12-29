import { buildDocument } from "../../../apps/api/src/modules/snapshot/document";
import { closeDb, db, type Transaction } from "../src/client";
import { snapshotRepository } from "../src/repositories";
import { snapshot, well } from "../src/schema";
import { type DemoWell, fluids, geometry, pumps, wells } from "./wells";

async function reports(tx: Transaction, w: DemoWell) {
  if (w.speed === null) return;
  const source = await snapshotRepository.current(tx, w.id);
  if (!source) throw Error("Missing demo well.");
  for (const daysAgo of [2, 1]) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - daysAgo);
    const document = buildDocument({
      ...source,
      pumpReadings: source.pumpReadings.map((r) => ({
        ...r,
        spm: r.spm ? w.speed - daysAgo * 5 : r.spm,
      })),
      pitReadings: source.pitReadings.map((r) => ({
        ...r,
        volume: r.is_onloop && r.volume ? r.volume - daysAgo * 10 : r.volume,
      })),
    });
    await tx.insert(snapshot).values({
      well_id: w.id,
      report_no: 3 - daysAgo,
      date: date.toISOString().slice(0, 10),
      document,
    });
  }
}
async function seed() {
  if (!process.env.DATABASE_URL)
    throw Error("Set DATABASE_URL before running db:seed.");
  const created = await db.transaction(async (tx) => {
    const names: string[] = [];
    for (const w of wells) {
      const inserted = await tx
        .insert(well)
        .values({ id: w.id, name: w.name })
        .onConflictDoNothing({ target: well.id })
        .returning({ id: well.id });
      if (!inserted.length) continue;
      await geometry(tx, w);
      await pumps(tx, w);
      await fluids(tx, w);
      await reports(tx, w);
      names.push(w.name);
    }
    return names;
  });
  for (const name of created) console.log("Created", name);
  console.log(
    `Demo wells · ${created.length} added · ${wells.length - created.length} already present`,
  );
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
