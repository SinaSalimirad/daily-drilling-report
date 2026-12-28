import { sql } from "drizzle-orm";
import { check, integer, numeric, pgTable, uuid } from "drizzle-orm/pg-core";
import { bit } from "./bit.schema";
import { id, timestamps } from "./shared/columns";

export const nozzle = pgTable(
  "nozzle",
  {
    ...id,

    bit_id: uuid()
      .notNull()
      .references(() => bit.id),
    sort_order: integer().notNull(),
    size: numeric({ precision: 7, scale: 4, mode: "number" }),
    count: integer().notNull(),

    ...timestamps,
  },
  (table) => [
    check("nozzle_sort_order_positive", sql`${table.sort_order} > 0`),
  ],
);
