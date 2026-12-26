import { MAX_PUMP_EFFICIENCY_PERCENT } from "@daily-drilling-report/constants";
import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  integer,
  numeric,
  pgTable,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./shared/columns";
import { snapshot } from "./snapshot.schema";
import { well } from "./well.schema";

export const pump = pgTable(
  "pump",
  {
    ...id,
    sort_order: integer().notNull(),
    model: varchar({ length: 128 }),
    stroke_length: numeric({
      precision: 7,
      scale: 4,
      mode: "number",
    }).notNull(),

    well_id: uuid()
      .references(() => well.id)
      .notNull(),

    ...timestamps,
  },
  (table) => [
    unique().on(table.id, table.well_id),
    check("pump_sort_order_positive", sql`${table.sort_order} > 0`),
    check("pump_stroke_length_positive", sql`${table.stroke_length} > 0`),
  ],
);

export const pumpReading = pgTable(
  "pump_reading",
  {
    ...id,
    efficiency_percent: numeric({
      precision: 5,
      scale: 2,
      mode: "number",
    }).notNull(),

    liner_diameter: numeric({
      precision: 7,
      scale: 4,
      mode: "number",
    }).notNull(),

    spm: integer(),
    pump_id: uuid().notNull(),
    snapshot_id: uuid(),
    well_id: uuid()
      .notNull()
      .references(() => well.id),

    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.pump_id, table.well_id],
      foreignColumns: [pump.id, pump.well_id],
    }),
    foreignKey({
      columns: [table.snapshot_id, table.well_id],
      foreignColumns: [snapshot.id, snapshot.well_id],
    }),
    check(
      "pump_reading_efficiency_percent_range",
      sql`${table.efficiency_percent} > 0 AND ${table.efficiency_percent} <= ${MAX_PUMP_EFFICIENCY_PERCENT}`.inlineParams(),
    ),
    check(
      "pump_reading_liner_diameter_positive",
      sql`${table.liner_diameter} > 0`,
    ),
    check("pump_reading_spm_nonnegative", sql`${table.spm} >= 0`),
  ],
);
