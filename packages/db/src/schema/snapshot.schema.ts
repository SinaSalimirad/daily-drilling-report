// Developer note: This schema not implemented completely

import { date, integer, pgTable, unique, uuid } from "drizzle-orm/pg-core";
import { id, timestamps } from "./shared/columns";
import { well } from "./well.schema";

export const snapshot = pgTable(
  "snapshot",
  {
    ...id,

    date: date().notNull(),

    report_no: integer().notNull(),

    well_id: uuid()
      .references(() => well.id)
      .notNull(),
    ...timestamps,
  },
  (table) => [
    unique().on(table.id, table.well_id),
    unique().on(table.well_id, table.date),
    unique().on(table.well_id, table.report_no),
  ],
);
