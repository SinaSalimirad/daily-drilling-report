import { ASSEMBLY_MODE, MODE, TOOL } from "@daily-drilling-report/constants";
import { sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./shared/columns";

import { well } from "./well.schema";

export const assemblyGrid = pgTable(
  "assembly_grid",
  {
    ...id,
    well_id: uuid()
      .notNull()
      .references(() => well.id),
    // Dated grids are legacy records. Each well has at most one current grid.
    date: date(),
    operating: jsonb(),
    revision: uuid().notNull().defaultRandom(),
    ...timestamps,
  },
  (table) => [
    unique().on(table.well_id, table.date),
    uniqueIndex("assembly_grid_current_unique")
      .on(table.well_id)
      .where(sql`${table.date} IS NULL`),
  ],
);

export const tool = pgEnum("tool", TOOL);

export const assemblyMode = pgEnum("assembly_mode", MODE);

function diameters() {
  return {
    inner_diameter: numeric({
      precision: 7,
      scale: 4,
      mode: "number",
    }),
    outer_diameter: numeric({
      precision: 7,
      scale: 4,
      mode: "number",
    }),
  };
}

const lengthColumn = () =>
  numeric("length", { precision: 10, scale: 4, mode: "number" });

// Each row represents one component, regardless of its section count.
export const assembly = pgTable(
  "assembly",
  {
    ...id,
    grid_id: uuid()
      .notNull()
      .references(() => assemblyGrid.id, { onDelete: "cascade" }),
    sort_order: integer().notNull(),
    tool: tool().notNull(),
    mode: assemblyMode().default(ASSEMBLY_MODE.SIMPLE).notNull(),
    length: lengthColumn(),
    ...diameters(),
    ...timestamps,
  },
  (table) => [
    unique().on(table.id, table.mode),
    unique().on(table.grid_id, table.sort_order),
    check("assembly_sort_order_positive", sql`${table.sort_order} > 0`),
    check(
      "assembly_dimensions_by_mode",
      sql`
    (${table.mode} = ${ASSEMBLY_MODE.SIMPLE} AND ${table.length} IS NOT NULL AND ${table.length} > 0)
    OR (${table.mode} = ${ASSEMBLY_MODE.DETAILED} AND ${table.length} IS NULL
      AND ${table.inner_diameter} IS NULL AND ${table.outer_diameter} IS NULL)
  `.inlineParams(),
    ),
    check(
      "assembly_diameters",
      sql`${table.inner_diameter} >= 0 AND ${table.outer_diameter} >= 0`,
    ),
  ],
);

export const assemblySection = pgTable(
  "assembly_section",
  {
    ...id,
    assembly_id: uuid().notNull(),
    name: varchar({ length: 128 }).notNull(),
    assembly_mode: assemblyMode().notNull().default(ASSEMBLY_MODE.DETAILED),
    sort_order: integer().notNull(),
    length: lengthColumn().notNull(),
    ...diameters(),
    ...timestamps,
  },
  (table) => [
    check("assembly_section_sort_order_positive", sql`${table.sort_order} > 0`),

    // The composite key prevents attaching sections to a simple component.
    check(
      "section_detailed_only",
      sql`${table.assembly_mode} = ${ASSEMBLY_MODE.DETAILED}`.inlineParams(),
    ),
    foreignKey({
      columns: [table.assembly_id, table.assembly_mode],
      foreignColumns: [assembly.id, assembly.mode],
    }).onDelete("cascade"),
    unique().on(table.assembly_id, table.sort_order),
    check(
      "section_dimensions",
      sql`${table.length} > 0 AND ${table.inner_diameter} >= 0 AND ${table.outer_diameter} >= 0`,
    ),
  ],
);
