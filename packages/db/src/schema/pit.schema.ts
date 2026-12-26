import { PIT_STATUS } from "@daily-drilling-report/constants";
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  integer,
  numeric,
  pgEnum,
  pgTable,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { mud } from "./mud.schema";
import { id, timestamps } from "./shared/columns";
import { snapshot } from "./snapshot.schema";
import { well } from "./well.schema";

export const pitStatus = pgEnum("pit_status", PIT_STATUS);

export const pit = pgTable(
  "pit",
  {
    ...id,
    sort_order: integer().notNull(),

    name: varchar({ length: 128 }).notNull().default("untitled"),
    capacity: numeric("capacity", {
      precision: 10,
      scale: 4,
      mode: "number",
    }),

    well_id: uuid()
      .references(() => well.id)
      .notNull(),

    ...timestamps,
  },
  (table) => [
    unique().on(table.id, table.well_id),
    check("pit_capacity_nonnegative", sql`${table.capacity} >= 0`),
    check("pit_sort_order_positive", sql`${table.sort_order} > 0`),
  ],
);

export const pitReading = pgTable(
  "pit_reading",
  {
    ...id,

    volume: numeric("volume", {
      precision: 10,
      scale: 4,
      mode: "number",
    }),

    mud_weight: numeric({
      precision: 7,
      scale: 4,
      mode: "number",
    }),

    status: pitStatus().notNull(),

    is_onloop: boolean().notNull().default(false),

    pit_id: uuid().notNull(),
    mud_id: uuid(),
    snapshot_id: uuid(),

    well_id: uuid()
      .notNull()
      .references(() => well.id),

    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.pit_id, table.well_id],
      foreignColumns: [pit.id, pit.well_id],
    }),
    foreignKey({
      columns: [table.mud_id, table.well_id],
      foreignColumns: [mud.id, mud.well_id],
    }),
    foreignKey({
      columns: [table.snapshot_id, table.well_id],
      foreignColumns: [snapshot.id, snapshot.well_id],
    }),
    check("pit_reading_volume_nonnegative", sql`${table.volume} >= 0`),
    check("pit_reading_mud_weight_nonnegative", sql`${table.mud_weight} >= 0`),
  ],
);
