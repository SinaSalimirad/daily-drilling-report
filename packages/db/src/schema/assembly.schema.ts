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

export const tool = pgEnum("tool", [
  "drill_pipe",
  "heavy_weight_drill_pipe",
  "drill_collar",
  "drill_bit",
  "mud_motor",
  "stabilizer",
  "mwd",
  "lwd",
  "drilling_jar",
  "reamer",
  "crossover_sub",
  "float_sub",
  "bit_sub",
  "other",
]);
export const assemblyMode = pgEnum("assembly_mode", ["simple", "detailed"]);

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
  (t) => [
    unique().on(t.id, t.mode),
    check(
      "assembly_dimensions_by_mode",
      sql`
    (${t.mode} = 'simple' AND ${t.length} IS NOT NULL AND ${t.length} > 0)
    OR (${t.mode} = 'detailed' AND ${t.length} IS NULL
      AND ${t.inner_diameter} IS NULL AND ${t.outer_diameter} IS NULL)
  `,
    ),
    check(
      "assembly_diameters",
      sql`${t.inner_diameter} >= 0 AND ${t.outer_diameter} >= 0`,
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
  (t) => [
    // The composite key prevents attaching sections to a simple component.
    check("section_detailed_only", sql`${t.assembly_mode} = 'detailed'`),
    foreignKey({
      columns: [t.assembly_id, t.assembly_mode],
      foreignColumns: [assembly.id, assembly.mode],
    }).onDelete("cascade"),
    unique().on(t.assembly_id, t.sort_order),
    check(
      "section_dimensions",
      sql`${t.length} > 0 AND ${t.inner_diameter} >= 0 AND ${t.outer_diameter} >= 0`,
    ),
  ],
);
