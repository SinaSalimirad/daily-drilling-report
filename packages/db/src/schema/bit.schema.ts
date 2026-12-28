import { sql } from "drizzle-orm";
import { check, numeric, pgTable, uuid, varchar } from "drizzle-orm/pg-core";
import { assemblyGrid } from "./assembly.schema";
import { id, timestamps } from "./shared/columns";
import { trimmed } from "./shared/text";

export const bit = pgTable(
  "bit",
  {
    ...id,
    grid_id: uuid()
      .notNull()
      .unique()
      .references(() => assemblyGrid.id, { onDelete: "cascade" }),
    revision: uuid().notNull().defaultRandom(),
    bit_type: varchar({ length: 128 }),
    diameter_in: numeric({ precision: 7, scale: 4, mode: "number" }).notNull(),
    discharge_coefficient: numeric({ precision: 8, scale: 6, mode: "number" })
      .notNull()
      .default(0.95),
    known_tfa_in2: numeric({ precision: 14, scale: 8, mode: "number" }),
    ...timestamps,
  },
  (table) => [
    check("bit_type_valid", trimmed(table.bit_type)),
    ...[
      table.diameter_in,
      table.discharge_coefficient,
      table.known_tfa_in2,
    ].map((column) =>
      check(
        `bit_${column.name}_positive`,
        sql`${column} > 0 AND ${column} <> 'NaN'::numeric`,
      ),
    ),
  ],
);
