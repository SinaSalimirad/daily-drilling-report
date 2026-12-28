import {
  date,
  integer,
  jsonb,
  pgTable,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./shared/columns";
import { well } from "./well.schema";

export const snapshot = pgTable(
  "snapshot",
  {
    ...id,

    date: date().notNull(),

    report_no: integer().notNull(),
    // Legacy reports have no recoverable document.
    document: jsonb(),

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
