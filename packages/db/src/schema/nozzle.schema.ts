import { sql } from "drizzle-orm";
import {
  check,
  integer,
  numeric,
  pgTable,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { bit } from "./bit.schema";
import { id, timestamps } from "./shared/columns";

export const nozzle = pgTable(
  "nozzle",
  {
    ...id,

    bit_id: uuid()
      .notNull()
      .references(() => bit.id, { onDelete: "cascade" }),
    sort_order: integer().notNull(),
    // Diameter in 32nds of an inch (12 means 12/32 in).
    size: numeric({ precision: 7, scale: 4, mode: "number" }).notNull(),
    count: integer().notNull(),

    ...timestamps,
  },
  (table) => [
    check("nozzle_sort_order_positive", sql`${table.sort_order} > 0`),
    unique().on(table.bit_id, table.sort_order),
    check("nozzle_count_positive", sql`${table.count} > 0`),
    check(
      "nozzle_size_positive",
      sql`${table.size} > 0 AND ${table.size} <> 'NaN'::numeric`,
    ),
  ],
);
