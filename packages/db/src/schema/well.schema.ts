// Developer note: This schema not implemented completely

import { pgTable, varchar } from "drizzle-orm/pg-core";
import { id, timestamps } from "./shared/columns";

export const well = pgTable("well", {
  ...id,

  name: varchar("name", {
    length: 128,
  }).notNull(),

  ...timestamps,
});
