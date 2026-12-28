import { MUD_TYPE } from "@daily-drilling-report/constants";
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
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./shared/columns";
import { snapshot } from "./snapshot.schema";
import { well } from "./well.schema";

const measurement = (precision: number, scale: number) =>
  numeric({ precision, scale, mode: "number" });

export const mudType = pgEnum("mud_type", MUD_TYPE);

export const mud = pgTable(
  "mud",
  {
    ...id,

    revision: uuid().defaultRandom().notNull(),
    sort_order: integer().notNull(),
    mud_type: mudType(),

    well_id: uuid()
      .notNull()
      .references(() => well.id),

    ...timestamps,
  },
  (table) => [
    unique().on(table.id, table.well_id),
    check("mud_sort_order_positive", sql`${table.sort_order} > 0`),
  ],
);

export const mudProperty = pgTable(
  "mud_property",
  {
    ...id,
    sort_order: integer().notNull(),

    selected_for_hydraulics: boolean().notNull().default(false),
    depth: measurement(7, 2), // m
    flowline_temp: measurement(5, 2), // °F
    mud_weight: measurement(7, 4), // pcf
    funnel_vis: integer(), // sec/qt

    rpm_600: measurement(5, 2),
    rpm_300: measurement(5, 2),
    rpm_100: measurement(5, 2),
    rpm_6: measurement(5, 2),
    rpm_3: measurement(5, 2),
    gel_10_sec: measurement(5, 2),
    gel_10_min: measurement(5, 2),

    hthp_fl: measurement(7, 2), // mL/30min
    chlorides: integer(), // mg/L
    total_hardness: integer(), // mg/L
    electrical_stability: integer(), // V
    pom: measurement(6, 3),

    mud_id: uuid().notNull(),
    snapshot_id: uuid(),
    well_id: uuid()
      .notNull()
      .references(() => well.id),

    ...timestamps,
  },
  (table) => [
    uniqueIndex("mud_property_current_hydraulics_unique")
      .on(table.well_id)
      .where(
        sql`${table.snapshot_id} IS NULL AND ${table.selected_for_hydraulics}`,
      ),
    foreignKey({
      columns: [table.mud_id, table.well_id],
      foreignColumns: [mud.id, mud.well_id],
    }),
    foreignKey({
      columns: [table.snapshot_id, table.well_id],
      foreignColumns: [snapshot.id, snapshot.well_id],
    }),
    check("mud_property_sort_order_positive", sql`${table.sort_order} > 0`),
    ...[
      table.depth,
      table.mud_weight,
      table.funnel_vis,
      table.rpm_600,
      table.rpm_300,
      table.rpm_100,
      table.rpm_6,
      table.rpm_3,
      table.gel_10_sec,
      table.gel_10_min,
      table.hthp_fl,
      table.chlorides,
      table.total_hardness,
      table.electrical_stability,
      table.pom,
    ].map((column) =>
      check(`mud_property_${column.name}_nonnegative`, sql`${column} >= 0`),
    ),
  ],
);
