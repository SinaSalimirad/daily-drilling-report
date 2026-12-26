import { MODE, TOOL } from "@daily-drilling-report/constants";
import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  integer,
  numeric,
  pgEnum,
  pgTable,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./shared/columns";

export const tool = pgEnum("tool", TOOL);

export const assemblyMode = pgEnum("assembly_mode", MODE);

function diameters() {
  return {
    inner_diameter: numeric("inner_diameter", {
      precision: 7,
      scale: 4,
      mode: "number",
    }),
    outer_diameter: numeric("outer_diameter", {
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
    sort_order: integer().notNull(),
    tool: tool().notNull(),
    mode: assemblyMode().default("simple").notNull(),
    length: lengthColumn(),
    ...diameters(),
    ...timestamps,
  },
  (table) => [
    unique().on(table.id, table.mode),
    check("assembly_sort_order_positive", sql`${table.sort_order} > 0`),
    check(
      "assembly_dimensions_by_mode",
      sql`
    (${table.mode} = 'simple' AND ${table.length} IS NOT NULL AND ${table.length} > 0)
    OR (${table.mode} = 'detailed' AND ${table.length} IS NULL
      AND ${table.inner_diameter} IS NULL AND ${table.outer_diameter} IS NULL)
  `,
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
    assembly_mode: assemblyMode().notNull().default("detailed"),
    sort_order: integer().notNull(),
    length: lengthColumn().notNull(),
    ...diameters(),
    ...timestamps,
  },
  (table) => [
    check("assembly_section_sort_order_positive", sql`${table.sort_order} > 0`),

    // The composite key prevents attaching sections to a simple component.
    check("section_detailed_only", sql`${table.assembly_mode} = 'detailed'`),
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
